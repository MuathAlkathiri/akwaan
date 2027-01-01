#!/usr/bin/env python3
"""python3 ai/scripts/test_build_fifa_old_cards.py"""

from __future__ import annotations

import copy
import json
import sys
import unittest
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import build_fifa_old_cards as builder  # noqa: E402

PLAYER = {"key": "some-star", "name": "Some Star", "nameAr": "نجم", "id": 7, "slug": "some-star", "difficulty": "easy"}
URL = "https://game-assets.fut.gg/"


def old_card(game: int, rating: int, version: int = 7, rarity: str = "Rare", club: str = "Real Madrid") -> str:
    return (
        f'{{game:"{game}",eaId:99,resourceId:{version},cardName:"STAR",overall:{rating},position:"ST",'
        f"faceStats:$R[5]=[90,91,82,83,34,75],gkFaceStats:$R[6]=[0,0,0,0,0,0],"
        f'portraitUrl:"{URL}f.png",rarityName:"{rarity}",rarityBgUrl:"{URL}b.png",textColorFill:"46390c",'
        f'overallColor:"111111",positionColor:"111111",statColor:"222222",nameColor:"333333",'
        f'clubName:"{club}",clubImageUrl:"{URL}c.png",nationImageUrl:"{URL}n.png"}}'
    )


def page(*cards: str) -> str:
    return f"before historicalCards:$R[1]=[{','.join(cards)}]"


def roster(rating: int, club: str = "Real Madrid CF") -> dict[str, str]:
    return {
        "overall": str(rating), "club_name": club, "long_name": "Some Star",
        "player_url": "https://sofifa.com/player/7/star/190002",
    }


def check(cards: str, year: int, launch: dict[str, str] | None) -> dict:
    return builder.verify(PLAYER, year, builder.base_cards(cards), launch)


class TheCheck(unittest.TestCase):
    def test_keeps_a_card_both_sources_agree_on(self) -> None:
        # FUT.GG spells the rarity in capitals in FIFA 19.
        row = check(page(old_card(19, 90, rarity="RARE")), 19, roster(90))
        self.assertEqual((row["key"], row["rating"], row["stats"][0]), ("some-star-fifa-19", 90, 90))
        self.assertEqual(set(row["colours"].values()), {"#46390c"})
        self.assertEqual(len(row["sources"]), 2)

    def test_withholds_what_they_do_not_agree_on(self) -> None:
        for said, cards, launch in (
            ("disagree", old_card(18, 89), roster(90)),
            # A winter upgrade is a second, higher card: the lowest is read.
            ("disagree", f"{old_card(18, 88)},{old_card(18, 90, 8)}", roster(90)),
            ("re-issued", old_card(18, 90, version=201347393), roster(90)),
            ("club", old_card(18, 90, club="Leicester City"), roster(90)),
            ("no base card", old_card(18, 90, rarity="Team of the Year"), roster(90)),
        ):
            with self.subTest(said):
                self.assertIn(said, check(page(cards), 18, launch)["reason"])

    def test_makes_nothing_of_one_source(self) -> None:
        self.assertEqual(check(page(old_card(18, 90)), 18, None), {})

    def test_a_page_that_changed_its_shape_is_an_error(self) -> None:
        with self.assertRaises(ValueError):
            builder.base_cards("<html></html>")


class TheFile(unittest.TestCase):
    def setUp(self) -> None:
        self.data = json.loads(builder.DATA.read_text(encoding="utf-8"))

    def test_the_catalog_is_up_to_date(self) -> None:
        knowledge = builder.KNOWLEDGE.read_text(encoding="utf-8")
        self.assertEqual(builder.with_families(knowledge, self.data), knowledge)

    def test_adding_a_player_moves_no_card(self) -> None:
        before = {row["key"]: row["family"] for row in self.data["rows"]}
        rows = copy.deepcopy(self.data["rows"])
        new = [{**copy.deepcopy(row), "key": row["key"].replace("lionel-messi", "new-star"), "player": "new-star"}
               for row in rows if row["player"] == "lionel-messi"]
        builder.share_cards(rows + new, before, builder.launch_cards())
        self.assertEqual({row["key"]: row["family"] for row in rows}, before)
        self.assertEqual(Counter(row["family"] for row in new if row["family"]), dict(builder.SHARE))

    def test_a_stored_picture_reaches_the_question_that_shows_it(self) -> None:
        stored = {"full": "https://media.example.test/1.png", "ratingErased": "https://media.example.test/2.png"}
        for row in self.data["rows"]:
            row["pictures"] = stored
        for key, kind in ((builder.RATING, "ratingErased"), (builder.EDITION, "full"), (builder.QUICK, "full")):
            for entry in builder.catalog_family(key, self.data, ["closest"])["bank"]:
                self.assertEqual(entry["picture"]["url"], stored[kind])


class TheEventCards(unittest.TestCase):
    def setUp(self) -> None:
        self.events = builder.event_cards.load()
        known = json.loads(builder.DATA.read_text(encoding="utf-8"))["players"]
        self.players = {p["key"]: p for p in [*known, *self.events["players"]]}
        self.assertEqual(len(self.players), len(known) + len(self.events["players"]))

    def test_a_player_has_two_cards_at_most(self) -> None:
        cards = [row["player"] for row in self.events["rows"]]
        self.assertLessEqual(set(cards), set(self.players))
        self.assertLessEqual(max(map(cards.count, cards)), 2)

    def test_every_card_has_one_known_question(self) -> None:
        families = [row["family"] for row in self.events["rows"]]
        self.assertLessEqual(set(families), set(builder.event_cards.PICTURE))
        self.assertEqual(len({row["key"] for row in self.events["rows"]}), len(families))

    def test_a_stored_picture_reaches_the_question_that_shows_it(self) -> None:
        for row in self.events["rows"]:
            row["pictures"] = {kind: f"https://media.example.test/{kind}/{row['key']}.webp"
                               for kind in ("full", "ratingErased", "playerErased")}
        for key in builder.event_cards.FAMILIES:
            family = builder.event_cards.catalog_family(key, self.events, self.players, ["bomb"], builder.picture_of)
            for entry in family["bank"]:
                shown = builder.event_cards.PICTURE[key]
                self.assertIn(f"/{shown}/{entry['key']}", entry["picture"]["url"])
                # What is missing comes back after the answer, and only then.
                whole = entry.get("wholePicture", {}).get("url", "")
                self.assertEqual(f"/full/{entry['key']}" in whole, shown != "full")

    def test_the_game_knows_every_way_an_event_is_said(self) -> None:
        names = (builder.ROOT / "backend/src/common/utils/spoken-rivals.util.ts").read_text(encoding="utf-8")
        for said in builder.event_cards.ACCEPTED.values():
            for name in said:
                self.assertIn(f"'{name}'", names)


if __name__ == "__main__":
    unittest.main()
