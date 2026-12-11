#!/usr/bin/env python3
"""Build the Resident Evil recipe dataset the engine's recipe compositor reads.

Resident Evil combines two items in the inventory into a third (Gunpowder +
High-Grade Gunpowder -> Shotgun Shells). The engine draws one real recipe with
one spot hidden (``domain/recipe-combine.ts``, ``combine-row`` layout); this
script writes the recipes and the item pictures it draws them from.

Sources (fact research 2026-12-11):
  * recipes: Evil Resource's item pages for each title (one page per item,
    "Combine with ... to create ..."), checked for the gunpowder recipes
    against the in-game file "Uses of Gunpowder" as the Resident Evil Wiki
    (Fandom) transcribes it;
  * item pictures: Evil Resource's item renders
    (``/images/data/full/<game>/<slug>.png``, 450x360 on black). They are
    Capcom's game art served by a fan site; rights are recorded as unknown
    (D-012), the same standing as the Minecraft Wiki icons.

Which spot of a recipe may be asked is decided in the engine, not here: the
dataset holds every recipe for a result, because the engine needs them to
prove the hidden spot fits one item only.

Usage:
  python3 ai/scripts/build_resident_evil_recipe_dataset.py --work /tmp/re-recipes
"""
from __future__ import annotations

import argparse
import io
import json
import time
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "content-sources/video-games/resident-evil"
OUT_FILE = OUT_DIR / "recipes.json"
ICON_DIR = OUT_DIR / "recipe-icons"
UA = "Mozilla/5.0 (compatible; akwaan-content-data/1.0; dataset builder)"
SITE = "https://www.evilresource.com"

# One title per dataset: a recipe holds in one game and not the next, and the
# picture prints the title.
GAME = {
    "game": "Resident Evil 2 (2019)",
    "title": "Resident Evil 2 · 2019",
    "site": "resident-evil-2-remake",
    "images": "re2remake",
}

# id -> (English in-game name, Evil Resource section, slug, aliases)
ITEMS: dict[str, tuple[str, str, str, list[str]]] = {
    "gunpowder": ("Gunpowder", "weaponry", "gunpowder", []),
    "gunpowder-large": ("Gunpowder (Large)", "weaponry", "gunpowder-large", []),
    "high-grade-gunpowder-yellow": (
        "High-Grade Gunpowder (Yellow)",
        "weaponry",
        "high-grade-gunpowder-yellow",
        ["High-Grade Gunpowder", "Yellow Gunpowder"],
    ),
    "high-grade-gunpowder-white": (
        "High-Grade Gunpowder (White)",
        "weaponry",
        "high-grade-gunpowder-white",
        ["High-Grade Gunpowder", "White Gunpowder"],
    ),
    "handgun-ammo": ("Handgun Ammo", "weaponry", "handgun-ammo", []),
    "shotgun-shells": ("Shotgun Shells", "weaponry", "shotgun-shells", []),
    "mag-ammo": ("MAG Ammo", "weaponry", "mag-ammo", ["Magnum Ammo"]),
    "acid-rounds": ("Acid Rounds", "weaponry", "acid-rounds", []),
    "submachine-gun-ammo": (
        "Submachine Gun Ammo",
        "weaponry",
        "submachine-gun-ammo",
        ["SMG Ammo"],
    ),
    "battery": ("Battery", "items", "battery", []),
    "electronic-gadget": ("Electronic Gadget", "items", "electronic-gadget", []),
    "detonator": ("Detonator", "items", "detonator", []),
}

GUNPOWDER_FILE = "https://residentevil.fandom.com/wiki/Uses_of_Gunpowder"


def page(section: str, slug: str) -> str:
    return f"{SITE}/{GAME['site']}/{section}/{slug}"


