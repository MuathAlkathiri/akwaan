import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
  CRAFTING_DATASET_PATH,
  askableCells,
  craftingBrief,
  craftingSlots,
  gridMatches,
  isArabicSpellingOf,
  isCraftingGridSlot,
  isLatinVariantOf,
  planCraftingItem,
  readCraftingDataset,
  settleCraftingAcceptedAnswers,
  settleCraftingPrompt,
  shownCells,
  type CraftingDataset,
  type CraftingItemPlan,
  type CraftingRecipe,
} from './minecraft-crafting';

const ROOT = resolve(__dirname, '../../../../..');
const dataset = readCraftingDataset(
  JSON.parse(readFileSync(resolve(ROOT, CRAFTING_DATASET_PATH), 'utf8')),
)!;
const recipe = (id: string) => dataset.recipes.find((r) => r.id === id)!;
const askedItems = (id: string) => {
  const slots = craftingSlots(recipe(id));
  return askableCells(recipe(id), dataset).map((i) => slots[i]![0]);
};

describe('Minecraft crafting dataset (D-127)', () => {
  it('holds the game recipes and an icon for every drawn item', () => {
    expect(dataset.gameVersion).toBe('26.3');
    expect(dataset.recipes.length).toBeGreaterThan(60);
    for (const r of dataset.recipes) {
      expect(dataset.items[r.result]?.icon).toBeTruthy();
      for (const item of shownCells(craftingSlots(r)))
        if (item) expect(dataset.items[item]?.icon).toBeTruthy();
    }
  });

  it('lays a shaped recipe as the game shows it', () => {
    // [" B ", "D#D", "###"]
    expect(shownCells(craftingSlots(recipe('enchanting_table')))).toEqual([
      null,
      'minecraft:book',
      null,
      'minecraft:diamond',
      'minecraft:obsidian',
      'minecraft:diamond',
      'minecraft:obsidian',
      'minecraft:obsidian',
      'minecraft:obsidian',
    ]);
  });
});

describe('which slot may be emptied', () => {
  it('asks the owner examples: the Book of an Enchanting Table, a Stick of a Bow', () => {
    expect(askedItems('enchanting_table')).toContain('minecraft:book');
    expect(askedItems('bow')).toContain('minecraft:stick');
    expect(askedItems('dispenser')).toContain('minecraft:bow');
  });

  it('never empties a slot that takes alternatives', () => {
    // Torch takes Coal or Charcoal; a Furnace any stone crafting material;
    // a Mushroom Stew any two mushrooms.
    const torch: CraftingRecipe = {
      id: 'torch',
      result: 'minecraft:bow',
      count: 4,
      type: 'shaped',
      pattern: ['X', '#'],
      key: {
        X: ['minecraft:coal', 'minecraft:charcoal'],
        '#': ['minecraft:stick'],
      },
    };
    const slots = craftingSlots(torch);
    expect(askableCells(torch, dataset).map((i) => slots[i]![0])).toEqual([
      'minecraft:stick',
    ]);
    expect(askedItems('mushroom_stew')).toEqual(['minecraft:bowl']);
    expect(askedItems('shield')).toEqual(['minecraft:iron_ingot']);
  });

  it('refuses give-aways: one of many copies, or a grid of nothing else', () => {
    // Golden Carrot: eight Gold Nuggets is a give-away, and the Carrot is
    // in its name.
    expect(askedItems('golden_carrot')).toEqual([]);
    expect(askedItems('bucket')).toEqual([]);
    expect(askedItems('bread')).toEqual([]);
  });

  it('never asks an item the result is named after', () => {
    // «وش الناقص عشان تطلع Diamond Pickaxe؟» answers itself.
    for (const r of dataset.recipes) {
      const result = dataset.items[r.result]!.name.toLowerCase();
      for (const item of askedItems(r.id))
        expect(result).not.toContain(dataset.items[item!]!.name.toLowerCase());
    }
    expect(askedItems('diamond_pickaxe')).not.toContain('minecraft:diamond');
  });

  it('refuses a slot another recipe for the same result fills differently', () => {
    const data: CraftingDataset = {
      ...dataset,
      recipes: [
        ...dataset.recipes,
        // An invented second Bow recipe with Bamboo where a Stick goes.
        {
          id: 'bow_bamboo',
          result: 'minecraft:bow',
          count: 1,
          type: 'shaped',
          pattern: [' #X', 'B X', ' #X'],
          key: {
            '#': ['minecraft:stick'],
            B: ['minecraft:bamboo'],
            X: ['minecraft:string'],
          },
        },
      ],
    };
    const bow = recipe('bow');
    const slots = craftingSlots(bow);
    const middleLeft = 3;
    expect(slots[middleLeft]).toEqual(['minecraft:stick']);
    expect(askableCells(bow, data)).not.toContain(middleLeft);
    expect(askableCells(bow, dataset)).toContain(middleLeft);
  });

  it('matches a shaped recipe mirrored and shifted, as the game does', () => {
    const cells = Array(9).fill(null) as Array<string | null>;
    // Bow mirrored: strings on the left.
    cells[0] = 'minecraft:string';
    cells[1] = 'minecraft:stick';
    cells[3] = 'minecraft:string';
    cells[5] = 'minecraft:stick';
    cells[6] = 'minecraft:string';
    cells[7] = 'minecraft:stick';
    expect(gridMatches(cells, recipe('bow'))).toBe(true);
    cells[7] = null;
    expect(gridMatches(cells, recipe('bow'))).toBe(false);
  });
});

