import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import apply_bomb_picture_picks as tool  # noqa: E402

DATASET = "content-sources/video-games/resident-evil/bomb-pictures.json"


def candidate(n: int) -> dict:
    return {
        "url": f"https://img.example.org/{n}.png",
        "pageUrl": f"https://wiki.example.org/{n}",
        "licence": "unknown (Capcom game art)",
        "note": "not copied",
    }


def dataset() -> dict:
    return {
        "families": ["inventory-items"],
        "subjects": [
            {"key": "a", "image": None, "candidates": [candidate(0), candidate(1)]},
            {"key": "b", "image": None, "candidates": [candidate(2)]},
            {"key": "c", "image": None, "candidates": [candidate(3)]},
        ],
    }


class ApplyPicksTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.path = self.root / DATASET
        self.path.parent.mkdir(parents=True)
        self.path.write_text(json.dumps(dataset()), encoding="utf-8")

    def tearDown(self):
        self.tmp.cleanup()

    def run_tool(self, picks: dict, *extra: str) -> int:
        picks_file = self.root / "picks.json"
        picks_file.write_text(json.dumps({"dataset": DATASET, "picks": picks}), encoding="utf-8")
        return tool.main([str(picks_file), *extra], root=self.root)

    def read(self) -> dict:
        return json.loads(self.path.read_text(encoding="utf-8"))

    def test_dry_run_writes_nothing(self):
        self.assertEqual(self.run_tool({"a": 1}), 0)
        self.assertIsNone(self.read()["subjects"][0]["image"])

    def test_apply_copies_only_engine_fields_and_marks_rejections(self):
        self.assertEqual(self.run_tool({"a": 1, "b": "none"}, "--apply"), 0)
        rows = {row["key"]: row for row in self.read()["subjects"]}
        self.assertEqual(
            rows["a"]["image"],
            {
                "url": "https://img.example.org/1.png",
                "pageUrl": "https://wiki.example.org/1",
                "licence": "unknown (Capcom game art)",
            },
        )
        self.assertEqual(rows["a"]["pickedBy"], "owner")
        self.assertIsNone(rows["b"]["image"])
        self.assertTrue(rows["b"]["ownerRejected"])
        self.assertIsNone(rows["c"]["image"])
        self.assertNotIn("pickedBy", rows["c"])

    def test_refuses_unknown_subject_or_candidate_and_writes_nothing(self):
        for picks in ({"zzz": 0}, {"a": 0, "b": 5}, {"a": True}, {"a": "1"}):
            self.assertEqual(self.run_tool(picks, "--apply"), 1)
            self.assertEqual(self.read(), dataset())

    def test_refuses_a_dataset_path_outside_content_sources(self):
        picks_file = self.root / "picks.json"
        picks_file.write_text(json.dumps({"dataset": "../etc/x.json", "picks": {"a": 0}}))
        self.assertEqual(tool.main([str(picks_file), "--apply"], root=self.root), 1)


if __name__ == "__main__":
    unittest.main()
