#!/usr/bin/env python3
"""Writes the families whose questions are all in a sourced file.

Each family below is one idea, and each Scope that has it keeps its questions
in `content-sources/<world>/<scope>/<file>.json`: one row a question, with the
page that states the fact. This writes the family and its bank into the Scope's
catalog, and its row into the tables, and touches nothing else there. Edit the file,
never the bank, and run it again:

    python3 ai/scripts/build_family_banks.py            # write
    python3 ai/scripts/build_family_banks.py --check    # fail if out of date

عالم الدول has its own script, `build_country_families.py`.
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from family_catalog import families, put_family, put_row

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / "content-sources"
WORLDS = ROOT / "ai" / ".opencode" / "skills" / "worlds"

CHOICE = "read-your-opponent"
SLIDER = "closest"


@dataclass(frozen=True)
class Template:
    key: str
    name: str
    brief: str


@dataclass(frozen=True)
class BankedFamily:
    world: str
    file: str
    key: str
    name: str
    challenge: str
    description: str
    player_solve: str
    templates: tuple[Template, ...]
    slider_mode: str = "numeric-range"
    #: Of the few hundred one Scope may hold: how far the idea stretches.
    scalability: str = "MEDIUM"
    #: The row's `song` plays with its question. A row without one waits in
    #: its file until a recording of it is found.
    plays_song: bool = False
    #: `image`: every row names its `picture`. `audio`: every row names its
    #: `sound`, whose beginning is the question and whose whole is the reveal.
    evidence: str = "none"
    #: Why no more of it is made. Its questions stay in the file.
    paused: str = ""
    #: The challenge it was asked in before. What was approved there is not
    #: counted here, or the family would open full.
    moved_from: str = ""


FAMILIES: tuple[BankedFamily, ...] = (
    BankedFamily(
        "food", "how-many-in-it", "how-many-in-it", "كم وحدة فيها؟", SLIDER,
        "كم حبة في العلبة أو كم مكوّن في الأكلة. رقم صغير يتخيله اللاعب، مو سعرات ولا سنوات.",
        "تخيّل العلبة مفتوحة قدامك وعدّ.",
        (Template("in-the-pack", "في العلبة", "How many pieces come in a pack everybody has opened."),
         Template("in-the-dish", "في الأكلة", "How many of something a well-known dish or drink holds.")),
    ),
    BankedFamily(
        "food", "goes-with", "goes-with", "وش يجي معها؟", CHOICE,
        "وش ينحط مع الأكلة أو جواها أو فوقها. الأكلة مشهورة والاختيارات كلها تنأكل.",
        "تذكّر آخر مرة أكلتها وش كان معها.",
        (Template("sauce-or-side", "معها", "The sauce or the side a dish is served with."),
         Template("filling", "جواها", "What a stuffed or rolled dish holds inside."),
         Template("on-top", "فوقها", "What is put on top of a dish.")),
    ),
    BankedFamily(
        "music", "song-film", "song-film", "أغنية أي فيلم؟", CHOICE,
        "أغنية مشهورة طلعت في فيلم، واللاعب يختار الفيلم.",
        "الأغنية ترجّع لك المشهد.",
        (Template("song-film", "أغنية أي فيلم؟", "The film a famous song was sung in or made for."),),
        plays_song=True,
    ),
    BankedFamily(
        "music", "who-made-it", "who-made-it", "لحن مين؟", CHOICE,
        "مين لحّن الأغنية أو كتبها. الاسم مؤكد من مصدر، وما يُسأل عن مغنيها.",
        "كل ملحن له طعم، وكل شاعر له كلام.",
        (Template("composer", "لحن مين؟", "Who composed a song everybody knows."),
         Template("lyricist", "كلمات مين؟", "Who wrote the words of a song everybody knows.")),
        plays_song=True,
    ),
    BankedFamily(
        "movies", "who-said", "who-said", "مين قالها؟", CHOICE,
        "جملة مشهورة من فيلم، واللاعب يختار الشخصية اللي قالتها. السؤال يسمّي الفيلم، والاختيارات كلها شخصيات من نفس الفيلم.",
        "اسمع الجملة بصوت صاحبها.",
        (Template("who-said", "مين قالها؟", "Which character said a line everybody repeats."),),
    ),
    BankedFamily(
        "movies", "quote-to-movie", "quote-to-movie", "من أي فيلم؟", CHOICE,
        "جملة قصيرة مشهورة داخل السؤال، واللاعب يختار فيلمها من أربعة أفلام تشبه بعض. الجملة ما فيها اسم الفيلم ولا اسم شخصية يكشفه.",
        "اسمع الجملة، وتذكّر وين انقالت.",
        (Template("name-the-movie", "من أي فيلم؟", "Which of four films a line everybody repeats is from."),),
        moved_from="bomb",
    ),
    BankedFamily(
        "movies", "who-did", "who-did", "مين سوّاها؟", CHOICE,
        "شي مشهور صار قدامنا على الشاشة، واللاعب يختار مين سوّاه. الاختيارات كلها شخصيات من نفس الفيلم، وما ينكشف فيها حرق نهاية.",
        "رجّع المشهد في راسك، وشوف مين كان فيه.",
        (Template("who-did", "مين سوّاها؟", "Which character of the film did a famous thing on screen."),),
    ),
    BankedFamily(
        "movies", "not-there", "not-there", "مين ما كان موجود؟", CHOICE,
        "مشهد أو فريق أو معركة مشهورة، واللاعب يختار الشخصية اللي ما كانت فيها. الثلاثة الباقين مؤكد إنهم كانوا موجودين.",
        "عدّ اللي كانوا في المشهد، واللي يبقى هو الجواب.",
        (Template("not-there", "مين ما كان موجود؟", "Which of four characters was not in a famous scene, team or fight."),),
    ),
    BankedFamily(
        "movies", "which-part", "which-part", "في أي جزء؟", CHOICE,
        "شي صار في سلسلة أفلام مشهورة، واللاعب يختار الجزء. ما ينكشف فيها حرق نهاية.",
        "رتّب الأجزاء في راسك، وشوف المشهد وين يركب.",
        (Template("which-film", "أي فيلم؟", "Which film of a series a remembered moment is in, by its title."),
         Template("part-number", "أي جزء؟", "Which part of a series a remembered moment is in, by its number.")),
    ),
    BankedFamily(
        "movies", "character-age", "character-age", "كم عمره في الفيلم؟", SLIDER,
        "عمر شخصية مشهورة وقت الفيلم، مثل ما قاله الفيلم أو صاحبه.",
        "تخيّل شكله، وخمّن.",
        (Template("character-age", "كم عمره؟", "How old a famous character is in the film."),),
    ),
    BankedFamily(
        "movies", "series-count", "series-count", "كم جزء نزل؟", SLIDER,
        "كم فيلم نزل من سلسلة مشهورة لين تاريخ المصدر.",
        "عدّ اللي شفته، وزد عليه.",
        (Template("series-count", "كم فيلم؟", "How many films of a famous series are out."),),
    ),
    BankedFamily(
        "movies", "film-length", "film-length", "كم مدته؟", SLIDER,
        "مدة فيلم مشهور بالدقايق.",
        "تذكّر جلستك في السينما، قصيرة أو طوّلت.",
        (Template("film-length", "كم دقيقة؟", "The running time of a famous film."),),
        paused="Owner review of every family, 2027-01-02: nobody remembers how long a film is. The numbers people remember are inside the story, in the Scope's own «أرقام من الشاشة».",
    ),
    BankedFamily(
        "animals", "weight-line", "weight-line", "وين يجي بالوزن؟", SLIDER,
        "حيوان بين حيوانين، واللاعب يحط العلامة وين يجي وزنه بينهم. الأوزان من نفس نوع المصدر.",
        "قارنه بالاثنين: أقرب للخفيف أو للثقيل؟",
        (Template("weight-line", "بين حيوانين", "Where an animal's weight falls between two others."),),
        slider_mode="between-anchors",
    ),
    BankedFamily(
        "animals", "strongest", "strongest", "مين الأقوى فيهم؟", CHOICE,
        "أربع حيوانات، ووحد منهم الأثقل أو الأسرع أو الأطول عمر أو الأطول. الفرق واضح في المصدر.",
        "رتّبهم في راسك، والجواب مو دايم الأشهر.",
        (Template("heaviest", "الأثقل", "The heaviest of four animals."),
         Template("fastest", "الأسرع", "The fastest of four animals."),
         Template("longest-lived", "الأطول عمر", "The longest-lived of four animals."),
         Template("tallest-or-longest", "الأطول", "The tallest or the longest of four animals.")),
    ),
    BankedFamily(
        "animals", "not-one-of-them", "not-one-of-them", "مين مو منهم؟", CHOICE,
        "أربع حيوانات، ثلاثة منهم من عايلة أو يقدرون على شي، والرابع لا.",
        "لا يغرّك الشكل، فيهم واحد دخيل.",
        (Template("not-that-kind", "مو من نفس النوع", "The one of four animals that is not of the kind named."),
         Template("cannot", "ما يقدر", "The one of four animals that cannot do what the rest can.")),
    ),
    BankedFamily(
        "animals", "other-names", "other-names", "اسمه الثاني", CHOICE,
        "اسم ثاني للحيوان أو اسم صغيره، مثل ما يعرفه الناس.",
        "سمعته من كبارك أو في مثل.",
        (Template("other-name", "اسم ثاني", "The animal another well-known name belongs to."),
         Template("young-name", "اسم الصغير", "What the young of an animal is called.")),
    ),
    BankedFamily(
        "anime", "episode-number", "episode-number", "في أي حلقة؟", SLIDER,
        "رقم الحلقة اللي صارت فيها لحظة يعرفها كل متابع. ما ينكشف فيها موت ولا نهاية.",
        "كم حلقة شفت قبل ما توصلها؟",
        (Template("first-time", "أول مرة", "The episode something happened in for the first time."),
         Template("big-moment", "لحظة كبيرة", "The episode of a moment everybody remembers.")),
    ),
    BankedFamily(
        "anime", "height", "character-height", "كم طوله؟", SLIDER,
        "طول شخصية مشهورة بالسنتيمتر، من الرقم الرسمي بس.",
        "حطه جنب واحد تعرف طوله.",
        (Template("height", "كم طوله؟", "The official height of a character everybody knows."),),
        paused="قرار المالك 2026-12-31: «كم طول الشخصية» ممل.",
    ),
    BankedFamily(
        "anime", "crowd-count", "crowd-count", "كم واحد في الصورة؟", SLIDER,
        "صورة رسمية زحمة، 15 شخصية أو أكثر، تطلع كم ثانية وتختفي. العدد من عدّين منفصلين اتفقوا.",
        "لقّطهم بعينك قبل ما تختفي الصورة.",
        (Template("crowd-count", "كم واحد؟", "How many characters are in a crowded official picture shown for a few seconds."),),
        evidence="image",
    ),
    BankedFamily(
        "anime", "scream-length", "scream-length", "كم طوّلت الصرخة؟", SLIDER,
        "صرخة مشهورة تشتغل كاملة من أولها لآخرها، واللاعب يخمّن كم ثانية طوّلت.",
        "اسمعها وعدّ معها في راسك.",
        (Template("scream-length", "كم ثانية؟", "How many seconds a famous scream lasts, heard whole."),),
        evidence="audio",
    ),
    BankedFamily(
        "anime", "fight-length", "fight-length", "كم حلقة طوّل القتال؟", SLIDER,
        "كم حلقة أخذ قتال يعرفه كل متابع. العد من الحلقة اللي بدأ فيها للحلقة اللي انحسم فيها، والاثنتين محسوبتين.",
        "تذكّر كم ليلة استنيت نهايته.",
        (Template("fight-length", "كم حلقة؟", "How many episodes a fight every fan knows ran, first and last included."),),
    ),
    BankedFamily(
        "anime", "opening-views", "opening-views", "كم مشاهدة للأوبننق؟", SLIDER,
        "كم مليون مشاهدة للرفعة الرسمية لأوبننق أيقوني، بتاريخ القراءة. ما يدخل إلا الأوبننق اللي رفعته الرسمية هي الأعلى مشاهدة.",
        "اسمعه وقدّر كم واحد عاده مثلك.",
        (Template("opening-views", "كم مليون؟", "The views of an iconic opening's official upload on the day they were read."),),
        plays_song=True,
    ),
)


def rows_of(family: BankedFamily, scope: str) -> list[dict[str, Any]] | None:
    path = SOURCES / family.world / scope / f"{family.file}.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def catalog_family(
    family: BankedFamily, scope: str, rows: list[dict[str, Any]], challenges: list[str]
) -> dict[str, Any]:
    """The catalog entry: a template with no question here is left out."""
    source = f"content-sources/{family.world}/{scope}/{family.file}.json"
    known = {template.key for template in family.templates}
    strays = {row["variant"] for row in rows} - known
    if strays:
        raise ValueError(f"{source}: no such template: {', '.join(sorted(strays))}")
    if family.plays_song:
        rows = [row for row in rows if row.get("song")]
    evidence = "audio" if family.plays_song else family.evidence
    slider = {"closestSliderMode": family.slider_mode} if family.challenge == SLIDER else {}
    variants = []
    for template in family.templates:
        count = sum(row["variant"] == template.key for row in rows)
        if count:
            variants.append({
                "key": template.key, "name": template.name, "brief": template.brief,
                **slider, "evidenceType": evidence,
                **({"pausedFor": [family.moved_from]} if family.moved_from else {}),
                "capacity": count,
            })
    return {
        "familyKey": family.key,
        "name": family.name,
        "description": f"{family.description}{' الأغنية تشتغل مع السؤال.' if family.plays_song else ''} السؤال وجوابه من bank بالحرف ({source}).",
        "playerSolve": family.player_solve,
        "modality": evidence if evidence != "none" else "numeric-estimation" if slider else "text",
        "evidenceType": evidence,
        **slider,
        "scalability": family.scalability,
        "mechanicFit": {
            key: "EXCELLENT" if key == family.challenge else "DO_NOT_FORCE" for key in challenges
        },
        "answerModes": ["closest" if slider else "multiple_choice"],
        **({"status": "paused", "pausedReason": family.paused} if family.paused else {"status": "active"}),
        "variants": variants,
        "capacity": len(rows),
        "bank": rows,
    }


def banked(world: str, scope: str, knowledge: str) -> list[dict[str, Any]]:
    """The Scope's catalog entries, one for each of its files."""
    challenges = list(families(knowledge)[0]["mechanicFit"])
    return [
        catalog_family(family, scope, rows, challenges)
        for family in FAMILIES
        if family.world == world and (rows := rows_of(family, scope))
    ]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--check", action="store_true", help="write nothing; fail if a catalog is out of date")
    check = parser.parse_args().check
    stale = 0
    for world in sorted({family.world for family in FAMILIES}):
        for folder in sorted((WORLDS / world / "scopes").iterdir()):
            knowledge, scope = folder / "KNOWLEDGE.md", folder / "SCOPE.md"
            if not knowledge.exists() or not families(text := knowledge.read_text(encoding="utf-8")):
                continue
            entries = banked(world, folder.name, text)
            for path, put in ((knowledge, put_family), (scope, put_row)):
                before = after = path.read_text(encoding="utf-8") if path.exists() else ""
                for entry in entries:
                    after = put(after, entry)
                if after == before:
                    continue
                stale += 1
                print(f"{'out of date' if check else 'wrote'}: {world}/{folder.name}/{path.name}")
                if not check:
                    path.write_text(after, encoding="utf-8")
    return 1 if check and stale else 0


if __name__ == "__main__":
    sys.exit(main())
