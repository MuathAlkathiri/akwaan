import contextlib
import io
import unittest
from datetime import datetime, timedelta, timezone

from match_stage_times import URI_ENV, build_report, main, render, riyadh_range

START = datetime(2026, 12, 18, 18, 0, tzinfo=timezone.utc)
NOW = START + timedelta(hours=1)


def match(*stages, status="active", played=0):
    """`stages` are (stage, minutes after START)."""
    history = [
        {"stage": stage, "enteredAt": START + timedelta(minutes=minutes)}
        for stage, minutes in stages
    ]
    return {
        "status": status,
        "stage": history[-1]["stage"],
        "stageEnteredAt": history[-1]["enteredAt"],
        "stageHistory": history,
        "startedAt": START,
        "challengeResults": [{"positionKey": str(n)} for n in range(played)],
    }


def run(argv, env, read):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = main(argv, env, read)
    return code, out.getvalue() + err.getvalue()


class TestMatchStageTimes(unittest.TestCase):
    def test_median_and_p90_per_stage(self):
        rows = [
            match(("board", 0), ("challenge", 1), ("challenge_result", 1 + n))
            for n in range(1, 11)
        ]
        stages = {row["stage"]: row for row in build_report(rows, NOW)["stages"]}
        self.assertEqual(stages["challenge"]["count"], 10)
        self.assertEqual(stages["challenge"]["median"], 5.5 * 60)
        self.assertEqual(stages["challenge"]["p90"], 9 * 60)

    def test_first_board_is_separate_and_open_stage_is_not_timed(self):
        row = match(
            ("board", 0),
            ("challenge", 8),
            ("challenge_result", 12),
            ("board", 13),
            ("preflight", 14),
        )
        stages = {r["stage"]: r["median"] for r in build_report([row], NOW)["stages"]}
        self.assertEqual(
            stages,
            {"first board": 480, "board": 60, "challenge": 240, "challenge_result": 60},
        )

    def test_abandoned_is_cancelled_or_stalled_only(self):
        rows = [
            match(("board", 0), ("preflight", 2), status="cancelled", played=3),
            match(("board", 0)),
            match(("board", 0), ("match_complete", 5), status="completed"),
        ]
        self.assertEqual(
            build_report(rows, NOW)["abandoned"],
            [{"stage": "preflight", "challengesPlayed": 3, "matches": 1}],
        )
        later = build_report(rows, NOW + timedelta(hours=2))["abandoned"]
        self.assertIn({"stage": "board", "challengesPlayed": 0, "matches": 1}, later)

    def test_match_without_history_is_counted_not_timed(self):
        row = match(("challenge", 0), status="cancelled")
        del row["stageHistory"]
        report = build_report([row], NOW)
        self.assertEqual((report["withoutHistory"], report["stages"]), (1, []))
        self.assertEqual(report["abandoned"][0]["stage"], "challenge")
        self.assertIn("no stage times", render(report))

    def test_range_is_whole_riyadh_days(self):
        start, end = riyadh_range("2026-12-18", "2026-12-18")
        self.assertEqual(start.astimezone(timezone.utc).hour, 21)
        self.assertEqual(end - start, timedelta(days=1))
        with self.assertRaises(ValueError):
            riyadh_range("2026-12-18", "2026-12-17")

    def test_uri_is_required_and_never_printed(self):
        argv = ["--from", "2026-12-18", "--to", "2026-12-18"]
        code, _ = run(argv, {}, lambda *_: self.fail("read without a URI"))
        self.assertEqual(code, 2)

        secret = "mongodb://user:secret@host/db"

        def failing(uri, *_):
            raise RuntimeError(f"cannot reach {uri}")

        code, text = run(argv, {URI_ENV: secret}, failing)
        self.assertEqual(code, 1)
        self.assertNotIn("secret", text)
        code, text = run(argv, {URI_ENV: secret}, lambda *_: [match(("board", 0))])
        self.assertEqual(code, 0)
        self.assertNotIn("secret", text)


if __name__ == "__main__":
    unittest.main()
