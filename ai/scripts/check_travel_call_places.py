#!/usr/bin/env python3
"""Checks the places lists of «رسالة من المسافر» (travel-call).

    python3 ai/scripts/check_travel_call_places.py            # every list
    python3 ai/scripts/check_travel_call_places.py <file>...  # some of them

Reads `content-sources/world/<scope>/places.json` and exits 1 on any problem.

Nothing here restates a rule the game already owns: the countries of a Scope and
its distances come from `travel-call-maps.ts`, the frame from the map file the
phones draw, and the outlines from the same `world-atlas` file those maps were
built with (run `npm ci` in the repository root first). Country shapes are
Natural Earth 1:50m, so a spot on the shore gets a small allowance.

A record asks for a landmark, or for a whole country (`answer`). One with
`clues` is ready: the engine uses its words as they are and asks no model, so
they are checked here. The game's own forbidden-word check is the backend's
`findForbidden`; this one follows the same spec (§3.1), with the spellings the
engine adds by itself read from `travel-call-words.ts`.
"""

from __future__ import annotations

import json
import math
import re
import sys
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any, Iterable, NamedTuple

ROOT = Path(__file__).resolve().parents[2]
MAPS_TS = ROOT / "backend/src/modules/world-content/domain/travel-call-maps.ts"
WORDS_TS = ROOT / "backend/src/modules/content-engine/domain/travel-call-words.ts"
MAP_BUILDER = ROOT / "frontend/scripts/build-travel-call-maps.mjs"
MAP_FILES = ROOT / "frontend/public/maps/travel-call"
PLACES = ROOT / "content-sources/world"
ATLAS = [ROOT / base / "node_modules/world-atlas/countries-50m.json" for base in (".", "frontend")]

EARTH_KM = 6371
#: A pier or a small island can miss a 1:50m coastline by this much.
SHORE_KM = 25
#: Two sources may name different corners of a bay or a park, never two places.
SOURCES_AGREE_KM = 15
CLUES = 3
CLUE_MAX_CHARS = 90
QUOTE_MIN_CHARS = 12
FORBIDDEN = range(3, 6)
#: So famous that a landmark in it is asked, never the country (owner, 2026-12-24).
LANDMARK_ONLY = {"SAU", "ARE", "EGY", "GBR", "FRA", "ITA", "ESP", "DEU",
                 "JPN", "CHN", "TUR", "IND", "USA", "CAN"}
#: These speak as a man or as a woman. Folded, as `words_of` gives them.
GENDERED = {"جالس", "جالسه", "واقف", "واقفه", "ماشي", "ماشيه", "مبسوط", "مبسوطه", "تعالي", "شوفي"}


class Problem(NamedTuple):
    key: str
    code: str
    detail: str


@dataclass(frozen=True)
class ScopeRules:
    countries: set
    map_file: dict
    #: The 3-point ring: closer than this, one pin wins both places in full.
    same_pin_km: float
    #: On the map, and never the answer.
    not_asked: set = frozenset()


# ------------------------------------------------------------------------ text

def fold(text: str) -> str:
    text = "".join(c for c in text if unicodedata.category(c) != "Cf")
    text = unicodedata.normalize("NFKD", text)
    text = re.sub(r"[\u0300-\u036f\u064B-\u065F\u0670\u0640]", "", text)
    return text.replace("ٱ", "ا").replace("ى", "ي").replace("ی", "ي").lower()


#: The same rule as `banned-mentions.policy.ts`.
ISRAEL = re.compile(r"اسر(?:ا[ءي]{1,2}|[ءي]{2})ل|(?<![^\W\d_])israel")


def mentions_israel(text: str) -> bool:
    return bool(ISRAEL.search(fold(text)))


def raw_words(text: str) -> list[str]:
    """Its words as written, but for the marks over the letters."""
    text = unicodedata.normalize("NFC", "".join(c for c in text if unicodedata.category(c) != "Cf"))
    text = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", text)
    return re.findall(r"[^\W_]+", re.sub(r"^\s*the\s+", "", text, flags=re.I))


def words_of(text: str) -> list[str]:
    return [fold(word).replace("ة", "ه") for word in raw_words(text)]


