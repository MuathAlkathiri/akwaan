import {
  applyFamilyBankEntry,
  familyBankBrief,
  nestedOptionPair,
  parseFamilyBank,
  planFamilyBank,
  remapDistractorRationale,
  type FamilyBankEntry,
} from './family-bank';

const MC = { answerModes: ['multiple_choice'], variantKeys: ['fix-the-myth'] };
const CLOSEST = {
  answerModes: ['closest'],
  variantKeys: ['gestation', 'weight'],
};

describe('nestedOptionPair', () => {
  it('finds an option inside another, «ال» or not (animals/wild round 2)', () => {
    expect(nestedOptionPair(['اللبوات', 'الذكر', 'الذكر صاحب اللبدة'])).toEqual(
      [1, 2],
    );
    expect(nestedOptionPair(['ذكر', 'الذكر صاحب اللبدة'])).toEqual([0, 1]);
  });

  it('lets options that only share a word stand', () => {
    expect(
      nestedOptionPair([
        'من صيده هو',
        'من الجيف اللي يتركها غيره',
        'من النمل الأبيض والحشرات',
      ]),
    ).toBeNull();
    expect(nestedOptionPair(['7', '14', '22', '30'])).toBeNull();
  });

  it('leaves two options that read the same to the duplicate check', () => {
    expect(nestedOptionPair(['أسود', 'اسود'])).toBeNull();
  });
});

describe('parseFamilyBank', () => {
  const myth = (over: Record<string, unknown> = {}) => ({
    key: 'lion-hunt',
    variant: 'fix-the-myth',
    brief: 'Lionesses do most of the hunting.',
    options: [
      'اللبوات',
      'الذكر صاحب اللبدة',
      'الأشبال',
      'الذكور والإناث بالتساوي',
    ],
    ...over,
  });

  it('reads a valid bank', () => {
    const parsed = parseFamilyBank([myth()], MC);
    expect(parsed).toEqual({ entries: [myth()] });
  });

  it.each([
    ['an empty bank', [], 'non-empty'],
    ['a duplicate key', [myth(), myth()], 'unique'],
    ['an unknown variant', [myth({ variant: 'other' })], 'variant'],
    ['one option', [myth({ options: ['اللبوات'] })], '2 to 4'],
    ['five options', [myth({ options: ['أ', 'ب', 'ج', 'د', 'ه'] })], '2 to 4'],
    [
      'an option inside another',
      [myth({ options: ['اللبوات', 'الذكر', 'الذكر صاحب اللبدة'] })],
      'contained',
    ],
    [
      'two options that read the same',
      [myth({ options: ['أسود', 'اسود'] })],
      'read the same',
    ],
  ])('refuses %s', (_label, raw, message) => {
    const parsed = parseFamilyBank(raw, MC);
    expect('error' in parsed && parsed.error).toContain(message);
  });

  it('refuses options on a family that is not multiple choice', () => {
    const parsed = parseFamilyBank(
      [{ key: 'x', brief: 'b', options: ['أ', 'ب'] }],
      CLOSEST,
    );
    expect('error' in parsed && parsed.error).toContain('not multiple choice');
  });

  it('reads a number on its slider and refuses one off the grid', () => {
    const entry = {
      key: 'lion-gestation',
      variant: 'gestation',
      brief: 'Lion gestation',
      prompt: 'كم شهر تحمل اللبوة تقريبًا؟',
      correctValue: 3.5,
      slider: { min: 0, max: 24, step: 0.5, unit: 'شهر' },
    };
    expect(parseFamilyBank([entry], CLOSEST)).toEqual({ entries: [entry] });
    const off = parseFamilyBank([{ ...entry, correctValue: 3.25 }], CLOSEST);
    expect('error' in off && off.error).toContain('not on its slider');
    const outside = parseFamilyBank([{ ...entry, correctValue: 30 }], CLOSEST);
    expect('error' in outside && outside.error).toContain('not on its slider');
    const onMc = parseFamilyBank([{ ...entry, variant: undefined }], MC);
    expect('error' in onMc && onMc.error).toContain('not closest');
  });
});

describe('planFamilyBank', () => {
  const bank: FamilyBankEntry[] = [
    { key: 'g1', variant: 'gestation', brief: 'g1' },
    { key: 'g2', variant: 'gestation', brief: 'g2' },
    { key: 'w1', variant: 'weight', brief: 'w1' },
  ];
  const families = [{ familyKey: 'stats', bank }, { familyKey: 'plain' }];

  it('draws one entry per slot of the template, never twice, and skips other families', () => {
    const { plans, unplanned } = planFamilyBank({
      families,
      slots: [
        { familyKey: 'stats', variantKey: 'gestation' },
        { familyKey: 'plain' },
        { familyKey: 'stats', variantKey: 'gestation' },
        { familyKey: 'stats', variantKey: 'weight' },
      ],
      seed: 'job',
    });
    expect(unplanned).toEqual([]);
    expect(plans.has(1)).toBe(false);
    expect(new Set([plans.get(0)!.entry.key, plans.get(2)!.entry.key])).toEqual(
      new Set(['g1', 'g2']),
    );
    expect(plans.get(3)!.entry.key).toBe('w1');
  });

  it('reports a slot with nothing left for its template', () => {
    const { unplanned } = planFamilyBank({
      families,
      slots: [
        { familyKey: 'stats', variantKey: 'weight' },
        { familyKey: 'stats', variantKey: 'weight' },
      ],
      seed: 'job',
    });
    expect(unplanned).toEqual([1]);
  });

  it('prefers an entry the library does not hold yet', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const { plans } = planFamilyBank({
        families,
        slots: [{ familyKey: 'stats', variantKey: 'gestation' }],
        seed,
        used: new Set(['family-bank:stats:g1']),
      });
      expect(plans.get(0)!.entry.key).toBe('g2');
    }
  });

  it('is the same plan for the same job', () => {
    const plan = (seed: string) =>
      planFamilyBank({
        families,
        slots: [{ familyKey: 'stats', variantKey: 'gestation' }],
        seed,
      }).plans.get(0)!.entry.key;
    expect(plan('job-1')).toBe(plan('job-1'));
  });
});

