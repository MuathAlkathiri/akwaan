#!/usr/bin/env python3
"""Build the Minecraft crafting dataset the engine's crafting-grid composer reads.

Sources (D-127):
  * recipes and item tags: the game's own data files, as extracted by
    misode/mcmeta (tag ``<version>-data``), so a recipe is what the game runs;
  * English names: the game's ``en_us.json`` (mcmeta ``<version>-assets``);
  * item icons: minecraft.wiki ``Invicon_<Name>`` files, scaled 4x with
    nearest-neighbour so the pixels stay sharp when the engine draws them.

Every recipe whose result is in ``ASKED_RESULTS`` is written, together with
every other recipe for the same result: the engine needs those to prove that
the slot it leaves empty fits one item only. Which slot may be asked is
decided in the engine (``domain/minecraft-crafting.ts``), not here.

Usage:
  python3 ai/scripts/build_minecraft_crafting_dataset.py --version 26.3 \
      --work /tmp/mc-crafting   # downloads land here, outside the repo
"""
from __future__ import annotations

import argparse
import io
import json
import time
import urllib.parse
import urllib.request
import zipfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "content-sources/video-games/minecraft"
OUT_FILE = OUT_DIR / "crafting-recipes.json"
ICON_DIR = OUT_DIR / "crafting-icons"
UA = "akwaan-content-data/1.0 (dataset builder)"

# Recognisable recipes a player has made or seen made. A result is listed
# once; all its recipes are written. Left out on purpose: Lodestone (its
# Netherite Ingot became an Iron Ingot in 1.21.5, so players remember the
# old recipe) and anything whose recipe moved as recently.
ASKED_RESULTS = [
    "enchanting_table", "bow", "bookshelf", "bucket", "anvil", "beacon",
    "brewing_stand", "dispenser", "dropper", "piston", "sticky_piston",
    "hopper", "jukebox", "note_block", "tnt", "cake", "compass", "clock",
    "golden_apple", "shield", "fishing_rod", "crossbow", "ender_chest",
    "ender_eye", "book", "map", "item_frame", "lantern", "soul_lantern",
    "respawn_anchor", "conduit", "spyglass", "observer",
    "daylight_detector", "smoker", "blast_furnace", "cauldron",
    "powered_rail", "detector_rail", "activator_rail", "rail", "minecart",
    "lead", "golden_carrot", "glistering_melon_slice", "fire_charge",
    "end_crystal", "jack_o_lantern", "redstone_torch", "repeater",
    "comparator", "tripwire_hook", "iron_golem_spawn_egg_placeholder",
    "chest_minecart", "hopper_minecart", "tnt_minecart", "furnace_minecart",
    "diamond_sword", "diamond_pickaxe", "iron_sword", "iron_pickaxe",
    "netherite_ingot", "bread", "cookie", "pumpkin_pie", "mushroom_stew",
    "glass_bottle", "flint_and_steel", "shears", "lightning_rod",
    "recovery_compass", "beehive", "loom", "cartography_table",
    "smithing_table", "grindstone", "stonecutter", "fletching_table",
    "armor_stand", "painting", "scaffolding", "target", "sea_lantern",
    "slime_block", "honey_block", "magma_block", "bone_block",
]

# A tag or a list in a recipe key is drawn with one of its items; these are
# the ones a player pictures first.
PREFERRED = [
    "minecraft:oak_planks", "minecraft:oak_log", "minecraft:cobblestone",
    "minecraft:white_wool", "minecraft:coal", "minecraft:oak_slab",
    "minecraft:sand", "minecraft:stone", "minecraft:white_carpet",
]


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def load_game(version: str, work: Path):
    work.mkdir(parents=True, exist_ok=True)
    archive = work / f"{version}-data.zip"
    if not archive.exists():
        archive.write_bytes(fetch(
            f"https://github.com/misode/mcmeta/archive/refs/tags/{version}-data.zip"))
    lang_file = work / f"{version}-en_us.json"
    if not lang_file.exists():
        lang_file.write_bytes(fetch(
            "https://raw.githubusercontent.com/misode/mcmeta/"
            f"{version}-assets/assets/minecraft/lang/en_us.json"))
    recipes, tags = {}, {}
    with zipfile.ZipFile(archive) as zf:
        for name in zf.namelist():
            if "/data/minecraft/recipe/" in name and name.endswith(".json"):
                recipes[Path(name).stem] = json.loads(zf.read(name))
            elif "/data/minecraft/tags/item/" in name and name.endswith(".json"):
                key = name.split("/tags/item/")[1][:-5]
                tags[f"minecraft:{key}"] = json.loads(zf.read(name))["values"]
    return recipes, tags, json.loads(lang_file.read_text())


def expand(ingredient, tags) -> list[str]:
    """Every item an ingredient accepts, tags resolved."""
    if isinstance(ingredient, dict):  # pre-1.21.2 shape, kept for safety
        ingredient = ingredient.get("item") or f"#{ingredient.get('tag')}"
    items = ingredient if isinstance(ingredient, list) else [ingredient]
    out: list[str] = []
    for item in items:
        if item.startswith("#"):
            for value in tags.get(item[1:], []):
                out.extend(expand(value, tags))
        else:
            out.append(item)
    return list(dict.fromkeys(out))


