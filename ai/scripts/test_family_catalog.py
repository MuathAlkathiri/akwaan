import json
import re
import unittest

from build_family_banks import FAMILIES, WORLDS, catalog_family
from family_catalog import families, pause, pause_row, put_family, put_row

TEXT = """# نطاق

| Family | Name | RYO | Bomb | Closest | Status |
| --- | --- | --- | --- | --- | --- |
| `one` | الأولى | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | active |
| `two` | الثانية | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | active |

```akwaan-families
{
  "families": [
    {
      "familyKey": "one",
      "name": "الأولى",
      "mechanicFit": {"read-your-opponent": "EXCELLENT", "bomb": "DO_NOT_FORCE"},
      "answerModes": ["multiple_choice"],
      "status": "active",
      "variants": [
        {
          "key": "a",
          "status": "paused",
          "pausedReason": "قالب"
        }
      ]
    },
    {
      "familyKey": "two",
      "name": "الثانية",
      "mechanicFit": {"bomb": "EXCELLENT"},
      "answerModes": ["match"]
    }
  ]
}
```

بعدها كلام.
"""

NEW = {
    "familyKey": "three",
    "name": "الثالثة",
    "mechanicFit": {"read-your-opponent": "DO_NOT_FORCE", "bomb": "DO_NOT_FORCE", "closest": "EXCELLENT"},
    "answerModes": ["closest"],
}


def lines_changed(before: str, after: str) -> int:
    old = before.split("\n")
    return sum(line not in old for line in after.split("\n"))


class Pause(unittest.TestCase):
    def test_says_it_in_the_block_and_in_the_table(self):
        after = pause(TEXT, "one", "السبب")
        one = families(after)[0]
        self.assertEqual((one["status"], one["pausedReason"]), ("paused", "السبب"))
        self.assertIn("| `one` | الأولى | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | paused |", after)
        # The template's own pause, and every other line, are left as they were.
        self.assertEqual(one["variants"][0]["pausedReason"], "قالب")
        self.assertEqual(lines_changed(TEXT, after), 3)

    def test_a_family_with_no_status_gets_one(self):
        two = families(pause(TEXT, "two", "السبب"))[1]
        self.assertEqual((two["status"], two["pausedReason"]), ("paused", "السبب"))

    def test_twice_is_once_with_the_last_reason(self):
        self.assertEqual(pause(pause(TEXT, "one", "قديم"), "one", "جديد"), pause(TEXT, "one", "جديد"))

    def test_refuses_a_family_that_is_not_there(self):
        with self.assertRaises(KeyError):
            pause(TEXT, "none", "السبب")


class PutFamily(unittest.TestCase):
    def test_adds_a_family_last_in_both_places(self):
        after = put_family(TEXT, NEW)
        self.assertEqual([one["familyKey"] for one in families(after)], ["one", "two", "three"])
        self.assertIn("| `three` | الثالثة | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | active |", after)
        self.assertTrue(after.endswith("بعدها كلام.\n"))

    def test_replaces_it_the_next_time(self):
        once = put_family(TEXT, NEW)
        self.assertEqual(put_family(once, NEW), once)
        renamed = put_family(once, {**NEW, "name": "اسم ثاني"})
        self.assertEqual(families(renamed)[2]["name"], "اسم ثاني")
        self.assertEqual(renamed.count("`three`"), 1)


class ScopeTable(unittest.TestCase):
    TABLE = "| # | Family | Arabic | Media | Answer Modes |\n|---|---|---|---|---|\n| 1 | `one` | الأولى | Image | `match` |\n"

    def test_lists_and_pauses_a_family_in_a_table_with_no_block(self):
        after = put_row(self.TABLE, NEW)
        self.assertIn("| 2 | `three` | الثالثة | Text only | `closest` |", after)
        self.assertEqual(put_row(after, NEW), after)
        self.assertIn("| 1 | `one` | الأولى (موقوفة) | Image | `match` |", pause_row(after, "one"))

    def test_writing_a_paused_family_again_keeps_its_mark(self):
        marked = pause_row(put_row(self.TABLE, NEW), "three")
        self.assertEqual(put_row(marked, {**NEW, "status": "paused"}), marked)
        self.assertNotIn("موقوفة", put_row(marked, {**NEW, "status": "active"}))

    def test_leaves_a_file_with_no_table_alone(self):
        self.assertEqual(put_row("# نطاق\n", NEW), "# نطاق\n")


class Banks(unittest.TestCase):
    def test_every_family_is_written_from_its_own_file(self):
        for family in FAMILIES:
            files = list((WORLDS.parents[3] / "content-sources" / family.world).glob(f"*/{family.file}.json"))
            self.assertTrue(files, f"{family.world}/{family.file} has no file in any Scope")

    def test_a_template_without_a_question_is_left_out(self):
        family = next(one for one in FAMILIES if len(one.templates) > 1)
        only = family.templates[0].key
        built = catalog_family(family, "s", [{"key": "k", "variant": only}], [family.challenge, "bomb"])
        self.assertEqual([one["key"] for one in built["variants"]], [only])
        self.assertEqual(built["capacity"], 1)
        self.assertEqual(built["mechanicFit"], {family.challenge: "EXCELLENT", "bomb": "DO_NOT_FORCE"})
        with self.assertRaises(ValueError):
            catalog_family(family, "s", [{"key": "k", "variant": "غيره"}], [family.challenge])

    def test_a_family_that_changed_challenge_counts_its_approvals_apart(self):
        moved = next(one for one in FAMILIES if one.moved_from)
        key = moved.templates[0].key
        built = catalog_family(moved, "s", [{"key": "k", "variant": key}], [moved.challenge, moved.moved_from])
        self.assertEqual(built["variants"][0]["pausedFor"], [moved.moved_from])
        self.assertEqual(built["mechanicFit"], {moved.challenge: "EXCELLENT", moved.moved_from: "DO_NOT_FORCE"})

    def test_the_real_catalogs_all_parse(self):
        for path in WORLDS.glob("*/scopes/*/KNOWLEDGE.md"):
            text = path.read_text(encoding="utf-8")
            block = re.search(r"```akwaan-families\n(.*?)\n```", text, re.S)
            if block:
                self.assertEqual(families(text), json.loads(block[1])["families"], path)


if __name__ == "__main__":
    unittest.main()
