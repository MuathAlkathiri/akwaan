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
    "countries": {},
}
RULES = checker.ScopeRules(countries={"JOR", "EGY", "PSE"}, map_file=MAP, same_pin_km=200, not_asked={"PSE"})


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


def clue(text: str, **over) -> dict:
    return {"text": text, "source": "https://example.test/page", "quote": "the words of the page", **over}


CLUES = [clue("مدينة منحوتة في الجبل"), clue("تدخل لها من ممر ضيق"), clue("الخزنة أشهر واجهة فيها")]
#: A landmark that comes written: no model is asked for its words.
READY = dict(
    answer="landmark",
    telling=["بترا"],
    forbidden=[{"label": "البتراء", "forms": ["بترا", "Petra"]},
               {"label": "الأردن", "forms": ["Jordan"]},
               {"label": "وردي", "forms": ["pink"]}],
    clues=CLUES,
    photo={"nameAr": "البتراء", "nameEn": "Petra", "article": "https://en.wikipedia.org/wiki/Petra",
           "mustShow": "its front", "mustNotShow": "a sign"},
)


def country(**over) -> dict:
    """A whole country: no position, and its photo is a sight in it."""
    return {
        "key": "jordan", "answer": "country", "nameAr": "الأردن", "nameEn": "Jordan",
        "countryAr": "الأردن", "countryIso3": "JOR", "article": "https://en.wikipedia.org/wiki/Jordan",
        "forbidden": READY["forbidden"], "clues": CLUES, "photo": READY["photo"], **over,
    }


