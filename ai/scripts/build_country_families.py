#!/usr/bin/env python3
"""Turns the checked lists of «عالم الدول» into its question families.

    python3 ai/scripts/build_country_families.py          # write the files
    python3 ai/scripts/build_country_families.py --check  # write nothing, exit 1 if one differs

The lists in `content-sources/world/` are the only source: a question, its
options, its number and its accepted names are written as the list has them. To
change one, change the list and run this again. What is said here is only what a
list does not hold: the name and the templates of each family, and which
questions must not meet in one challenge.

It writes, for the five Scopes that have lists, the «Families» section and the
`akwaan-families` block of `KNOWLEDGE.md`, and the flag cards the engine draws.
The families in `KEPT_FAMILIES` are read from the block and put back untouched.

A photo question's `search`, and a colour question's `colourName` and
`expectedHue`, stay in the list: the engine has no use for them yet.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass, field
from itertools import combinations
from pathlib import Path
from typing import Any, Iterable

ROOT = Path(__file__).resolve().parents[2]
LISTS = Path("content-sources/world")
CATALOGS = Path("ai/.opencode/skills/worlds/world/scopes")
ANSWER_NAMES = Path("backend/src/common/utils/country-answer-names.data.ts")
FLAG_CARDS = Path("backend/src/modules/content-engine/domain/country-flag-cards.data.ts")

SCOPES = ("arab-countries", "western-europe", "east-asia", "central-south-asia", "north-america")
#: The World's board, in the order of the catalog's table.
CHALLENGES = {
    "travel-call": "رسالة من المسافر",
    "read-your-opponent": "اقرأ خصمك",
    "closest": "مين أقرب",
    "bomb": "القنبلة",
}
TRAVEL_FAMILY = "traveller-place"
#: Written by hand in the block: the first before the lists' families, the other after them.
VOICE_FAMILY = "accent-mimic"
KEPT_FAMILIES = (TRAVEL_FAMILY, VOICE_FAMILY)
SKIPPED_LEVEL = "hard"
#: Hard flags that are still fair to ask; every other hard one is left out.
FAIR_HARD_FLAGS = {
    "قبرص", "بوتان", "كمبوديا", "كازاخستان", "أوغندا", "المالديف", "سنغافورة", "فيتنام", "كوبا",
    "بنما", "غانا", "الكاميرون", "فنلندا", "أيرلندا", "آيسلندا", "تشيلي", "فنزويلا", "كوريا الشمالية",
}

Row = dict[str, Any]


@dataclass(frozen=True)
class Template:
    name: str
    brief: str
    #: The question when it is the same for every entry of the template.
    prompt: str = ""


@dataclass(frozen=True)
class Family:
    key: str
    name: str
    challenge: str
    answer_mode: str
    #: The file(s) its questions come from, for whoever reads the catalog.
    source: str
    about: str
    solve: str
    modality: str
    templates: dict[str, Template]
    settings: dict[str, Any] = field(default_factory=dict)


TEXT = {"evidenceType": "none"}
PHOTO = {"evidenceType": "image", "imageAcquisition": "retrieve", "photographOnly": True}

FAMILIES = (
    Family(
        "country-capital", "وش العاصمة؟", "read-your-opponent", "multiple_choice", "{scope}/capitals.json",
        "سؤال مباشر عن عاصمة دولة معروفة. الخيارات الغلط مدن أشهر من العاصمة أو عواصم قريبة منها، ولكل واحد سبب يغري. "
        "صياغة السؤال تتنوّع من سكوب لسكوب.",
        "يختار العاصمة بين أربع مدن يعرفها، والخصم يقرأ تردده.",
        "text",
        {
            "capital-of": Template("عاصمة الدولة", "الدولة في السؤال، والجواب عاصمتها."),
            "which-country": Template("عاصمة أي دولة؟", "العاصمة في السؤال، والجواب دولتها."),
            "is-capital": Template("مين العاصمة فيهم؟", "أربع مدن معروفة، ووحدة بس منها عاصمة."),
            "not-capital": Template("مين مو عاصمة؟", "أربع مدن معروفة، ووحدة بس منها مو عاصمة."),
        },
        TEXT,
    ),
    Family(
        "country-borders", "وش حدودها؟", "read-your-opponent", "multiple_choice", "{scope}/borders.json",
        "سؤال مباشر عن مكان الدولة: مين جارتها، وعلى أي بحر، وهل هي جزيرة. بدون صورة ولا خريطة.",
        "يتخيل الخريطة ويختار الدولة الصح بين أربع.",
        "text",
        {
            "has-border": Template("مين جارتها؟", "دولة وحدة من الأربع لها حدود مع الدولة اللي في السؤال."),
            "no-border": Template("مين مو جارتها؟", "دولة وحدة من الأربع ما لها حدود مع الدولة اللي في السؤال."),
            "only-border": Template("حدودها مع مين بس؟", "دولة جيرانها دولة أو دولتين بس."),
            "border-count": Template("كم جارة؟", "كم دولة لها حدود برية مع الدولة اللي في السؤال."),
            "longest": Template("أطول حدود", "أطول حدود لدولة، أو بين دولتين."),
            "nearest": Template("أقرب دولة", "أقرب دولة للدولة اللي في السؤال."),
            "between": Template("بين دولتين", "دولة تقع بين الدولتين اللي في السؤال."),
            "inside": Template("داخل غيرها", "دولة كاملة داخل مدينة أو داخل دولة ثانية."),
            "islands": Template("جزيرة", "دولة وحدة من الأربع جزيرة أو كلها جزر."),
            "same-island": Template("نفس الجزيرة", "دولتين على جزيرة وحدة."),
            "links": Template("تربط بينهم", "دولة تربط بين قارتين."),
            "on-sea": Template("على البحر", "دولة وحدة من الأربع على البحر اللي في السؤال."),
            "not-on-sea": Template("مو على البحر", "دولة وحدة من الأربع مو على البحر اللي في السؤال."),
            "landlocked": Template("ما لها بحر", "دولة وحدة من الأربع ما لها بحر."),
        },
        TEXT,
    ),
    Family(
        "country-phrase", "جملة من عندهم", "read-your-opponent", "multiple_choice", "{scope}/phrases.json",
        "كلمة أو جملة مشهورة عن بلد واحد من الخيارات، والسؤال وين يقولونها. بدون سخرية من لهجة ولا من أحد.",
        "يتذكر وين سمع الجملة، ويختار البلد.",
        "text",
        {
            "who-says": Template("وين يقولونها؟", "الجملة في السؤال، والجواب البلد اللي يقولها."),
            "chant": Template("هتاف الجمهور", "الهتاف في السؤال، والجواب منتخب البلد اللي يهتف به."),
            "which-state": Template("أي ولاية؟", "الكلمة في السؤال، والجواب الولاية المشهورة فيها."),
        },
        TEXT,
    ),
    Family(
        "landmark-place", "وين يقع؟", "read-your-opponent", "multiple_choice", "{scope}/landmarks.json",
        "صورة حقيقية لمعلم مشهور، والسؤال عن دولته أو مدينته. المحرك يجيب الصورة ويتأكد إنها المعلم نفسه وما فيها شي "
        "يكشف الجواب. اكتب في `imageSubject` اسم المعلم الإنجليزي المعروف، بدون اسم الدولة ولا المدينة إلا إذا كان جزء منه.",
        "يشوف الصورة ويختار وين المكان.",
        "image",
        {
            "country": Template("في أي دولة؟", "المعلم في الصورة، والجواب دولته."),
            "city": Template("في أي مدينة؟", "المعلم في الصورة، والجواب مدينته."),
            "region": Template("في أي منطقة؟", "المعلم في الصورة، والجواب منطقته."),
            "state": Template("في أي ولاية؟", "المعلم في الصورة، والجواب ولايته."),
            "between": Template("بين أي دولتين؟", "المعلم في الصورة، وهو على حدود دولتين."),
        },
        PHOTO,
    ),
    Family(
        "country-numbers", "أرقام الدولة", "closest", "closest", "{scope}/numbers.json",
        "رقم مشهور عن دولة أو شي فيها، يقدر اللاعب يقرّب له بدون ما يحفظه. المؤشر ووحدته من القائمة.",
        "يقدّر الرقم على المؤشر، والأقرب يفوز.",
        "numeric-estimation",
        {
            "count": Template("كم عددها؟", "عدد شي معروف في الدولة."),
            "landmark": Template("كم في المعلم؟", "طول معلم مشهور، أو عدد شي فيه."),
            "record": Template("رقم قياسي", "رقم مشهور لأنه الأعلى أو الأكثر."),
        },
        {**TEXT, "closestSliderMode": "numeric-range"},
    ),
    Family(
        "country-line", "على الخط", "closest", "closest", "{scope}/line.json",
        "شي بين طرفين يعرفهم الكل: دولة بين دولتين بالمساحة، أو معلم بين معلمين بالعمر، أو مكان بين مكانين بالطريق أو "
        "بالارتفاع. ما يبان على الخط أي رقم، والكشف يقول الجواب بالكلام.",
        "يحط علامته وين يحس إنها تجي بين الطرفين، والأقرب يفوز.",
        "position-estimation",
        {
            "area": Template("بالمساحة", "دولة أو ولاية بين دولتين بالمساحة."),
            "age": Template("بالعمر", "معلم بين معلمين بالعمر."),
            "road": Template("على الطريق", "مدينة على الطريق بين مدينتين."),
            "height": Template("بالارتفاع", "مدينة أو جبل بين مكانين بالارتفاع."),
        },
        {**TEXT, "closestSliderMode": "between-anchors"},
    ),
    Family(
        "country-colour-recall", "تذكّر اللون", "closest", "closest", "{scope}/colour.json",
        "صورة حقيقية لشي لونه مشهور في البلد. تنعرض بالألوان 3 ثواني ثم تصير أبيض وأسود، واللاعب يختار درجة اللون. "
        "المحرك يجيب الصورة ويقيس اللون منها. الجزء اللي ينقاس مكتوب في آخر سطر السؤال: انسخه مثل ما هو في "
        "`colourTargetPart`. وممنوع اسم اللون في السؤال وفي وصف الصورة. "
        "بس الأماكن والأشياء اللي يعرفها الكل، ولون القطعة المطلوبة واحد وواضح.",
        "يثبّت اللون في باله 3 ثواني، ثم يختار أقرب درجة له على الدائرة.",
        "image",
        {
            "building": Template("لون مبنى", "لون بيوت أو مبنى مشهور."),
            "ride": Template("لون تاكسي أو باص", "لون سيارة أو باص أو قطار أو ترام مشهور في البلد."),
            "dress": Template("لون لبس", "لون لبس مشهور في البلد."),
            "nature": Template("لون من الطبيعة", "لون موية أو رمل أو زهور مشهورة في البلد."),
            "thing": Template("لون شي مشهور", "لون شي مشهور في شوارع البلد أو مناسباته."),
        },
        {**PHOTO, "closestSliderMode": "colour-hue"},
    ),
    Family(
        "word-meaning", "عندهم وش معناها؟", "read-your-opponent", "multiple_choice", "{scope}/meanings.json",
        "كلمة نعرفها، ومعناها عندهم غير. الخيارات الغلط منها معناها عندنا، ولكل واحد سبب يغري.",
        "يكتشف إن الكلمة اللي يعرفها معناها عندهم شي ثاني.",
        "text",
        {
            "arab-word": Template("كلمة عربية", "كلمة عربية معناها في الدولة غير معناها عندنا."),
            "foreign-word": Template("كلمة من لغتهم", "كلمة من لغتهم تشبه كلمة عندنا، ومعناها ثاني."),
        },
        TEXT,
    ),
    Family(
        "own-name", "اسم الدولة عند أهلها", "read-your-opponent", "multiple_choice", "{scope}/own-names.json",
        "الاسم اللي أهل الدولة يسمّون فيه بلدهم، واللاعب يختار الدولة.",
        "يربط اسم غريب عليه بدولة يعرفها، ويتفاجأ.",
        "text",
        {"own-name": Template("مين يسمّون بلدهم؟", "اسم الدولة بلغة أهلها، والجواب الدولة.")},
        TEXT,
    ),
    Family(
        "ride", "يتنقلون بإيش؟", "read-your-opponent", "multiple_choice", "{scope}/rides.json",
        "وسيلة نقل مشهورة في بلد: وين هي، أو وش اسمها عندهم.",
        "يتذكر صورة من سفره أو من الأفلام.",
        "text",
        {
            "which-city": Template("في أي مدينة؟", "وسيلة نقل مشهورة، والجواب مدينتها."),
            "which-country": Template("في أي دولة؟", "وسيلة نقل مشهورة، والجواب دولتها."),
            "ride-name": Template("وش يسمّونها؟", "وسيلة نقل، والجواب اسمها عندهم."),
        },
        TEXT,
    ),
    Family(
        "what-year", "متى صارت؟", "closest", "closest", "{scope}/years.json",
        "سنة افتتاح معلم أو حدث مشهور في البلد يتذكره الناس، بدون حروب ولا سياسة.",
        "يقدّر السنة من ذكرياته، والأقرب يفوز.",
        "numeric-estimation",
        {
            "opened": Template("متى افتتحوه؟", "سنة افتتاح مكان مشهور."),
            "happened": Template("متى صار؟", "سنة حدث مشهور."),
        },
        {**TEXT, "closestSliderMode": "numeric-range"},
    ),
    Family(
        "country-currency", "عملة الدولة", "bomb", "match", "currencies.json, currency-cards.json",
        "بطاقة يرسمها المحرك وفيها اسم بس: اسم دولة والجواب عملتها، أو اسم عملة والجواب أي دولة تستخدمها. الدولة "
        "المكتوبة بعد «غير» ما تنحسب.",
        "يقرأ البطاقة ويقول الجواب قبل ما تنفجر.",
        "text",
        {
            "currency-of-country": Template("وش عملتهم؟", "اسم الدولة على البطاقة، والجواب عملتها.", "وش عملتهم؟"),
            "country-of-currency": Template(
                "عملة أي دولة؟", "اسم العملة على البطاقة، والجواب أي دولة تستخدمها.", "عملة أي دولة؟"),
        },
        TEXT,
    ),
    Family(
        "country-flag", "علم الدولة", "bomb", "match", "flags.json",
        "علم دولة كامل يرسمه المحرك من ملفه (backend/assets/flags/4x3)، وكل علم ينسأل مرة وحدة. ما فيه أي كلام على "
        "الصورة، ودول ما ينعرض علمها أبداً مو في القائمة.",
        "يعرف الدولة من علمها ويقول اسمها قبل ما تنفجر.",
        "composed-visual",
        {"whole-flag": Template("العلم كامل", "علم واحد كامل، والجواب دولته.", "علم أي دولة؟")},
    ),
)

#: Questions that must not meet in one challenge, every two of a line: one
#: answers the other, or its reveal does.
APART = (
    ("bor-np-china-india", "bor-cn-nepal"),
    ("cap-uz-tashkent", "lan-registan"),
    ("cap-mx-cancun-not", "lan-cancun"),
    ("cap-mx-cancun-not", "cap-jm-kingston"),
    ("cap-ge-batumi-not", "cap-az-baku", "lan-flame-towers"),
    ("bor-mx-usa", "bor-us-ca-longest", "bor-ca-alaska", "lan-niagara"),
    ("cap-ma-rabat", "lan-hassan-ii-mosque"),
    ("cap-ae-abu-dhabi", "lan-sheikh-zayed-mosque"),
    ("cap-mr-nouakchott", "cap-ma-marrakesh-not"),
    ("lin-eg-suez-age", "lin-gb-underground-age", "lin-us-white-house-age"),
    ("lin-us-empire-state-age", "lin-us-subway-age", "lin-jp-shinkansen-age"),
    ("lin-it-pisa-age", "lin-it-colosseum-age"),
    ("lin-it-pisa-age", "lin-in-taj-age"),
    ("lin-it-pisa-age", "lin-us-white-house-age"),
    # Its ends are not the other three's, but it lands on the same spot.
    ("lin-it-colosseum-age", "lin-sy-umayyad-age"),
    ("lin-it-colosseum-age", "lin-cn-forbidden-city-age"),
    ("lin-it-colosseum-age", "lin-tr-hagia-sophia-age"),
    ("lin-jp-fuji-height", "lin-mont-blanc-height", "lin-sa-soudah-height"),
    ("lin-jp-fuji-height", "num-jp-fuji"),
    ("lin-sa-riyadh-height", "lin-np-kathmandu-height", "lin-mx-mexico-city-height"),
    ("lin-sa-taif-road", "lin-sa-riyadh-road"),
    ("lin-iq-area", "lin-so-area", "lin-af-area", "lin-mr-area"),
    ("num-my-flag-stripes", "num-us-flag-stripes"),
    ("num-sa-neighbours", "bor-sa-not-syria"),
    ("num-sa-neighbours", "bor-qa-only-saudi"),
    ("num-de-neighbours", "bor-it-not-germany"),
    ("num-tr-neighbours", "bor-sy-turkey"),
    ("num-tr-neighbours", "bor-ge-turkey"),
    ("num-tr-neighbours", "bor-tr-iraq"),
)
#: One place asked about in more than one list.
SAME_PLACE = {
    "برج بيزا": ("lan-pisa-tower", "num-it-pisa-tilt", "lin-it-pisa-age"),
    "الكولوسيوم": ("lan-colosseum", "lin-it-colosseum-age"),
    "تاج محل": ("lan-taj-mahal", "lin-in-taj-age"),
    "المدينة المحرمة": ("lan-forbidden-city", "lin-cn-forbidden-city-age"),
    "جبل فوجي": ("lan-mount-fuji", "num-jp-fuji", "lin-jp-fuji-height"),
    "البيت الأبيض": ("num-us-white-house-rooms", "lin-us-white-house-age"),
    "إمباير ستيت": ("num-us-empire-state-floors", "lin-us-empire-state-age"),
    "المالديف": ("num-mv-islands", "lin-mv-area", "col-mv-maldives-water"),
    "قناة السويس": ("num-eg-suez-canal", "lin-eg-suez-age"),
}
#: «thank you» and «hello» phrases: one in a challenge.
GREETING = re.compile("يعني «(?:شكرًا|مرحبا)»")
#: So are the «كم متر» questions.
ONE_AT_A_TIME_UNIT = "متر"

#: No picture of the World shows it, whether a list says so or not.
IN_NO_PHOTO = "the flag of Saudi Arabia"

BLOCK = re.compile(r"(?<=```akwaan-families\n).*?(?=\n```)", re.S)
FAMILIES_HEADING = "\n## Families\n"
BLOCK_HEADING = "\n## Machine-Readable Family Catalog\n"


def named_tags() -> dict[str, list[str]]:
    """The tags of the questions that are named one by one, by question."""
    tags: dict[str, list[str]] = {}
    for place, keys in SAME_PLACE.items():
        for key in keys:
            tags.setdefault(key, []).append(f"place:{place}")
    for group in APART:
        for first, second in combinations(group, 2):
            for key in (first, second):
                tags.setdefault(key, []).append(f"pair:{first}+{second}")
    return tags


def question_entry(row: Row, named: dict[str, list[str]]) -> Row:
    """One row of a Scope's own list as a bank entry."""
    slider, photo = row.get("slider") or {}, row.get("photo")
    brief = row["brief"]
    if "colourTargetPart" in row:
        brief += f" الجزء اللي ينقاس لونه (colourTargetPart): {row['colourTargetPart']}"
    elif photo:
        brief += f" لازم يبان في الصورة: {photo['mustShow']}؛ وما يبان: {photo['mustNotShow']}"
    tags = [
        *([f"ends:{slider['leftAnchor']}|{slider['rightAnchor']}"] if "leftAnchor" in slider else []),
        *([f"unit:{ONE_AT_A_TIME_UNIT}"] if slider.get("unit") == ONE_AT_A_TIME_UNIT else []),
        *(["phrase:thanks-or-hello"] if GREETING.search(row["prompt"]) else []),
        *named.get(row["key"], []),
    ]
    return {
        **{name: row[name] for name in ("key", "variant", "difficulty")},
        "brief": brief,
        **{name: row[name] for name in ("subject", "prompt", "options", "reasons", "correctValue",
                                        "slider", "answerLabel", "readings", "colourTargetPart")
           if name in row},
        **({"pictureShows": photo["mustShow"],
            "pictureHides": [photo["mustNotShow"], IN_NO_PHOTO]} if photo else {}),
        **({"tags": tags} if tags else {}),
    }


