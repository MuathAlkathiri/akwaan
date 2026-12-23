"""Tests for the places checker of «رسالة من المسافر».

Outlines and maps are small made-up ones, so no test depends on node_modules.
The committed lists themselves are checked by running the checker.
"""

from __future__ import annotations

import copy
import sys
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS))

import check_travel_call_places as checker  # noqa: E402


def box(west: float, south: float, east: float, north: float) -> list:
    return [[(west, south), (east, south), (east, north), (west, north), (west, south)]]


OUTLINES = {
    "JOR": [box(35, 29, 39, 33)],
    "EGY": [box(25, 22, 34, 31)],
    "FRA": [box(-2, 43, 7, 50)],
}
MAP = {
    "projection": {"type": "conicEqualArea", "parallels": [5, 32],
                   "rotate": [-21.3, 0], "scale": 285.51, "translate": [177.13, 97.55]},
    "phoneBox": [0, 0, 354, 392],
}
RULES = checker.ScopeRules(countries={"JOR", "EGY"}, map_file=MAP, same_pin_km=200)


def place(**over) -> dict:
    record = {
        "key": "petra", "nameAr": "البتراء", "nameEn": "Petra", "telling": ["بترا"],
        "countryAr": "الأردن", "countryIso3": "JOR",
        "lat": 30.3289, "lng": 35.4403,
        "positionSource": "https://www.wikidata.org/wiki/Q5788",
        "secondSource": {"url": "https://www.openstreetmap.org/way/1", "lat": 30.33, "lng": 35.44},
        "article": "https://en.wikipedia.org/wiki/Petra",
        "asOf": "2026-12-22",
    }
    record.update(over)
    return record


GIZA = dict(key="giza", nameAr="أهرامات الجيزة", nameEn="Pyramids of Giza",
            countryAr="مصر", countryIso3="EGY", lat=29.976, lng=31.1328,
            secondSource={"url": "https://www.openstreetmap.org/way/2", "lat": 29.98, "lng": 31.134})
WRITTEN = dict(
    forbidden=[{"label": "البتراء", "forms": ["البتراء", "Petra"]},
               {"label": "الأردن", "forms": ["الأردن", "Jordan"]},
               {"label": "وردي", "forms": ["وردي", "pink"]}],
    clues=["مدينة منحوتة في الصخر", "تدخل لها من ممر ضيق", "الخزنة أشهر واجهة فيها"],
    clueSources=["https://whc.unesco.org/en/list/326"],
)


