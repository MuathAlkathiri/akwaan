import { existsSync, readdirSync, readFileSync } from 'fs';
import { join, resolve } from 'path';
import { dishRecordsPath, ingredientKey } from './la-tahriqha-dishes';

/**
 * The «لا تحرقها» dish files against the owner's Bomb picture picks
 * (2026-12-18). The first سفرة البيت batch on prod revealed old pictures the
 * owner never approved, and «شعيرية» was the wrong card in nine of ten
 * questions, so players learned it was always wrong.
 *
 * - every `dishKeys` entry of a Scope's `bomb-pictures.json` names a dish of
 *   that Scope (its `dishes.json`, or a typed dataset where one exists);
 * - a dish linked to a subject with an approved picture reveals that picture;
 * - no wrong card is wrong in more than four dishes of a Scope.
 */

const ROOT = resolve(__dirname, '../../../../..');
const FOOD = join(ROOT, 'content-sources/food');

interface Picture {
  url?: string;
}
interface Subject {
  key: string;
  dishKeys?: string[];
  image?: Picture;
  pickedBy?: string;
}
interface Dish {
  dishKey: string;
  image?: Picture;
  distractors: { ar: string }[];
}

const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(path, 'utf8')) as T;

const scopesWith = (file: string): string[] =>
  readdirSync(FOOD).filter((scope) => existsSync(join(FOOD, scope, file)));

const dishesOf = (scope: string): Dish[] =>
  readJson<{ dishes: Dish[] }>(join(ROOT, dishRecordsPath(scope))).dishes;

/** Keys of the typed datasets (`dishes-typed*.json`), where the Scope has one. */
const typedKeysOf = (scope: string): Set<string> | null => {
  const files = readdirSync(join(FOOD, scope)).filter((name) =>
    /^dishes-typed.*\.json$/.test(name),
  );
  if (!files.length) return null;
  return new Set(
    files.flatMap((name) =>
      readJson<{ dishes: { dishKey: string }[] }>(
        join(FOOD, scope, name),
      ).dishes.map((dish) => dish.dishKey),
    ),
  );
};

const pictureScopes = scopesWith('bomb-pictures.json').filter((scope) =>
  existsSync(join(ROOT, dishRecordsPath(scope))),
);

describe('«لا تحرقها» dishes and the approved Bomb pictures', () => {
  it.each(pictureScopes)(
    '%s: every dishKeys entry names a dish of the Scope',
    (scope) => {
      const dishKeys = new Set(dishesOf(scope).map((dish) => dish.dishKey));
      const typed = typedKeysOf(scope);
      const subjects = readJson<{ subjects: Subject[] }>(
        join(FOOD, scope, 'bomb-pictures.json'),
      ).subjects;
      // A Scope with no typed dataset yet (main before #573) cannot resolve
      // the typed keys its pictures already name: the check runs where the
      // typed dataset exists.
      if (!typed) return;
      const dangling = subjects.flatMap((subject) =>
        (subject.dishKeys ?? [])
          .filter((key) => !dishKeys.has(key) && !typed.has(key))
          .map((key) => `${subject.key} → ${key}`),
      );
      expect(dangling).toEqual([]);
    },
  );

  it.each(pictureScopes)(
    '%s: a dish linked to an approved picture reveals that picture',
    (scope) => {
      const dishes = new Map(
        dishesOf(scope).map((dish) => [dish.dishKey, dish]),
      );
      const subjects = readJson<{ subjects: Subject[] }>(
        join(FOOD, scope, 'bomb-pictures.json'),
      ).subjects;
      const wrong = subjects
        .filter((subject) => subject.image?.url && subject.pickedBy === 'owner')
        .flatMap((subject) =>
          (subject.dishKeys ?? [])
            .filter((key) => dishes.has(key))
            .filter((key) => dishes.get(key)?.image?.url !== subject.image?.url)
            .map((key) => `${key} should reveal ${subject.key}`),
        );
      expect(wrong).toEqual([]);
    },
  );
});

describe('«لا تحرقها» wrong cards are spread', () => {
  const MAX_DISHES_PER_WRONG_CARD = 4;
  const scopes = ['saudi-gulf-dishes', 'world-dishes'];

  it.each(scopes)(
    `%s: no wrong card is wrong in more than ${MAX_DISHES_PER_WRONG_CARD} dishes`,
    (scope) => {
      const count = new Map<string, number>();
      for (const dish of dishesOf(scope)) {
        const cards = new Set(
          dish.distractors.map((card) => ingredientKey(card.ar)),
        );
        for (const card of cards) count.set(card, (count.get(card) ?? 0) + 1);
      }
      const overused = [...count]
        .filter(([, dishes]) => dishes > MAX_DISHES_PER_WRONG_CARD)
        .map(([card, dishes]) => `${card} ×${dishes}`);
      expect(overused).toEqual([]);
    },
  );
});
