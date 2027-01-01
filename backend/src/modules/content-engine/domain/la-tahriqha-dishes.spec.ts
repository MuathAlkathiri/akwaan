import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { validateLaTahriqhaPayload } from '../../world-content/domain/la-tahriqha-content.policy';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  composeTypedDishItem,
  typedDishProblems,
  typedDishDrawOrder,
  verifyTypedDishAgainstRecord,
  composeDishItem,
  dishCanReturn,
  dishCardProblems,
  dishDrawOrder,
  dishEntityId,
  dishRecordProblems,
  dishRecordsPath,
  dishSourceLine,
  dishBasis,
  dishRecordApprovalGaps,
  isDishApproved,
  pickDishRecord,
  readDishRecordFile,
  usableDishRecords,
  verifyDishAgainstRecord,
  type DishRecord,
} from './la-tahriqha-dishes';

/**
 * «لا تحرقها» from owner-approved dish records: the card flags are data, never
 * a model's memory. These pin the record schema, the approval gate (owner,
 * 2026-12-10: common knowledge, his review is the approval), the card checks
 * run before any judge, the deterministic five-and-three draw, and the
 * record-backed fact check.
 */

const SOURCES = ['wiki', 'book', 'site'].map((id) => ({
  id,
  name: id,
  url: `https://example.org/${id}`,
}));
const ALL = SOURCES.map((source) => source.id);

/** An approved record: six known cards, four clearly-absent ones, no sources. */
const record = (over: Partial<DishRecord> = {}): DishRecord => ({
  dishKey: 'koshary',
  dishName: { ar: 'كشري', en: 'Koshary' },
  canonical: ['رز', 'عدس', 'معكرونة', 'حمص حب', 'صلصة طماطم', 'بصل مقلي'].map(
    (ar) => ({ ar }),
  ),
  distractors: ['لحم مفروم', 'فول', 'برغل', 'جبن'].map((ar) => ({
    ar,
    sisterDish: 'جار',
    whyWrong: 'مو فيه',
  })),
  neverCard: ['دقة', 'شطة'],
  status: 'approved',
  basis: 'common-knowledge',
  approvedBy: 'owner',
  approvedAt: '2026-12-10',
  ...over,
});

/** A record verified under the earlier three-source rule (no `status`). */
const sourced = (): DishRecord => {
  const rest = record();
  delete rest.status;
  delete rest.basis;
  delete rest.approvedBy;
  delete rest.approvedAt;
  return {
    ...rest,
    sources: SOURCES,
    canonical: rest.canonical.map((card) => ({ ...card, sourceIds: ALL })),
    distractors: rest.distractors.map((card) => ({
      ...card,
      absentFromSourceIds: ALL,
    })),
    confidence: 'verified',
  };
};

const codes = (problems: { code: string }[]) => problems.map((p) => p.code);

describe('a لا تحرقها dish record', () => {
  it('is usable when well formed and approved, with no source at all', () => {
    expect(dishRecordProblems(record())).toEqual([]);
    expect(dishRecordApprovalGaps(record())).toEqual([]);
    expect(record().sources).toBeUndefined();
    expect(usableDishRecords([record()])).toHaveLength(1);
    expect(dishBasis(record())).toBe('common-knowledge');
  });

  it('is never drawn from while pending or unreviewed', () => {
    expect(
      codes(dishRecordApprovalGaps(record({ status: 'pending' }))),
    ).toEqual(['DISH_NOT_APPROVED']);
    expect(usableDishRecords([record({ status: 'pending' })])).toEqual([]);
    const unreviewed = record();
    delete unreviewed.status;
    expect(isDishApproved(unreviewed)).toBe(false);
    expect(usableDishRecords([unreviewed])).toEqual([]);
    // An unknown status is not an approval.
    expect(
      isDishApproved(record({ status: 'verified' as unknown as 'approved' })),
    ).toBe(false);
  });

  it('keeps a record verified under the earlier source rule approved', () => {
    expect(isDishApproved(sourced())).toBe(true);
    expect(usableDishRecords([sourced()])).toHaveLength(1);
    expect(dishBasis(sourced())).toBe('sourced');
    // `status` decides once present: the owner can still hold one back.
    expect(isDishApproved({ ...sourced(), status: 'pending' })).toBe(false);
    expect(isDishApproved({ ...sourced(), confidence: 'pending' })).toBe(false);
  });

  it('needs five always-present cards, three distractors and why each is wrong', () => {
    const thin = record({
      canonical: record().canonical.slice(0, 4),
      distractors: record().distractors.slice(0, 2),
    });
    expect(codes(dishRecordProblems(thin))).toEqual(
      expect.arrayContaining([
        'DISH_CANONICAL_TOO_FEW',
        'DISH_DISTRACTORS_TOO_FEW',
      ]),
    );
    const bare = record();
    bare.distractors[0] = { ...bare.distractors[0], sisterDish: '' };
    expect(codes(dishRecordProblems(bare))).toContain(
      'DISH_DISTRACTOR_RATIONALE_REQUIRED',
    );
    expect(
      codes(dishRecordProblems(record({ dishKey: 'Koshary Egypt' }))),
    ).toContain('DISH_KEY_INVALID');
    expect(
      codes(dishRecordProblems(record({ dishName: { ar: 'كشري', en: '' } }))),
    ).toContain('DISH_NAME_REQUIRED');
  });

  it('never lets a "sometimes added" ingredient become a card', () => {
    expect(codes(dishRecordProblems(record({ neverCard: ['فول'] })))).toContain(
      'DISH_SOMETIMES_ADDED_AS_CARD',
    );
  });
});