class CheckPlacesTests(unittest.TestCase):
    def codes(self, *places) -> set[str]:
        found = checker.check_places(list(places), RULES, OUTLINES)
        return {problem.code for problem in found}

    def test_sound_places_pass(self):
        self.assertEqual(self.codes(place(), place(**GIZA)), set())
        self.assertEqual(self.codes(place(**WRITTEN)), set())

    def test_position_in_another_country(self):
        self.assertIn("OUTSIDE_COUNTRY", self.codes(place(lat=30.0, lng=31.0)))

    def test_position_far_out_at_sea(self):
        self.assertIn("OUTSIDE_COUNTRY", self.codes(place(lat=33.6, lng=36.0)))

    def test_a_spot_on_the_shore_line_passes(self):
        near = {"url": "https://www.openstreetmap.org/way/1", "lat": 33.05, "lng": 36.0}
        self.assertEqual(self.codes(place(lat=33.05, lng=36.0, secondSource=near)), set())

    def test_swapped_latitude_and_longitude(self):
        self.assertIn("OUTSIDE_COUNTRY", self.codes(place(lat=35.4403, lng=30.3289)))

    def test_country_of_another_scope(self):
        paris = place(countryIso3="FRA", countryAr="فرنسا", lat=48.8, lng=2.12)
        self.assertIn("OUTSIDE_SCOPE", self.codes(paris))

    def test_position_outside_the_drawn_frame(self):
        rules = checker.ScopeRules({"JOR"}, {**MAP, "phoneBox": [0, 0, 100, 100]}, 200)
        found = checker.check_places([place()], rules, OUTLINES)
        self.assertIn("OUTSIDE_MAP", {p.code for p in found})

    def test_position_not_a_number(self):
        for bad in (None, "30.3", True, float("nan"), 95):
            self.assertIn("POSITION_INVALID", self.codes(place(lat=bad)), bad)

    def test_duplicates_by_key_name_and_pin(self):
        far = dict(GIZA)
        self.assertIn("DUPLICATE_KEY", self.codes(place(), place(**{**far, "key": "petra"})))
        self.assertIn("DUPLICATE_NAME", self.codes(place(), place(**{**far, "nameAr": "البتراءِ"})))
        self.assertIn("DUPLICATE_NAME", self.codes(place(), place(**{**far, "nameEn": "PETRA"})))
        self.assertIn("SAME_PIN", self.codes(place(), place(key="wadi", nameAr="وادي", nameEn="Wadi", lat=30.4)))

    def test_missing_fields_and_sources(self):
        self.assertIn("SOURCE_MISSING", self.codes(place(positionSource="")))
        self.assertIn("SOURCE_MISSING", self.codes(place(positionSource="من ذاكرتي")))
        self.assertIn("SOURCE_MISSING", self.codes(place(secondSource=None)))
        same = {"url": place()["positionSource"], "lat": 30.33, "lng": 35.44}
        self.assertIn("SOURCE_MISSING", self.codes(place(secondSource=same)))
        self.assertIn("FIELD_MISSING", self.codes(place(countryAr=" ")))
        # Without its telling words a thin reply leaves «خليفة» sayable.
        self.assertIn("FIELD_MISSING", self.codes(place(telling=[])))
        self.assertIn("FIELD_MISSING", self.codes(place(city={"label": "وادي موسى", "forms": []})))

    def test_article_the_clues_are_written_from(self):
        self.assertIn("ARTICLE_MISSING", self.codes(place(article=None)))
        self.assertIn("ARTICLE_MISSING", self.codes(place(article="https://example.org/petra")))
        self.assertNotIn("ARTICLE_MISSING", self.codes(place(article="https://ar.wikipedia.org/wiki/x")))

    def test_sources_that_disagree(self):
        off = {"url": "https://www.openstreetmap.org/way/1", "lat": 31.0, "lng": 35.44}
        self.assertIn("SOURCES_DISAGREE", self.codes(place(secondSource=off)))

    def test_any_mention_of_israel(self):
        for text in ("إسرائيل", "اسرائيلي", "إِسْرَائِيل", "إسـرائيل", "Israel", "ISRAELI", "اسراييل"):
            self.assertIn("MENTIONS_ISRAEL", self.codes(place(note=f"قرب {text}")), text)
            self.assertIn("MENTIONS_ISRAEL", self.codes(place(**{**WRITTEN, "clues": [text, "ب", "ج"]})), text)
        self.assertIn("MENTIONS_ISRAEL", self.codes(place(countryIso3="ISR")))
        self.assertNotIn("MENTIONS_ISRAEL", self.codes(place(note="Disraeli")))

    def test_clue_holding_a_forbidden_word(self):
        def with_clue(text):
            return self.codes(place(**{**WRITTEN, "clues": [text, "ممر ضيق", "واجهة"]}))

        for text in ("في الأردن", "بالاردن", "والأُردن", "ا ل أ ر د ن", "PETRA", "لونها ورديّ", "و.ر.د.ي"):
            self.assertIn("CLUE_HOLDS_FORBIDDEN", with_clue(text), text)
        for text in ("ورديات الحراس", "petrarch"):
            self.assertNotIn("CLUE_HOLDS_FORBIDDEN", with_clue(text), text)

    def test_two_word_forbidden_phrase(self):
        words = [{"label": "وادي موسى", "forms": ["وادي موسى"]}, *WRITTEN["forbidden"][:2]]
        clue = {**WRITTEN, "forbidden": words, "clues": ["جنب وادي موسى", "ممر", "واجهة"]}
        self.assertIn("CLUE_HOLDS_FORBIDDEN", self.codes(place(**clue)))

    def test_half_written_place(self):
        half = copy.deepcopy(WRITTEN)
        del half["clueSources"]
        self.assertIn("CLUES_INCOMPLETE", self.codes(place(**half)))
        self.assertIn("CLUES_INCOMPLETE", self.codes(place(**{**WRITTEN, "clues": ["واحد"]})))
        self.assertIn("CLUES_INCOMPLETE", self.codes(place(**{**WRITTEN, "forbidden": []})))


class ReadingTests(unittest.TestCase):
    def test_every_scope_has_countries_and_a_ring(self):
        rules = checker.read_scope_rules()
        self.assertEqual(len(rules), 8)
        self.assertIn("PSE", rules["arab-countries"].countries)
        self.assertEqual(rules["western-europe"].same_pin_km, 150)

    def test_projection_matches_d3(self):
        # Read off d3-geo itself, with each map's published numbers.
        expected = {
            "arab-countries": ((30.3289, 35.4403), (237.464, 111.77)),
            "western-europe": ((41.8903, 12.4922), (174.707, 300.832)),
            "east-asia": ((35.3606, 138.7275), (288.465, 111.003)),
        }
        rules = checker.read_scope_rules()
        for scope, (spot, drawn) in expected.items():
            got = checker.project(rules[scope].map_file["projection"], *spot)
            for value, wanted in zip(got, drawn):
                self.assertAlmostEqual(value, wanted, places=2, msg=scope)


if __name__ == "__main__":
    unittest.main()
