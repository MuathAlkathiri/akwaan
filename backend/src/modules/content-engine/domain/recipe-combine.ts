import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { COMPOSED_ENTITY_PREFIX } from './content-identity.policy';
import {
  isArabicSpellingOf,
  isLatinVariantOf,
  sharesWord,
} from './minecraft-crafting';
import type { RecipePicture } from './recipe-picture';

/**
 * Item combining, the way Resident Evil does it: two or three items in the
 * inventory make a third (Gunpowder + High-Grade Gunpowder → Shotgun Shells).
 * The engine draws a real recipe from the Scope's dataset with ONE spot
 * hidden — an ingredient, or the result — and the player names it. The model
 * only words the accepted answers; it never picks the recipe or the picture.
 *
 * A family opts in with `recipeImage: { dataset, hidden }` on the family or
 * one of its templates (`canonical-families.ts`); the dataset says which game
 * and which layout.
 */

export type RecipeHiddenSpot = 'input' | 'result';

export interface CombineItem {
  /** The in-game English name, exactly as the game writes it. */
  name: string;
  /** Relative to the dataset's folder. Absent: the item cannot be drawn. */
  icon?: string;
  iconSource?: string;
  /** Other names players use for it, verified like the name. */
  aliases?: string[];
}

export interface CombineRecipe {
  id: string;
  /** Two or three item ids; the order is how the picture lays them out. */
  inputs: string[];
  result: string;
  /** A campaign the recipe belongs to only (RE2: Leon's Yellow powder). */
  only?: string;
  /** Inputs the result's own picture shows (a Mixed Herb shows its herbs). */
  resultShows?: string[];
  /** Challenges (mechanic keys) this recipe is never asked in. */
  notFor?: string[];
  /** The page that settles this recipe. */
  source: string;
}

export interface CombineDataset {
  scopeKey: string;
  game: string;
  /** Printed on the picture: recipes differ between titles. */
  title: string;
  layout: 'combine-row';
  retrieved?: string;
  sources: Array<{ name: string; url: string }>;
  items: Record<string, CombineItem>;
  recipes: CombineRecipe[];
}

export interface CombineItemPlan {
  recipe: CombineRecipe;
  /** An input index, or 'result'. */
  spot: number | 'result';
  answerItem: string;
  answerName: string;
  resultName: string;
  entityId: string;
  game: string;
  title: string;
  sources: CombineDataset['sources'];
}

/** A dataset as read from disk; anything malformed yields no recipes. */
export function readCombineDataset(raw: unknown): CombineDataset | null {
  const value = raw as Partial<CombineDataset> | null;
  if (!value || typeof value !== 'object') return null;
  if (!value.items || typeof value.items !== 'object') return null;
  if (!Array.isArray(value.recipes) || value.layout !== 'combine-row')
    return null;
  if (typeof value.scopeKey !== 'string' || typeof value.game !== 'string')
    return null;
  const recipes = value.recipes.filter(
    (recipe): recipe is CombineRecipe =>
      Boolean(recipe) &&
      typeof recipe.id === 'string' &&
      typeof recipe.result === 'string' &&
      typeof recipe.source === 'string' &&
      Array.isArray(recipe.inputs) &&
      recipe.inputs.length >= 2 &&
      recipe.inputs.length <= 3 &&
      recipe.inputs.every((item) => typeof item === 'string'),
  );
  return {
    scopeKey: value.scopeKey,
    game: value.game,
    title: typeof value.title === 'string' ? value.title : value.game,
    layout: 'combine-row',
    retrieved: value.retrieved,
    sources: Array.isArray(value.sources) ? value.sources : [],
    items: value.items,
    recipes,
  };
}

/** The multiset `outer` minus `inner`, or null when `inner` is not in it. */
function without(outer: string[], inner: string[]): string[] | null {
  const left = [...outer];
  for (const item of inner) {
    const at = left.indexOf(item);
    if (at < 0) return null;
    left.splice(at, 1);
  }
  return left;
}

const sameItems = (a: string[], b: string[]): boolean =>
  a.length === b.length && without(a, b)?.length === 0;

/**
 * The spots of a recipe that may be asked: the answer is one item and one
 * only, nothing drawn gives it away, and every drawn item has a picture.
 *  - an ingredient: no other recipe for the same result fits a different
 *    item there (Gunpowder + ? = Handgun Ammo takes Gunpowder or Gunpowder
 *    (Large), so it is never asked); the result neither names it (Left Arm
 *    with Book) nor shows it (a Mixed Herb shows its herbs); and the picture
 *    keeps another item than the answer's own copies.
 *  - every item of the recipe has its picture in the dataset.
 *  - the result: no input names it, and the same inputs make nothing else.
 */