describe('the card checks', () => {
  const check = (dish: string, cards: [string, boolean][]) =>
    codes(
      dishCardProblems(
        dish,
        cards.map(([label, correct]) => ({ label, correct })),
      ),
    );

  it('refuses two names for one ingredient, folded for Arabic spelling', () => {
    expect(
      check('كبسة', [
        ['طماطم', true],
        ['بندورة', false],
      ]),
    ).toContain('LA_TAHRIQHA_DISTRACTOR_IS_SYNONYM_OF_CORRECT');
    expect(
      check('كبسة', [
        ['طحينة', true],
        ['الطحينه', true],
      ]),
    ).toContain('LA_TAHRIQHA_CARDS_DUPLICATE');
    expect(
      check('كبسة', [
        ['هيل', true],
        ['حبهان', true],
      ]),
    ).toContain('LA_TAHRIQHA_CARDS_DUPLICATE');
  });

  it('refuses a distractor that is a kind of a correct card, either way round', () => {
    expect(
      check('برجر', [
        ['جبن', true],
        ['جبن شيدر', false],
      ]),
    ).toContain('LA_TAHRIQHA_DISTRACTOR_IS_SUBTYPE_OF_CORRECT');
    expect(
      check('سلطة', [
        ['جبن فيتا', true],
        ['الجبن', false],
      ]),
    ).toContain('LA_TAHRIQHA_DISTRACTOR_IS_SUBTYPE_OF_CORRECT');
    // Two different cheeses are two different cards.
    expect(
      check('سلطة', [
        ['جبن فيتا', true],
        ['جبن بارميزان', false],
      ]),
    ).toEqual([]);
  });

  it('refuses a card the dish name hands out', () => {
    expect(check('كبسة دجاج', [['دجاج', true]])).toContain(
      'LA_TAHRIQHA_CARD_GIVEN_BY_DISH_NAME',
    );
    expect(check('حمص', [['حمص حب', true]])).toContain(
      'LA_TAHRIQHA_CARD_GIVEN_BY_DISH_NAME',
    );
  });

  it('refuses water, salt, pork, alcohol and a card longer than three words', () => {
    expect(check('كشري', [['ملح', true]])).toContain(
      'LA_TAHRIQHA_CARD_TRIVIAL',
    );
    expect(check('كشري', [['ماء', true]])).toContain(
      'LA_TAHRIQHA_CARD_TRIVIAL',
    );
    expect(check('كربونارا', [['بيكون', true]])).toContain(
      'LA_TAHRIQHA_CARD_FORBIDDEN',
    );
    expect(check('تيراميسو', [['نبيذ ماسالا', false]])).toContain(
      'LA_TAHRIQHA_CARD_FORBIDDEN',
    );
    expect(check('كشري', [['صلصة طماطم بالثوم والخل', true]])).toContain(
      'LA_TAHRIQHA_CARD_LABEL_TOO_LONG',
    );
  });

  it('allows the spice «جرام ماسالا» and still refuses Marsala wine', () => {
    expect(check('بتر تشكن', [['جرام ماسالا', true]])).not.toContain(
      'LA_TAHRIQHA_CARD_FORBIDDEN',
    );
    expect(check('تيراميسو', [['مارسالا', false]])).toContain(
      'LA_TAHRIQHA_CARD_FORBIDDEN',
    );
  });
});

