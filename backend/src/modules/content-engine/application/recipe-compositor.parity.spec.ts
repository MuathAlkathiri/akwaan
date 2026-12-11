import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import {
  askableCells,
  craftingSlots,
  CRAFTING_DATASET_PATH,
  shownCells,
  planCraftingItem,
  readCraftingDataset,
} from '../domain/minecraft-crafting';
import { MinecraftCraftingComposer } from './minecraft-crafting-composer.service';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';

/**
 * Minecraft's grid moved onto the general recipe compositor with no change
 * to its picture: these are the SVGs the Minecraft-only composer drew before
 * the move (staging a000a8ed), as SHA-256 of the markup, for fixed seeds.
 */
const BEFORE: Record<string, string> = {
  'parity-1':
    '52510c6bdef48d4d3b81000a385bbc506fe49f944fe86c78130be3006425d35d',
  'parity-2':
    'a0bb2ef4a968c0de16b213863ab2c64be1064a3c2461c317f0447ae8b790afa8',
  'parity-3':
    '57518380a7ec8e4d5ab85556eb04b09789f39430e7eb72731840d24bca71813b',
  'parity-5':
    '7d45c7db34d46d88a89539ac3ca89ea92898933e8312f0ea250c743f8b1ce572',
  'parity-6':
    '21660cf457d3dd1b83f72c4048d2285e610add2ec3d17fa9c39232ad2eb34ffd',
  'parity-7':
    '31e07151fa42b0837d9fafbe4f9a6eaa4541d20c2464b6a5f2205fcab2473210',
};

const STACKED =
  'e2c1f8f28da35b4cb4f53c903d90bdc697d6f6570de10bdeab3eefcfb8d10620';

const ROOT = resolve(__dirname, '../../../../..');
const file = join(ROOT, CRAFTING_DATASET_PATH);

(existsSync(file) ? describe : describe.skip)(
  'Minecraft crafting grid through the recipe compositor',
  () => {
    const dataset = readCraftingDataset(
      JSON.parse(readFileSync(file, 'utf8')) as unknown,
    )!;
    const folder = dirname(file);
    const icons = new Map<string, Buffer>();
    for (const [item, meta] of Object.entries(dataset.items)) {
      if (meta.icon && existsSync(join(folder, meta.icon)))
        icons.set(item, readFileSync(join(folder, meta.icon)));
    }
    const composer = new MinecraftCraftingComposer(new SvgRasterizer());

    it.each(Object.keys(BEFORE))('draws %s exactly as before', (seed) => {
      const plan = planCraftingItem({
        dataset,
        seed,
        takenRecipes: new Set(),
        takenAnswers: new Set(),
        used: new Set(),
      })!;
      const svg = composer.buildSvg(plan, icons);
      expect(createHash('sha256').update(svg).digest('hex')).toBe(BEFORE[seed]);
    });

    it('draws a stacked result (count > 1) exactly as before', () => {
      const recipe = [...dataset.recipes]
        .sort((a, b) => a.id.localeCompare(b.id))
        .find((r) => r.count > 1 && askableCells(r, dataset).length)!;
      const index = askableCells(recipe, dataset)[0];
      const cells = shownCells(craftingSlots(recipe));
      const svg = composer.buildSvg(
        {
          recipe,
          cells,
          missingIndex: index,
          answerItem: cells[index]!,
          answerName: dataset.items[cells[index]!].name,
          resultName: dataset.items[recipe.result].name,
          entityId: 'x',
          gameVersion: dataset.gameVersion,
          sources: dataset.sources,
        },
        icons,
      );
      expect(recipe.count).toBeGreaterThan(1);
      expect(createHash('sha256').update(svg).digest('hex')).toBe(STACKED);
    });
  },
);