def country_entry(row: Row) -> Row:
    """A card with a country's name on it; its currency is the answer."""
    iso2 = row["iso2"].lower()
    return {
        "key": f"cur-{iso2}",
        "variant": "currency-of-country",
        "difficulty": row["level"],
        "brief": f"عملة {row['country_ar']}: {row['currency_full_ar']}.",
        "subject": [row["country_ar"]],
        "cardText": row["country_ar"],
        "accepted": row["accepted"],
        "readings": row["readings"],
        "tags": [f"currency:{row['currency_ar']}", f"country:{iso2}"],
    }


def currency_entry(card: Row) -> Row:
    """A card with a currency's name on it; a country that uses it is the answer."""
    return {
        "key": card["key"],
        "variant": "country-of-currency",
        "difficulty": card["level"],
        "brief": f"دولة عملتها «{card['card_text']}».",
        "subject": [card["card_text"]],
        "cardText": card["card_text"],
        "accepted": card["accepted"],
        "readings": card["readings"],
        "tags": [f"currency:{card['currency_ar']}"],
    }


def catalog_family(family: Family, scope: str, asked: list[str], bank: list[Row] | None) -> Row:
    """One family of a Scope. `asked` holds the template of each question."""
    unknown = sorted(set(asked) - set(family.templates))
    if unknown:
        raise ValueError(f"{scope}: {family.key} has no template named {', '.join(unknown)}")
    lists = " و".join(f"{LISTS}/{name.format(scope=scope)}" for name in family.source.split(", "))
    return {
        "familyKey": family.key,
        "name": family.name,
        "description": f"{family.about} كل سؤال من القائمة بالحرف ({lists})، وممنوع أي سؤال من برا القائمة.",
        "playerSolve": family.solve,
        "modality": family.modality,
        **family.settings,
        "scalability": "LOW",
        "mechanicFit": {slug: "EXCELLENT" if slug == family.challenge else "DO_NOT_FORCE"
                        for slug in ("travel-call", "read-your-opponent", "bomb", "closest")},
        "answerModes": [family.answer_mode],
        "status": "active",
        # A template with no question here would be the writer's to invent.
        "variants": [{
            "key": key, "name": template.name, "brief": template.brief,
            **({"prompt": template.prompt} if template.prompt else {}),
            "capacity": asked.count(key),
        } for key, template in family.templates.items() if key in asked],
        "capacity": len(asked),
        **({"bank": bank} if bank is not None else {}),
    }