describe('composing a dish item', () => {
  it('draws five correct and three distractors into the runtime payload', () => {
    const item = composeDishItem(record(), 'job:0', 'arab-cuisine')!;
    expect(validateLaTahriqhaPayload(item.payload)).toEqual([]);
    expect(item.payload.dishName).toEqual({ ar: 'كشري' });
    expect(item.payload.ingredients.map((card) => card.localId)).toEqual(
      Array.from({ length: 8 }, (_, index) => `ingredient-${index + 1}`),
    );
    const correct = item.payload.ingredients.filter((card) => card.correct);
    expect(correct).toHaveLength(5);
    const canonical = record().canonical.map((card) => card.ar);
    const absent = record().distractors.map((card) => card.ar);
    for (const card of item.payload.ingredients) {
      expect(card.correct ? canonical : absent).toContain(card.label.ar);
    }
    expect(item.entityId).toBe(dishEntityId('arab-cuisine', 'koshary'));
    expect(item.stamp).toEqual(
      expect.objectContaining({
        dataset: dishRecordsPath('arab-cuisine'),
        dishKey: 'koshary',
      }),
    );
    expect(item).not.toHaveProperty('mediaIntent');
  });

  it('asks for no picture even when the record has one, and refuses an incomplete one', () => {
    const image = {
      url: 'https://upload.wikimedia.org/wikipedia/commons/k/ko/Koshary.jpg',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Koshary.jpg',
      licence: 'CC BY-SA 4.0',
    };
    const item = composeDishItem(record({ image }), 'job:0', 'arab-cuisine')!;
    expect(item).not.toHaveProperty('mediaIntent');
    expect(dishRecordProblems(record({ image }))).toEqual([]);
    expect(
      dishRecordProblems(record({ image: { ...image, licence: '' } })).map(
        (entry) => entry.code,
      ),
    ).toContain('DISH_IMAGE_INCOMPLETE');
  });

  it('keeps the source line inside the content item limit, whole URLs only', () => {
    const urls = [
      'https://www.sbs.com.au/food/recipes/food-safaris-fattoush',
      'https://www.196flavors.com/lebanon-fattoush-salad/',
      'https://www.sbs.com.au/food/the-cook-up-with-adam-liaw/recipe/fattoush/m0mghh1lf',
      'https://en.wikipedia.org/wiki/Fattoush',
    ];
    const line = dishSourceLine(urls.map((url) => ({ url })));
    expect(urls.join(' | ').length).toBeGreaterThan(200);
    expect(line.length).toBeLessThanOrEqual(200);
    for (const part of line.split(' | ')) expect(urls).toContain(part);
    expect(line.split(' | ').length).toBe(3);
    expect(dishSourceLine([{ url: 'https://a.example/x' }])).toBe(
      'https://a.example/x',
    );
    expect(dishSourceLine(undefined)).toBe('');
  });

  it('is the same item for the same seed, and rotates the cards across seeds', () => {
    const one = composeDishItem(record(), 'job:0', 'arab-cuisine')!;
    expect(composeDishItem(record(), 'job:0', 'arab-cuisine')).toEqual(one);
    const sets = new Set(
      Array.from({ length: 12 }, (_, index) =>
        composeDishItem(record(), `job:${index}`, 'arab-cuisine')!
          .payload.ingredients.map((card) => card.label.ar)
          .sort()
          .join('|'),
      ),
    );
    expect(sets.size).toBeGreaterThan(1);
  });

  it('declines a record that fails a card check rather than patching it', () => {
    expect(
      composeDishItem(record({ neverCard: ['فول'] }), 'job:0', 'arab-cuisine'),
    ).toBeNull();
  });
});