# The next four are the backend's `travel-call-forbidden.policy.ts`, step by step.

#: Everyday words whose first letter only looks like a prefix.
NEVER_SPLIT = {"بكره", "فكره", "كباب"}


def without_article(word: str) -> str:
    return word[2:] if re.match("(ال|لل).", word) else word


def readings_of(word: str) -> set[str]:
    """The word, and what is left after each prefix that can be attached."""
    if re.sub("^[وف]?(?:ال)?(?=.{4})", "", word) in NEVER_SPLIT:
        return {word}
    bases = [word, *(word[cut:] for cut, prefix in ((1, "[وفبلك]."), (2, "[وف][بلك].")) if re.match(prefix, word))]
    spoken = re.match("[وف]?[عه](ال.*)$", word)
    if spoken:
        bases.append(spoken[1])
    return {form for base in bases for form in (base, without_article(base))}


def spelled_out(words: list[str]) -> Iterable[str]:
    """Letters typed one by one, read as every word they could be spelling."""
    run: list[str] = []
    for word in [*words, ""]:
        if len(word) == 1:
            run.append(word)
            continue
        for start in range(len(run)):
            for end in range(start + 2, len(run) + 1):
                yield "".join(run[start:end])
        run = []


def holds(text: str, form: str) -> bool:
    parts = words_of(form)
    if not parts:
        return False
    # «ألمع», «ألمانيا»: that «ال» is the word's own. «مع» is another word.
    bare = [part if re.match("[أإآ]ل", raw) else without_article(part) for part, raw in zip(parts, raw_words(form))]
    said = words_of(text)
    # «ب.ي.ز.ا», «بي/زا»: a mark put inside a word hides nothing.
    unmarked = (word for chunk in text.split() for word in words_of(re.sub(r"[\W_]", "", fold(chunk))))
    if any(readings_of(word) & {"".join(parts), "".join(bare)} for word in (*said, *spelled_out(said), *unmarked)):
        return True
    rows = [readings_of(word) for word in said]
    return any(all(part in row for part, row in zip(bare, rows[start:]))
               for start in range(len(rows) - len(bare) + 1))


def texts_in(value: Any) -> Iterable[str]:
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for entry in value.values():
            yield from texts_in(entry)
    elif isinstance(value, list):
        for entry in value:
            yield from texts_in(entry)


# -------------------------------------------------------------------- geometry

def distance_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Between two (lat, lng) points."""
    lat1, lng1, lat2, lng2 = map(math.radians, (*a, *b))
    h = (math.sin((lat2 - lat1) / 2) ** 2
         + math.cos(lat1) * math.cos(lat2) * math.sin((lng2 - lng1) / 2) ** 2)
    return 2 * EARTH_KM * math.asin(min(1, math.sqrt(h)))


def inside(lat: float, lng: float, polygons: list) -> bool:
    for rings in polygons:
        odd = False
        for ring in rings:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
                if (y1 > lat) != (y2 > lat) and lng < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
                    odd = not odd
        if odd:
            return True
    return False


def shore_km(lat: float, lng: float, polygons: list) -> float:
    """Distance to the nearest edge, on a flat patch round the point."""
    kx, ky = 111.32 * math.cos(math.radians(lat)), 110.57
    best = math.inf
    for rings in polygons:
        for ring in rings:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
                ax, ay = (x1 - lng) * kx, (y1 - lat) * ky
                dx, dy = (x2 - x1) * kx, (y2 - y1) * ky
                length = dx * dx + dy * dy
                t = 0 if not length else max(0, min(1, -(ax * dx + ay * dy) / length))
                best = min(best, math.hypot(ax + t * dx, ay + t * dy))
    return best


def project(projection: dict, lat: float, lng: float) -> tuple[float, float]:
    """d3-geo's conic projections, for the frame check."""
    lam = math.radians((lng + projection["rotate"][0] + 180) % 360 - 180)
    phi = math.radians(lat)
    p1, p2 = map(math.radians, projection["parallels"])
    if projection["type"] == "conicEqualArea":
        n = (math.sin(p1) + math.sin(p2)) / 2
        c = 1 + math.sin(p1) * (2 * n - math.sin(p1))
        # d3 centres this one on latitude 33.6442 unless told otherwise.
        r0 = math.sqrt(c - 2 * n * math.sin(math.radians(33.6442))) / n
        r = math.sqrt(c - 2 * n * math.sin(phi)) / n
    elif projection["type"] == "conicConformal":
        t = lambda y: math.tan(math.pi / 4 + y / 2)  # noqa: E731
        n = math.log(math.cos(p1) / math.cos(p2)) / math.log(t(p2) / t(p1))
        r0 = math.cos(p1) * t(p1) ** n / n
        r = r0 / t(phi) ** n
    else:
        raise ValueError(f"unknown projection {projection['type']}")
    k, (tx, ty) = projection["scale"], projection["translate"]
    return tx + k * r * math.sin(n * lam), ty - k * (r0 - r * math.cos(n * lam))


