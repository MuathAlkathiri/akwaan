import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { COMPOSED_ENTITY_PREFIX } from './content-identity.policy';

/**
 * Minecraft «طاولة التصنيع» (D-127): the engine draws a real recipe on a 3×3
 * Crafting grid with the result showing and ONE ingredient taken out; the
 * player names the missing ingredient. The model only words the question.
 *
 * The data is the game's own (content-sources/video-games/minecraft/
 * crafting-recipes.json, built by ai/scripts/build_minecraft_crafting_dataset.py).
 * Which slot may be emptied is proved here: exactly one item may fit it.
 */

export const CRAFTING_DATASET_PATH =
  'content-sources/video-games/minecraft/crafting-recipes.json';
export const CRAFTING_SCOPE_KEY = 'minecraft';
export const CRAFTING_FAMILY_KEY = 'crafting-grid';

export interface CraftingItem {
  name: string;
  /** Relative to the dataset's folder. Absent: the item cannot be drawn. */
  icon?: string;
  iconSource?: string;
}

export interface CraftingRecipe {
  id: string;
  result: string;
  count: number;
  type: 'shaped' | 'shapeless';
  pattern?: string[];
  key?: Record<string, string[]>;
  ingredients?: string[][];
}

export interface CraftingDataset {
  game: string;
  gameVersion: string;
  retrieved?: string;
  sources: Array<{ name: string; url: string }>;
  items: Record<string, CraftingItem>;
  recipes: CraftingRecipe[];
}

/** Nine cells, row by row; each holds the item ids that slot accepts. */
export type CraftingSlots = Array<string[] | null>;

export interface CraftingItemPlan {
  recipe: CraftingRecipe;
  /** The item drawn in each of the nine cells (null = empty in the recipe). */
  cells: Array<string | null>;
  /** The emptied cell, 0–8 row by row. */
  missingIndex: number;
  answerItem: string;
  answerName: string;
  resultName: string;
  entityId: string;
  gameVersion: string;
  sources: CraftingDataset['sources'];
}

/** True for the one family this composer serves. */
export function isCraftingGridSlot(
  scopeKey: string | undefined,
  familyKey: string | null | undefined,
): boolean {
  return scopeKey === CRAFTING_SCOPE_KEY && familyKey === CRAFTING_FAMILY_KEY;
}

/** A dataset as read from disk; anything malformed yields no recipes. */
export function readCraftingDataset(raw: unknown): CraftingDataset | null {
  const value = raw as Partial<CraftingDataset> | null;
  if (!value || typeof value !== 'object') return null;
  if (!value.items || !Array.isArray(value.recipes)) return null;
  const recipes = value.recipes.filter(
    (recipe): recipe is CraftingRecipe =>
      Boolean(recipe) &&
      typeof recipe.id === 'string' &&
      typeof recipe.result === 'string' &&
      ((recipe.type === 'shaped' &&
        Array.isArray(recipe.pattern) &&
        recipe.pattern.length >= 1 &&
        recipe.pattern.length <= 3 &&
        recipe.pattern.every((row) => row.length <= 3) &&
        Boolean(recipe.key)) ||
        (recipe.type === 'shapeless' &&
          Array.isArray(recipe.ingredients) &&
          recipe.ingredients.length >= 1 &&
          recipe.ingredients.length <= 9)),
  );
  return {
    game: value.game ?? 'Minecraft Java Edition',
    gameVersion: value.gameVersion ?? 'unknown',
    retrieved: value.retrieved,
    sources: Array.isArray(value.sources) ? value.sources : [],
    items: value.items,
    recipes,
  };
}

/**
 * The recipe laid on the 3×3 grid the way the Wiki draws it: a shaped
 * pattern centred, a shapeless one filled row by row.
 */