describe('picking a dish for a slot', () => {
  const dishes = ['a', 'b', 'c'].map((key) =>
    record({ dishKey: `dish-${key}` }),
  );

  it('gives every slot of a batch its own dish, then nothing', () => {
    const picked = [0, 1, 2, 3].map(
      (ordinal) =>
        pickDishRecord(dishes, { seed: 'job', ordinal }, 'arab-cuisine')
          ?.dishKey ?? null,
    );
    expect(new Set(picked.slice(0, 3)).size).toBe(3);
    expect(picked[3]).toBeNull();
  });

  it('skips a dish the library already holds', () => {
    const used = [dishEntityId('arab-cuisine', 'dish-a')];
    const picked = [0, 1].map(
      (ordinal) =>
        pickDishRecord(dishes, { seed: 'job', ordinal }, 'arab-cuisine', used)
          ?.dishKey,
    );
    expect(picked).not.toContain('dish-a');
    expect(
      pickDishRecord(dishes, { seed: 'job', ordinal: 2 }, 'arab-cuisine', used),
    ).toBeNull();
  });
});

describe('a commercial product', () => {
  it('is a record like any dish: approved, no official list required', () => {
    const product = record({
      dishKey: 'indomie-chicken',
      dishName: { ar: 'إندومي', en: 'Indomie chicken' },
    });
    expect(usableDishRecords([product])).toHaveLength(1);
  });
});

describe('a dish the library already holds', () => {
  const spare = () =>
    record({
      dishKey: 'roomy',
      canonical: [...record().canonical, { ar: 'شعيرية' }],
      distractors: [
        ...record().distractors,
        {
          ar: 'زيتون',
          sisterDish: 'جار',
          whyWrong: 'مو فيه',
        },
      ],
    });

  it('comes back only when its record can change three cards (owner, Gate 1)', () => {
    // record(): six canonical + four distractors = two spare cards.
    expect(dishCanReturn(record())).toBe(false);
    expect(dishCanReturn(spare())).toBe(true);
    const used = [
      dishEntityId('arab-cuisine', 'koshary'),
      dishEntityId('arab-cuisine', 'roomy'),
    ];
    expect(
      dishDrawOrder([record(), spare()], 'job', 'arab-cuisine', used).map(
        (dish) => dish.dishKey,
      ),
    ).toEqual(['roomy']);
  });

  it('is drawn after every dish the library does not hold', () => {
    const fresh = record({ dishKey: 'fresh' });
    const order = dishDrawOrder([spare(), fresh], 'job', 'arab-cuisine', [
      dishEntityId('arab-cuisine', 'roomy'),
    ]).map((dish) => dish.dishKey);
    expect(order).toEqual(['fresh', 'roomy']);
  });
});

describe('the fact check against the record', () => {
  const composed = () => composeDishItem(record(), 'job:0', 'arab-cuisine')!;

  it('supports every card of a dish drawn from an approved record', () => {
    const item = composed();
    const result = verifyDishAgainstRecord({
      stamp: item.stamp,
      mechanicPayload: item.payload,
      records: [record()],
    })!;
    expect(result.state).toBe('SUPPORTED');
    expect(result.automaticAdvance).toBe(true);
    expect(result.claims).toHaveLength(8);
    // The approved record itself is the evidence when it has no sources.
    expect(result.claims[0].evidence).toHaveLength(1);
    expect(result.claims[0].evidence[0].sourceId).toBe(
      `dataset:${dishRecordsPath('arab-cuisine')}#koshary`,
    );
    expect(result.claims.map((claim) => claim.reason)).toEqual(
      expect.arrayContaining([
        'LA_TAHRIQHA_CORRECT_CARD_IN_RECORD',
        'LA_TAHRIQHA_DISTRACTOR_IN_RECORD',
      ]),
    );
    expect(item.stamp.basis).toBe('common-knowledge');
  });

  it('cites the sources too when the record has them', () => {
    const item = composeDishItem(sourced(), 'job:0', 'arab-cuisine')!;
    const result = verifyDishAgainstRecord({
      stamp: item.stamp,
      mechanicPayload: item.payload,
      records: [sourced()],
    })!;
    expect(result.state).toBe('SUPPORTED');
    expect(result.claims[0].evidence).toHaveLength(4);
    expect(item.stamp.basis).toBe('sourced');
  });

  it('contradicts, by name, a card whose flag the record does not bear out', () => {
    const item = composed();
    const flipped = {
      ...item.payload,
      ingredients: item.payload.ingredients.map((card) =>
        card.correct ? card : { ...card, correct: true },
      ),
    };
    const result = verifyDishAgainstRecord({
      stamp: item.stamp,
      mechanicPayload: flipped,
      records: [record()],
    })!;
    expect(result.state).toBe('CONTRADICTED');
    expect(result.claims.map((claim) => claim.reason)).toEqual(
      expect.arrayContaining([
        'LA_TAHRIQHA_CORRECT_CARD_NOT_IN_RECORD',
        'LA_TAHRIQHA_PAYLOAD_INVALID',
      ]),
    );
  });

  it('contradicts a card that became a "sometimes added" one', () => {
    const item = composed();
    const edited = {
      ...item.payload,
      ingredients: item.payload.ingredients.map((card, index) =>
        index === 0 ? { ...card, label: { ar: 'شطة' } } : card,
      ),
    };
    const result = verifyDishAgainstRecord({
      stamp: item.stamp,
      mechanicPayload: edited,
      records: [record()],
    })!;
    expect(result.state).toBe('CONTRADICTED');
    expect(result.claims[0].reason).toBe('LA_TAHRIQHA_CARD_IS_SOMETIMES_ADDED');
  });

  it('leaves a dish whose record is gone or no longer approved unsupported', () => {
    const item = composed();
    expect(
      verifyDishAgainstRecord({
        stamp: item.stamp,
        mechanicPayload: item.payload,
        records: [],
      })!.claims[0].reason,
    ).toBe('LA_TAHRIQHA_RECORD_MISSING');
    const pending = verifyDishAgainstRecord({
      stamp: item.stamp,
      mechanicPayload: item.payload,
      records: [record({ status: 'pending' })],
    })!;
    expect(pending.state).toBe('UNSUPPORTED');
    expect(pending.claims[0].reason).toBe('LA_TAHRIQHA_RECORD_NOT_APPROVED');
  });

  it('says nothing about a candidate that is not a composed dish', () => {
    expect(
      verifyDishAgainstRecord({
        stamp: null,
        mechanicPayload: {},
        records: [],
      }),
    ).toBeNull();
  });
});