def shown(options: list[str]) -> str:
    for item in PREFERRED:
        if item in options:
            return item
    return options[0]


def shown_first(options: list[str]) -> list[str]:
    """The engine draws a slot's first item, so the familiar one leads."""
    first = shown(options)
    return [first, *[item for item in options if item != first]]


def item_name(item: str, lang: dict) -> str:
    key = item.split(":")[1]
    return lang.get(f"item.minecraft.{key}") or lang.get(f"block.minecraft.{key}") or key


def wiki_icon(name: str) -> tuple[bytes, str] | None:
    """The wiki's inventory icon for an English item name: (bytes, file page)."""
    for ext in ("png", "gif"):
        title = f"File:Invicon_{name.replace(' ', '_')}.{ext}"
        api = ("https://minecraft.wiki/api.php?action=query&prop=imageinfo"
               "&iiprop=url&format=json&titles=" + urllib.parse.quote(title))
        pages = json.loads(fetch(api))["query"]["pages"]
        info = next(iter(pages.values())).get("imageinfo")
        if info:
            time.sleep(0.2)
            return fetch(info[0]["url"]), info[0]["descriptionurl"]
    return None


def scaled_png(raw: bytes, size: int = 64) -> bytes:
    from PIL import Image  # first frame of an animated GIF (Compass, Clock)
    image = Image.open(io.BytesIO(raw))
    image.seek(0)
    image = image.convert("RGBA").resize((size, size), Image.NEAREST)
    out = io.BytesIO()
    image.save(out, format="PNG", optimize=True)
    return out.getvalue()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--version", default="26.3")
    parser.add_argument("--work", type=Path, required=True)
    args = parser.parse_args()
    recipes, tags, lang = load_game(args.version, args.work)

    previous = json.loads(OUT_FILE.read_text())["items"] if OUT_FILE.exists() else {}
    wanted = {f"minecraft:{r}" for r in ASKED_RESULTS}
    rows, items = [], {}
    for recipe_id, recipe in sorted(recipes.items()):
        kind = recipe.get("type", "").removeprefix("minecraft:")
        result = (recipe.get("result") or {}).get("id")
        if kind not in ("crafting_shaped", "crafting_shapeless") or result not in wanted:
            continue
        row = {"id": recipe_id, "result": result,
               "count": recipe["result"].get("count", 1)}
        if kind == "crafting_shaped":
            row["type"] = "shaped"
            row["pattern"] = recipe["pattern"]
            row["key"] = {k: shown_first(expand(v, tags)) for k, v in recipe["key"].items()}
            shown_items = [shown(v) for v in row["key"].values()]
        else:
            row["type"] = "shapeless"
            row["ingredients"] = [shown_first(expand(v, tags)) for v in recipe["ingredients"]]
            shown_items = [shown(v) for v in row["ingredients"]]
        rows.append(row)
        for item in [result, *shown_items]:
            items.setdefault(item, {"name": item_name(item, lang)})
        for options in (row.get("key") or {}).values():
            for item in options:
                items.setdefault(item, {"name": item_name(item, lang)})
        for options in row.get("ingredients") or []:
            for item in options:
                items.setdefault(item, {"name": item_name(item, lang)})

    # Icons only for what can be drawn: results and the item shown per slot.
    drawn = set()
    for row in rows:
        drawn.add(row["result"])
        groups = row["key"].values() if row["type"] == "shaped" else row["ingredients"]
        drawn.update(shown(options) for options in groups)
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    missing_icons = []
    for item in sorted(drawn):
        target = ICON_DIR / f"{item.split(':')[1]}.png"
        meta = items[item]
        if not target.exists():
            got = wiki_icon(meta["name"])
            if not got:
                missing_icons.append(item)
                continue
            target.write_bytes(scaled_png(got[0]))
            meta["iconSource"] = got[1]
        elif previous.get(item, {}).get("iconSource"):
            meta["iconSource"] = previous[item]["iconSource"]
        meta["icon"] = f"crafting-icons/{target.name}"

    for stale in ICON_DIR.glob("*.png"):
        if f"minecraft:{stale.stem}" not in drawn:
            stale.unlink()

    dataset = {
        "version": 1,
        # Read by the engine's recipe compositor to pick how it draws.
        "layout": "minecraft-crafting-grid",
        "game": "Minecraft Java Edition",
        "gameVersion": args.version,
        "retrieved": date.today().isoformat(),
        "sources": [
            {"name": "Minecraft game data (misode/mcmeta)",
             "url": f"https://github.com/misode/mcmeta/tree/{args.version}-data/data/minecraft/recipe"},
            {"name": "Minecraft en_us language file (misode/mcmeta)",
             "url": f"https://github.com/misode/mcmeta/blob/{args.version}-assets/assets/minecraft/lang/en_us.json"},
            {"name": "minecraft.wiki inventory icons", "url": "https://minecraft.wiki/w/Category:Inventory_icons"},
        ],
        "missingIcons": missing_icons,
        "items": dict(sorted(items.items())),
        "recipes": rows,
    }
    OUT_FILE.write_text(json.dumps(dataset, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(rows)} recipes, {len(items)} items, {len(drawn) - len(missing_icons)} icons; "
          f"missing icons: {missing_icons}")


if __name__ == "__main__":
    main()