export function craftingSlots(recipe: CraftingRecipe): CraftingSlots {
  const slots: CraftingSlots = Array(9).fill(null);
  if (recipe.type === 'shapeless') {
    (recipe.ingredients ?? []).forEach((options, index) => {
      slots[index] = options;
    });
    return slots;
  }
  const pattern = recipe.pattern ?? [];
  const width = Math.max(...pattern.map((row) => row.length));
  const top = Math.floor((3 - pattern.length) / 2);
  const left = Math.floor((3 - width) / 2);
  pattern.forEach((row, r) => {
    row.split('').forEach((symbol, c) => {
      if (symbol === ' ') return;
      slots[(top + r) * 3 + left + c] = recipe.key?.[symbol] ?? null;
    });
  });
  return slots;
}

/** Cell contents on the grid: an item, nothing, or «anything but X». */
type Cell = string | null | { anyBut: string };

const isWild = (cell: Cell): cell is { anyBut: string } =>
  typeof cell === 'object' && cell !== null;

const accepts = (options: string[] | undefined, cell: Cell): boolean => {
  if (!options) return cell === null;
  if (cell === null) return false;
  if (isWild(cell)) return options.some((item) => item !== cell.anyBut);
  return options.includes(cell);
};

/**
 * Does this grid craft with this recipe? Shaped recipes match anywhere on
 * the grid and mirrored, as in the game; shapeless ones match any layout.
 */
export function gridMatches(cells: Cell[], recipe: CraftingRecipe): boolean {
  const filled = cells
    .map((cell, index) => (cell === null ? -1 : index))
    .filter((index) => index >= 0);
  if (!filled.length) return false;
  if (recipe.type === 'shapeless') {
    const wanted = recipe.ingredients ?? [];
    const given = filled.map((index) => cells[index]);
    if (given.length !== wanted.length) return false;
    const used = new Set<number>();
    const assign = (i: number): boolean => {
      if (i === given.length) return true;
      for (let j = 0; j < wanted.length; j += 1) {
        if (used.has(j) || !accepts(wanted[j], given[i])) continue;
        used.add(j);
        if (assign(i + 1)) return true;
        used.delete(j);
      }
      return false;
    };
    return assign(0);
  }
  const rows = filled.map((index) => Math.floor(index / 3));
  const cols = filled.map((index) => index % 3);
  const top = Math.min(...rows);
  const left = Math.min(...cols);
  const height = Math.max(...rows) - top + 1;
  const width = Math.max(...cols) - left + 1;
  const pattern = recipe.pattern ?? [];
  const patternWidth = Math.max(...pattern.map((row) => row.length));
  if (height !== pattern.length || width !== patternWidth) return false;
  const tryShape = (mirror: boolean): boolean => {
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        const pc = mirror ? width - 1 - c : c;
        const symbol = pattern[r][pc] ?? ' ';
        const options = symbol === ' ' ? undefined : recipe.key?.[symbol];
        if (!accepts(options, cells[(top + r) * 3 + left + c])) return false;
      }
    }
    return true;
  };
  return tryShape(false) || tryShape(true);
}

/** What the grid shows in each cell: the one item a player pictures. */
export function shownCells(slots: CraftingSlots): Array<string | null> {
  return slots.map((options) => (options ? options[0] : null));
}

/** The Bow (three Sticks, one taken) is the owner's own example. */
export const MAX_ANSWER_COPIES = 3;

/**
 * The cells that may be emptied: the answer is one item and one only.
 *  - the cell accepts a single item (no Coal/Charcoal, no «any planks»);
 *  - no recipe for the same result takes a different item there;
 *  - the grid without it is not already a recipe for the same result.
 * Every other cell and the result must be drawable.
 */