describe('planning a batch', () => {
  it('is seeded, uses each result once and skips what the library holds', () => {
    const plan = () => {
      const takenRecipes = new Set<string>();
      const takenAnswers = new Set<string>();
      return Array.from({ length: 10 }, (_, i) =>
        planCraftingItem({
          dataset,
          seed: `job:${i}`,
          takenRecipes,
          takenAnswers,
          used: new Set(),
        }),
      );
    };
    const first = plan();
    expect(first.map((p) => p?.entityId)).toEqual(
      plan().map((p) => p?.entityId),
    );
    expect(new Set(first.map((p) => p!.recipe.result)).size).toBe(10);
    expect(new Set(first.map((p) => p!.answerItem)).size).toBe(10);
    const again = planCraftingItem({
      dataset,
      seed: 'job:0',
      takenRecipes: new Set(),
      takenAnswers: new Set(),
      used: new Set([first[0]!.entityId]),
    });
    expect(again!.entityId).not.toBe(first[0]!.entityId);
  });
});

describe('words and answers', () => {
  const plan = {
    recipe: recipe('brewing_stand'),
    cells: [],
    missingIndex: 1,
    answerItem: 'minecraft:blaze_rod',
    answerName: 'Blaze Rod',
    resultName: 'Brewing Stand',
    entityId: 'x',
    gameVersion: '26.3',
    sources: [],
  } as unknown as CraftingItemPlan;

  it('keeps the English name first and Arabic spellings, never a translation', () => {
    expect(
      settleCraftingAcceptedAnswers(
        plan,
        ['بليز رود', 'قضيب البليز', 'عصا البليز', 'blaze rods', 'Stick'],
        ['Stick', 'Blaze Rod'],
      ),
    ).toEqual(['Blaze Rod', 'بليز رود', 'blaze rods']);
  });

  it('tells a spelling from a translation by its consonants', () => {
    expect(isArabicSpellingOf('ستيك', 'Stick')).toBe(true);
    expect(isArabicSpellingOf('عصا', 'Stick')).toBe(false);
    expect(isArabicSpellingOf('ردستون', 'Redstone Dust')).toBe(true);
    expect(isArabicSpellingOf('كوارتز', 'Nether Quartz')).toBe(true);
    expect(isArabicSpellingOf('كتاب', 'Book')).toBe(false);
    expect(isArabicSpellingOf('بوك', 'Book')).toBe(true);
    expect(isLatinVariantOf('Redstone', 'Redstone Dust')).toBe(true);
    expect(isLatinVariantOf('Ender Eye', 'Eye of Ender')).toBe(true);
    expect(isLatinVariantOf('Diamond', 'Blaze Rod')).toBe(false);
  });

  it('keeps a natural question and replaces one that names the answer or asks the result', () => {
    expect(
      settleCraftingPrompt(plan, 'وش الناقص عشان تطلع Brewing Stand؟', 's'),
    ).toEqual({
      prompt: 'وش الناقص عشان تطلع Brewing Stand؟',
      source: 'model',
    });
    expect(
      settleCraftingPrompt(plan, 'حط Blaze Rod في الخانة؟', 's').reason,
    ).toBe('PROMPT_STATES_ANSWER');
    expect(
      settleCraftingPrompt(plan, 'وش الناتج من هذا الترتيب؟', 's').reason,
    ).toBe('PROMPT_ASKS_RESULT');
    expect(settleCraftingPrompt(plan, '', 's').prompt).toMatch(/[؟]$/);
  });

  it('drops words the model wrote for another slot (staging, 2026-12-05)', () => {
    const itemNames = Object.values(dataset.items).map((item) => item.name);
    const settle = (prompt: string, writtenAnswers?: string[]) =>
      settleCraftingPrompt(plan, prompt, 's', ['Blaze Rod'], {
        itemNames,
        writtenAnswers,
      });
    // The grid of a Note Block came back asking about a Spyglass.
    expect(settle('وش الناقص عشان تطلع Spyglass؟').reason).toBe(
      'PROMPT_NAMES_OTHER_ITEM',
    );
    // The grid of a Diamond Sword came back with a Furnace question.
    expect(settle('وش يصير هذا إذا طبخته؟').reason).toBe(
      'PROMPT_NOT_A_GRID_QUESTION',
    );
    // Beside it, the model had written another slot's answer.
    expect(settle('وش يروح في الخانة الفاضية؟', ['Copper Ingot']).reason).toBe(
      'PROMPT_FROM_OTHER_SLOT',
    );
    // The right words for this grid are kept.
    expect(settle('وش الناقص عشان تطلع Brewing Stand؟', ['Blaze Rod'])).toEqual(
      { prompt: 'وش الناقص عشان تطلع Brewing Stand؟', source: 'model' },
    );
    expect(
      settle('وش يروح في الخانة الفاضية؟', ['blaze rods', 'بليز رود']).source,
    ).toBe('model');
    // The fallback names this grid's result.
    expect(settle('وش الناقص عشان تطلع Spyglass؟').prompt).not.toContain(
      'Spyglass',
    );
  });

  it('briefs the model with the fixed answer and the wording rules', () => {
    const brief = craftingBrief(plan);
    expect(brief).toContain('"Blaze Rod"');
    expect(brief).toContain('D-126');
    expect(brief).toContain('Never ask what the recipe makes');
  });

  it('gives the القنبلة image fields a subject, never "no picture"', () => {
    // Every القنبلة item names one picture (the schema requires
    // imageSubject). A brief that said "do not describe a picture" left the
    // model torn on these slots: three staging batches of 20 failed with
    // 21 items or an empty imageSubject (2026-12-05).
    const brief = craftingBrief(plan);
    expect(brief).toContain(
      'imageSubject "Minecraft Crafting grid: Brewing Stand"',
    );
    expect(brief).toContain('imageMustNotShow ["Blaze Rod"]');
    expect(brief).toContain('ONE candidate about ONE picture');
    expect(brief).not.toMatch(/do not (choose|describe) a picture/i);
  });

  it('serves the Minecraft crafting-grid family only', () => {
    expect(isCraftingGridSlot('minecraft', 'crafting-grid')).toBe(true);
    expect(isCraftingGridSlot('gta', 'crafting-grid')).toBe(false);
    expect(isCraftingGridSlot('minecraft', 'mob-drops')).toBe(false);
  });
});