def catalog_text(text: str, families: Iterable[Row]) -> str:
    """`KNOWLEDGE.md` with these families between the two it keeps."""
    data = json.loads(BLOCK.search(text).group())
    travel, voice = ([one for one in data["families"] if one["familyKey"] == key] for key in KEPT_FAMILIES)
    data["families"] = [*travel, *families, *voice]
    table = "\n".join(
        [
            f"| Family | Name | {' | '.join(CHALLENGES.values())} | Answer modes | Status |",
            "|---" * (len(CHALLENGES) + 4) + "|",
            *(f"| `{one['familyKey']}` | {one['name']} | "
              f"{' | '.join(one['mechanicFit'][slug] for slug in CHALLENGES)} | "
              f"{', '.join(one['answerModes'])} | {one['status']} |" for one in data["families"]),
        ]
    )
    start = text.index(FAMILIES_HEADING) + len(FAMILIES_HEADING)
    end = text.index(BLOCK_HEADING)
    section = (
        f"`{TRAVEL_FAMILY}` draws from the Scope's places list, and `{VOICE_FAMILY}` waits for clips.\n"
        "The others are the lists in\n"
        f"`{LISTS}/`, written here by `ai/scripts/build_country_families.py`: a question is\n"
        "changed in its list, then the script is run again.\n\n"
        f"{table}\n"
    )
    block = json.dumps(data, ensure_ascii=False, indent=2)
    return text[:start] + section + BLOCK.sub(lambda _: block, text[end:], count=1)


