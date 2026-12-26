#!/usr/bin/env python3
"""python3 ai/scripts/test_build_country_families.py

Every test that changes a file works on a copy of the lists and the catalogs in
a temporary folder, never on the repository's own.
"""

from __future__ import annotations

import contextlib
import io
import json
import shutil
import sys
import tempfile
import unittest
from collections import defaultdict
from itertools import combinations
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parents[1]
sys.path.insert(0, str(SCRIPTS))

import build_country_families as builder  # noqa: E402

SCOPES = ("arab-countries", "western-europe", "east-asia", "central-south-asia", "north-america")
LISTS = Path("content-sources/world")
CATALOGS = Path("ai/.opencode/skills/worlds/world/scopes")
ANSWER_NAMES = Path("backend/src/common/utils/country-answer-names.data.ts")
FLAG_CARDS = Path("backend/src/modules/content-engine/domain/country-flag-cards.data.ts")

#: Questions the reviewer keeps out of one challenge, copied from the review by
#: hand and apart from the script's own table: the two must agree. Every two on
#: a line are kept apart.
APART = """
bor-np-china-india bor-cn-nepal
cap-uz-tashkent lan-registan
cap-mx-cancun-not lan-cancun
cap-mx-cancun-not cap-jm-kingston
cap-ge-batumi-not cap-az-baku lan-flame-towers
bor-mx-usa bor-us-ca-longest bor-ca-alaska lan-niagara
cap-ma-rabat lan-hassan-ii-mosque
cap-ae-abu-dhabi lan-sheikh-zayed-mosque
cap-mr-nouakchott cap-ma-marrakesh-not
lin-eg-suez-age lin-gb-underground-age
lin-us-empire-state-age lin-us-subway-age lin-jp-shinkansen-age
lin-us-white-house-age lin-eg-suez-age
lin-us-white-house-age lin-gb-underground-age
lin-it-pisa-age lin-it-colosseum-age
lin-it-pisa-age lin-in-taj-age
lin-it-pisa-age lin-us-white-house-age
lin-jp-fuji-height lin-mont-blanc-height lin-sa-soudah-height
lin-jp-fuji-height num-jp-fuji
lin-sa-riyadh-height lin-np-kathmandu-height lin-mx-mexico-city-height
lin-sa-taif-road lin-sa-riyadh-road
lin-iq-area lin-so-area lin-af-area lin-mr-area
num-my-flag-stripes num-us-flag-stripes
num-sa-neighbours bor-sa-not-syria
num-sa-neighbours bor-qa-only-saudi
num-de-neighbours bor-it-not-germany
num-tr-neighbours bor-sy-turkey
num-tr-neighbours bor-ge-turkey
num-tr-neighbours bor-tr-iraq
lin-it-colosseum-age lin-sy-umayyad-age
lin-it-colosseum-age lin-cn-forbidden-city-age
lin-it-colosseum-age lin-tr-hagia-sophia-age
"""

#: One place is asked about once: a photo of it, a number and a line.
SAME_PLACE = """
lan-pisa-tower num-it-pisa-tilt lin-it-pisa-age
lan-colosseum lin-it-colosseum-age
lan-taj-mahal lin-in-taj-age
lan-forbidden-city lin-cn-forbidden-city-age
lan-mount-fuji num-jp-fuji lin-jp-fuji-height
num-us-white-house-rooms lin-us-white-house-age
num-us-empire-state-floors lin-us-empire-state-age
num-mv-islands lin-mv-area col-mv-maldives-water
num-eg-suez-canal lin-eg-suez-age
"""

#: «يعني شكرًا» or «يعني مرحبا», and «كم متر»: one of each kind at a time.
ONE_OF_A_KIND = """
phr-pt-obrigado phr-de-danke phr-jp-arigato phr-ph-salamat-po phr-tr-tesekkur phr-ir-kheili-mamnoon phr-kr-annyeong phr-cn-ni-hao phr-th-sawadee phr-ge-gamarjoba
num-ae-burj-khalifa num-sa-kingdom-centre num-sa-jeddah-flagpole num-fr-eiffel num-my-petronas num-jp-fuji num-sg-rain-vortex num-np-everest num-us-statue-of-liberty num-ca-cn-tower
"""


def groups(text: str) -> list[list[str]]:
    return [line.split() for line in text.strip().splitlines()]


def families_in(knowledge: str) -> list[dict]:
    block = knowledge.split("```akwaan-families\n", 1)[1].split("\n```", 1)[0]
    return json.loads(block)["families"]


class BuildCountryFamiliesTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        shutil.copytree(ROOT / LISTS, self.root / LISTS)
        shutil.copytree(ROOT / CATALOGS, self.root / CATALOGS)
        (self.root / FLAG_CARDS).parent.mkdir(parents=True)
        shutil.copyfile(ROOT / FLAG_CARDS, self.root / FLAG_CARDS)
        (self.root / ANSWER_NAMES).parent.mkdir(parents=True)
        shutil.copyfile(ROOT / ANSWER_NAMES, self.root / ANSWER_NAMES)

    def run_script(self, *argv: str) -> int:
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            return builder.main(list(argv), root=self.root)

    def written(self) -> dict[str, bytes]:
        return {str(path.relative_to(self.root)): path.read_bytes()
                for path in sorted(self.root.rglob("*")) if path.is_file()}

    def knowledge(self, scope: str) -> str:
        return (self.root / CATALOGS / scope / "KNOWLEDGE.md").read_text(encoding="utf-8")

    def families(self, scope: str) -> list[dict]:
        return families_in(self.knowledge(scope))

    def bank(self) -> dict[str, dict]:
        """Every entry of the five Scopes by its key."""
        self.assertEqual(self.run_script(), 0)
        return {entry["key"]: entry for scope in SCOPES
                for family in self.families(scope) for entry in family.get("bank", [])}

    def edit(self, name: str, change) -> None:
        path = self.root / LISTS / name
        data = json.loads(path.read_text(encoding="utf-8"))
        change(data)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    def test_the_repository_holds_what_the_lists_say(self):
        self.assertEqual(self.run_script("--check"), 0)

    def test_check_fails_when_a_list_changes(self):
        self.assertEqual(self.run_script(), 0)
        self.assertEqual(self.run_script("--check"), 0)
        for name, change in (
            ("arab-countries/capitals.json", lambda rows: rows[0]["options"].reverse()),
            ("east-asia/line.json", lambda rows: rows[0].update(correctValue=1)),
            ("currencies.json", lambda data: data["rows"][1].update(country_ar="بلد")),
            ("currency-cards.json", lambda data: data["rows"][0]["accepted"].append("بلد")),
            ("flags.json", lambda data: next(
                row for row in data["rows"] if row["usable"])["accepted"].append("بلد")),
        ):
            with self.subTest(name=name):
                self.edit(name, change)
                before = self.written()
                self.assertEqual(self.run_script("--check"), 1)
                self.assertEqual(self.written(), before, "--check wrote a file")
                self.assertEqual(self.run_script(), 0)
                self.assertEqual(self.run_script("--check"), 0)

    def test_empty_variant_is_left_out(self):
        self.assertEqual(self.run_script(), 0)
        for scope in SCOPES:
            for family in self.families(scope):
                if "bank" not in family:
                    continue
                with self.subTest(scope=scope, family=family["familyKey"]):
                    asked = [entry["variant"] for entry in family["bank"]]
                    named = [variant["key"] for variant in family["variants"]]
                    self.assertEqual(sorted(named), sorted(set(asked)))
                    self.assertEqual([v["capacity"] for v in family["variants"]],
                                     [asked.count(key) for key in named])
                    self.assertEqual(family["capacity"], len(asked))

        def drop_the_chant(rows):
            rows[:] = [row for row in rows if row["variant"] != "chant"]

        self.edit("arab-countries/phrases.json", drop_the_chant)
        self.assertEqual(self.run_script(), 0)
        phrases = next(f for f in self.families("arab-countries") if f["familyKey"] == "country-phrase")
        self.assertEqual([v["key"] for v in phrases["variants"]], ["who-says"])

    def test_table_and_json_name_the_same_families(self):
        self.assertEqual(self.run_script(), 0)
        for scope in SCOPES:
            with self.subTest(scope=scope):
                text = self.knowledge(scope)
                table = text.split("\n## Families\n", 1)[1].split("\n## ", 1)[0]
                rows = [[cell.strip() for cell in line.strip("|").split("|")]
                        for line in table.splitlines() if line.startswith("| `")]
                families = families_in(text)
                # عالم العرب and North America have no «اسم الدولة عند أهلها».
                self.assertEqual(len(families), 14 if scope in ("arab-countries", "north-america") else 15)
                self.assertEqual(rows, [[
                    f"`{family['familyKey']}`", family["name"],
                    *(family["mechanicFit"][slug] for slug in
                      ("travel-call", "read-your-opponent", "closest", "bomb")),
                    ", ".join(family["answerModes"]), family["status"],
                ] for family in families])

    def test_every_pair_of_the_review_shares_a_tag(self):
        bank = self.bank()
        for kind, text in (("pair:", APART), ("place:", SAME_PLACE), ("", ONE_OF_A_KIND)):
            for group in groups(text):
                for one, other in combinations(group, 2):
                    with self.subTest(one=one, other=other):
                        shared = set(bank[one]["tags"]) & set(bank[other]["tags"])
                        self.assertTrue([tag for tag in shared if tag.startswith(kind)])

    def test_a_tag_joins_only_what_the_review_joins(self):
        """A tag that joined two free questions would shorten a challenge."""
        joined = defaultdict(set)
        for key, entry in self.bank().items():
            for tag in entry.get("tags", []):
                joined[tag].add(key)
        expected = {frozenset(pair) for text in (APART,) for group in groups(text)
                    for pair in combinations(group, 2)}
        found = {frozenset(keys) for tag, keys in joined.items() if tag.startswith("pair:")}
        self.assertEqual(found, expected)
        places = {frozenset(keys) for tag, keys in joined.items() if tag.startswith("place:")}
        self.assertEqual(places, {frozenset(group) for group in groups(SAME_PLACE)})
        kinds = {frozenset(keys) for tag, keys in joined.items()
                 if tag.startswith(("phrase:", "unit:"))}
        self.assertEqual(kinds, {frozenset(group) for group in groups(ONE_OF_A_KIND)})

    def test_a_pair_that_names_no_question_stops_the_script(self):
        def rename(rows):
            next(row for row in rows if row["key"] == "cap-uz-tashkent")["key"] = "cap-uz-other"

        self.edit("central-south-asia/capitals.json", rename)
        before = self.written()
        with self.assertRaisesRegex(ValueError, "cap-uz-tashkent"):
            self.run_script()
        self.assertEqual(self.written(), before)

    def test_a_template_with_no_name_stops_the_script(self):
        self.edit("north-america/line.json", lambda rows: rows[0].update(variant="weight"))
        with self.assertRaisesRegex(ValueError, "weight"):
            self.run_script()

    def test_the_travel_family_and_the_other_scopes_stay_as_they_are(self):
        def travel(root: Path, scope: str) -> dict:
            text = (root / CATALOGS / scope / "KNOWLEDGE.md").read_text(encoding="utf-8")
            return families_in(text)[0]

        before = {scope: travel(self.root, scope) for scope in SCOPES}
        others = {path: data for path, data in self.written().items()
                  if path.startswith(str(CATALOGS)) and not path.split("/")[-2] in SCOPES}
        self.assertEqual(self.run_script(), 0)
        for scope in SCOPES:
            self.assertEqual(travel(self.root, scope), before[scope])
            self.assertEqual(before[scope]["familyKey"], "traveller-place")
        after = self.written()
        self.assertEqual({path: after[path] for path in others}, others)

    def test_a_photo_question_says_what_its_picture_shows(self):
        bank = self.bank()
        landmark = next(row for row in json.loads(
            (ROOT / LISTS / "western-europe/landmarks.json").read_text(encoding="utf-8")
        ) if row["key"] == "lan-pisa-tower")
        entry = bank["lan-pisa-tower"]
        shows, hides = landmark["photo"]["mustShow"], landmark["photo"]["mustNotShow"]
        self.assertEqual(entry["pictureShows"], shows)
        self.assertEqual(entry["pictureHides"], [hides, "the flag of Saudi Arabia"])
        self.assertTrue(entry["brief"].endswith(f"لازم يبان في الصورة: {shows}؛ وما يبان: {hides}"))
        colour = next(row for row in json.loads(
            (ROOT / LISTS / "western-europe/colour.json").read_text(encoding="utf-8")
        ) if row["key"] in bank)
        entry = bank[colour["key"]]
        self.assertTrue(entry["brief"].endswith(colour["colourTargetPart"]))
        self.assertEqual(entry["pictureShows"], colour["photo"]["mustShow"])
        self.assertEqual(entry["colourTargetPart"], colour["colourTargetPart"])
        # The colour itself is the answer: it is measured in the photo, and the
        # list's own note of it never reaches the writer.
        self.assertNotIn("colourName", entry)
        self.assertNotIn("correctValue", entry)


if __name__ == "__main__":
    unittest.main()