describe('applyFamilyBankEntry', () => {
  const entry: FamilyBankEntry = {
    key: 'lion-hunt',
    brief: 'b',
    prompt: 'مين اللي يصيد أكثر في قطيع الأسود؟',
    options: [
      'اللبوات',
      'الذكر صاحب اللبدة',
      'الأشبال الكبيرة',
      'الذكور والإناث بالتساوي',
    ],
  };
  const modelDraft = {
    prompt: { ar: 'من يسوي أغلب صيد الأسود في القطيع؟' },
    answerPayload: {
      mode: 'multiple_choice',
      options: [
        { id: 'a', label: { ar: 'الذكر صاحب اللبدة' } },
        { id: 'b', label: { ar: 'اللبوات' } },
        { id: 'c', label: { ar: 'الأشبال الكبيرة' } },
        { id: 'd', label: { ar: 'الأسد الزعيم' } },
      ],
      correctOptionId: 'b',
    },
  };

  it('writes the prompt and the options, the correct one wherever the seed puts it', () => {
    const positions = new Set<string>();
    for (const seed of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']) {
      const draft = applyFamilyBankEntry(modelDraft, entry, seed) as {
        prompt: { ar: string };
        answerPayload: {
          options: { id: string; label: { ar: string } }[];
          correctOptionId: string;
        };
      };
      expect(draft.prompt.ar).toBe(entry.prompt);
      expect(draft.answerPayload.options.map((o) => o.id)).toEqual([
        'a',
        'b',
        'c',
        'd',
      ]);
      expect(draft.answerPayload.options.map((o) => o.label.ar).sort()).toEqual(
        [...entry.options!].sort(),
      );
      expect(
        draft.answerPayload.options.find(
          (o) => o.id === draft.answerPayload.correctOptionId,
        )?.label.ar,
      ).toBe('اللبوات');
      positions.add(draft.answerPayload.correctOptionId);
    }
    expect(positions.size).toBeGreaterThan(1);
  });

  it('keeps the model’s question where the entry fixes none', () => {
    const draft = applyFamilyBankEntry(
      modelDraft,
      { ...entry, prompt: undefined },
      's',
    );
    expect(draft.prompt).toEqual(modelDraft.prompt);
  });

  it('writes the number and the slider of a closest entry', () => {
    const draft = applyFamilyBankEntry(
      {
        prompt: { ar: 'x' },
        answerPayload: { mode: 'closest', correctValue: 35 },
        mechanicPayload: {
          closestSlider: { mode: 'numeric-range', min: 0, max: 300, step: 5 },
        },
      },
      {
        key: 'kangaroo',
        brief: 'b',
        prompt: 'كم يوم تحمل أنثى الكنغر تقريبًا؟',
        correctValue: 33,
        slider: { min: 0, max: 100, step: 1, unit: 'يوم' },
      },
      's',
    );
    expect(draft).toEqual({
      prompt: { ar: 'كم يوم تحمل أنثى الكنغر تقريبًا؟' },
      answerPayload: { mode: 'closest', correctValue: 33 },
      mechanicPayload: {
        closestSlider: {
          mode: 'numeric-range',
          min: 0,
          max: 100,
          step: 1,
          unit: 'يوم',
        },
      },
    });
  });

  it('moves the model’s reasons to the engine’s option ids and drops the rest', () => {
    const after = applyFamilyBankEntry(modelDraft, entry, 's1');
    const options = (
      after.answerPayload as {
        options: { id: string; label: { ar: string } }[];
      }
    ).options;
    const idOf = (label: string) =>
      options.find((o) => o.label.ar === label)!.id;
    const kept = remapDistractorRationale(
      [
        { optionId: 'a', why: 'king' },
        { optionId: 'b', why: 'the answer' },
        { optionId: 'd', why: 'gone' },
      ],
      modelDraft,
      after,
    );
    expect(kept).toEqual([
      { optionId: idOf('الذكر صاحب اللبدة'), why: 'king' },
    ]);
  });

  it('tells the model what is fixed', () => {
    const brief = familyBankBrief(entry);
    expect(brief).toContain('«lion-hunt»');
    expect(brief).toContain('«اللبوات» (correct)');
    expect(brief).toContain(entry.prompt!);
  });
});