export function askableCells(
  recipe: CraftingRecipe,
  dataset: CraftingDataset,
): number[] {
  const slots = craftingSlots(recipe);
  const shown = shownCells(slots);
  const drawable = (item: string | null) =>
    item === null || Boolean(dataset.items[item]?.icon);
  if (!drawable(recipe.result)) return [];
  const siblings = dataset.recipes.filter(
    (other) => other.result === recipe.result,
  );
  const out: number[] = [];
  slots.forEach((options, index) => {
    if (!options || options.length !== 1) return;
    const answer = options[0];
    if (!dataset.items[answer]?.name) return;
    // The question names the result, so a result that names the answer
    // gives it away: the Diamond of a Diamond Pickaxe (screened out as
    // ANSWER_LEAKAGE on staging, 2026-12-05).
    const resultName = dataset.items[recipe.result]?.name ?? recipe.result;
    if (
      normalizeAnswer(resultName).includes(
        normalizeAnswer(dataset.items[answer].name),
      )
    )
      return;
    if (!shown.every((item, i) => i === index || drawable(item))) return;
    // A give-away is not a question: one Gold Nugget missing from eight, or
    // a grid left holding nothing but the answer's own copies.
    const copies = shown.filter((item) => item === answer).length;
    if (copies > MAX_ANSWER_COPIES) return;
    if (!shown.some((item, i) => i !== index && item && item !== answer))
      return;
    const other: Cell[] = shown.map((item, i) =>
      i === index ? { anyBut: answer } : item,
    );
    const empty: Cell[] = shown.map((item, i) => (i === index ? null : item));
    if (siblings.some((sibling) => gridMatches(other, sibling))) return;
    if (siblings.some((sibling) => gridMatches(empty, sibling))) return;
    out.push(index);
  });
  return out;
}

const hash = (value: string): number =>
  parseInt(createHash('sha256').update(value).digest('hex').slice(0, 8), 16);

export const craftingEntityId = (recipeId: string, index: number): string =>
  `${COMPOSED_ENTITY_PREFIX}minecraft-crafting:${recipeId}:${index}`;

/**
 * One question: a recipe and the cell to empty, seeded so a recovered job
 * draws the same. A recipe is used once per batch, an answer once if it can
 * be, and nothing already in the library (`used`) comes back.
 */
export function planCraftingItem(input: {
  dataset: CraftingDataset;
  seed: string;
  takenRecipes: Set<string>;
  takenAnswers: Set<string>;
  used: ReadonlySet<string>;
}): CraftingItemPlan | null {
  const { dataset } = input;
  const choices = dataset.recipes.flatMap((recipe) =>
    input.takenRecipes.has(recipe.result)
      ? []
      : askableCells(recipe, dataset)
          .map((index) => ({ recipe, index }))
          .filter(
            ({ recipe: r, index }) =>
              !input.used.has(craftingEntityId(r.id, index)),
          ),
  );
  if (!choices.length) return null;
  const answerOf = (choice: { recipe: CraftingRecipe; index: number }) =>
    craftingSlots(choice.recipe)[choice.index]![0];
  const fresh = choices.filter(
    (choice) => !input.takenAnswers.has(answerOf(choice)),
  );
  const pool = (fresh.length ? fresh : choices).sort(
    (a, b) =>
      hash(`${input.seed}:${a.recipe.id}:${a.index}`) -
      hash(`${input.seed}:${b.recipe.id}:${b.index}`),
  );
  const { recipe, index } = pool[0];
  const answerItem = answerOf(pool[0]);
  input.takenRecipes.add(recipe.result);
  input.takenAnswers.add(answerItem);
  return {
    recipe,
    cells: shownCells(craftingSlots(recipe)),
    missingIndex: index,
    answerItem,
    answerName: dataset.items[answerItem].name,
    resultName: dataset.items[recipe.result]?.name ?? recipe.result,
    entityId: craftingEntityId(recipe.id, index),
    gameVersion: dataset.gameVersion,
    sources: dataset.sources,
  };
}

