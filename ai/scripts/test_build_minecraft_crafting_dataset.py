"""Pure parts of the Minecraft crafting dataset builder (no network)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from build_minecraft_crafting_dataset import expand, item_name, shown_first  # noqa: E402


class ExpandTest(unittest.TestCase):
    def test_resolves_nested_tags_and_lists(self):
        tags = {
            "minecraft:planks": ["minecraft:oak_planks", "#minecraft:fancy"],
            "minecraft:fancy": ["minecraft:cherry_planks"],
        }
        self.assertEqual(
            expand("#minecraft:planks", tags),
            ["minecraft:oak_planks", "minecraft:cherry_planks"],
        )
        self.assertEqual(
            expand(["minecraft:coal", "minecraft:charcoal"], tags),
            ["minecraft:coal", "minecraft:charcoal"],
        )

    def test_familiar_item_leads_a_slot(self):
        self.assertEqual(
            shown_first(["minecraft:dark_oak_log", "minecraft:oak_log"]),
            ["minecraft:oak_log", "minecraft:dark_oak_log"],
        )

    def test_names_come_from_the_game_language_file(self):
        lang = {"item.minecraft.blaze_rod": "Blaze Rod", "block.minecraft.tnt": "TNT"}
        self.assertEqual(item_name("minecraft:blaze_rod", lang), "Blaze Rod")
        self.assertEqual(item_name("minecraft:tnt", lang), "TNT")


if __name__ == "__main__":
    unittest.main()
