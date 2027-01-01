import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  isLaTahriqhaStapleKey,
  laTahriqhaInputMode,
  scoreLaTahriqhaDish,
  validateLaTahriqhaPayload,
} from './la-tahriqha-content.policy';
import {
  LA_TAHRIQHA_EXTRA_KEY_MESSAGE_AR,
  LA_TAHRIQHA_NAME_KEY_MESSAGE_AR,
  LA_TAHRIQHA_STAPLE_KEYS,
  LA_TAHRIQHA_STAPLE_MESSAGE_AR,
  LA_TAHRIQHA_TYPED_DISH_SECONDS,
} from './world-content.constants';
import { LaTahriqhaPayload } from './world-content.types';

const dish = (): LaTahriqhaPayload => ({
  variant: 'la-tahriqha',
  dishName: { ar: 'كبسة دجاج' },
  ingredients: [
    ...[1, 2, 3, 4, 5].map((index) => ({
      localId: `correct-${index}`,
      label: { ar: `مكوّن ${index}` },
      correct: true,
    })),
    ...[1, 2, 3].map((index) => ({
      localId: `distractor-${index}`,
      label: { ar: `محتمل ${index}` },
      correct: false,
    })),
  ],
});

const codes = (payload: Partial<LaTahriqhaPayload>) =>
  validateLaTahriqhaPayload(payload).map((problem) => problem.code);

describe('لا تحرقها content contract', () => {
  it('accepts exactly eight cards split five correct and three distractors', () => {
    expect(validateLaTahriqhaPayload(dish())).toEqual([]);
  });

  it('rejects a payload that is not the canonical variant', () => {
    expect(codes({ ...dish(), variant: undefined })).toContain(
      'LA_TAHRIQHA_PAYLOAD_REQUIRED',
    );
  });

  it('rejects a dish with no name', () => {
    expect(codes({ ...dish(), dishName: { ar: '   ' } })).toContain(
      'LA_TAHRIQHA_DISH_NAME_REQUIRED',
    );
  });

  it('rejects any count other than eight cards', () => {
    const payload = dish();
    payload.ingredients = payload.ingredients.slice(0, 7);
    expect(codes(payload)).toContain('LA_TAHRIQHA_INGREDIENT_COUNT_INVALID');
  });

  it('rejects duplicate ingredient ids so a selection cannot drift', () => {
    const payload = dish();
    payload.ingredients[7].localId = payload.ingredients[0].localId;
    expect(codes(payload)).toContain('LA_TAHRIQHA_INGREDIENT_IDS_INVALID');
  });

  it('rejects an unlabelled ingredient', () => {
    const payload = dish();
    payload.ingredients[3].label = { ar: '' };
    expect(codes(payload)).toContain('LA_TAHRIQHA_INGREDIENT_LABEL_REQUIRED');
  });

  it('requires every card to state its correctness explicitly', () => {
    const payload = dish();
    delete (payload.ingredients[2] as { correct?: boolean }).correct;
    expect(codes(payload)).toContain(
      'LA_TAHRIQHA_INGREDIENT_CORRECTNESS_REQUIRED',
    );
  });

  it('rejects any split other than five correct and three distractors', () => {
    const payload = dish();
    payload.ingredients[0].correct = false;
    expect(codes(payload)).toEqual(
      expect.arrayContaining([
        'LA_TAHRIQHA_CORRECT_COUNT_INVALID',
        'LA_TAHRIQHA_DISTRACTOR_COUNT_INVALID',
      ]),
    );
  });

  it('accepts an authored dish window and rejects a nonsensical one', () => {
    expect(validateLaTahriqhaPayload({ ...dish(), timerSeconds: 45 })).toEqual(
      [],
    );
    expect(codes({ ...dish(), timerSeconds: 2 })).toContain(
      'LA_TAHRIQHA_TIMER_INVALID',
    );
  });
});