def flag_cards_text(rows: Iterable[Row]) -> str:
    def value(one: Any) -> str:
        return json.dumps(one, ensure_ascii=False)

    cards = "".join(
        f"  {{ iso2: {value(row['iso2'].lower())}, scope: {value(row['scope'])}, name: {value(row['country_ar'])}, "
        f"accepted: {value(row['accepted'])}, level: {value(row['level'])}, "
        f"tags: {value(['country:' + row['iso2'].lower()])} }},\n"
        for row in rows
    )
    return (
        "import type { CountryFlagCard } from './composed-country-flags';\n\n"
        "/**\n"
        " * Written by `ai/scripts/build_country_families.py` from\n"
        " * `content-sources/world/flags.json`. Do not edit: run it again.\n"
        " */\n"
        "// prettier-ignore\n"
        "export const COUNTRY_FLAG_CARDS: readonly CountryFlagCard[] = [\n"
        f"{cards}];\n"
    )


def answer_names_text(flags: Iterable[Row], currencies: Iterable[Row]) -> str:
    def names(constant: str, rows: Iterable[Row]) -> str:
        listed = dict.fromkeys(name for row in rows for name in row["accepted"])
        return (f"// prettier-ignore\nexport const {constant}: readonly string[] = [\n"
                + "".join(f"  {json.dumps(name, ensure_ascii=False)},\n" for name in listed) + "];\n")

    return (
        "/**\n"
        " * Every country and currency of the lists, as players write and say it.\n"
        " * Written by `ai/scripts/build_country_families.py` from `flags.json` and\n"
        " * `currencies.json` in `content-sources/world/`. Do not edit: run it again.\n"
        " */\n"
        + names("COUNTRY_NAMES", flags) + "\n" + names("CURRENCY_NAMES", currencies)
    )