export function askableSpots(
  recipe: CombineRecipe,
  dataset: CombineDataset,
  hidden: RecipeHiddenSpot,
): Array<number | 'result'> {
  const item = (id: string) => dataset.items[id];
  const drawable = (id: string) => Boolean(item(id)?.icon);
  const named = (id: string) => Boolean(item(id)?.name);
  const resultName = item(recipe.result)?.name;
  if (!resultName || !recipe.inputs.every(named)) return [];
  // Every item of an eligible recipe has its picture, the hidden one too: a
  // dataset with a hole in it is fixed in the dataset, not worked around.
  if (!drawable(recipe.result) || !recipe.inputs.every(drawable)) return [];
  if (hidden === 'result') {
    const leaks = recipe.inputs.some((input) =>
      sharesWord(resultName, item(input).name),
    );
    if (leaks) return [];
    const clash = dataset.recipes.some(
      (other) =>
        other.result !== recipe.result &&
        sameItems(other.inputs, recipe.inputs),
    );
    return clash ? [] : ['result'];
  }
  const siblings = dataset.recipes.filter(
    (other) => other.id !== recipe.id && other.result === recipe.result,
  );
  const out: number[] = [];
  recipe.inputs.forEach((answer, index) => {
    const answerName = item(answer).name;
    const others = recipe.inputs.filter((_, i) => i !== index);
    if (
      sharesWord(resultName, answerName) ||
      normalizeAnswer(resultName).includes(normalizeAnswer(answerName))
    )
      return;
    if (recipe.resultShows?.includes(answer)) return;
    if (!others.some((other) => other !== answer)) return;
    const ambiguous = siblings.some((sibling) => {
      const rest = without(sibling.inputs, others);
      if (!rest) return false;
      if (rest.length === 0) return true;
      return rest.length === 1 && rest[0] !== answer;
    });
    if (ambiguous) return;
    if (out.includes(index)) return;
    out.push(index);
  });
  return out;
}

const hash = (value: string): number =>
  parseInt(createHash('sha256').update(value).digest('hex').slice(0, 8), 16);

export const combineEntityId = (
  scopeKey: string,
  recipeId: string,
  spot: number | 'result',
): string => `${COMPOSED_ENTITY_PREFIX}recipe:${scopeKey}:${recipeId}:${spot}`;

/**
 * One question: a recipe and the spot to hide, seeded so a recovered job
 * draws the same. A result is used once per batch, an answer once if it can
 * be, and nothing already in the library (`used`) comes back.
 */
export function planCombineItem(input: {
  dataset: CombineDataset;
  hidden: RecipeHiddenSpot;
  seed: string;
  takenResults: Set<string>;
  takenAnswers: Set<string>;
  used: ReadonlySet<string>;
}): CombineItemPlan | null {
  const { dataset } = input;
  const choices = dataset.recipes.flatMap((recipe) =>
    input.takenResults.has(recipe.result)
      ? []
      : askableSpots(recipe, dataset, input.hidden)
          .map((spot) => ({ recipe, spot }))
          .filter(
            ({ recipe: r, spot }) =>
              !input.used.has(combineEntityId(dataset.scopeKey, r.id, spot)),
          ),
  );
  if (!choices.length) return null;
  const answerOf = (choice: {
    recipe: CombineRecipe;
    spot: number | 'result';
  }) =>
    choice.spot === 'result'
      ? choice.recipe.result
      : choice.recipe.inputs[choice.spot];
  const fresh = choices.filter(
    (choice) => !input.takenAnswers.has(answerOf(choice)),
  );
  const pool = (fresh.length ? fresh : choices).sort(
    (a, b) =>
      hash(`${input.seed}:${a.recipe.id}:${a.spot}`) -
      hash(`${input.seed}:${b.recipe.id}:${b.spot}`),
  );
  const { recipe, spot } = pool[0];
  const answerItem = answerOf(pool[0]);
  input.takenResults.add(recipe.result);
  input.takenAnswers.add(answerItem);
  return {
    recipe,
    spot,
    answerItem,
    answerName: dataset.items[answerItem].name,
    resultName: dataset.items[recipe.result].name,
    entityId: combineEntityId(dataset.scopeKey, recipe.id, spot),
    game: dataset.game,
    title: dataset.title,
    sources: dataset.sources,
  };
}

/** What the layout draws for a plan. */
export function combineRecipePicture(plan: CombineItemPlan): RecipePicture {
  return {
    layout: 'combine-row',
    cells: [...plan.recipe.inputs],
    result: plan.recipe.result,
    count: 1,
    hidden: plan.spot,
    title: plan.title,
  };
}

/**
 * The question, word for word, per hidden spot. The ingredient sentence is
 * the one the owner kept for Minecraft (D-127 amendment); the result
 * sentence is new and the owner's to confirm.
 */
export const RECIPE_PROMPTS: Record<RecipeHiddenSpot, string> = {
  input: 'كمّل الوصفة: وش الشي الناقص؟',
  result: 'وش يطلع لك لو دمجتهم؟',
};

export function combinePrompt(plan: CombineItemPlan): string {
  return RECIPE_PROMPTS[plan.spot === 'result' ? 'result' : 'input'];
}