/**
 * Data owns these files and is still writing them, so this pins only what must
 * hold whatever they contain: every file parses, a `pending` record is never
 * drawn, and every record the engine would draw composes into a valid item.
 * What each record still needs is `LaTahriqhaDishService.readiness`.
 */
describe('the Food dish files', () => {
  const ROOT = resolve(__dirname, '../../../../..');
  const scopes = [
    'saudi-gulf-dishes',
    'restaurants-fast-food',
    'world-dishes',
    'sweets-coffee',
    'arab-cuisine',
    'snacks-baqala',
  ];
  const read = (scope: string) =>
    readDishRecordFile(
      JSON.parse(readFileSync(join(ROOT, dishRecordsPath(scope)), 'utf8')),
    );

  it.each(scopes)('%s parses, and draws only approved records', (scope) => {
    const raw = JSON.parse(
      readFileSync(join(ROOT, dishRecordsPath(scope)), 'utf8'),
    ) as { scopeKey?: string; dishes?: unknown };
    expect(raw.scopeKey).toBe(scope);
    expect(Array.isArray(raw.dishes)).toBe(true);
    const dishes = read(scope);
    for (const dish of usableDishRecords(dishes)) {
      expect(isDishApproved(dish)).toBe(true);
      const item = composeDishItem(dish, 'check', scope);
      expect({ dish: dish.dishKey, composes: Boolean(item) }).toEqual({
        dish: dish.dishKey,
        composes: true,
      });
    }
    for (const dish of dishes.filter((d) => d.status === 'pending')) {
      expect(usableDishRecords([dish])).toEqual([]);
    }
  });
});