class CheckPlacesTests(unittest.TestCase):
    def codes(self, *places) -> set[str]:
        found = checker.check_places(list(places), RULES, OUTLINES)
        return {problem.code for problem in found}

    def test_sound_places_pass(self):
        self.assertEqual(self.codes(place(), place(**GIZA)), set())
        self.assertEqual(self.codes(place(**READY)), set())
        self.assertEqual(self.codes(country()), set())
        # A ready record needs no date of its own: each clue has its page.
        undated = place(**READY)
        del undated["asOf"]
        self.assertEqual(self.codes(undated), set())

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
            self.assertIn("MENTIONS_ISRAEL", self.codes(country(clues=[clue(text), *CLUES[1:]])), text)
        self.assertIn("MENTIONS_ISRAEL", self.codes(place(countryIso3="ISR")))
        self.assertNotIn("MENTIONS_ISRAEL", self.codes(place(note="Disraeli")))

    def test_clue_holding_a_forbidden_word(self):
        def with_clue(text):
            return self.codes(country(clues=[clue(text), *CLUES[1:]]))

        for text in ("في الأردن", "بالاردن", "والأُردن", "ا ل أ ر د ن", "PETRA", "لونها ورديّ", "و.ر.د.ي",
                     # Not in the record: the game adds these to the country's own word.
                     "كلهم أردنيين", "Jordanian"):
            self.assertIn("CLUE_HOLDS_FORBIDDEN", with_clue(text), text)
        for text in ("ورديات الحراس", "petrarch"):
            self.assertNotIn("CLUE_HOLDS_FORBIDDEN", with_clue(text), text)

    def test_two_word_forbidden_phrase(self):
        words = [{"label": "وادي موسى", "forms": ["Wadi Musa"]}, *READY["forbidden"][:2]]
        said = [clue("جنب وادي موسى"), *CLUES[1:]]
        self.assertIn("CLUE_HOLDS_FORBIDDEN", self.codes(country(forbidden=words, clues=said)))

    def test_words_are_matched_as_the_game_matches_them(self):
        for text, form in (
            ("نطلع عالبرج", "برج"), ("وهالأردن حلوة", "الأردن"), ("وللأردن", "الأردن"), ("بي/زا", "بيزا"),
            ("A'arif", "A'arif"), ("A'arif", "Aarif"), ("جبال ألمع", "ألمع"), ("The Treasury", "treasury"),
        ):
            self.assertTrue(checker.holds(text, form), f"{text} says {form}")
        for text, form in (
            # The «ال» of «ألمع» is its own, and what is left is an everyday word.
            ("حدودها مع دولة وحدة", "ألمع"),
            # Their first letter only looks like a prefix.
            ("نروح بكرة", "كرة"), ("أكلنا كباب", "باب"),
            ("بيتزا", "بيزا"), ("وادي", "وادي موسى"),
        ):
            self.assertFalse(checker.holds(text, form), f"{text} does not say {form}")

    def test_every_spelling_of_a_word_the_game_knows(self):
        words = [*READY["forbidden"][:2], {"label": "برج", "forms": ["tower"]}]
        said = [clue("أبراج على البحر"), *CLUES[1:]]
        self.assertIn("CLUE_HOLDS_FORBIDDEN", self.codes(country(forbidden=words, clues=said)))

    def test_half_ready_place(self):
        for field in ("forbidden", "clues"):
            half = copy.deepcopy(READY)
            del half[field]
            self.assertIn("NOT_READY", self.codes(place(**half)), field)
            self.assertIn("NOT_READY", self.codes(country(**{field: None})), field)
        self.assertIn("NOT_READY", self.codes(country(forbidden=None, clues=None)))
        for clues in (CLUES[:2], [*CLUES, clue("رابعة")], ["نص بس", *CLUES[1:]], [clue(""), *CLUES[1:]]):
            self.assertIn("NOT_READY", self.codes(country(clues=clues)), clues)
        for words in (READY["forbidden"][:2], READY["forbidden"] * 2, ["نص", *READY["forbidden"]]):
            self.assertIn("NOT_READY", self.codes(country(forbidden=words)), words)

    def test_clue_with_no_proof(self):
        for bad in (dict(source="http://example.test"), dict(source=None), dict(quote="too short"), dict(quote=None)):
            self.assertIn("CLUE_UNPROVED", self.codes(country(clues=[clue("نص", **bad), *CLUES[1:]])), bad)

    def test_how_a_clue_is_written(self):
        for text in ("م" * 91, "عمرها ٢٠٠ سنة", "أنا جالس قدامها", "واقفة عندها الحين", "تعالي شوفي"):
            self.assertIn("CLUE_WORDING", self.codes(country(clues=[clue(text), *CLUES[1:]])), text)
        for text in ("م" * 90, "عمرها 200 سنة", "مجالس قديمة", "نتمشى عندها"):
            self.assertNotIn("CLUE_WORDING", self.codes(country(clues=[clue(text), *CLUES[1:]])), text)

    def test_what_must_be_forbidden(self):
        petra, jordan, pink = READY["forbidden"]
        # The country, which is the first thing anybody would say.
        self.assertIn("SAYABLE", self.codes(country(forbidden=[petra, pink, {"label": "خزنة", "forms": ["Treasury"]}])))
        # The sight in a country's photo gives the country away.
        self.assertIn("SAYABLE", self.codes(country(photo={**READY["photo"], "nameAr": "وادي رم"})))
        # A word that gives a landmark away alone.
        self.assertIn("SAYABLE", self.codes(place(**{**READY, "telling": ["بترا", "الخزنة"]})))
        self.assertIn("SAYABLE", self.codes(place(**READY, city={"label": "وادي موسى", "forms": ["Wadi Musa"]})))
        no_english = [petra, {"label": "الأردن", "forms": ["أردني"]}, {"label": "صخر وردي", "forms": ["وردي"]}]
        self.assertIn("ENGLISH_SPELLING_MISSING", self.codes(country(forbidden=no_english)))
        # The game knows the English of «الأردن» by itself.
        self.assertNotIn("ENGLISH_SPELLING_MISSING", self.codes(country(forbidden=[*no_english[:2], pink])))

    def test_photo_that_cannot_be_looked_for(self):
        for field in ("nameAr", "nameEn", "article", "mustShow"):
            self.assertIn("PHOTO_INCOMPLETE", self.codes(country(photo={**READY["photo"], field: " "})), field)
        self.assertIn("PHOTO_INCOMPLETE", self.codes(country(photo=None)))
        # The picture search reads a Wikipedia page and no other.
        elsewhere = {**READY["photo"], "article": "https://example.test/petra"}
        self.assertIn("PHOTO_INCOMPLETE", self.codes(country(photo=elsewhere)))
        # A landmark is searched by its own name when it names no photo.
        self.assertEqual(self.codes(place(**{**READY, "photo": None})), set())
        # One sentence, as the search passes it on.
        self.assertIn("PHOTO_INCOMPLETE", self.codes(country(photo={**READY["photo"], "mustNotShow": ["a sign"]})))

    def test_what_is_asked(self):
        self.assertIn("ANSWER_INVALID", self.codes(place(answer="city")))
        # Ready or not, whole or by a landmark.
        self.assertIn("NOT_ASKED", self.codes(country(countryIso3="PSE")))
        self.assertIn("NOT_ASKED", self.codes(place(countryIso3="PSE")))
        # Very famous countries are asked by a landmark in them (owner, 2026-12-24).
        self.assertIn("LANDMARK_ONLY", self.codes(country(countryIso3="EGY")))
        self.assertNotIn("LANDMARK_ONLY", self.codes(place(**GIZA)))
        self.assertIn("ANSWER_INVALID", self.codes(country(nameAr="المملكة الأردنية")))
        self.assertIn("OUTSIDE_SCOPE", self.codes(country(countryIso3="FRA")))

    def test_a_country_asked_twice(self):
        self.assertIn("COUNTRY_ASKED_TWICE", self.codes(country(), place(**READY)))
        self.assertIn("COUNTRY_ASKED_TWICE", self.codes(country(), country(key="again", nameAr="أردن", countryAr="أردن")))
        # Two landmarks of one country are two different spots.
        self.assertNotIn("COUNTRY_ASKED_TWICE", self.codes(place(), place(key="wadi", nameAr="وادي", nameEn="Wadi")))

    def test_one_clue_in_two_places(self):
        other = dict(GIZA, answer="landmark", telling=["الجيزة"], photo=READY["photo"],
                     forbidden=[{"label": "الجيزة", "forms": ["Giza"]}, {"label": "مصر", "forms": ["Egypt"]},
                                {"label": "هرم", "forms": ["أهرامات", "pyramid"]}])
        fresh = [clue(f"رسالة {n} من هنا") for n in ("أولى", "ثانية", "ثالثة")]
        self.assertEqual(self.codes(country(), place(**{**other, "clues": fresh})), set())
        self.assertIn("DUPLICATE_CLUE", self.codes(country(), place(**{**other, "clues": [CLUES[0], *fresh[1:]]})))


class ReadingTests(unittest.TestCase):
    def test_every_scope_has_countries_and_a_ring(self):
        rules = checker.read_scope_rules()
        self.assertEqual(len(rules), 8)
        self.assertIn("PSE", rules["arab-countries"].countries)
        self.assertEqual(rules["arab-countries"].not_asked, {"PSE", "IRN", "TWN"})
        self.assertEqual(rules["western-europe"].same_pin_km, 150)

    def test_a_country_no_phone_can_pin(self):
        africa = checker.read_scope_rules()["africa"]
        codes = lambda code: {p.code for p in checker.check_places([country(countryIso3=code)], africa, OUTLINES)}  # noqa: E731
        self.assertIn("OUTSIDE_MAP", codes("CPV"))  # its islands lie west of the frame
        self.assertNotIn("OUTSIDE_MAP", codes("KEN"))

    def test_the_words_the_game_adds_by_itself(self):
        families, countries = checker.read_known_words()
        self.assertIn("أبراج", next(row for row in families if "برج" in row))
        self.assertIn("Jordanian", countries["JOR"])
        self.assertGreater(len(families), 15)
        self.assertGreater(len(countries), 25)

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