describe('لا تحرقها dish scoring', () => {
  const ingredients = dish().ingredients;
  const score = (selected: string[]) =>
    scoreLaTahriqhaDish(ingredients, selected);

  it('pays the count for three and four correct', () => {
    expect(score(['correct-1', 'correct-2', 'correct-3']).points).toBe(3);
    expect(
      score(['correct-1', 'correct-2', 'correct-3', 'correct-4']).points,
    ).toBe(4);
  });

  it('pays seven for the exact recipe and marks it perfect', () => {
    const grade = score([
      'correct-1',
      'correct-2',
      'correct-3',
      'correct-4',
      'correct-5',
    ]);
    expect(grade.points).toBe(7);
    expect(grade.perfect).toBe(true);
    expect(grade.burned).toBe(false);
  });

  it('burns the whole dish for one wrong card, with no partial credit', () => {
    const grade = score([
      'correct-1',
      'correct-2',
      'correct-3',
      'correct-4',
      'distractor-1',
    ]);
    expect(grade.points).toBe(0);
    expect(grade.burned).toBe(true);
    expect(grade.perfect).toBe(false);
    expect(grade.correctIds).toHaveLength(4);
    expect(grade.wrongIds).toEqual(['distractor-1']);
  });

  it('scores fewer than three committed cards as zero without filling them in', () => {
    const grade = score(['correct-1', 'correct-2']);
    expect(grade.points).toBe(0);
    expect(grade.understaffed).toBe(true);
    expect(grade.burned).toBe(false);
  });

  it('counts an unauthored id as wrong rather than as nothing', () => {
    const grade = score(['correct-1', 'correct-2', 'correct-3', 'invented']);
    expect(grade.burned).toBe(true);
    expect(grade.wrongIds).toEqual(['invented']);
    expect(grade.points).toBe(0);
  });

  it('deduplicates a repeated selection rather than paying for it twice', () => {
    const grade = score([
      'correct-1',
      'correct-1',
      'correct-2',
      'correct-3',
      'correct-4',
      'correct-5',
    ]);
    expect(grade.points).toBe(7);
    expect(grade.perfect).toBe(true);
  });
});

