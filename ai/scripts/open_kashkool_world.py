#!/usr/bin/env python3
"""
Opens and closes «كشكول» through the Admin API, one step at a time.

  python3 ai/scripts/open_kashkool_world.py report  --target <api>
  python3 ai/scripts/open_kashkool_world.py prepare --target <api> [--execute]
  python3 ai/scripts/open_kashkool_world.py open    --target <api> [--execute]
  python3 ai/scripts/open_kashkool_world.py hide    --target <api> [--execute]
  python3 ai/scripts/open_kashkool_world.py undo    --target <api> [--execute]

report   Reads only: ready questions per Scope and challenge, and which four
         Scopes can fill all four challenges.
prepare  Creates «رسمسح» if it is missing and makes it active, adds the words
         to draw as ready, fills the four board positions and makes the Scopes
         active. The World stays a draft, so nobody can play it yet.
open     Makes the World active. EVERY player then sees it.
hide     Makes it a draft again. A Match already created goes on.
undo     Hides the World, then puts what prepare made active or ready back to
         draft. Deletes nothing; the board stays on the draft World.

Every step says what it would do and writes nothing without --execute; a remote
API also needs --allow-remote-write. Running a step twice changes nothing more.
The Admin token comes from AKWAAN_TARGET_ADMIN_TOKEN and is never printed.
ERASER_ENABLED lives on the server, not here: without it «رسمسح» shows as
unavailable on the board.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from collections import Counter
from dataclasses import dataclass
from itertools import combinations
from pathlib import Path
from typing import Any, Callable

import requests

from provision_active_world_scopes import DEFAULT_TARGET, TargetClient

WORDS_ROOT = Path(__file__).resolve().parents[2] / "content-sources" / "kashkool"
WORLD = "kashkool"
ERASER = "eraser"
#: As on staging, where the owner played it.
BOARD = (
    ("slot_1", "read-your-opponent"),
    ("slot_2", ERASER),
    ("slot_3", "closest"),
    ("slot_4", "bomb"),
)
#: What each launcher refuses to start without.
NEEDS = {"read-your-opponent": 3, ERASER: 8, "closest": 3, "bomb": 10}
#: «رمضان» stays a draft until its season.
SCOPES = ("brands", "tech", "inventions", "aviation", "space-nature", "trends")
SCOPES_IN_A_MATCH = 4
#: The words' prompt, seen in the Admin only (import-drawing-words.ts).
PROMPT = "ارسموا الكلمة"
WORD_TAG = "drawing-word"
#: CONTENT_ITEM_LIST_LIMIT of the server.
LIST_LIMIT = 200
ITEM_STATUSES = ("draft", "ready", "archived")
#: The seed of production-mechanic.definition.ts; its system fields are read
#: from the server.
ERASER_SEED = {
    "name": "رسمسح",
    "description": "واحد يرسم الكلمة وفريقه يخمّن، وواحد من الخصم يمسح الرسمة وهي تنرسم.",
    "defaultPresentation": {
        "inputType": "phone-text",
        "timerSeconds": 60,
        "soundPack": None,
        "revealStyle": None,
    },
}


class AdminClient(TargetClient):
    """The same API, but only ever with a token somebody gave on purpose."""

    def authenticate(self) -> None:
        token = os.getenv("AKWAAN_TARGET_ADMIN_TOKEN")
        if not token:
            raise RuntimeError("AKWAAN_TARGET_ADMIN_TOKEN is not set")
        self.token = token

    def call(self, method: str, path: str, **kwargs: Any) -> Any:
        response = requests.request(
            method,
            f"{self.base_url}/admin/{path}",
            headers=self._headers(),
            timeout=60,
            **kwargs,
        )
        if not response.ok:
            raise RuntimeError(
                f"{method} {path}: {response.status_code} {response.text[:600]}"
            )
        body = response.json()
        return body["data"] if isinstance(body, dict) and "data" in body else body


@dataclass
class Step:
    says: str
    run: Callable[[], Any]


def word_key(word: str) -> str:
    """One word in two Scopes is one word: a Match must not offer it twice."""
    bare = re.sub(r"[\u064b-\u0652\u0640]", "", word)
    bare = re.sub("[أإآ]", "ا", bare).replace("ى", "ي").replace("ة", "ه")
    return " ".join(re.sub(r"^ال(?=\S{2})", "", part) for part in bare.split())


def drawing_words(scope: str) -> list[dict[str, Any]]:
    path = WORDS_ROOT / scope / "drawing-words.json"
    return json.loads(path.read_text(encoding="utf-8"))["words"]


class Kashkool:
    def __init__(self, client: Any):
        self.client = client
        self.world = self._one(client.call("GET", "worlds"), WORLD, "World")
        self.scopes = {
            scope["slug"]: scope
            for scope in client.call("GET", f"worlds/{self.world['id']}/scopes")
        }
        missing = [slug for slug in SCOPES if slug not in self.scopes]
        if missing:
            raise RuntimeError(f"Scopes not there: {', '.join(missing)}")
        self.types = {
            entry["slug"]: entry for entry in client.call("GET", "challenge-types")
        }
        absent = [
            slug for _, slug in BOARD if slug != ERASER and slug not in self.types
        ]
        if absent:
            raise RuntimeError(f"Challenges not there: {', '.join(absent)}")

    @staticmethod
    def _one(entries: list[dict[str, Any]], slug: str, kind: str) -> dict[str, Any]:
        for entry in entries:
            if entry["slug"] == slug:
                return entry
        raise RuntimeError(f"{kind} {slug} is not there")

    def _items(self) -> list[dict[str, Any]]:
        """Asked by Scope and status: the Admin's list is cut at 200 rows."""
        found: list[dict[str, Any]] = []
        for slug, scope in self.scopes.items():
            for status in ITEM_STATUSES:
                items = self.client.call(
                    "GET",
                    "content-items",
                    params={"scopeId": scope["id"], "status": status},
                )
                if len(items) >= LIST_LIMIT:
                    raise RuntimeError(
                        f"{slug} has too many {status} questions to read whole"
                    )
                found += items
        return found

    def _patch(self, path: str, status: str) -> Callable[[], Any]:
        return lambda: self.client.call("PATCH", path, json={"status": status})

    # -- report ---------------------------------------------------------

    def counts(self) -> dict[str, Counter]:
        slug_of = {entry["id"]: slug for slug, entry in self.types.items()}
        scope_of = {scope["id"]: slug for slug, scope in self.scopes.items()}
        counts: dict[str, Counter] = {slug: Counter() for slug in self.scopes}
        for item in self._items():
            if item["status"] != "ready":
                continue
            for type_id in item["compatibleChallengeTypeIds"]:
                counts[scope_of[item["scopeId"]]][slug_of.get(type_id, type_id)] += 1
        return counts

    def report(self) -> str:
        counts = self.counts()
        board = self.client.call(
            "GET", f"worlds/{self.world['id']}/challenge-configurations"
        )["configurations"]
        lines = [
            f"World {self.world['name']}: {self.world['status']}, "
            f"{len(board)} of {len(BOARD)} board positions, "
            f"«رسمسح» {self.types.get(ERASER, {}).get('status', 'missing')}",
            "ready | " + " | ".join(NEEDS),
        ]
        for slug, scope in self.scopes.items():
            numbers = " | ".join(str(counts[slug][key]) for key in NEEDS)
            lines.append(f"{slug} ({scope['status']}) | {numbers}")
        lines.append("Four Scopes together, for an account that has seen nothing:")
        for chosen in combinations(SCOPES, SCOPES_IN_A_MATCH):
            short = [
                f"{key} {have} of {need}"
                for key, need in NEEDS.items()
                if (have := sum(counts[slug][key] for slug in chosen)) < need
            ]
            lines.append(
                f"  {'SHORT ' if short else 'full  '}{', '.join(chosen)}"
                + (f": {'; '.join(short)}" if short else "")
            )
        return "\n".join(lines)

    # -- steps ----------------------------------------------------------

    def prepare(self) -> list[Step]:
        return [
            *self._eraser_type(),
            *self._words(),
            *self._board(),
            *(
                Step(
                    f"Scope {slug}: {self.scopes[slug]['status']} → active",
                    self._patch(f"scopes/{self.scopes[slug]['id']}", "active"),
                )
                for slug in SCOPES
                if self.scopes[slug]["status"] != "active"
            ),
        ]

    def _eraser_type(self) -> list[Step]:
        existing = self.types.get(ERASER)
        if existing:
            if existing["status"] == "active":
                return []
            return [
                Step(
                    f"Challenge «رسمسح»: {existing['status']} → active",
                    self._patch(f"challenge-types/{existing['id']}", "active"),
                )
            ]
        mechanics = self.client.call("GET", "challenge-types/metadata")[
            "productionMechanics"
        ]
        mechanic = self._one(mechanics, ERASER, "This server's mechanic")

        def create() -> None:
            self.types[ERASER] = self.client.call(
                "POST",
                "challenge-types",
                json={
                    **ERASER_SEED,
                    "slug": ERASER,
                    "family": mechanic["family"],
                    "itemStructure": mechanic["itemStructure"],
                    "answerMode": mechanic["answerMode"],
                    "scoringRuleId": mechanic["matchScoringRuleId"],
                    "status": "active",
                },
            )

        return [Step("Challenge «رسمسح»: create, active", create)]

    def _drawing_items(self) -> list[dict[str, Any]]:
        return [
            item
            for item in self._items()
            if (item.get("mechanicPayload") or {}).get("variant") == ERASER
        ]

    def _words(self) -> list[Step]:
        steps: list[Step] = []
        known: set[str] = set()
        for item in self._drawing_items():
            word = item["mechanicPayload"]["word"]
            known.add(word_key(word))
            # A word somebody archived was refused on purpose.
            ours = WORD_TAG in ((item.get("metadata") or {}).get("tags") or [])
            wanted = item["scopeId"] in {self.scopes[slug]["id"] for slug in SCOPES}
            if item["status"] == "draft" and ours and wanted:
                steps.append(
                    Step(
                        f"Word {word}: draft → ready",
                        self._patch(f"content-items/{item['id']}", "ready"),
                    )
                )
        for slug in SCOPES:
            for entry in drawing_words(slug):
                key = word_key(entry["word"])
                if key in known:
                    continue
                known.add(key)
                steps.append(
                    Step(f"Word {slug}: {entry['word']}", self._add_word(slug, entry))
                )
        return steps

    def _add_word(self, slug: str, entry: dict[str, Any]) -> Callable[[], Any]:
        return lambda: self.client.call(
            "POST",
            "content-items",
            json={
                "scopeId": self.scopes[slug]["id"],
                "prompt": {"ar": PROMPT},
                "compatibleChallengeTypeIds": [self.types[ERASER]["id"]],
                "answerPayload": {"mode": ERASER},
                "mechanicPayload": {
                    "variant": ERASER,
                    "word": entry["word"],
                    "accepted": entry["accepted"],
                    "difficulty": entry["difficulty"],
                },
                "isReusableAcrossSessions": False,
                "status": "ready",
                "metadata": {
                    "source": f"{WORLD}.{slug}/drawing-words",
                    "subject": entry["word"],
                    "notes": entry.get("family", ""),
                    "tags": ["imported", WORD_TAG],
                },
            },
        )

    def _board(self) -> list[Step]:
        path = f"worlds/{self.world['id']}/challenge-configurations"
        filled = {
            entry["slotKey"]: entry["challengeType"]["slug"]
            for entry in self.client.call("GET", path)["configurations"]
        }
        steps = []
        for slot, slug in BOARD:
            if slot in filled:
                if filled[slot] != slug:
                    raise RuntimeError(
                        f"{slot} already holds {filled[slot]}, not {slug}: "
                        "settle it in the Admin first"
                    )
                continue
            steps.append(
                Step(
                    f"Board {slot}: {slug}",
                    lambda slot=slot, slug=slug: self.client.call(
                        "POST",
                        path,
                        json={
                            "slotKey": slot,
                            "challengeTypeId": self.types[slug]["id"],
                        },
                    ),
                )
            )
        return steps

    def open(self) -> list[Step]:
        if self.world["status"] == "active":
            return []
        waiting = self.prepare()
        if waiting:
            raise RuntimeError(
                f"Not prepared: {len(waiting)} things left, first «{waiting[0].says}»"
            )
        return [
            Step(
                "World كشكول → active: every player sees it",
                self._patch(f"worlds/{self.world['id']}", "active"),
            )
        ]

    def hide(self) -> list[Step]:
        if self.world["status"] != "active":
            return []
        return [
            Step(
                "World كشكول → draft: hidden, Matches already created go on",
                self._patch(f"worlds/{self.world['id']}", "draft"),
            )
        ]

    def undo(self) -> list[Step]:
        steps = self.hide()
        steps += [
            Step(
                f"Scope {slug} → draft",
                self._patch(f"scopes/{self.scopes[slug]['id']}", "draft"),
            )
            for slug in SCOPES
            if self.scopes[slug]["status"] == "active"
        ]
        steps += [
            Step(
                f"Word {item['mechanicPayload']['word']} → draft",
                self._patch(f"content-items/{item['id']}", "draft"),
            )
            for item in self._drawing_items()
            if item["status"] == "ready"
            and WORD_TAG in ((item.get("metadata") or {}).get("tags") or [])
        ]
        eraser = self.types.get(ERASER)
        if eraser and eraser["status"] == "active":
            steps.append(
                Step(
                    "Challenge «رسمسح» → draft",
                    self._patch(f"challenge-types/{eraser['id']}", "draft"),
                )
            )
        return steps


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Open or close «كشكول»")
    parser.add_argument(
        "step", choices=["report", "prepare", "open", "hide", "undo"]
    )
    parser.add_argument("--target", default=DEFAULT_TARGET)
    parser.add_argument("--execute", action="store_true")
    parser.add_argument("--allow-remote-write", action="store_true")
    args = parser.parse_args(argv)

    client = AdminClient(args.target)
    print(f"Target: {client.base_url} ({client.environment})")
    if args.execute and client.is_remote and not args.allow_remote_write:
        print("ERROR: a remote API needs --allow-remote-write", file=sys.stderr)
        return 1
    try:
        kashkool = Kashkool(client)
        if args.step == "report":
            print(kashkool.report())
            return 0
        steps = getattr(kashkool, args.step)()
        for step in steps:
            if args.execute:
                step.run()
            print(f"  {'done' if args.execute else 'would'}: {step.says}")
    except (RuntimeError, requests.RequestException) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1
    if not steps:
        print("Nothing to do.")
    elif not args.execute:
        print(f"{len(steps)} writes, none made. Add --execute.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
