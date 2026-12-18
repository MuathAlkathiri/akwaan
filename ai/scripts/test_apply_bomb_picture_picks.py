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
        return tool.main([str(picks_file), *extra], root=self.root, fetch=self.fetch)

    @staticmethod
    def fetch(url: str):
        return (200, "image/png", b"\x89PNG\r\n\x1a\n" + b"\x00" * 8)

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
        self.assertEqual(tool.main([str(picks_file), "--apply"], root=self.root, fetch=self.fetch), 1)

    def test_refuses_a_pick_whose_picture_does_not_download(self):
        picks_file = self.root / "picks.json"
        picks_file.write_text(json.dumps({"dataset": DATASET, "picks": {"a": 0}}))
        blocked = lambda url: (403, "text/html", b"<html>")
        self.assertEqual(tool.main([str(picks_file), "--apply"], root=self.root, fetch=blocked), 1)
        self.assertEqual(self.read(), dataset())


if __name__ == "__main__":
    unittest.main()


PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 32


class VerifyPicturesTest(unittest.TestCase):
    def data(self, *urls):
        return {
            "subjects": [
                {"key": f"k{i}", "image": {"url": u} if u else None}
                for i, u in enumerate(urls)
            ]
        }

    def test_every_picked_picture_must_download_as_an_image(self):
        served = {
            "https://media.example/a.png": (200, "image/png", PNG),
            "https://media.example/b.jpg": (200, "image/jpeg", JPEG),
            "https://static.wikia.nocookie.net/c.png": (403, "text/html", b"<html>"),
            "https://media.example/d.png": (200, "image/png", b"<html>not an image"),
        }
        failures = tool.verify_pictures(
            self.data(*served, None), fetch=lambda url: served[url]
        )
        self.assertEqual(
            [key for key, _ in failures], ["k2", "k3"],
        )
        self.assertIn("HTTP 403", failures[0][1])

    def test_a_clean_dataset_passes(self):
        self.assertEqual(
            tool.verify_pictures(
                self.data("https://media.example/a.png"),
                fetch=lambda url: (200, "image/png", PNG),
            ),
            [],
        )
