#!/usr/bin/env python3
"""Old Ultimate Team cards of famous players: the verified rows, and the
families that ask about them.

`content-sources/video-games/fifa/old-cards.json` lists the players. For each
one this reads two sources, keeps the editions where both agree, shares the
cards between the three families, and writes the families into the FIFA
catalog (`KNOWLEDGE.md`):

    python3 ai/scripts/build_fifa_old_cards.py --fetch   # read the pages (text only)
    python3 ai/scripts/build_fifa_old_cards.py           # write rows and families
    python3 ai/scripts/build_fifa_old_cards.py --catalog # write the families only, no cached pages needed
    python3 ai/scripts/build_fifa_old_cards.py --check   # fail if the catalog is out of date

It writes the event-card families (`fifa_event_cards.py`) with them.

To grow it: add a player to `players` (EA id, FUT.GG slug, names), then run the
first two. A card keeps the family it was given, so adding players changes no
question already written.

It reads pages and rosters only. No picture is downloaded here: a row holds
the address of each layer, and `npm run build:fifa-old-cards` draws the card.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import re
import sys
import time
import unicodedata
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any, Iterable

import fifa_event_cards as event_cards
from family_catalog import families, put_family

ROOT = Path(__file__).resolve().parents[2]
SOURCE = "content-sources/video-games/fifa/old-cards.json"
DATA = ROOT / SOURCE
LAUNCH = ROOT / "content-sources/video-games/fifa/launch-ratings.json"
KNOWLEDGE = ROOT / "ai/.opencode/skills/worlds/video-games/scopes/fifa/KNOWLEDGE.md"
CACHE = ROOT / "ai/workbench/artifacts/fifa-old-cards"

ROSTERS = (
    "https://raw.githubusercontent.com/eddwebster/football_analytics/"
    "983556d974db43c96c4580a4e059ff577eb23987/data/fifa/raw/male_players_{}.csv"
)
#: Editions whose launch roster the second source has. FIFA 10 to 14 and
#: FIFA 23 onwards are on FUT.GG alone, so no row is made of them.
EDITIONS = range(15, 23)
#: Their card art has «FUT 18» and «FUT 19» printed on it, so the card answers
#: «من أي جزء؟» by itself. Only the rating is asked of them.
NAMED_ON_CARD = (18, 19)
#: القنبلة is answered in seconds: only looks nobody mixes up. FIFA 20 and
#: FIFA 21 are nearly the same card.
QUICK_EDITIONS = (15, 16, 17, 22)

RATING, EDITION, QUICK = "card-rating", "card-edition", "card-edition-quick"
#: How many cards of one player each family takes, in the order they choose.
SHARE = ((QUICK, 1), (EDITION, 2), (RATING, 3))
SLIDER = {"min": 50, "max": 95, "step": 1, "unit": "تقييم"}

#: How a number is said, beside how it is written.
SAID = {
    15: ("خمسطعش", "خمسة عشر"),
    16: ("ستطعش", "ستة عشر"),
    17: ("سبعطعش", "سبعة عشر"),
    22: ("اثنين وعشرين", "ثنين وعشرين"),
}

#: The same club under two names. Anything else that differs is another shirt.
CLUBS = {
    "real madrid club de futbol": "real madrid", "real madrid cf": "real madrid",
    "fc bayern munchen": "bayern", "fc bayern munich": "bayern",
    "club atletico de madrid": "atletico", "atletico de madrid": "atletico", "atletico madrid": "atletico",
    "as monaco football club sa": "as monaco", "ac milan": "milan", "d.c. united": "dc united",
    # Juventus was not licensed in FIFA 20 to 22: its card says Piemonte Calcio.
    "club 114153": "juventus", "piemonte calcio": "juventus",
}

INKS = ("rating", "position", "stats", "name")

Row = dict[str, Any]


def edition_name(year: int) -> str:
    return f"FIFA {year}"


def same_club(one: str, other: str) -> bool:
    def fold(name: str) -> str:
        plain = "".join(c for c in unicodedata.normalize("NFD", name) if not unicodedata.combining(c))
        return CLUBS.get(plain.lower().strip(), plain.lower().strip())

    return fold(one) == fold(other)


# --- FUT.GG -----------------------------------------------------------------


def objects(text: str, opening: str) -> Iterable[str]:
    """Each whole `{…}` that starts with `opening`, quotes respected."""
    for found in re.finditer(opening, text):
        depth, quoted, escaped = 0, False, False
        for at in range(found.start(), min(len(text), found.start() + 12000)):
            char = text[at]
            if escaped:
                escaped = False
            elif quoted:
                escaped, quoted = char == "\\", char != '"'
            elif char == '"':
                quoted = True
            elif char in "{[":
                depth += 1
            elif char in "}]":
                depth -= 1
                if depth == 0:
                    yield text[found.start() : at + 1]
                    break


def field(source: str, key: str) -> Any:
    found = re.search(r"(?<![A-Za-z])" + key + r':("(?:\\.|[^"\\])*"|[^,}\]]+)', source)
    if not found or found[1] in ("null", "void 0"):
        return None
    try:
        return json.loads(found[1])
    except ValueError:
        return found[1]


def colour(value: Any) -> str:
    return f"#{str(value).lower()}" if re.fullmatch(r"[0-9a-fA-F]{6}", str(value or "")) else "#46390c"


def base_cards(page: str) -> list[Row]:
    """The ordinary cards (Rare or Common) of every edition on a player page."""
    start = page.find("historicalCards:")
    if start < 0:
        raise ValueError("the page has no «FIFA History»")
    cards: list[Row] = []
    for raw in objects(page[start:], r'\{game:"\d+",eaId:'):
        stats = re.search(r"(?<!gk)faceStats:(?:\$R\[\d+\]=)?\[([\d,]+)\]", raw)
        cards.append({
            "game": int(field(raw, "game")), "version": str(field(raw, "resourceId")),
            "rating": field(raw, "overall"), "rarity": field(raw, "rarityName"),
            "position": field(raw, "position"), "cardName": field(raw, "cardName"),
            "club": field(raw, "clubName"),
            "stats": [int(n) for n in stats[1].split(",")] if stats else [],
            # From FIFA 19 on FUT.GG writes the whole card in one ink.
            "colours": {key: colour(field(raw, "textColorFill")) for key in INKS}
            if int(field(raw, "game")) >= 19 else {
                "rating": colour(field(raw, "overallColor")), "position": colour(field(raw, "positionColor")),
                "stats": colour(field(raw, "statColor")), "name": colour(field(raw, "nameColor")),
            },
            "layers": {
                "frame": field(raw, "rarityBgUrl"), "face": field(raw, "portraitUrl"),
                "nation": field(raw, "nationImageUrl"), "club": field(raw, "clubImageUrl"),
            },
        })
    for raw in objects(page[:start], r"\{[^{}]{0,1500}?eaId:\d+,overall:\d+,commonName"):
        game = re.search(r'basePlayerSlug:"[^"]*",game:"(\d+)"', raw)
        club = re.search(r'uniqueClub:(?:\$R\[\d+\]=)?\{.*?name:"([^"]*)"', raw)
        ink = colour(field(raw, "textColor"))
        cards.append({
            "game": int(game[1]) if game else 0, "version": str(field(raw, "eaId")),
            "rating": field(raw, "overall"), "rarity": field(raw, "rarityName"),
            "position": field(raw, "position"), "cardName": field(raw, "cardName"),
            "club": club[1] if club else None,
            "stats": [
                int(field(raw, key) or 0)
                for key in ("facePace", "faceShooting", "facePassing", "faceDribbling", "faceDefending", "facePhysicality")
            ],
            "colours": {key: ink for key in INKS},
            "layers": {
                "frame": field(raw, "rarityImageUrl"), "face": field(raw, "imageUrl(?=:\"[^\"]*players)"),
                "nation": field(raw, "nationImageUrl"), "club": field(raw, "clubImageUrl"),
            },
        })
    return [card for card in cards if str(card["rarity"]).lower() in ("rare", "common")]


# --- the check --------------------------------------------------------------


def verify(player: Row, year: int, cards: list[Row], roster: Row | None) -> Row:
    """The row of one card, or `{"reason": …}` when it may not be used."""
    if not roster:
        return {}
    launch = int(roster["overall"])
    own = [card for card in cards if card["game"] == year]
    values = {"sofifaLaunch": launch, "futggBase": sorted({card["rating"] for card in own})}
    if not own:
        return {"reason": "FUT.GG lists no base card.", "values": values}
    if min(card["rating"] for card in own) != launch:
        return {"reason": "The two sources disagree on the launch rating.", "values": values}
    # EA gives a re-issued card another version number: its shirt or its
    # numbers may be a later update's, so only the first issue is drawn.
    first = [card for card in own if card["rating"] == launch and card["version"] == str(player["id"])]
    if len(first) != 1:
        return {"reason": "FUT.GG shows a re-issued card, not the launch one.", "values": values}
    card = first[0]
    if not same_club(str(card["club"]), roster["club_name"]):
        return {
            "reason": f"The card's club is {card['club']}, the launch roster's {roster['club_name']}.",
            "values": values,
        }
    missing = [name for name, url in card["layers"].items() if not str(url or "").startswith("https://")]
    if missing or len(card["stats"]) != 6 or not all(card["stats"]):
        return {"reason": f"The card is incomplete: {', '.join(missing) or 'its six numbers'}.", "values": values}
    return {
        "key": f"{player['key']}-fifa-{year}",
        "player": player["key"],
        "edition": edition_name(year),
        "rating": launch,
        "position": card["position"],
        "cardName": card["cardName"],
        "club": roster["club_name"],
        "stats": card["stats"],
        "colours": card["colours"],
        "layers": card["layers"],
        "sources": [
            {
                "source": "FUT.GG, player page «FIFA History», lowest base card",
                "url": f"https://www.fut.gg/players/{player['id']}-{player['slug']}/",
                "quote": f"{player['name']} in FIFA {year} … {launch} | {card['position']} | {card['cardName']} … {card['rarity']}",
            },
            {
                "source": f"SoFIFA, launch roster of FIFA {year} (update 0002), read through the public export",
                "url": roster["player_url"],
                "quote": f"long_name: {roster['long_name']} | club_name: {roster['club_name']} | overall: {launch}",
            },
        ],
    }


def may_ask(family: str, year: int) -> bool:
    if family == QUICK:
        return year in QUICK_EDITIONS
    return family != EDITION or year not in NAMED_ON_CARD


def share_cards(rows: list[Row], before: dict[str, str | None], spent: set[str]) -> None:
    """Gives each card one family at most, so no card is asked twice.

    Each player gives a few to every family, and the editions least used so far
    go first. `spent` are the cards «قبل لا يصير نجم» already asks about.
    """
    for row in rows:
        family = before.get(row["key"])
        row["family"] = family if family and may_ask(family, int(row["edition"][5:])) else None
    used = {family: Counter(r["edition"] for r in rows if r["family"] == family) for family, _ in SHARE}
    for player in dict.fromkeys(row["player"] for row in rows):
        own = [row for row in rows if row["player"] == player]
        for family, wanted in SHARE:
            if family == EDITION and len(own) < 4:
                continue  # its four options are this player's own editions
            while sum(row["family"] == family for row in own) < wanted:
                free = [
                    row for row in own
                    if not row["family"] and row["key"] not in spent
                    and may_ask(family, int(row["edition"][5:]))
                ]
                if not free:
                    break
                chosen = min(free, key=lambda row: (used[family][row["edition"]], row["key"]))
                chosen["family"] = family
                used[family][chosen["edition"]] += 1


# --- the questions ----------------------------------------------------------


def wrong_editions(row: Row, own: list[Row]) -> list[Row]:
    """The three editions easiest to mix it up with: same shirt, then nearest."""
    year = int(row["edition"][5:])
    return sorted(
        (other for other in own if other is not row),
        key=lambda other: (
            # Never the answer, and a player who knows its card rules it out.
            int(other["edition"][5:]) in NAMED_ON_CARD,
            not same_club(other["club"], row["club"]),
            abs(int(other["edition"][5:]) - year),
            abs(other["rating"] - row["rating"]),
            other["edition"],
        ),
    )[:3]


def why_tempting(other: Row, row: Row) -> str:
    shirt = "بنفس النادي" if same_club(other["club"], row["club"]) else "بنادي ثاني"
    return f"بطاقته في {other['edition']} كانت {shirt} وتقييمها {other['rating']}"


def picture_of(row: Row, kind: str) -> Row:
    """The stored picture, once there is one, and the whole card for after the answer."""
    stored = row.get("pictures") or {}
    if not stored.get(kind):
        return {}

    def pinned(url: str) -> Row:
        return {"url": url, "pageUrl": row["sources"][0]["url"], "licence": "unknown (EA game art, via FUT.GG)"}

    whole = {"wholePicture": pinned(stored["full"])} if kind != "full" and stored.get("full") else {}
    return {"picture": pinned(stored[kind]), **whole}


def bank_entry(row: Row, player: Row, own: list[Row]) -> Row:
    edition, year = row["edition"], int(row["edition"][5:])
    entry: Row = {
        "key": row["key"],
        "difficulty": player["difficulty"],
        "brief": f"{player['name']}'s ordinary launch card in {edition}, rated {row['rating']} (two sources, {SOURCE}).",
        "subject": [player["nameAr"], player["name"]],
        "readings": row["sources"],
        "tags": [f"old-card-{player['key']}"],
    }
    if row["family"] == RATING:
        return {
            **entry,
            "prompt": f"كم كان تقييم {player['nameAr']} في {edition}؟",
            "correctValue": row["rating"], "slider": SLIDER, **picture_of(row, "ratingErased"),
        }
    entry["prompt"] = "هذي البطاقة من أي جزء؟"
    if row["family"] == EDITION:
        others = wrong_editions(row, own)
        return {
            **entry,
            "options": [edition, *(other["edition"] for other in others)],
            "reasons": [why_tempting(other, row) for other in others],
            **picture_of(row, "full"),
        }
    said = [f"{word}{number}" for number in SAID[year] for word in ("فيفا ", "")]
    return {
        **entry,
        # Two cards of one edition in one bomb would have the same answer.
        "tags": [*entry["tags"], f"old-card-fifa-{year}"],
        "accepted": [edition, f"فيفا {year}", str(year), f"فيفا 20{year}", *said],
        **picture_of(row, "full"),
    }


ABOUT = {
    RATING: {
        "name": "كم كان تقييمه؟", "challenge": "closest", "mode": "closest",
        "description": "بطاقة لاعب مشهور من جزء قديم والتقييم مشال منها؛ «كم كان تقييم رونالدو في FIFA 22؟». مؤشر واحد لكل الأسئلة (50 إلى 95).",
        "playerSolve": "تتذكر البطاقة، أو تقدّر من باقي أرقامها ومستواه ذيك السنة",
    },
    EDITION: {
        "name": "البطاقة من أي جزء؟", "challenge": "read-your-opponent", "mode": "multiple_choice",
        "description": "البطاقة كاملة والسؤال «هذي البطاقة من أي جزء؟». الخيارات أجزاء ثانية لنفس اللاعب، والأقرب أول.",
        "playerSolve": "شكل البطاقة والنادي والتقييم مع بعض يحددون الجزء",
    },
    QUICK: {
        "name": "أي جزء هالبطاقة؟", "challenge": "bomb", "mode": "match",
        "description": "البطاقة كاملة والسؤال «هذي البطاقة من أي جزء؟»، والجواب رقم الجزء. الأجزاء اللي شكلها ما يتلخبط فقط: 15 و16 و17 و22.",
        "playerSolve": "تعرف تصميم الجزء من نظرة",
    },
}


def catalog_family(key: str, data: Row, challenges: list[str]) -> Row:
    about, rows = ABOUT[key], data["rows"]
    players = {player["key"]: player for player in data["players"]}
    bank = [
        bank_entry(row, players[row["player"]], [r for r in rows if r["player"] == row["player"]])
        for row in rows if row["family"] == key
    ]
    return {
        "familyKey": key,
        "name": about["name"],
        "description": f"{about['description']} السؤال وجوابه وصورته من bank بالحرف ({SOURCE}). بدون أسعار.",
        "playerSolve": about["playerSolve"],
        "modality": "image",
        "mechanicFit": {c: "EXCELLENT" if c == about["challenge"] else "DO_NOT_FORCE" for c in challenges},
        "answerModes": [about["mode"]],
        **({"closestSliderMode": "numeric-range"} if key == RATING else {}),
        "status": "active",
        "evidenceType": "image", "imageAcquisition": "retrieve",
        "capacity": len(bank),
        "bank": bank,
    }


# --- files ------------------------------------------------------------------


def fetch(players: list[Row]) -> None:
    (CACHE / "pages").mkdir(parents=True, exist_ok=True)

    def read(url: str) -> str:
        request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; content-research)"})
        with urllib.request.urlopen(request, timeout=60) as reply:  # noqa: S310 (https constants)
            return reply.read().decode("utf-8")

    for player in players:
        page = CACHE / "pages" / f"{player['id']}.html"
        if not page.exists():
            page.write_text(read(f"https://www.fut.gg/players/{player['id']}-{player['slug']}/"), encoding="utf-8")
            time.sleep(1)
    wanted = {str(player["id"]) for player in players}
    for year in EDITIONS:
        kept = CACHE / f"roster_{year}.json"
        asked = CACHE / f"roster_{year}.asked.json"
        if kept.exists() and asked.exists() and wanted <= set(json.loads(asked.read_text(encoding="utf-8"))):
            continue
        rows = [row for row in csv.DictReader(io.StringIO(read(ROSTERS.format(year)))) if row["sofifa_id"] in wanted]
        keep = ("sofifa_id", "player_url", "short_name", "long_name", "overall", "club_name", "player_positions")
        kept.write_text(json.dumps([{k: row[k] for k in keep} for row in rows], ensure_ascii=False), encoding="utf-8")
        asked.write_text(json.dumps(sorted(wanted)), encoding="utf-8")


def build_rows(data: Row) -> Row:
    """The data file again, its rows read from the cached pages."""
    rosters = {
        year: {row["sofifa_id"]: row for row in json.loads((CACHE / f"roster_{year}.json").read_text(encoding="utf-8"))}
        for year in EDITIONS
    }
    before = {row["key"]: row for row in data.get("rows", [])}
    rows, withheld = [], []
    for player in data["players"]:
        cards = base_cards((CACHE / "pages" / f"{player['id']}.html").read_text(encoding="utf-8"))
        for year in EDITIONS:
            row = verify(player, year, cards, rosters[year].get(str(player["id"])))
            if "reason" in row:
                withheld.append({"player": player["key"], "edition": edition_name(year), **row})
            elif row:
                row["pictures"] = before.get(row["key"], {}).get("pictures")
                rows.append(row)
    share_cards(rows, {key: row.get("family") for key, row in before.items()}, launch_cards())
    return {**data, "rows": rows, "withheld": withheld}


def launch_cards() -> set[str]:
    """The cards «قبل لا يصير نجم» asks about, as this file spells their keys."""
    return {row["key"] for row in json.loads(LAUNCH.read_text(encoding="utf-8"))["rows"] if row["bank"]}


def with_families(knowledge: str, data: Row) -> str:
    challenges = list(families(knowledge)[0]["mechanicFit"])
    for key in (RATING, EDITION, QUICK):
        knowledge = put_family(knowledge, catalog_family(key, data, challenges))
    events = event_cards.load()
    players = {player["key"]: player for player in [*data["players"], *events["players"]]}
    for key in event_cards.FAMILIES:
        knowledge = put_family(knowledge, event_cards.catalog_family(key, events, players, challenges, picture_of))
    return knowledge


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--fetch", action="store_true", help="read the players' pages and rosters into the workbench")
    parser.add_argument("--check", action="store_true", help="write nothing; fail if the catalog is out of date")
    parser.add_argument("--catalog", action="store_true", help="write the families from the data files as they are")
    args = parser.parse_args()
    data = json.loads(DATA.read_text(encoding="utf-8"))
    if args.fetch:
        fetch(data["players"])
        return 0
    before = KNOWLEDGE.read_text(encoding="utf-8")
    if args.check:
        return int(with_families(before, data) != before)
    if args.catalog:
        KNOWLEDGE.write_text(with_families(before, data), encoding="utf-8")
        return 0
    data = build_rows(data)
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    KNOWLEDGE.write_text(with_families(before, data), encoding="utf-8")
    print(dict(Counter(row["family"] or "spare" for row in data["rows"])), f"withheld: {len(data['withheld'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