/** What the model is told: the recipe, the answer and the question are fixed. */
export function combineBrief(plan: CombineItemPlan): string {
  const shown =
    plan.spot === 'result'
      ? `the ingredients showing and the RESULT hidden. The hidden result is "${plan.answerName}".`
      : `the result "${plan.resultName}" showing and ONE ingredient hidden. The hidden ingredient is "${plan.answerName}".`;
  return [
    `ENGINE-DRAWN RECIPE (recipe compositor). This slot is ONE candidate about ONE picture: the engine draws the real ${plan.game} recipe ${plan.recipe.id} with ${shown} Do not change the recipe or the answer.`,
    `Fill the image fields with that drawn picture exactly: imageSubject "${plan.game} recipe: ${plan.resultName}", imageKind "other", imageMustNotShow ["${plan.answerName}"].`,
    `The question is fixed: prompt is exactly «${combinePrompt(plan)}», word for word. Do not name "${plan.answerName}" in it.`,
    `acceptedAnswers: first exactly "${plan.answerName}", then only Arabic-letter spellings of that English name as players type it. Never an Arabic translation.`,
  ].join('\n    ');
}

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

/**
 * The English name first, then the dataset's own aliases, then the model's
 * Arabic-letter spellings of either — never a translation, never another
 * item's name.
 */
export function settleCombineAcceptedAnswers(
  plan: CombineItemPlan,
  written: unknown,
  otherNames: readonly string[],
  aliases: readonly string[] = [],
  cap = 10,
): string[] {
  const names = [plan.answerName, ...aliases];
  const others = new Set(
    otherNames
      .filter((name) => !names.includes(name))
      .map((name) => normalizeAnswer(name)),
  );
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (value: string) => {
    const key = normalizeAnswer(value);
    if (!value || seen.has(key) || others.has(key) || out.length >= cap) return;
    seen.add(key);
    out.push(value);
  };
  names.forEach(add);
  for (const alias of Array.isArray(written) ? written : []) {
    const value = text(alias);
    if (!value || value.length > 40) continue;
    const arabic = /[؀-ۿ]/.test(value);
    const keep = names.some((name) =>
      arabic ? isArabicSpellingOf(value, name) : isLatinVariantOf(value, name),
    );
    if (keep) add(value);
  }
  return out;
}

export function combineClaim(plan: CombineItemPlan): string {
  const parts = plan.recipe.inputs.map((id, i) =>
    plan.spot === i ? `[${plan.answerName}]` : id,
  );
  return `In ${plan.game}, combining ${parts.join(' + ')} makes ${
    plan.spot === 'result' ? `[${plan.resultName}]` : plan.resultName
  }${plan.recipe.only ? ` (${plan.recipe.only} only)` : ''} (${plan.recipe.source}), and no other item fits the hidden spot.`;
}

/**
 * المرحلة is answered by picking one of 4 options (D-123): the answer and
 * three close wrong ones, all from the same dataset, never written by the
 * model. Closest first: for a hidden ingredient, items that share a recipe
 * with what the picture shows (the other gunpowders); for a hidden result,
 * results made from the same ingredients. No wrong option may also complete
 * the picture. Null when the dataset holds fewer than three.
 */
export function combineOptions(
  plan: CombineItemPlan,
  dataset: CombineDataset,
  seed: string,
): {
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
} | null {
  const { recipe } = plan;
  const named = (id: string) => Boolean(dataset.items[id]?.name);
  const shown =
    plan.spot === 'result'
      ? [...recipe.inputs]
      : [...recipe.inputs.filter((_, i) => i !== plan.spot), recipe.result];
  const pool =
    plan.spot === 'result'
      ? [...new Set(dataset.recipes.map((r) => r.result))]
      : [...new Set(dataset.recipes.flatMap((r) => r.inputs))];
  const others = recipe.inputs.filter((_, i) => i !== plan.spot);
  const fits = (candidate: string): boolean =>
    plan.spot === 'result'
      ? dataset.recipes.some(
          (r) => r.result === candidate && sameItems(r.inputs, recipe.inputs),
        )
      : dataset.recipes.some(
          (r) =>
            r.result === recipe.result &&
            sameItems(r.inputs, [...others, candidate]),
        );
  const closeness = (candidate: string): number =>
    dataset.recipes.filter(
      (r) =>
        (r.inputs.includes(candidate) || r.result === candidate) &&
        shown.some((item) => r.inputs.includes(item) || r.result === item),
    ).length;
  const wrong = pool
    .filter((id) => id !== plan.answerItem && named(id) && !fits(id))
    .sort(
      (a, b) =>
        closeness(b) - closeness(a) ||
        hash(`${seed}:${a}`) - hash(`${seed}:${b}`),
    );
  if (wrong.length < 3) return null;
  const four = [plan.answerItem, ...wrong.slice(0, 3)].sort(
    (a, b) => hash(`${seed}:lay:${a}`) - hash(`${seed}:lay:${b}`),
  );
  const ids = ['a', 'b', 'c', 'd'];
  const options = four.map((id, index) => ({
    id: ids[index],
    label: dataset.items[id].name,
  }));
  return {
    options,
    correctOptionId: ids[four.indexOf(plan.answerItem)],
  };
}
