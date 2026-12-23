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

The forbidden-word check covers clues written into a list. The game's own check
is the backend's `findForbidden`; this one follows the same spec (§3.1).
"""

from __future__ import annotations

import json
import math
import re
import sys
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable, NamedTuple

ROOT = Path(__file__).resolve().parents[2]
MAPS_TS = ROOT / "backend/src/modules/world-content/domain/travel-call-maps.ts"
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
FORBIDDEN = range(3, 6)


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


def words_of(text: str) -> list[str]:
    """Folded words, with letters somebody spaced out joined back together."""
    words: list[str] = []
    spelled = ""
    for word in re.findall(r"[^\W_]+", fold(text).replace("ة", "ه")):
        if len(word) == 1:
            spelled += word
            continue
        if spelled:
            words.append(spelled)
            spelled = ""
        words.append(word)
    return words + ([spelled] if spelled else [])


def bare_forms(word: str) -> set[str]:
    """The word, and what is left after each prefix that can be attached."""
    forms = {word}
    match = re.match(r"^([وف]?)([بلك]?)(ال|ل(?=ل))?", word)
    rest = [word]
    if match:
        for end in {match.end(1), match.end(2), match.end(3) if match.group(3) else 0}:
            rest.append(word[end:])
    for part in rest:
        forms.add(part)
        if part.startswith("ال"):
            forms.add(part[2:])
        if part.startswith("لل"):
            forms.add(part[2:])
    return {form for form in forms if len(form) > 1}


def holds(text: str, form: str) -> bool:
    said, wanted = words_of(text), words_of(form)
    if not wanted:
        return False
    targets = [{word, word[2:] if word.startswith("ال") and len(word) > 3 else word} for word in wanted]
    return any(
        all(bare_forms(said[start + i]) & targets[i] for i in range(len(wanted)))
        for start in range(len(said) - len(wanted) + 1)
    )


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
    rings = {m[1] or m[2]: float(m[3]) for m in re.finditer(
        r"(?:'([a-z-]+)'|\b([a-z]+)): \[(\d+), \d+, \d+\]", distances)}
    rules = {}
    for m in re.finditer(r"(?:'([a-z-]+)'|\b([a-z]+)): \[([^\]]+)\]", countries):
        key = m[1] or m[2]
        rules[key] = ScopeRules(
            countries=set(re.findall(r"'([A-Z]{3})'", m[3])),
            map_file=json.loads((MAP_FILES / f"{key}.json").read_text(encoding="utf-8")),
            same_pin_km=rings[key],
        )
    return rules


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


def check_place(place: dict, rules: ScopeRules, outlines: dict) -> Iterable[tuple[str, str]]:
    for field in ("key", "nameAr", "nameEn", "countryAr", "countryIso3", "asOf"):
        if not filled(place.get(field)):
            yield "FIELD_MISSING", field
    telling = place.get("telling")
    if not (isinstance(telling, list) and telling and all(filled(word) for word in telling)):
        yield "FIELD_MISSING", "telling"
    city = place.get("city")
    if city is not None and not (isinstance(city, dict) and filled(city.get("label")) and city.get("forms")):
        yield "FIELD_MISSING", "city"
    for text in texts_in(place):
        if not is_url(text) and mentions_israel(text):
            yield "MENTIONS_ISRAEL", text
    code = place.get("countryIso3")
    if code == "ISR":
        yield "MENTIONS_ISRAEL", "countryIso3"

    second = place.get("secondSource")
    checked_at = position_of(second)
    if not is_url(place.get("positionSource")):
        yield "SOURCE_MISSING", "positionSource"
    if not checked_at or not is_url(second.get("url")):
        yield "SOURCE_MISSING", "secondSource needs url, lat and lng"
    elif second["url"] == place.get("positionSource"):
        yield "SOURCE_MISSING", "secondSource is the first source again"

    # The engine writes the clues from this page and nothing else.
    if not re.match(r"^https://(ar|en)\.wikipedia\.org/wiki/\S+$", str(place.get("article"))):
        yield "ARTICLE_MISSING", "article needs an Arabic or English Wikipedia address"

    if code not in rules.countries:
        yield "OUTSIDE_SCOPE", f"{code} is not a country of this Scope"
    spot = position_of(place)
    if not spot:
        yield "POSITION_INVALID", f"{place.get('lat')!r}, {place.get('lng')!r}"
    else:
        yield from check_position(spot, checked_at, code, rules, outlines)
    yield from check_writing(place)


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


def check_writing(place: dict) -> Iterable[tuple[str, str]]:
    """Clues and forbidden words are optional; half of them is a mistake."""
    parts = [place.get(field) for field in ("forbidden", "clues", "clueSources")]
    if all(part is None for part in parts):
        return
    forbidden, clues, sources = (part if isinstance(part, list) else [] for part in parts)
    forms = [w.get("forms") if isinstance(w, dict) and filled(w.get("label")) else None for w in forbidden]
    if (len(clues) != CLUES or not all(map(filled, clues)) or len(forbidden) not in FORBIDDEN
            or not all(isinstance(f, list) and f and all(map(filled, f)) for f in forms)
            or not sources or not all(map(is_url, sources))):
        yield "CLUES_INCOMPLETE", "needs 3 clues, 3-5 forbidden words with spellings, and clue sources"
        return
    for clue in clues:
        for word in forbidden:
            hit = next((f for f in [word["label"], *word["forms"]] if holds(clue, f)), None)
            if hit:
                yield "CLUE_HOLDS_FORBIDDEN", f"«{hit}» in «{clue}»"


def check_places(places: list[dict], rules: ScopeRules, outlines: dict) -> list[Problem]:
    problems = [Problem(str(p.get("key")), code, detail)
                for p in places for code, detail in check_place(p, rules, outlines)]
    for i, place in enumerate(places):
        for other in places[:i]:
            key, pair = str(place.get("key")), f"with {other.get('key')}"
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
        print(f"{scope}: {len(places)} places, {len(countries)} countries, {len(problems)} problems")
        for problem in problems:
            print(f"  ✗ {problem.key} — {problem.code}: {problem.detail}")
        failed = failed or bool(problems)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