def build(root: Path) -> dict[Path, str]:
    """Every file this script owns, and what the lists say it holds."""
    def read(name: str) -> Any:
        return json.loads((root / LISTS / name).read_text(encoding="utf-8"))

    countries = [row for row in read("currencies.json")["rows"]
                 if row["usable"] and row["level"] != SKIPPED_LEVEL]
    cards = read("currency-cards.json")["rows"]
    flags = [row for row in read("flags.json")["rows"] if row["usable"]
             and (row["level"] != SKIPPED_LEVEL or row["country_ar"] in FAIR_HARD_FLAGS)]
    named = named_tags()
    known: set[str] = set()
    files = {
        root / FLAG_CARDS: flag_cards_text(flags),
        # All of them: the country a player names by mistake is in no question.
        root / ANSWER_NAMES: answer_names_text(read("flags.json")["rows"], read("currencies.json")["rows"]),
    }
    for scope in SCOPES:
        families = []
        for family in FAMILIES:
            if family.key == "country-flag":
                # Drawn by the engine from its own cards, so it has no bank.
                asked = ["whole-flag" for row in flags if row["scope"] == scope]
                families.append(catalog_family(family, scope, asked, None))
                continue
            if family.key == "country-currency":
                bank = [*(country_entry(row) for row in countries if row["scope"] == scope),
                        *(currency_entry(card) for card in cards if card["scope"] == scope)]
            elif not (root / LISTS / family.source.format(scope=scope)).exists():
                # Not every Scope has questions for every idea.
                continue
            else:
                bank = [question_entry(row, named) for row in read(family.source.format(scope=scope))]
            known.update(entry["key"] for entry in bank)
            families.append(catalog_family(family, scope, [entry["variant"] for entry in bank], bank))
        path = root / CATALOGS / scope / "KNOWLEDGE.md"
        files[path] = catalog_text(path.read_text(encoding="utf-8"), families)
    lost = sorted(set(named) - known)
    if lost:
        raise ValueError(f"kept apart from another question, but in no list: {', '.join(lost)}")
    return files


def main(argv: list[str], root: Path = ROOT) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="write nothing; exit 1 if a file differs from the lists")
    check = parser.parse_args(argv).check
    files = build(root)
    stale = [path for path, text in files.items()
             if not path.exists() or path.read_text(encoding="utf-8") != text]
    for path in stale:
        if not check:
            path.write_text(files[path], encoding="utf-8")
        print(f"{'differs from the lists' if check else 'written'}: {path.relative_to(root)}")
    if not stale:
        print(f"{len(files)} files hold what the lists say")
    return 1 if check and stale else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
