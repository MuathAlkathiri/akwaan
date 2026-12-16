#!/usr/bin/env python3
"""
How long Matches spend in each stage, and where abandoned ones stopped.

Read-only: one `find` on the `matches` collection, no writes of any kind. The
database comes only from MATCH_STAGE_TIMES_MONGODB_URI, which has no default and
is never printed. Needs `pymongo`.

    MATCH_STAGE_TIMES_MONGODB_URI=... python3 ai/scripts/match_stage_times.py \\
        --from 2026-12-18 --to 2026-12-24

Dates are Riyadh days, both included, matched on when the Match was created.

- Times come from `stageHistory`, which Matches created before it shipped do not
  have. Those are counted, and still appear under abandoned Matches.
- The first board is reported on its own: it includes players joining the room.
- A stage still open when a Match stopped is not timed. It would measure how
  long the room was empty, not how long the stage takes.
- Abandoned means cancelled, or still active with no stage change for 120
  minutes, the same limit the Admin overview uses.
"""

from __future__ import annotations

import argparse
import math
import os
import statistics
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Iterable

URI_ENV = "MATCH_STAGE_TIMES_MONGODB_URI"
RIYADH = timezone(timedelta(hours=3))
# STUCK_MATCH_MINUTES in backend/src/modules/admin-overview/domain/overview.ts
STALLED_AFTER = timedelta(minutes=120)
STAGE_ORDER = ["first board", "board", "preflight", "challenge", "challenge_result"]
PROJECTION = {
    "_id": 0,
    "status": 1,
    "stage": 1,
    "stageEnteredAt": 1,
    "stageHistory": 1,
    "startedAt": 1,
    "challengeResults.positionKey": 1,
}


def riyadh_range(first: str, last: str) -> tuple[datetime, datetime]:
    """The start of the first day and the end of the last one."""
    start = datetime.strptime(first, "%Y-%m-%d").replace(tzinfo=RIYADH)
    end = datetime.strptime(last, "%Y-%m-%d").replace(tzinfo=RIYADH)
    if end < start:
        raise ValueError("--to is before --from")
    return start, end + timedelta(days=1)


def percentile(values: list[float], fraction: float) -> float:
    """Nearest rank, so the answer is always a time that really happened."""
    ordered = sorted(values)
    return ordered[max(0, math.ceil(fraction * len(ordered)) - 1)]


def stage_durations(match: dict[str, Any]) -> list[tuple[str, float]]:
    """Seconds spent in each stage the Match entered and then left."""
    history = match.get("stageHistory") or []
    durations = []
    for index, (entry, following) in enumerate(zip(history, history[1:])):
        stage = entry["stage"]
        if index == 0 and entry["enteredAt"] == match.get("startedAt"):
            stage = "first board"
        seconds = (following["enteredAt"] - entry["enteredAt"]).total_seconds()
        durations.append((stage, seconds))
    return durations


def is_abandoned(match: dict[str, Any], now: datetime) -> bool:
    if match["status"] == "cancelled":
        return True
    return match["status"] == "active" and now - match["stageEnteredAt"] > STALLED_AFTER


def build_report(matches: Iterable[dict[str, Any]], now: datetime) -> dict[str, Any]:
    times: dict[str, list[float]] = defaultdict(list)
    stopped: Counter[tuple[str, int]] = Counter()
    total = without_history = 0
    for match in matches:
        total += 1
        if not match.get("stageHistory"):
            without_history += 1
        for stage, seconds in stage_durations(match):
            times[stage].append(seconds)
        if is_abandoned(match, now):
            played = len(match.get("challengeResults") or [])
            stopped[(match["stage"], played)] += 1
    order = STAGE_ORDER + sorted(set(times) - set(STAGE_ORDER))
    return {
        "matches": total,
        "withoutHistory": without_history,
        "stages": [
            {
                "stage": stage,
                "count": len(times[stage]),
                "median": statistics.median(times[stage]),
                "p90": percentile(times[stage], 0.9),
            }
            for stage in order
            if times.get(stage)
        ],
        "abandoned": [
            {"stage": stage, "challengesPlayed": played, "matches": count}
            for (stage, played), count in sorted(
                stopped.items(), key=lambda item: (-item[1], item[0])
            )
        ],
    }


def clock(seconds: float) -> str:
    minutes, rest = divmod(round(seconds), 60)
    return f"{minutes}:{rest:02d}"


def render(report: dict[str, Any]) -> str:
    lines = [
        f"Matches: {report['matches']}"
        f" (no stage times recorded: {report['withoutHistory']})",
        "",
        f"{'Stage':<18}{'Count':>7}{'Median':>9}{'p90':>9}   (min:sec)",
    ]
    for row in report["stages"]:
        lines.append(
            f"{row['stage']:<18}{row['count']:>7}"
            f"{clock(row['median']):>9}{clock(row['p90']):>9}"
        )
    if not report["stages"]:
        lines.append("no stage times in this range")
    lines += ["", f"Abandoned: {sum(row['matches'] for row in report['abandoned'])}"]
    for row in report["abandoned"]:
        lines.append(
            f"  {row['matches']:>4}  stopped in {row['stage']}"
            f" after {row['challengesPlayed']} challenges"
        )
    return "\n".join(lines)


def read_matches(uri: str, start: datetime, end: datetime) -> list[dict[str, Any]]:
    from pymongo import MongoClient

    with MongoClient(uri, tz_aware=True, serverSelectionTimeoutMS=10_000) as client:
        matches = client.get_default_database()["matches"]
        return list(
            matches.find({"createdAt": {"$gte": start, "$lt": end}}, PROJECTION)
        )


def main(argv: list[str], env: dict[str, str], read=read_matches) -> int:
    parser = argparse.ArgumentParser(description="Match stage times (read-only)")
    parser.add_argument("--from", dest="first", required=True, help="YYYY-MM-DD")
    parser.add_argument("--to", dest="last", required=True, help="YYYY-MM-DD")
    args = parser.parse_args(argv)
    try:
        start, end = riyadh_range(args.first, args.last)
    except ValueError as error:
        parser.error(str(error))
    uri = env.get(URI_ENV)
    if not uri:
        print(f"Set {URI_ENV} first.", file=sys.stderr)
        return 2
    try:
        matches = read(uri, start, end)
    except ImportError:
        print("pymongo is not installed: pip install pymongo", file=sys.stderr)
        return 2
    except Exception as error:  # A driver message can carry the host or the URI.
        print(f"Could not read matches: {type(error).__name__}", file=sys.stderr)
        return 1
    print(render(build_report(matches, datetime.now(timezone.utc))))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], dict(os.environ)))
