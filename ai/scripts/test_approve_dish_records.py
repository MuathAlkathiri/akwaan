"""Tests for approving reviewed «لا تحرقها» dish records.

Each test runs against a throwaway root, so no repository data file is read or
written.
"""

from __future__ import annotations

import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS))

import approve_dish_records as approver  # noqa: E402


def dish(key: str, **over) -> dict:
    record = {
        "dishKey": key,
        "dishName": {"ar": key, "en": key},
        "canonical": [{"ar": "خس"}],
        "distractors": [{"ar": "طماطم", "sisterDish": "وبر", "whyWrong": "x"}],
    }
    record.update(over)
    return record


class ApproveDishRecordsTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.path = approver.records_path(self.root, "arab-cuisine")
        self.path.parent.mkdir(parents=True)
        self.write(
            [
                dish("koshary", status="pending"),
                dish("tabbouleh", status="pending", basis="sourced"),
                dish("fattoush", confidence="verified"),
                dish("hummus", status="approved", approvedBy="owner", approvedAt="2026-12-01"),
            ]
        )

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def write(self, dishes: list[dict]) -> None:
        self.path.write_text(
            json.dumps({"version": 1, "scopeKey": "arab-cuisine", "dishes": dishes}),
            encoding="utf-8",
        )

    def read(self) -> dict:
        return {d["dishKey"]: d for d in json.loads(self.path.read_text())["dishes"]}

    def run_main(self, *args: str) -> int:
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = approver.main(
                ["--root", str(self.root), "--scope", "arab-cuisine", "--date", "2026-12-10", *args]
            )
        self.out, self.err = out.getvalue(), err.getvalue()
        return code

    def test_dry_run_writes_nothing(self) -> None:
        before = self.path.read_text()
        self.assertEqual(self.run_main("--dish", "koshary", "--by", "owner"), 0)
        self.assertIn("would approve 1: koshary", self.out)
        self.assertEqual(self.path.read_text(), before)

    def test_apply_approves_only_the_named_dish(self) -> None:
        self.assertEqual(self.run_main("--dish", "koshary", "--by", "owner", "--apply"), 0)
        rows = self.read()
        self.assertEqual(rows["koshary"]["status"], "approved")
        self.assertEqual(rows["koshary"]["basis"], "common-knowledge")
        self.assertEqual(rows["koshary"]["approvedBy"], "owner")
        self.assertEqual(rows["koshary"]["approvedAt"], "2026-12-10")
        self.assertEqual(rows["tabbouleh"]["status"], "pending")

    def test_all_pending_keeps_basis_and_skips_approved(self) -> None:
        self.assertEqual(self.run_main("--all-pending", "--by", "owner", "--apply"), 0)
        rows = self.read()
        self.assertEqual(rows["tabbouleh"]["status"], "approved")
        self.assertEqual(rows["tabbouleh"]["basis"], "sourced")
        # Legacy-verified and already-approved records are left as they are.
        self.assertNotIn("status", rows["fattoush"])
        self.assertEqual(rows["hummus"]["approvedAt"], "2026-12-01")
        self.assertIn("approved 2: koshary, tabbouleh", self.out)

    def test_refuses_unknown_dish_and_writes_nothing(self) -> None:
        before = self.path.read_text()
        self.assertEqual(self.run_main("--dish", "nope", "--by", "owner", "--apply"), 2)
        self.assertIn("no such dish", self.err)
        self.assertEqual(self.path.read_text(), before)

    def test_refuses_ambiguous_or_anonymous_requests(self) -> None:
        self.assertEqual(self.run_main("--by", "owner"), 2)
        self.assertEqual(self.run_main("--all-pending", "--dish", "koshary", "--by", "owner"), 2)
        self.assertEqual(self.run_main("--all-pending", "--by", " "), 2)
        self.assertEqual(
            approver.main(["--root", str(self.root), "--scope", "../x", "--all-pending", "--by", "owner"]),
            2,
        )


if __name__ == "__main__":
    unittest.main()