# (id, inputs, result, campaign-only, source page)
RECIPES: list[tuple[str, list[str], str, str | None, str]] = [
    ("handgun-ammo-1", ["gunpowder", "gunpowder"], "handgun-ammo", None,
     page("weaponry", "gunpowder")),
    ("handgun-ammo-2", ["gunpowder", "gunpowder-large"], "handgun-ammo", None,
     page("weaponry", "gunpowder-large")),
    ("handgun-ammo-3", ["gunpowder-large", "gunpowder-large"], "handgun-ammo",
     None, page("weaponry", "gunpowder-large")),
    ("shotgun-shells-1", ["gunpowder", "high-grade-gunpowder-yellow"],
     "shotgun-shells", "Leon", page("weaponry", "high-grade-gunpowder-yellow")),
    ("shotgun-shells-2", ["gunpowder-large", "high-grade-gunpowder-yellow"],
     "shotgun-shells", "Leon", page("weaponry", "high-grade-gunpowder-yellow")),
    ("mag-ammo-1", ["high-grade-gunpowder-yellow", "high-grade-gunpowder-yellow"],
     "mag-ammo", "Leon", page("weaponry", "high-grade-gunpowder-yellow")),
    ("acid-rounds-1", ["gunpowder", "high-grade-gunpowder-white"],
     "acid-rounds", "Claire", page("weaponry", "high-grade-gunpowder-white")),
    ("acid-rounds-2", ["gunpowder-large", "high-grade-gunpowder-white"],
     "acid-rounds", "Claire", page("weaponry", "high-grade-gunpowder-white")),
    ("submachine-gun-ammo-1",
     ["high-grade-gunpowder-white", "high-grade-gunpowder-white"],
     "submachine-gun-ammo", "Claire",
     page("weaponry", "high-grade-gunpowder-white")),
    ("detonator-1", ["battery", "electronic-gadget"], "detonator", None,
     page("items", "detonator")),
]


# Recipes a challenge leaves out, by mechanic key. المرحلة answers from four
# options drawn from this dataset; the Detonator is its only non-ammo result,
# so its options give it away (owner, 2026-12-11).
NOT_FOR: dict[str, list[str]] = {
    "detonator-1": ["marhala"],
}


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def icon_png(raw: bytes, width: int = 360, height: int = 288) -> bytes:
    """The render scaled to the tile's 5:4 shape, smoothly: it is not pixel art."""
    from PIL import Image

    image = Image.open(io.BytesIO(raw)).convert("RGBA")
    image.thumbnail((width, height), Image.LANCZOS)
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 255))
    canvas.paste(image, ((width - image.width) // 2, (height - image.height) // 2), image)
    out = io.BytesIO()
    canvas.convert("RGB").save(out, "PNG", optimize=True)
    return out.getvalue()


def check_tables() -> None:
    for recipe_id, inputs, result, _only, _source in RECIPES:
        for item in [*inputs, result]:
            if item not in ITEMS:
                raise SystemExit(f"{recipe_id}: unknown item {item}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--work", type=Path, required=True,
                        help="download cache, outside the repo")
    parser.add_argument("--skip-icons", action="store_true")
    args = parser.parse_args()
    check_tables()
    args.work.mkdir(parents=True, exist_ok=True)
    ICON_DIR.mkdir(parents=True, exist_ok=True)

    items = {}
    for item_id, (name, section, slug, aliases) in ITEMS.items():
        url = f"{SITE}/images/data/full/{GAME['images']}/{slug}.png"
        entry = {"name": name, "page": page(section, slug)}
        if aliases:
            entry["aliases"] = aliases
        target = ICON_DIR / f"{item_id}.png"
        if not args.skip_icons:
            cached = args.work / f"{slug}.png"
            if not cached.exists():
                cached.write_bytes(fetch(url))
                time.sleep(0.5)
            target.write_bytes(icon_png(cached.read_bytes()))
        if target.exists():
            entry["icon"] = f"recipe-icons/{item_id}.png"
            entry["iconSource"] = url
            entry["iconRights"] = "unknown (Capcom game art, via Evil Resource)"
        items[item_id] = entry

    dataset = {
        "version": 1,
        "scopeKey": "resident-evil",
        "game": GAME["game"],
        "title": GAME["title"],
        "layout": "combine-row",
        "retrieved": date.today().isoformat(),
        "sources": [
            {"name": "Evil Resource — Resident Evil 2 Remake items and weaponry",
             "url": f"{SITE}/{GAME['site']}/items"},
            {"name": "Resident Evil Wiki — file «Uses of Gunpowder» (RE2 remake)",
             "url": GUNPOWDER_FILE},
        ],
        "items": items,
        "recipes": [
            {
                "id": recipe_id,
                "inputs": inputs,
                "result": result,
                **({"only": only} if only else {}),
                **({"notFor": NOT_FOR[recipe_id]} if recipe_id in NOT_FOR else {}),
                "source": source,
            }
            for recipe_id, inputs, result, only, source in RECIPES
        ],
    }
    OUT_FILE.write_text(json.dumps(dataset, ensure_ascii=False, indent=2) + "\n",
                        encoding="utf-8")
    print(f"wrote {OUT_FILE.relative_to(ROOT)}: {len(items)} items, "
          f"{len(RECIPES)} recipes")


if __name__ == "__main__":
    main()
