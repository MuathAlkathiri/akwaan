import { existsSync, readdirSync, readFileSync } from 'fs';
import { join, resolve } from 'path';
import {
  FOOD_PANTRY_PATH,
  foodPantryKeys,
  readFoodPantry,
} from './food-pantry';
import {
  isLaTahriqhaNearSame,
  isLaTahriqhaStapleKey,
  laTahriqhaDistinctKeys,
} from '../../world-content/domain/la-tahriqha-content.policy';
import {
  composeTypedDishItem,
  dishRecordsPath,
  ingredientKey,
  typedDishProblems,
  type DishRecord,
} from './la-tahriqha-dishes';

/**
 * The «لا تحرقها» dish files against the owner's Bomb picture picks
 * (2026-12-18). «شعيرية» was the wrong card in nine of ten questions of the
 * first سفرة البيت batch, so players learned it was always wrong.
 *
 * - every `dishKeys` entry of a Scope's `bomb-pictures.json` names a dish of
 *   that Scope (its `dishes.json`, or a typed dataset where one exists);
 * - no wrong card is wrong in more than four dishes of a Scope.
 */

const ROOT = resolve(__dirname, '../../../../..');
const FOOD = join(ROOT, 'content-sources/food');

interface Subject {
  key: string;
  dishKeys?: string[];
}
interface Dish {
  dishKey: string;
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

describe('«لا تحرقها» typed dishes', () => {
  const pantry = foodPantryKeys(
    readFoodPantry(readJson(join(ROOT, FOOD_PANTRY_PATH))),
  );
  const evidence = readJson<{
    dishes: Record<
      string,
      {
        core: Record<string, string[]>;
        extra: Record<string, string[] | string>;
        extraFamily: string[];
      }
    >;
    excluded: Record<string, string>;
  }>(join(FOOD, 'typed-evidence.json'));
  const records = ['saudi-gulf-dishes', 'world-dishes'].flatMap((scope) =>
    readJson<{ dishes: DishRecord[] }>(
      join(ROOT, dishRecordsPath(scope)),
    ).dishes.map((record) => ({ scope, record })),
  );
  const typed = records.filter(({ record }) => record.typedKeys?.length);

  it('every dish is either ready to type or excluded with a reason', () => {
    const undecided = records
      .map(({ record }) => record.dishKey)
      .filter(
        (key) =>
          !evidence.excluded[key] &&
          !typed.some(({ record }) => record.dishKey === key),
      );
    expect(undecided).toEqual([]);
  });

  it.each(typed.map(({ scope, record }) => [record.dishKey, scope, record]))(
    '%s: usable, composes, and every core key has two sites',
    (dishKey, scope, record) => {
      const dish = record as DishRecord;
      expect(typedDishProblems(dish, pantry)).toEqual([]);
      expect(
        composeTypedDishItem(dish, 'seed', scope as string, pantry)?.payload
          .inputMode,
      ).toBe('typed');
      const core = evidence.dishes[dishKey as string].core;
      const weak = Object.entries(core)
        .filter(
          ([, urls]) => new Set(urls.map((u) => new URL(u).host)).size < 2,
        )
        .map(([key]) => key);
      expect(weak).toEqual([]);
      expect(Object.keys(core).length).toBeGreaterThanOrEqual(5);
    },
  );

  it.each(typed.map(({ record }) => [record.dishKey, record]))(
    '%s: the non-essential list has its evidence, and no near-same word burns',
    (dishKey, record) => {
      const dish = record as DishRecord;
      const { extra, extraFamily } = evidence.dishes[dishKey as string];
      expect([...(dish.extraKeys ?? [])].sort()).toEqual(
        [...Object.keys(extra), ...extraFamily].sort(),
      );
      const weak = Object.entries(extra)
        .filter(
          ([, urls]) =>
            Array.isArray(urls) &&
            new Set(urls.map((u) => new URL(u).host)).size < 2,
        )
        .map(([key]) => key);
      expect(weak).toEqual([]);
      // Owner's rule: a dish with زبادي must not burn on لبن.
      const listed = [
        ...dish.typedKeys!,
        ...(dish.nameKeys ?? []),
        ...Object.keys(extra),
      ];
      const safe = new Set([...listed, ...extraFamily]);
      const burning = listed.flatMap((key) =>
        [...pantry]
          .filter(
            (other) =>
              isLaTahriqhaNearSame(key, other) &&
              !safe.has(other) &&
              !isLaTahriqhaStapleKey(other),
          )
          .map((other) => `${key} → ${other}`),
      );
      expect(burning).toEqual([]);
    },
  );

  it('the picks the owner’s review named never burn', () => {
    const safeIn = (dishKey: string) => {
      const { record } = typed.find((row) => row.record.dishKey === dishKey)!;
      return [
        ...record.typedKeys!,
        ...(record.nameKeys ?? []),
        ...(record.extraKeys ?? []),
      ];
    };
    expect(safeIn('fish-and-chips')).toContain('سمك قد');
    expect(safeIn('taco-lahm')).toEqual(
      expect.arrayContaining([
        'لحم',
        'لحم غنم',
        'لحم بقر',
        'لحم مفروم',
        'لحم حاشي',
      ]),
    );
    expect(safeIn('dynamite-shrimp')).toEqual(
      expect.arrayContaining(['تورتيلا', 'ذره', 'طماطم', 'صلصه طماطم', 'خبز']),
    );
  });

  /**
   * The most dishes one fixed answer fills, and that answer. A pick outside a
   * dish burns it, so an answer fills a dish only when all of it is there; two
   * near-same picks are one, so they never count as two.
   */
  const bestFixedAnswer = (scope: string, size: number) => {
    const dishes = typed
      .filter((entry) => entry.scope === scope)
      .map(({ record }) => new Set(record.typedKeys));
    const keys = [...new Set(dishes.flatMap((dish) => [...dish]))];
    let best = { count: 0, answer: [] as string[] };
    const extend = (from: number, left: Set<string>[], answer: string[]) => {
      if (left.length <= best.count) return;
      if (answer.length === size) {
        best = { count: left.length, answer };
        return;
      }
      for (let i = from; i < keys.length; i += 1) {
        if (answer.some((held) => isLaTahriqhaNearSame(held, keys[i])))
          continue;
        extend(
          i + 1,
          left.filter((dish) => dish.has(keys[i])),
          [...answer, keys[i]],
        );
      }
    };
    extend(0, dishes, []);
    return best;
  };

  // Owner, 2026-12-27: before the common spices were refused, one memorised
  // five filled 14 of 23 Saudi dishes and 9 of 24 world dishes.
  it.each(['saudi-gulf-dishes', 'world-dishes'])(
    '%s: no fixed answer fills many dishes',
    (scope) => {
      const five = bestFixedAnswer(scope, 5);
      const three = bestFixedAnswer(scope, 3);
      expect({ five, tooMany: five.count > 4 }).toEqual({
        five,
        tooMany: false,
      });
      expect({ three, tooMany: three.count > 8 }).toEqual({
        three,
        tooMany: false,
      });
    },
  );

  it('every dish keeps five different ingredients', () => {
    const thin = typed
      .filter(
        ({ record }) => laTahriqhaDistinctKeys(record.typedKeys!).length < 5,
      )
      .map(({ record }) => record.dishKey);
    expect(thin).toEqual([]);
  });
});