/** What the model is told: the facts are fixed, only the words are its. */
export function craftingBrief(plan: CraftingItemPlan): string {
  return [
    `ENGINE-DRAWN CRAFTING GRID (D-127). This slot is ONE candidate about ONE picture, like every other: the engine draws the real Minecraft Java ${plan.gameVersion} recipe for "${plan.resultName}" on a 3×3 Crafting grid, with the result slot showing ${plan.resultName} and ONE ingredient slot left empty. The missing ingredient is "${plan.answerName}". Do not change the recipe or the answer.`,
    `The picture is that drawn grid, so fill the image fields with it exactly: imageSubject "Minecraft Crafting grid: ${plan.resultName}", imageSubjectAr «شبكة Crafting لـ${plan.resultName}», imageKind "other", imageMustNotShow ["${plan.answerName}"], imageAltText «شبكة Crafting لـ${plan.resultName} وفيها خانة ناقصة».`,
    `Write ONE short question in natural Saudi gamer speech (D-126), the way players talk, not a translation: e.g. «وش الناقص عشان تطلع ${plan.resultName}؟» or «وش يروح في الخانة الفاضية؟». Item names stay in English (D-124). Never write "${plan.answerName}" or a hint to it in the question. Never ask what the recipe makes.`,
    `acceptedAnswers: first exactly "${plan.answerName}", then only Arabic-letter spellings of that English name as players type it (e.g. «بليز رود» for Blaze Rod). Never an Arabic translation (not «قضيب البليز», not «عصا»).`,
  ].join('\n    ');
}

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const TEMPLATES = [
  'وش الناقص عشان تطلع {result}؟',
  'وش يروح في الخانة الفاضية؟',
  'كمّل الوصفة: وش الشي الناقص؟',
  'وش ناقصك في الـCrafting عشان تسوي {result}؟',
];

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

/** The model's question where it holds, else a fixed natural one. */
export function settleCraftingPrompt(
  plan: CraftingItemPlan,
  written: unknown,
  seed: string,
  acceptedAnswers: readonly string[] = [plan.answerName],
  /**
   * What tells a question written for ANOTHER slot. The model labels its
   * items by slot, and a batch on staging (2026-12-05) came back one slot
   * off: the grid of a Note Block asked about a Spyglass, the grid of a
   * Diamond Sword asked what a Furnace makes. The grid and the answer are the
   * engine's and stayed right; only the words moved.
   */
  context: {
    /** Every item name of the dataset. */
    itemNames?: readonly string[];
    /** The acceptedAnswers the model wrote beside this prompt. */
    writtenAnswers?: unknown;
  } = {},
): { prompt: string; source: 'model' | 'template'; reason?: string } {
  const fallback = (reason: string) => ({
    prompt: TEMPLATES[hash(seed) % TEMPLATES.length].replace(
      '{result}',
      plan.resultName,
    ),
    source: 'template' as const,
    reason,
  });
  const prompt = text(written);
  if (!prompt) return fallback('PROMPT_EMPTY');
  if (prompt.length > 120) return fallback('PROMPT_TOO_LONG');
  if (!/[؀-ۿ]/.test(prompt)) return fallback('PROMPT_NOT_ARABIC');
  const folded = normalizeAnswer(prompt);
  if (
    acceptedAnswers
      .map((answer) => normalizeAnswer(answer))
      .some((answer) => answer.length >= 2 && folded.includes(answer))
  )
    return fallback('PROMPT_STATES_ANSWER');
  // «وش الناتج» is the question D-127 retired.
  if (/الناتج|وش يطلع|وش تسوي هذ/.test(prompt))
    return fallback('PROMPT_ASKS_RESULT');
  // The answer the model wrote beside it is another slot's answer.
  const written0 = Array.isArray(context.writtenAnswers)
    ? text(context.writtenAnswers[0])
    : '';
  if (
    written0 &&
    /[A-Za-z]/.test(written0) &&
    normalizeAnswer(written0) !== normalizeAnswer(plan.answerName) &&
    !isLatinVariantOf(written0, plan.answerName)
  )
    return fallback('PROMPT_FROM_OTHER_SLOT');
  // It names an item that is not this recipe's result.
  const result = normalizeAnswer(plan.resultName);
  const namesOther = (context.itemNames ?? []).some((name) => {
    const other = normalizeAnswer(name);
    return (
      other.length >= 3 &&
      other !== result &&
      !result.includes(other) &&
      new RegExp(`(^|[^a-z])${escapeRegExp(other)}($|[^a-z])`).test(folded)
    );
  });
  if (namesOther) return fallback('PROMPT_NAMES_OTHER_ITEM');
  // A missing-slot question names the result or the empty slot.
  if (
    !folded.includes(result) &&
    !/ناقص|الخانه|الخانة|الفاضي|الوصفه|الوصفة|crafting/i.test(prompt)
  )
    return fallback('PROMPT_NOT_A_GRID_QUESTION');
  return { prompt, source: 'model' };
}