describe('لا تحرقها typed content contract', () => {
  const typed = (): LaTahriqhaPayload => ({
    variant: 'la-tahriqha',
    dishName: { ar: 'كبسة دجاج' },
    inputMode: 'typed',
    ingredients: [],
    ingredientKeys: ['رز', 'دجاج', 'طماطم', 'جزر', 'زبيب'],
    nameKeys: [normalizeAnswer('كبسة')],
  });
  const tcodes = (
    payload: Partial<LaTahriqhaPayload>,
    pantry?: ReadonlySet<string>,
  ) => validateLaTahriqhaPayload(payload, pantry).map((p) => p.code);

  it('exposes the exact constants', () => {
    expect(LA_TAHRIQHA_TYPED_DISH_SECONDS).toBe(60);
    expect(LA_TAHRIQHA_STAPLE_MESSAGE_AR).toBe(
      'هذا يدخل في أطباق كثيرة، اختر غيره',
    );
    expect(LA_TAHRIQHA_NAME_KEY_MESSAGE_AR).toBe(
      'مذكور في اسم الطبق، اختر غيره',
    );
  });

  it('stores every approved staple in normalized form', () => {
    const staples = [
      'ملح',
      'ماء',
      'زيت',
      'سمن',
      'زبدة',
      'سكر',
      'فلفل أسود',
      'بهارات مشكلة',
      'بصل',
      'ثوم',
      'قرفة',
      'هيل',
      'كمون',
      'كركم',
      'قرنفل',
      'زنجبيل',
      'بابريكا',
      'ورق غار',
      'كزبرة',
      'كزبرة ناشفة',
      'فلفل حار',
      'شطة',
      'ليمون',
      'مرق',
    ];
    expect(LA_TAHRIQHA_STAPLE_KEYS).toHaveLength(24);
    for (const staple of staples) {
      expect(LA_TAHRIQHA_STAPLE_KEYS).toContain(normalizeAnswer(staple));
      expect(isLaTahriqhaStapleKey(staple)).toBe(true);
    }
    // Flavours that make a dish what it is stay answers.
    for (const kept of ['رز', 'لومي', 'زعفران', 'سماق', 'زعتر', 'جرام ماسالا'])
      expect(isLaTahriqhaStapleKey(kept)).toBe(false);
  });

  it('reads the input mode, defaulting to cards', () => {
    expect(laTahriqhaInputMode(dish())).toBe('cards');
    expect(laTahriqhaInputMode(typed())).toBe('typed');
    expect(laTahriqhaInputMode(undefined)).toBe('cards');
  });

  it('typed payload with five distinct keys is valid', () => {
    expect(validateLaTahriqhaPayload(typed())).toEqual([]);
  });

  it('typed rejects 4 keys but accepts 6 and 8 (every true core ingredient)', () => {
    const four = { ...typed(), ingredientKeys: ['رز', 'دجاج', 'طماطم', 'جزر'] };
    const six = {
      ...typed(),
      ingredientKeys: ['رز', 'دجاج', 'طماطم', 'جزر', 'زبيب', 'لوز'],
    };
    const eight = {
      ...typed(),
      ingredientKeys: [
        'رز',
        'دجاج',
        'طماطم',
        'جزر',
        'زبيب',
        'لوز',
        'خيار',
        'لومي',
      ],
    };
    expect(tcodes(four)).toContain('LA_TAHRIQHA_TYPED_KEY_COUNT_INVALID');
    expect(tcodes(six)).toEqual([]);
    expect(tcodes(eight)).toEqual([]);
  });

  it('typed: any five of eight correct keys score the full dish', () => {
    const keys = ['رز', 'دجاج', 'طماطم', 'جزر', 'زبيب', 'لوز', 'خيار', 'لومي'];
    const ingredients = keys.map((localId) => ({ localId, correct: true }));
    for (const picks of [keys.slice(0, 5), keys.slice(3, 8)]) {
      const grade = scoreLaTahriqhaDish(ingredients, picks);
      expect(grade.points).toBe(7);
      expect(grade.perfect).toBe(true);
    }
    expect(scoreLaTahriqhaDish(ingredients, keys.slice(2, 6)).points).toBe(4);
    expect(scoreLaTahriqhaDish(ingredients, keys.slice(5, 8)).points).toBe(3);
    const burned = scoreLaTahriqhaDish(ingredients, [
      ...keys.slice(0, 4),
      'كمون',
    ]);
    expect(burned.points).toBe(0);
    expect(burned.burned).toBe(true);
  });

  it('typed counts near-same ingredients once towards the five', () => {
    const payload = (last: string) => ({
      ...typed(),
      ingredientKeys: ['رز', 'دجاج', 'جزر', 'طماطم', last],
    });
    expect(tcodes(payload('صلصة طماطم'))).toContain(
      'LA_TAHRIQHA_TYPED_KEY_COUNT_INVALID',
    );
    expect(tcodes(payload('زبيب'))).toEqual([]);
  });

  it('typed rejects duplicate keys', () => {
    const payload = {
      ...typed(),
      ingredientKeys: ['رز', 'رز', 'طماطم', 'جزر', 'زبيب'],
    };
    expect(tcodes(payload)).toContain('LA_TAHRIQHA_TYPED_KEYS_DUPLICATE');
  });

  it('typed rejects a staple among the five', () => {
    const payload = {
      ...typed(),
      ingredientKeys: ['رز', 'بصل', 'طماطم', 'جزر', 'زبيب'],
    };
    expect(tcodes(payload)).toContain('LA_TAHRIQHA_TYPED_STAPLE_KEY');
  });

  it('typed rejects a nameKey among the five', () => {
    const payload = { ...typed(), nameKeys: ['دجاج'] };
    expect(tcodes(payload)).toContain('LA_TAHRIQHA_TYPED_NAME_KEY_OVERLAP');
  });

  it('typed rejects a key not in pantryKeys', () => {
    const pantry = new Set(['رز', 'دجاج', 'طماطم', 'جزر']);
    expect(tcodes(typed(), pantry)).toContain('LA_TAHRIQHA_TYPED_KEY_UNKNOWN');
    const full = new Set([...pantry, 'زبيب', normalizeAnswer('كبسة')]);
    expect(tcodes(typed(), full)).toEqual([]);
  });

  it('typed rejects a name key not in pantryKeys (a misspelling would burn)', () => {
    const pantry = new Set(
      ['رز', 'دجاج', 'طماطم', 'جزر', 'زبيب', 'لوز'].map(normalizeAnswer),
    );
    const payload = {
      ...typed(),
      ingredientKeys: ['رز', 'طماطم', 'جزر', 'زبيب', 'لوز'],
      nameKeys: [normalizeAnswer('دجاجة')],
    };
    expect(tcodes(payload, pantry)).toContain(
      'LA_TAHRIQHA_TYPED_NAME_KEY_UNKNOWN',
    );
    expect(
      tcodes({ ...payload, nameKeys: [normalizeAnswer('دجاج')] }, pantry),
    ).toEqual([]);
    expect(tcodes({ ...payload, nameKeys: [] }, pantry)).toEqual([]);
    // Without a pantry the check cannot run (Admin save before import).
    expect(tcodes(payload)).not.toContain('LA_TAHRIQHA_TYPED_NAME_KEY_UNKNOWN');
  });

  it('typed rejects an empty or non-string name key', () => {
    expect(tcodes({ ...typed(), nameKeys: [' '] })).toContain(
      'LA_TAHRIQHA_TYPED_NAME_KEY_INVALID',
    );
    expect(
      tcodes({ ...typed(), nameKeys: [7 as unknown as string] }),
    ).toContain('LA_TAHRIQHA_TYPED_NAME_KEY_INVALID');
  });

  it('typed checks the non-essential keys: strings, in the pantry, never essential', () => {
    const pantry = new Set(
      ['رز', 'دجاج', 'طماطم', 'جزر', 'زبيب', 'كبسة', 'كاجو'].map(
        normalizeAnswer,
      ),
    );
    const extra = (keys: unknown) => ({
      ...typed(),
      extraKeys: keys as string[],
    });
    expect(tcodes(extra(['كاجو']), pantry)).toEqual([]);
    expect(tcodes(extra([' ']))).toContain(
      'LA_TAHRIQHA_TYPED_EXTRA_KEY_INVALID',
    );
    expect(tcodes(extra([7]))).toContain('LA_TAHRIQHA_TYPED_EXTRA_KEY_INVALID');
    expect(tcodes(extra(['رز']), pantry)).toContain(
      'LA_TAHRIQHA_TYPED_EXTRA_KEY_OVERLAP',
    );
    expect(tcodes(extra(['كاجوو']), pantry)).toContain(
      'LA_TAHRIQHA_TYPED_EXTRA_KEY_UNKNOWN',
    );
    expect(LA_TAHRIQHA_EXTRA_KEY_MESSAGE_AR).toBe(
      'هذا مو أساسي في الطبق، اختر غيره',
    );
  });

  it('typed rejects a bad timerSeconds and accepts a valid one', () => {
    expect(tcodes({ ...typed(), timerSeconds: 3 })).toContain(
      'LA_TAHRIQHA_TIMER_INVALID',
    );
    expect(tcodes({ ...typed(), timerSeconds: 12.5 })).toContain(
      'LA_TAHRIQHA_TIMER_INVALID',
    );
    expect(tcodes({ ...typed(), timerSeconds: 45 })).toEqual([]);
  });

  it('typed rejects missing ingredientKeys', () => {
    const payload: Partial<LaTahriqhaPayload> = { ...typed() };
    delete payload.ingredientKeys;
    expect(tcodes(payload)).toContain('LA_TAHRIQHA_TYPED_KEY_COUNT_INVALID');
  });

  it('typed ignores the ingredients card list', () => {
    const payload = { ...typed(), ingredients: dish().ingredients.slice(0, 2) };
    expect(validateLaTahriqhaPayload(payload)).toEqual([]);
  });

  it('typed still needs the variant and a dish name', () => {
    expect(tcodes({ ...typed(), dishName: { ar: ' ' } })).toContain(
      'LA_TAHRIQHA_DISH_NAME_REQUIRED',
    );
    expect(tcodes({ ...typed(), variant: undefined })).toContain(
      'LA_TAHRIQHA_PAYLOAD_REQUIRED',
    );
  });

  it('payload without inputMode still validates as cards', () => {
    expect(validateLaTahriqhaPayload(dish())).toEqual([]);
    expect(codes({ ...dish(), ingredients: [] })).toContain(
      'LA_TAHRIQHA_INGREDIENT_COUNT_INVALID',
    );
  });
});
