#!/usr/bin/env python3
"""The FIFA event cards (TOTY, TOTS, FUT Birthday …), beside the ordinary ones.

`content-sources/video-games/fifa/event-cards.json` gives every card its one
question. `build_fifa_old_cards.py` writes both files' families into the
catalog, so run that one; nothing is read from the web here.

A row whose family starts with `deck-` is asked in «قنبلة أكوان» only, from
`bomb-deck.data.json`, and never enters the catalog.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

SOURCE = "content-sources/video-games/fifa/event-cards.json"
DATA = Path(__file__).resolve().parents[2] / SOURCE

PLAYER, NAME_QUICK, NAME, RATING = (
    "event-card-player", "event-card-name-quick", "event-card-name", "event-card-rating",
)
FAMILIES = (PLAYER, NAME_QUICK, NAME, RATING)
#: Most of these cards are above 85, so the line is short (owner, 2027-01-01).
SLIDER = {"min": 75, "max": 99, "step": 1, "unit": "تقييم"}
#: What is taken off the card each question shows. The whole card follows the answer.
PICTURE = {
    PLAYER: "playerErased", NAME_QUICK: "full", NAME: "full", RATING: "ratingErased",
    "deck-player": "playerErased", "deck-event": "full", "deck-rating": "ratingErased",
}

#: The only events asked where the name itself must be said, and how it is said.
#: `FIFA_EVENT_NAMES` (spoken-rivals.util.ts) repeats them: TOTS must not pass for TOTY.
ACCEPTED = {
    "TOTY": ["TOTY", "Team of the Year", "توتي", "تي او تي واي", "تيم اوف ذا يير", "فريق السنة", "فريق العام", "تشكيلة السنة"],
    "TOTS": ["TOTS", "Team of the Season", "توتس", "تي او تي اس", "تيم اوف ذا سيزن", "فريق الموسم", "تشكيلة الموسم"],
    "Team of the Week": [
        "Team of the Week", "TOTW", "تي او تي دبليو", "تيم اوف ذا ويك", "فريق الأسبوع", "تشكيلة الأسبوع",
        "In Form", "ان فورم", "انفورم",
    ],
    "FUT Birthday": [
        "FUT Birthday", "Birthday", "فوت بيرثداي", "فوت بيرث داي", "بيرثداي", "بيرث داي", "عيد ميلاد فوت", "عيد ميلاد",
    ],
}

#: The main colours of an event's cards in these editions, as drawn.
COLOURS = {
    "TOTY": {"blue"}, "TOTS": {"blue"}, "TOTGS": {"blue"}, "Record Breaker": {"blue", "red"},
    "Team of the Week": {"black"}, "Ultimate Scream": {"black", "orange"}, "Man of the Match": {"orange"},
    "Headliners": {"orange"}, "Heroes": {"purple"}, "End Of An Era": {"purple", "blue"},
    "Winter Wildcards": {"green"}, "Shapeshifters": {"green"}, "FUTTIES": {"pink"},
    "FUTMAS": {"red"}, "FUT Centurions": {"brown"}, "Out of Position": {"pink", "blue"},
}
#: The ones whose look changed most from one edition to the next.
COLOURS_OF = {
    ("FUT Birthday", "FIFA 19"): {"pink", "green"}, ("FUT Birthday", "FIFA 20"): {"green", "red"},
    ("FUT Birthday", "FIFA 21"): {"purple"}, ("FUT Birthday", "FIFA 22"): {"purple"},
    ("FUT Birthday", "FIFA 23"): {"pink", "blue"}, ("Flashback", "FIFA 20"): {"green"},
    ("Flashback", "FIFA 21"): {"grey"}, ("Flashback", "FIFA 22"): {"green", "black"},
    ("Flashback", "FIFA 23"): {"purple", "blue"}, ("Ones to Watch", "FIFA 17"): {"black"},
    ("Ones to Watch", "FIFA 18"): {"black"}, ("Ones to Watch", "FIFA 19"): {"blue"},
    ("Record Breaker", "FIFA 20"): {"red", "green"}, ("Future Stars", "FIFA 19"): {"purple", "green"},
    ("Future Stars", "FIFA 20"): {"purple", "pink"}, ("Future Stars", "FIFA 21"): {"black"},
    ("Rulebreakers", "FIFA 21"): {"black", "green"}, ("Rulebreakers", "FIFA 22"): {"purple", "green"},
}
ABOUT = {
    PLAYER: {
        "name": "مين صاحب بطاقة الحدث؟", "challenge": "bomb", "mode": "match", "prompt": "مين اللاعب؟",
        "description": "بطاقة حدث بدون صورة اللاعب واسمه ومكانهم فاضي، والسؤال «مين اللاعب؟». بس البطاقات اللي علمها وناديها ومركزها يدلون على لاعب واحد معروف.",
        "playerSolve": "العلم والنادي والمركز والحدث مع بعض يدلون على لاعب واحد",
    },
    NAME_QUICK: {
        "name": "أي حدث هالبطاقة؟", "challenge": "bomb", "mode": "match", "prompt": "وش اسم الحدث؟",
        "description": "البطاقة كاملة والسؤال «وش اسم الحدث؟». بس أشهر أربعة أحداث: TOTY وTOTS وTeam of the Week وFUT Birthday.",
        "playerSolve": "تعرف شكل الحدث من نظرة",
    },
    NAME: {
        "name": "وش اسم الحدث؟", "challenge": "read-your-opponent", "mode": "multiple_choice", "prompt": "وش اسم الحدث؟",
        "description": "البطاقة كاملة والسؤال «وش اسم الحدث؟»، والخيارات أربعة أحداث من نفس الجزء.",
        "playerSolve": "ألوان البطاقة ورسمتها والجزء يحددون الحدث",
    },
    RATING: {
        "name": "كم ريت بطاقة الحدث؟", "challenge": "closest", "mode": "closest", "prompt": "كم ريت هالبطاقة؟",
        "description": "بطاقة حدث والتقييم مشال منها، والسؤال «كم ريت هالبطاقة؟». مؤشر واحد لكل الأسئلة (75 إلى 99).",
        "playerSolve": "تقدّر من باقي أرقام البطاقة ونوع الحدث",
    },
}

Row = dict[str, Any]


def load() -> Row:
    return json.loads(DATA.read_text(encoding="utf-8"))


def colours(event: str, edition: str) -> set[str]:
    return COLOURS_OF.get((event, edition)) or COLOURS.get(event, set())


def why_tempting(other: str, row: Row) -> str:
    if colours(other, row["edition"]) & colours(row["event"], row["edition"]):
        return f"ألوان {other} قريبة منها ونزل في {row['edition']} بعد"
    return f"{other} نزل في {row['edition']} بعد"


def bank_entry(row: Row, player: Row, names: dict[str, list[str]], picture: Row) -> Row:
    family, event = row["family"], row["event"]
    entry: Row = {
        "key": row["key"],
        "difficulty": player["difficulty"],
        "brief": f"{player['name']}'s {event} card in {row['edition']}, rated {row['rating']} (one source, {SOURCE}).",
        "subject": [player["nameAr"], player["name"], event],
        "readings": row["sources"],
        # The gold cards' tag: one player's cards never meet in one challenge.
        "tags": [f"old-card-{player['key']}"],
        "prompt": ABOUT[family]["prompt"],
    }
    if family == PLAYER:
        entry["accepted"] = names[player["key"]]
    elif family == RATING:
        entry |= {"correctValue": row["rating"], "slider": SLIDER}
    else:
        # Two cards of one event in one challenge would have one answer.
        entry["tags"].append(f"event-card-{event.lower().replace(' ', '-')}")
        if family == NAME:
            entry |= {"options": row["options"], "reasons": [why_tempting(o, row) for o in row["options"][1:]]}
        else:
            entry["accepted"] = ACCEPTED[event]
    return entry | picture


def catalog_family(key: str, data: Row, players: dict[str, Row], challenges: list[str], picture_of: Any) -> Row:
    about = ABOUT[key]
    rows = [row for row in data["rows"] if row["family"] == key]
    return {
        "familyKey": key,
        "name": about["name"],
        "description": f"{about['description']} السؤال وجوابه وصورته من bank بالحرف ({SOURCE}).",
        "playerSolve": about["playerSolve"],
        "modality": "image",
        "mechanicFit": {c: "EXCELLENT" if c == about["challenge"] else "DO_NOT_FORCE" for c in challenges},
        "answerModes": [about["mode"]],
        **({"closestSliderMode": "numeric-range"} if key == RATING else {}),
        "status": "active",
        "evidenceType": "image", "imageAcquisition": "retrieve",
        "capacity": len(rows),
        "bank": [
            bank_entry(row, players[row["player"]], data["playerNames"], picture_of(row, PICTURE[key])) for row in rows
        ],
    }