# ----------------------------------------------------------------- the project

def read_scope_rules() -> dict[str, ScopeRules]:
    source = MAPS_TS.read_text(encoding="utf-8")
    distances, countries = source.split("export const TRAVEL_CALL_COUNTRIES")
    not_asked = re.search(r"TRAVEL_CALL_NOT_ASKED[^=]*= \[([^\]]*)\]", source)[1]
    rings = {m[1] or m[2]: float(m[3]) for m in re.finditer(
        r"(?:'([a-z-]+)'|\b([a-z]+)): \[(\d+), \d+, \d+\]", distances)}
    rules = {}
    for m in re.finditer(r"(?:'([a-z-]+)'|\b([a-z]+)): \[([^\]]+)\]", countries):
        key = m[1] or m[2]
        rules[key] = ScopeRules(
            countries=set(re.findall(r"'([A-Z]{3})'", m[3])),
            map_file=json.loads((MAP_FILES / f"{key}.json").read_text(encoding="utf-8")),
            same_pin_km=rings[key],
            not_asked=set(re.findall(r"'([A-Z]{3})'", not_asked)),
        )
    return rules


@lru_cache(maxsize=None)
def read_known_words() -> tuple[list[list[str]], dict[str, list[str]]]:
    """What the engine forbids by itself: words it knows every spelling of, and each country's people."""
    families, countries = WORDS_TS.read_text(encoding="utf-8").split("const COUNTRY_WORDS")
    rows = families.split("const WORD_FAMILIES")[1].split("].map")[0]
    return ([row.split("، ") for row in re.findall(r"'([^']+)'", rows)],
            {m[1]: m[2].split("، ") for m in re.finditer(r"\b([A-Z]{3}):\s*'([^']+)'", countries)})


def read_outlines() -> dict[str, list]:
    """Country code -> polygons, with the maps' own codes and merges."""
    path = next((p for p in ATLAS if p.exists()), None)
    if path is None:
        raise SystemExit("world-atlas is not installed: run `npm ci` in the repository root")
    builder = MAP_BUILDER.read_text(encoding="utf-8")
    part_of = {(m[1] or m[2]): m[3] for m in re.finditer(
        r'(?:"([^"]+)"|(\w+)): "([A-Z]{3})"', builder.split("const PART_OF = {")[1].split("}")[0])}
    codes = {m[2].zfill(3): m[1] for m in re.finditer(
        r"([A-Z]{3}):(\d+)", builder.split("const NUMERIC = {")[1].split("}")[0])}
    atlas = json.loads(path.read_text(encoding="utf-8"))
    (sx, sy), (tx, ty) = atlas["transform"]["scale"], atlas["transform"]["translate"]
    arcs = []
    for arc in atlas["arcs"]:
        x = y = 0
        line = []
        for dx, dy, *_ in arc:
            x, y = x + dx, y + dy
            line.append((x * sx + tx, y * sy + ty))
        arcs.append(line)

    def ring(indexes: list[int]) -> list:
        points: list = []
        for i in indexes:
            line = arcs[i] if i >= 0 else arcs[~i][::-1]
            points += line[1:] if points else line
        return points

    outlines: dict[str, list] = {}
    for shape in atlas["objects"]["countries"]["geometries"]:
        code = part_of.get(shape["properties"]["name"]) or codes.get(shape.get("id"))
        if not code or not shape.get("arcs"):
            continue
        polygons = shape["arcs"] if shape["type"] == "MultiPolygon" else [shape["arcs"]]
        outlines.setdefault(code, []).extend([ring(r) for r in polygon] for polygon in polygons)
    return outlines


