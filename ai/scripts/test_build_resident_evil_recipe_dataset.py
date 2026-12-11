"""Offline checks of the Resident Evil recipe tables (no network)."""
from __future__ import annotations

import importlib.util
import io
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "build_resident_evil_recipe_dataset",
    Path(__file__).with_name("build_resident_evil_recipe_dataset.py"),
)
builder = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(builder)  # type: ignore[union-attr]


class RecipeTables(unittest.TestCase):
    def test_every_recipe_names_known_items(self) -> None:
        builder.check_tables()

    def test_recipe_ids_are_unique(self) -> None:
        ids = [recipe[0] for recipe in builder.RECIPES]
        self.assertEqual(len(ids), len(set(ids)))

    def test_every_recipe_has_two_or_three_inputs_and_a_source(self) -> None:
        for recipe_id, inputs, _result, _only, source in builder.RECIPES:
            self.assertIn(len(inputs), (2, 3), recipe_id)
            self.assertTrue(source.startswith("https://"), recipe_id)

    def test_left_out_recipes_name_real_recipes(self) -> None:
        ids = {recipe[0] for recipe in builder.RECIPES}
        for recipe_id, mechanics in builder.NOT_FOR.items():
            self.assertIn(recipe_id, ids)
            self.assertTrue(mechanics)

    def test_icon_keeps_the_tile_shape(self) -> None:
        from PIL import Image

        raw = io.BytesIO()
        Image.new("RGB", (450, 360), (10, 200, 10)).save(raw, "PNG")
        out = Image.open(io.BytesIO(builder.icon_png(raw.getvalue())))
        self.assertEqual(out.size, (360, 288))


if __name__ == "__main__":
    unittest.main()
