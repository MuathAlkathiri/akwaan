import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { LA_TAHRIQHA_STAPLE_KEYS } from '../../world-content/domain/world-content.constants';

/**
 * The Food World's pantry for «لا تحرقها» typed dishes: the ingredient names a
 * قائد الطبق may type, as answer-library entries (canonical key + spellings).
 *
 * Data-owned, read from `content-sources/food/pantry.json` as the dish records
 * are. The file carries no staple flag: staples are the fixed
 * `LA_TAHRIQHA_STAPLE_KEYS`, and the file must simply contain them, so a
 * refused staple can always be named from the same library.
 *
 * Pure: a parsed file in, findings out.
 */

/** Where the pantry lives, relative to the repository root. */
export const FOOD_PANTRY_PATH = 'content-sources/food/pantry.json';

export interface FoodPantryEntry {
  /** `normalizeAnswer` form, and one of `forms` once normalized. */
  canonicalKey: string;
  forms: string[];
}

export interface FoodPantryFile {
  version: 1;
  entries: FoodPantryEntry[];
}

/** A file as read from disk; anything malformed yields an empty pantry. */
export function readFoodPantry(raw: unknown): FoodPantryFile {
  const value = raw as Partial<FoodPantryFile> | null;
  if (!value || typeof value !== 'object' || value.version !== 1) {
    return { version: 1, entries: [] };
  }
  const entries = Array.isArray(value.entries) ? value.entries : [];
  return {
    version: 1,
    entries: entries.filter(
      (entry): entry is FoodPantryEntry =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof entry.canonicalKey === 'string' &&
        Array.isArray(entry.forms),
    ),
  };
}

/** The keys a typed dish may use: every entry's canonical key. */
export const foodPantryKeys = (file: FoodPantryFile): Set<string> =>
  new Set(file.entries.map((entry) => entry.canonicalKey));

/**
 * What is wrong with a pantry file, as readable lines. Empty means usable.
 * Entries are held to the answer library's own rule (`validateAliasEntry`):
 * the canonical key is a normalized form of the entry.
 */
export function foodPantryProblems(file: FoodPantryFile): string[] {
  const problems: string[] = [];
  if ((file as { version?: unknown })?.version !== 1) {
    problems.push('pantry version must be 1');
  }
  const entries: FoodPantryEntry[] = Array.isArray(file?.entries)
    ? file.entries
    : [];
  const keyOwner = new Map<string, number>();
  const formOwner = new Map<string, number>();
  entries.forEach((entry, index) => {
    const key = entry?.canonicalKey;
    const forms = Array.isArray(entry?.forms) ? entry.forms : [];
    const normalizedForms = forms.map((form) =>
      typeof form === 'string' ? normalizeAnswer(form) : '',
    );
    if (
      typeof key !== 'string' ||
      !key ||
      key !== normalizeAnswer(key) ||
      !normalizedForms.includes(key)
    ) {
      problems.push(
        `entry ${index}: canonicalKey «${String(key)}» must be a normalized form of the entry`,
      );
    }
    if (normalizedForms.some((form) => !form)) {
      problems.push(`entry ${index}: forms must be non-empty answers`);
    }
    if (typeof key === 'string' && key) {
      if (keyOwner.has(key)) {
        problems.push(`duplicate canonicalKey «${key}»`);
      }
      keyOwner.set(key, index);
    }
    new Set(normalizedForms.filter(Boolean)).forEach((form) => {
      const owner = formOwner.get(form);
      if (owner !== undefined && owner !== index) {
        problems.push(
          `form «${form}» is shared by entries ${owner} and ${index}`,
        );
      }
      formOwner.set(form, index);
    });
  });
  LA_TAHRIQHA_STAPLE_KEYS.forEach((staple) => {
    if (!keyOwner.has(staple)) {
      problems.push(`staple «${staple}» is missing from the pantry`);
    }
  });
  return problems;
}