# ------------------------------------------------------------------- the check

def filled(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def is_url(value: Any) -> bool:
    return isinstance(value, str) and bool(re.match(r"^https?://\S+$", value.strip()))


def position_of(record: Any) -> tuple[float, float] | None:
    values = [record.get("lat"), record.get("lng")] if isinstance(record, dict) else [None]
    if any(type(v) not in (int, float) or not math.isfinite(v) for v in values):
        return None
    lat, lng = values
    return (lat, lng) if abs(lat) <= 90 and abs(lng) <= 180 else None


def is_whole(place: dict) -> bool:
    """Whether the country itself is the answer."""
    return place.get("answer") == "country"


def check_place(place: dict, rules: ScopeRules, outlines: dict) -> Iterable[tuple[str, str]]:
    ready = is_whole(place) or any(place.get(field) is not None for field in ("forbidden", "clues"))
    # Each clue of a ready record has its own page; the others say when they were read.
    for field in ("key", "nameAr", "nameEn", "countryAr", "countryIso3", *(() if ready else ("asOf",))):
        if not filled(place.get(field)):
            yield "FIELD_MISSING", field
    for text in texts_in(place):
        if not is_url(text) and mentions_israel(text):
            yield "MENTIONS_ISRAEL", text
    code = place.get("countryIso3")
    if code == "ISR":
        yield "MENTIONS_ISRAEL", "countryIso3"
    if code not in rules.countries:
        yield "OUTSIDE_SCOPE", f"{code} is not a country of this Scope"
    if code in rules.not_asked:
        yield "NOT_ASKED", f"{code} is on the map and never the answer"
    if place.get("answer", "landmark") not in ("country", "landmark"):
        yield "ANSWER_INVALID", f"{place['answer']!r} is neither country nor landmark"
    # What the place is, and what a model writes the clues from when the record has none.
    if not re.match(r"^https://(ar|en)\.wikipedia\.org/wiki/\S+$", str(place.get("article"))):
        yield "ARTICLE_MISSING", "article needs an Arabic or English Wikipedia address"

    if is_whole(place):
        if place.get("nameAr") != place.get("countryAr"):
            yield "ANSWER_INVALID", "a country is named after itself: nameAr is not countryAr"
        if code in LANDMARK_ONLY:
            yield "LANDMARK_ONLY", f"{code} is asked by a landmark in it"
        drawn = rules.map_file["countries"].get(code)
        if drawn and not touch(drawn["box"], rules.map_file["phoneBox"]):
            yield "OUTSIDE_MAP", f"no part of {code} is in the phone's frame"
    else:
        yield from check_landmark(place, rules, outlines)
    if ready:
        yield from check_words(place)
    if is_whole(place) or place.get("photo") is not None:
        yield from check_photo(place.get("photo"))


def touch(one: list[float], other: list[float]) -> bool:
    """Whether two boxes of x, y, width, height share any room."""
    return all(one[i] < other[i] + other[i + 2] and other[i] < one[i] + one[i + 2] for i in (0, 1))


def check_landmark(place: dict, rules: ScopeRules, outlines: dict) -> Iterable[tuple[str, str]]:
    telling = place.get("telling")
    if not (isinstance(telling, list) and telling and all(filled(word) for word in telling)):
        yield "FIELD_MISSING", "telling"
    city = place.get("city")
    if city is not None and not (isinstance(city, dict) and filled(city.get("label")) and city.get("forms")):
        yield "FIELD_MISSING", "city"
    second = place.get("secondSource")
    checked_at = position_of(second)
    if not is_url(place.get("positionSource")):
        yield "SOURCE_MISSING", "positionSource"
    if not checked_at or not is_url(second.get("url")):
        yield "SOURCE_MISSING", "secondSource needs url, lat and lng"
    elif second["url"] == place.get("positionSource"):
        yield "SOURCE_MISSING", "secondSource is the first source again"
    spot = position_of(place)
    if not spot:
        yield "POSITION_INVALID", f"{place.get('lat')!r}, {place.get('lng')!r}"
    else:
        yield from check_position(spot, checked_at, place.get("countryIso3"), rules, outlines)


def check_position(spot, checked_at, code, rules, outlines) -> Iterable[tuple[str, str]]:
    own = outlines.get(code, [])
    if not own:
        yield "OUTSIDE_COUNTRY", f"no outline for {code}"
    elif not inside(*spot, own):
        other = next((c for c, shape in outlines.items() if c != code and inside(*spot, shape)), None)
        off = shore_km(*spot, own)
        if other or off > SHORE_KM:
            yield "OUTSIDE_COUNTRY", f"{off:.0f} km outside {code}" + (f", in {other}" if other else "")
    x, y = project(rules.map_file["projection"], *spot)
    left, top, width, height = rules.map_file["phoneBox"]
    if not (left <= x <= left + width and top <= y <= top + height):
        yield "OUTSIDE_MAP", f"lands at {x:.0f}, {y:.0f} of the phone's frame"
    if checked_at and distance_km(spot, checked_at) > SOURCES_AGREE_KM:
        yield "SOURCES_DISAGREE", f"{distance_km(spot, checked_at):.0f} km apart"


def spellings_of(word: dict, place: dict) -> list[str]:
    """A forbidden word as the game compares it: its own spellings, and those the engine adds."""
    families, people = read_known_words()
    plain = lambda text: re.sub("^ال(?=.)", "", " ".join(words_of(text)))  # noqa: E731
    label = word["label"]
    known = next((row for row in families if plain(label) in map(plain, row)), [])
    return [label, *word["forms"], *known,
            *(people.get(place.get("countryIso3"), []) if label == place.get("countryAr") else [])]


def check_words(place: dict) -> Iterable[tuple[str, str]]:
    """The words of a ready record. Half of them is a mistake."""
    forbidden, clues = (part if isinstance(part, list) else [] for part in (place.get("forbidden"), place.get("clues")))
    whole_clues = len(clues) == CLUES and all(isinstance(c, dict) and filled(c.get("text")) for c in clues)
    whole_words = len(forbidden) in FORBIDDEN and all(
        isinstance(w, dict) and filled(w.get("label")) and isinstance(w.get("forms"), list)
        and w["forms"] and all(map(filled, w["forms"])) for w in forbidden)
    if not whole_clues:
        yield "NOT_READY", f"needs {CLUES} clues, each with its text"
    if not whole_words:
        yield "NOT_READY", "needs 3-5 forbidden words, each with its spellings"
    if not (whole_clues and whole_words):
        return

    spelled = {word["label"]: spellings_of(word, place) for word in forbidden}
    said_in = lambda text, words: next((f for w in words for f in spelled[w] if holds(text, f)), None)  # noqa: E731
    for word, forms in spelled.items():
        if not any(re.search("[a-z]", form, re.I) for form in forms):
            yield "ENGLISH_SPELLING_MISSING", f"«{word}»"
    others = [word for word in spelled if word != place.get("countryAr")]
    if len(others) == len(spelled):
        yield "SAYABLE", f"«{place.get('countryAr')}» is not among the forbidden words"
    if is_whole(place):
        photo = place.get("photo")
        sight = photo.get("nameAr") if isinstance(photo, dict) else None
        if filled(sight) and not said_in(sight, others):
            yield "SAYABLE", f"«{sight}» in the photo gives the country away and is not forbidden"
    else:
        city = place.get("city")
        for text in [*(place.get("telling") or []), *([city.get("label")] if isinstance(city, dict) else [])]:
            if filled(text) and not said_in(text, spelled):
                yield "SAYABLE", f"«{text}» gives the place away and is not forbidden"

    for number, clue in enumerate(clues, 1):
        text = clue["text"]
        if not re.match(r"^https://\S+$", str(clue.get("source"))) or len(str(clue.get("quote") or "")) < QUOTE_MIN_CHARS:
            yield "CLUE_UNPROVED", f"clue {number} needs its https page and that page's own words"
        if len(text) > CLUE_MAX_CHARS:
            yield "CLUE_WORDING", f"clue {number} is {len(text)} characters, over {CLUE_MAX_CHARS}"
        if re.search("[٠-٩۰-۹]", text):
            yield "CLUE_WORDING", f"clue {number} needs the digits 1234"
        for word in GENDERED.intersection(words_of(text)):
            yield "CLUE_WORDING", f"clue {number} speaks as a man or a woman: «{word}»"
        said = said_in(text, spelled)
        if said:
            yield "CLUE_HOLDS_FORBIDDEN", f"«{said}» in «{text}»"


def check_photo(photo: Any) -> Iterable[tuple[str, str]]:
    photo = photo if isinstance(photo, dict) else {}
    for field in ("nameAr", "nameEn", "mustShow"):
        if not filled(photo.get(field)):
            yield "PHOTO_INCOMPLETE", f"photo needs {field}"
    # The search asks this page which sight is meant.
    if not re.match(r"^https://[a-z-]+\.wikipedia\.org/wiki/\S+$", str(photo.get("article"))):
        yield "PHOTO_INCOMPLETE", "photo.article needs a Wikipedia address"
    if photo.get("mustNotShow") is not None and not filled(photo["mustNotShow"]):
        yield "PHOTO_INCOMPLETE", "photo.mustNotShow is one sentence"


def check_places(places: list[dict], rules: ScopeRules, outlines: dict) -> list[Problem]:
    problems = [Problem(str(p.get("key")), code, detail)
                for p in places for code, detail in check_place(p, rules, outlines)]
    told: dict[str, str] = {}
    for i, place in enumerate(places):
        clues = place.get("clues") if isinstance(place.get("clues"), list) else []
        for text in filter(filled, (clue.get("text") for clue in clues if isinstance(clue, dict))):
            first = told.setdefault(" ".join(words_of(text)), str(place.get("key")))
            if first != str(place.get("key")):
                problems.append(Problem(str(place.get("key")), "DUPLICATE_CLUE", f"«{text}» is in {first} too"))
        for other in places[:i]:
            key, pair = str(place.get("key")), f"with {other.get('key')}"
            if place.get("countryIso3") == other.get("countryIso3") and (is_whole(place) or is_whole(other)):
                problems.append(Problem(key, "COUNTRY_ASKED_TWICE", pair))
            if place.get("key") == other.get("key"):
                problems.append(Problem(key, "DUPLICATE_KEY", pair))
            if any(filled(place.get(f)) and filled(other.get(f))
                   and words_of(place[f]) == words_of(other[f]) for f in ("nameAr", "nameEn")):
                problems.append(Problem(key, "DUPLICATE_NAME", pair))
            here, there = position_of(place), position_of(other)
            if here and there and distance_km(here, there) < rules.same_pin_km:
                problems.append(Problem(key, "SAME_PIN", f"{distance_km(here, there):.0f} km from {other.get('key')}, under {rules.same_pin_km:.0f}"))
    return problems


def main(argv: list[str]) -> int:
    files = [Path(a) for a in argv] or sorted(PLACES.glob("*/places.json"))
    if not files:
        print("no places.json found", file=sys.stderr)
        return 1
    rules, outlines = read_scope_rules(), read_outlines()
    failed = False
    seen: dict[str, str] = {}
    for file in files:
        scope = file.resolve().parent.name
        if scope not in rules:
            print(f"{file}: «{scope}» is not a Scope of this World", file=sys.stderr)
            return 1
        places = json.loads(file.read_text(encoding="utf-8")).get("places") or []
        problems = check_places(places, rules[scope], outlines)
        if not places:
            problems.append(Problem("-", "EMPTY_LIST", str(file)))
        for place in places:
            key = str(place.get("key"))
            if key in seen:
                problems.append(Problem(key, "DUPLICATE_KEY", f"also in {seen[key]}"))
            seen.setdefault(key, scope)
        countries = {p.get("countryIso3") for p in places}
        whole = sum(map(is_whole, places))
        print(f"{scope}: {len(places)} places in {len(countries)} countries, {whole} of them asked whole, "
              f"{len(problems)} problems")
        for problem in problems:
            print(f"  ✗ {problem.key} — {problem.code}: {problem.detail}")
        failed = failed or bool(problems)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