/*
 * Accepted answers (D-102 fairness, D-124 English names): the English name,
 * and Arabic-letter spellings of it — «بليز رود» — but never a translation
 * («قضيب البليز»). A spelling is told from a translation by its consonants:
 * a transliteration keeps the English name's consonants, a translation does
 * not.
 */
const AR_CONSONANT: Record<string, string> = {
  ب: 'b',
  ت: 't',
  ث: 's',
  ج: 'g',
  ح: 'h',
  خ: 'k',
  د: 'd',
  ذ: 'z',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 's',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  غ: 'g',
  ف: 'f',
  ق: 'g',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  پ: 'b',
  گ: 'g',
  ڤ: 'f',
};

function latinSkeleton(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/ck/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/sh|ch/g, 's')
    .replace(/th/g, 's')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/x/g, 'ks')
    .replace(/[aeiouyw]/g, '')
    .replace(/c|q/g, 'k')
    .replace(/p/g, 'b')
    .replace(/v/g, 'f')
    .replace(/j/g, 'g')
    .replace(/(.)\1+/g, '$1');
}

function arabicSkeleton(name: string): string {
  return [...name]
    .map((char) => AR_CONSONANT[char] ?? '')
    .join('')
    .replace(/(.)\1+/g, '$1');
}

function lcs(a: string, b: string): number {
  const row = Array(b.length + 1).fill(0);
  for (const ch of a) {
    let prev = 0;
    for (let j = 1; j <= b.length; j += 1) {
      const keep = row[j];
      row[j] = ch === b[j - 1] ? prev + 1 : Math.max(row[j], row[j - 1]);
      prev = keep;
    }
  }
  return row[b.length];
}

/** «بليز رود» is Blaze Rod spelled in Arabic letters; «قضيب البليز» is not. */
export function isArabicSpellingOf(alias: string, english: string): boolean {
  const ar = arabicSkeleton(alias);
  const en = latinSkeleton(english);
  if (!ar || !en) return false;
  const common = lcs(ar, en);
  return common / ar.length >= 0.75 && common / en.length >= 0.5;
}

/** «Redstone» for Redstone Dust, «Ender Eye» for Eye of Ender. */
export function isLatinVariantOf(alias: string, english: string): boolean {
  const a = latinSkeleton(alias);
  const en = latinSkeleton(english);
  if (!a || !en) return false;
  const common = lcs(a, en);
  return common / a.length >= 0.8 && common / en.length >= 0.5;
}

export function settleCraftingAcceptedAnswers(
  plan: CraftingItemPlan,
  written: unknown,
  otherNames: readonly string[],
  cap = 10,
): string[] {
  const others = new Set(
    otherNames
      .filter((name) => name !== plan.answerName)
      .map((name) => normalizeAnswer(name)),
  );
  const out = [plan.answerName];
  const seen = new Set([normalizeAnswer(plan.answerName)]);
  for (const alias of Array.isArray(written) ? written : []) {
    const value = text(alias);
    const key = normalizeAnswer(value);
    if (!value || value.length > 40 || seen.has(key) || others.has(key))
      continue;
    const arabic = /[؀-ۿ]/.test(value);
    const keep = arabic
      ? isArabicSpellingOf(value, plan.answerName)
      : isLatinVariantOf(value, plan.answerName);
    if (!keep) continue;
    seen.add(key);
    out.push(value);
    if (out.length >= cap) break;
  }
  return out;
}

export function craftingClaim(plan: CraftingItemPlan): string {
  return `In Minecraft Java ${plan.gameVersion}, the crafting recipe for ${plan.resultName} (${plan.recipe.id}) takes ${plan.answerName} in the emptied slot, and no other item fits it.`;
}