describe('a typed لا تحرقها dish', () => {
  const KEYS = ['رز', 'عدس', 'معكرونة', 'حمص حب', 'صلصة طماطم'];
  const pantry = new Set(
    [...KEYS, 'بصل مقلي', 'خيار', 'ملح', 'بصل', 'كشري'].map(normalizeAnswer),
  );
  const typed = (over: Partial<DishRecord> = {}): DishRecord =>
    record({
      singleRecipe: true,
      typedKeys: KEYS,
      nameKeys: [],
      coreCheck: { keys: [...KEYS].reverse(), sourceIds: ['a', 'b'] },
      sources: ['a', 'b', 'c'].map((id) => ({
        id,
        name: id,
        url: `https://example.org/${id}`,
      })),
      ...over,
    });

  it('is usable when single-recipe, at least five pantry keys, and the core check agrees', () => {
    expect(typedDishProblems(typed(), pantry)).toEqual([]);
  });

  it('accepts every true core ingredient: seven keys are drawn, composed and verified', () => {
    const SEVEN = [...KEYS, 'بصل مقلي', 'خيار'];
    const seven = typed({
      typedKeys: SEVEN,
      coreCheck: { keys: [...SEVEN].reverse(), sourceIds: ['a', 'b'] },
    });
    expect(typedDishProblems(seven, pantry)).toEqual([]);
    const item = composeTypedDishItem(seven, 's', 'x', pantry);
    expect(item).not.toBeNull();
    expect(item!.payload.ingredientKeys).toEqual(SEVEN.map(normalizeAnswer));
    expect(item!.stamp.correct).toEqual(SEVEN.map(normalizeAnswer));
    const result = verifyTypedDishAgainstRecord({
      stamp: item!.stamp,
      mechanicPayload: item!.payload,
      records: [seven],
      pantryKeys: pantry,
    });
    expect(result.state).toBe('SUPPORTED');
    // the core check must still name all seven, not five of them
    expect(
      codes(
        typedDishProblems(
          typed({
            typedKeys: SEVEN,
            coreCheck: { keys: KEYS, sourceIds: ['a', 'b'] },
          }),
          pantry,
        ),
      ),
    ).toContain('TYPED_CORE_CHECK_MISMATCH');
    // an item carrying only five of the record's seven is not supported
    const short = verifyTypedDishAgainstRecord({
      stamp: item!.stamp,
      mechanicPayload: { ...item!.payload, ingredientKeys: KEYS },
      records: [seven],
      pantryKeys: pantry,
    });
    expect(short.state).not.toBe('SUPPORTED');
  });

  it('carries the non-essential keys, and an item that lost them is not supported', () => {
    const dish = typed({ extraKeys: ['خيار'] });
    const item = composeTypedDishItem(dish, 's', 'x', pantry)!;
    expect(item.payload.extraKeys).toEqual(['خيار']);
    const verify = (mechanicPayload: unknown) =>
      verifyTypedDishAgainstRecord({
        stamp: item.stamp,
        mechanicPayload,
        records: [dish],
        pantryKeys: pantry,
      }).state;
    expect(verify(item.payload)).toBe('SUPPORTED');
    // Without the list, «خيار» would burn the dish.
    expect(verify({ ...item.payload, extraKeys: undefined })).toBe(
      'CONTRADICTED',
    );
  });

  it('is never drawn without singleRecipe', () => {
    expect(
      codes(typedDishProblems(typed({ singleRecipe: undefined }), pantry)),
    ).toContain('TYPED_NOT_SINGLE_RECIPE');
    expect(
      composeTypedDishItem(typed({ singleRecipe: false }), 's', 'x', pantry),
    ).toBeNull();
  });

  it('refuses a core check of six keys or one that differs from typedKeys', () => {
    expect(
      codes(
        typedDishProblems(
          typed({
            coreCheck: { keys: [...KEYS, 'بصل مقلي'], sourceIds: ['a', 'b'] },
          }),
          pantry,
        ),
      ),
    ).toContain('TYPED_CORE_CHECK_MISMATCH');
    expect(
      codes(
        typedDishProblems(
          typed({
            coreCheck: {
              keys: [...KEYS.slice(0, 4), 'بصل مقلي'],
              sourceIds: ['a', 'b'],
            },
          }),
          pantry,
        ),
      ),
    ).toContain('TYPED_CORE_CHECK_MISMATCH');
  });

  it('needs two core-check sources that exist in the record', () => {
    expect(
      codes(
        typedDishProblems(
          typed({ coreCheck: { keys: KEYS, sourceIds: ['a'] } }),
          pantry,
        ),
      ),
    ).toContain('TYPED_CORE_SOURCES_TOO_FEW');
    expect(
      codes(
        typedDishProblems(
          typed({ coreCheck: { keys: KEYS, sourceIds: ['a', 'zzz'] } }),
          pantry,
        ),
      ),
    ).toContain('TYPED_CORE_SOURCE_UNKNOWN');
  });

  it('refuses a name key outside the pantry (a misspelling would burn)', () => {
    const problems = codes(
      typedDishProblems(typed({ nameKeys: ['كشريي'] }), pantry),
    );
    expect(problems).toContain('TYPED_NAME_KEY_NOT_IN_PANTRY');
    expect(typedDishProblems(typed({ nameKeys: ['كشري'] }), pantry)).toEqual(
      [],
    );
    expect(
      composeTypedDishItem(typed({ nameKeys: ['كشريي'] }), 's', 'x', pantry),
    ).toBeNull();
  });

  it('refuses a staple, a name key, a key outside the pantry, and fewer than five distinct', () => {
    const swap = (last: string) => [...KEYS.slice(0, 4), last];
    expect(
      codes(
        typedDishProblems(
          typed({
            typedKeys: swap('ملح'),
            coreCheck: { keys: swap('ملح'), sourceIds: ['a', 'b'] },
          }),
          pantry,
        ),
      ),
    ).toContain('TYPED_KEY_IS_STAPLE');
    expect(
      codes(typedDishProblems(typed({ extraKeys: ['رز'] }), pantry)),
    ).toContain('TYPED_EXTRA_KEY_OVERLAP');
    expect(
      codes(typedDishProblems(typed({ extraKeys: ['خيارر'] }), pantry)),
    ).toContain('TYPED_EXTRA_KEY_NOT_IN_PANTRY');
    expect(
      codes(typedDishProblems(typed({ nameKeys: ['رز'] }), pantry)),
    ).toContain('TYPED_KEY_IN_DISH_NAME');
    expect(
      codes(
        typedDishProblems(
          typed({
            typedKeys: swap('فلفل'),
            coreCheck: { keys: swap('فلفل'), sourceIds: ['a', 'b'] },
          }),
          pantry,
        ),
      ),
    ).toContain('TYPED_KEY_NOT_IN_PANTRY');
    expect(
      codes(typedDishProblems(typed({ typedKeys: KEYS.slice(0, 4) }), pantry)),
    ).toContain('TYPED_KEY_COUNT');
    expect(
      codes(
        typedDishProblems(
          typed({ typedKeys: [...KEYS.slice(0, 4), 'رز'] }),
          pantry,
        ),
      ),
    ).toContain('TYPED_KEY_COUNT');
  });

  it('composes a payload that passes the runtime contract, with its own identity', () => {
    const item = composeTypedDishItem(typed(), 'seed', 'arab-cuisine', pantry);
    expect(item).not.toBeNull();
    expect(item!.payload).toMatchObject({
      variant: 'la-tahriqha',
      inputMode: 'typed',
      dishName: { ar: 'كشري' },
    });
    expect(new Set(item!.payload.ingredientKeys)).toEqual(
      new Set(KEYS.map(normalizeAnswer)),
    );
    expect(validateLaTahriqhaPayload(item!.payload, pantry)).toEqual([]);
    expect(item!.entityId).toBe(
      dishEntityId('arab-cuisine', 'koshary', 'typed'),
    );
    expect(item!.entityId).not.toBe(dishEntityId('arab-cuisine', 'koshary'));
    expect(item!.entityId.endsWith(':typed')).toBe(true);
    expect(item!.stamp.inputMode).toBe('typed');
  });

  it('draws typed-usable records in a typed order of its own', () => {
    const order = typedDishDrawOrder(
      [typed(), record({ dishKey: 'plain' })],
      'seed',
      'x',
      pantry,
    );
    expect(order.map((r) => r.dishKey)).toEqual(['koshary']);
    const used = [dishEntityId('x', 'koshary', 'typed')];
    expect(typedDishDrawOrder([typed()], 'seed', 'x', pantry, used)).toEqual(
      [],
    );
    // a cards identity does not use up the typed one
    expect(
      typedDishDrawOrder([typed()], 'seed', 'x', pantry, [
        dishEntityId('x', 'koshary'),
      ]),
    ).toHaveLength(1);
  });

  it('needs no card data: a typed-only record is drawn, composed and verified', () => {
    const only = typed({ canonical: [], distractors: [] });
    expect(typedDishProblems(only, pantry)).toEqual([]);
    expect(typedDishDrawOrder([only], 's', 'x', pantry)).toHaveLength(1);
    const item = composeTypedDishItem(only, 's', 'x', pantry);
    expect(item).not.toBeNull();
    const result = verifyTypedDishAgainstRecord({
      stamp: item!.stamp,
      mechanicPayload: item!.payload,
      records: [only],
      pantryKeys: pantry,
    });
    expect(result.state).toBe('SUPPORTED');
    expect(
      typedDishProblems(typed({ status: 'pending' }), pantry).map(
        (p) => p.code,
      ),
    ).toContain('DISH_NOT_APPROVED');
  });
});
