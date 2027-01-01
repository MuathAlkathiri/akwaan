import {
  applyFamilyBankEntry,
  bankEntryCardText,
  closestBankDirectReadings,
  familyBankClosestSlider,
  isClosestBankDirectEntry,
  isRyoBankDirectEntry,
  familyBankBrief,
  familyBankClaims,
  familyBankLibraryNames,
  familyBankMediaIntents,
  familyBankRationale,
  familyBankSubjectCheck,
  nestedOptionPair,
  parseFamilyBank,
  planFamilyBank,
  playerUsesOf,
  remapDistractorRationale,
  verifyBankDirectCandidate,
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
      readings: [
        {
          source: 'Animal Diversity Web',
          url: 'https://animaldiversity.org/accounts/Panthera_leo/',
          quote: 'Average gestation period 3.5 months',
        },
      ],
    };
    expect(parseFamilyBank([entry], CLOSEST)).toEqual({ entries: [entry] });
    const off = parseFamilyBank([{ ...entry, correctValue: 3.25 }], CLOSEST);
    expect('error' in off && off.error).toContain('not on its slider');
    const outside = parseFamilyBank([{ ...entry, correctValue: 30 }], CLOSEST);
    expect('error' in outside && outside.error).toContain('not on its slider');
    const onMc = parseFamilyBank([{ ...entry, variant: undefined }], MC);
    expect('error' in onMc && onMc.error).toContain('not closest');
  });

  // Round 3: a number checked against a sentence the model wrote
  // («commonly cited as about 62 km/h») instead of what the sources say.
  it('refuses a number without the readings that state it', () => {
    const parsed = parseFamilyBank(
      [
        {
          key: 'kangaroo-speed',
          variant: 'gestation',
          brief: 'b',
          correctValue: 62,
          slider: { min: 0, max: 120, step: 1, unit: 'كم/س' },
        },
      ],
      CLOSEST,
    );
    expect('error' in parsed && parsed.error).toContain(
      'needs the readings that state it',
    );
  });

  it.each([
    ['an empty list', []],
    ['a reading without a quote', [{ source: 'ADW' }]],
    ['a reading without a source', [{ quote: 'x' }]],
    ['a plain-http url', [{ source: 'ADW', quote: 'x', url: 'http://a.org' }]],
  ])('refuses readings with %s', (_label, readings) => {
    const parsed = parseFamilyBank([{ ...myth(), readings }], MC);
    expect('error' in parsed && parsed.error).toContain('needs readings');
  });

  it('reads a subject list and refuses an empty one', () => {
    expect(
      parseFamilyBank([{ ...myth(), subject: ['أسد', 'lion'] }], MC),
    ).toEqual({ entries: [{ ...myth(), subject: ['أسد', 'lion'] }] });
    for (const subject of [[], [''], 'lion']) {
      const parsed = parseFamilyBank([{ ...myth(), subject }], MC);
      expect('error' in parsed && parsed.error).toContain('subject names');
    }
  });
});

describe('the bank entry owns the concept and the claims (round 3)', () => {
  const gorilla: FamilyBankEntry = {
    key: 'gorilla-plant-diet',
    variant: 'fix-the-myth',
    brief: 'الغوريلا البرية تعيش أساسًا على النبات',
    subject: ['غوريلا', 'gorilla'],
    prompt: 'وش أغلب أكل الغوريلا البرية؟',
    readings: [
      {
        source: 'Smithsonian National Zoo',
        url: 'https://nationalzoo.si.edu/animals/western-lowland-gorilla',
        quote: 'Gorillas are primarily herbivorous',
      },
      { source: 'ADW', quote: 'Wild gorillas are herbivores' },
    ],
  };

  it('sends the sources’ own words to the fact check, named and linked', () => {
    expect(familyBankClaims(gorilla)).toEqual([
      'Smithsonian National Zoo (https://nationalzoo.si.edu/animals/western-lowland-gorilla): «Gorillas are primarily herbivorous»',
      'ADW: «Wild gorillas are herbivores»',
    ]);
    const { readings: _r, ...bare } = gorilla;
    void _r;
    expect(familyBankClaims(bare)).toEqual([gorilla.brief]);
  });

  it('refuses the round 3 draft: a hyena concept under a gorilla entry', () => {
    expect(
      familyBankSubjectCheck(gorilla, {
        concept:
          'Spotted hyenas are widely believed to be scavengers, but they are mainly active hunters.',
        prompt: { ar: 'وش أغلب أكل الغوريلا البرية؟' },
      }),
    ).toEqual({
      status: 'off-subject',
      modelConcept:
        'Spotted hyenas are widely believed to be scavengers, but they are mainly active hunters.',
    });
  });

  it('lets the note alone go once the entry fixes the options too (prod, 2026-12-22)', () => {
    const whole = { ...gorilla, options: ['نبات', 'لحم', 'سمك', 'حشرات'] };
    const concept = 'Spotted hyenas are mainly active hunters.';
    expect(familyBankSubjectCheck(whole, { concept })).toEqual({
      status: 'matched',
      ignoredConcept: concept,
    });
    // The picture the players would see still has to be the gorilla.
    expect(
      familyBankSubjectCheck(whole, { concept, shown: ['spotted hyena'] }),
    ).toEqual({ status: 'off-subject', modelConcept: concept });
    expect(
      familyBankSubjectCheck(whole, { concept, shown: ['mountain gorilla'] }),
    ).toMatchObject({ status: 'matched' });
  });

  describe('a «مين أقرب» entry that fixes the question and its number (prod, 2026-12-22)', () => {
    const helium: FamilyBankEntry = {
      key: 'dp-up-helium',
      brief: 'Carl says the helium will last three days at best',
      subject: ['Up', 'فوق'],
      prompt: 'في فيلم «Up»، كم يوم قال كارل إن الهيليوم بيكفي؟',
      correctValue: 3,
      slider: { min: 0, max: 30, step: 1, unit: 'يوم' },
    };
    const note = 'Koalas sleep for most of the day.';

    it('takes the entry’s own brief as the bank’s words, not a stray note', () => {
      expect(familyBankSubjectCheck(helium, { concept: helium.brief })).toEqual(
        { status: 'matched' },
      );
    });

    it('records and ignores a model’s stray note, as with fixed options', () => {
      expect(familyBankSubjectCheck(helium, { concept: note })).toEqual({
        status: 'matched',
        ignoredConcept: note,
      });
    });

    it('still refuses a picture of something else, whatever the note says', () => {
      for (const concept of [helium.brief, note])
        expect(
          familyBankSubjectCheck(helium, { concept, shown: ['koala'] }),
        ).toEqual({ status: 'off-subject', modelConcept: concept });
    });

    it('still refuses an off-subject draft where the question or the number is the model’s', () => {
      const { prompt: _p, ...noPrompt } = helium;
      const { correctValue: _c, slider: _s, ...noNumber } = helium;
      void [_p, _c, _s];
      expect(
        familyBankSubjectCheck(noPrompt, {
          concept: note,
          prompt: { ar: 'كم ساعة ينام الكوالا؟' },
        }),
      ).toMatchObject({ status: 'off-subject' });
      expect(familyBankSubjectCheck(noNumber, { concept: note })).toMatchObject(
        { status: 'off-subject' },
      );
    });
  });

  it('passes a concept that names the subject, in either language, «ال» or not', () => {
    for (const concept of [
      'Wild gorillas eat mostly plants.',
      'الغوريلا تاكل نبات أساسًا',
    ])
      expect(familyBankSubjectCheck(gorilla, { concept })).toEqual({
        status: 'matched',
      });
  });

  it('also holds the model’s own question to the subject where the entry fixes none', () => {
    const hyena: FamilyBankEntry = {
      key: 'hyena-hunts-its-food',
      brief: 'الضبع المرقط صيّاد',
      subject: ['ضبع', 'hyena'],
    };
    expect(
      familyBankSubjectCheck(hyena, {
        concept: 'Hyenas hunt most of their food.',
        prompt: { ar: 'وش أغلب أكل الغوريلا؟' },
      }),
    ).toMatchObject({
      status: 'off-subject',
      modelPrompt: 'وش أغلب أكل الغوريلا؟',
    });
    expect(
      familyBankSubjectCheck(hyena, {
        concept: 'Hyenas hunt most of their food.',
        prompt: { ar: 'أغلب أكل الضبع المرقط من وين؟' },
      }),
    ).toEqual({ status: 'matched' });
  });

  /**
   * Prod, spacetoon, 2026-12-13: every Bomb text card was refused. The
   * question «وش اسم الكرتون؟» is fixed on the family's variant, not on the
   * entry, and it may not name the subject: the subject is the answer.
   */
  describe('a question the slot template fixes (Bomb text card, D-140)', () => {
    const mowgli: FamilyBankEntry = {
      key: 'mowgli-qanoon',
      variant: 'name-the-cartoon',
      brief: '«ماوكلي» (شارة سبيستون). نص البطاقة: «في الغابة قانون يسري».',
      subject: ['ماوكلي', 'شارة سبيستون'],
      accepted: ['ماوكلي', 'موكلي', 'Mowgli'],
    };
    const fixed = 'وش اسم الكرتون؟';

    it('passes the prod draft: the concept names the subject, the question is the template’s', () => {
      expect(
        familyBankSubjectCheck(
          mowgli,
          {
            concept: 'بطاقة نصية من شارة «ماوكلي»: كلمات مشهورة من الشارة',
            prompt: { ar: fixed },
          },
          fixed,
        ),
      ).toEqual({ status: 'matched' });
    });

    it('still refuses a concept about another cartoon', () => {
      expect(
        familyBankSubjectCheck(
          mowgli,
          {
            concept: 'بطاقة نصية من شارة «سلام دانك»',
            prompt: { ar: fixed },
          },
          fixed,
        ),
      ).toEqual({
        status: 'off-subject',
        modelConcept: 'بطاقة نصية من شارة «سلام دانك»',
      });
    });

    it('was refused before, and still is with no fixed question', () => {
      expect(
        familyBankSubjectCheck(mowgli, {
          concept: 'بطاقة نصية من شارة «ماوكلي»',
          prompt: { ar: fixed },
        }),
      ).toMatchObject({ status: 'off-subject', modelPrompt: fixed });
      // A blank fixed question fixes nothing.
      expect(
        familyBankSubjectCheck(
          mowgli,
          { concept: 'بطاقة نصية من شارة «ماوكلي»', prompt: { ar: fixed } },
          '  ',
        ),
      ).toMatchObject({ status: 'off-subject' });
    });
  });

  it('passes a draft with no concept when the entry fixes the question text', () => {
    for (const concept of [undefined, '', '   '])
      expect(
        familyBankSubjectCheck(gorilla, {
          concept,
          prompt: { ar: gorilla.prompt },
        }),
      ).toEqual({ status: 'matched' });
    // The fixed text is enough even when the model wrote no question either.
    expect(familyBankSubjectCheck(gorilla, {})).toEqual({ status: 'matched' });
  });

  it('still refuses a draft with no concept whose own question is off-subject', () => {
    const hyena: FamilyBankEntry = {
      key: 'hyena-hunts-its-food',
      brief: 'الضبع المرقط صيّاد',
      subject: ['ضبع', 'hyena'],
    };
    expect(
      familyBankSubjectCheck(hyena, {
        prompt: { ar: 'وش أغلب أكل الغوريلا؟' },
      }),
    ).toEqual({ status: 'off-subject', modelPrompt: 'وش أغلب أكل الغوريلا؟' });
    expect(
      familyBankSubjectCheck(hyena, {
        prompt: { ar: 'أغلب أكل الضبع المرقط من وين؟' },
      }),
    ).toEqual({ status: 'matched' });
  });

  it('checks nothing for an entry that names no subject', () => {
    const { subject: _s, ...bare } = gorilla;
    void _s;
    expect(
      familyBankSubjectCheck(bare, { concept: 'Koalas.' }),
    ).toBeUndefined();
  });

  it('tells the model the subject', () => {
    expect(familyBankBrief(gorilla)).toContain('Its subject is «غوريلا»');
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

  it('leaves the family’s other home to the model, as if there were no bank (D-114)', () => {
    // God of War hidden-boss: the bank is المرحلة's «في أي جزء؟»; the
    // portrait is the bomb's, a challenge the banked template is closed to.
    const split = [
      {
        familyKey: 'hidden-boss',
        mechanicFit: {
          bomb: 'EXCELLENT',
          marhala: 'EXCELLENT',
          closest: 'DO_NOT_FORCE',
        },
        variants: [
          { key: 'portrait', pausedFor: ['marhala'] },
          { key: 'which-game', pausedFor: ['bomb'] },
        ],
        bank: [{ key: 'thanatos', variant: 'which-game', brief: 'b' }],
      },
    ];
    const { plans, unplanned } = planFamilyBank({
      families: split,
      slots: [
        { familyKey: 'hidden-boss', variantKey: 'portrait' },
        { familyKey: 'hidden-boss', variantKey: 'which-game' },
      ],
      seed: 'job',
    });
    expect(unplanned).toEqual([]);
    expect([...plans.keys()]).toEqual([1]);
  });

  // Before 2026-12-14 both slots were refused. A slot is still never written
  // from nothing, but it now draws an entry of another open template of its
  // family and moves to that template; only an empty bank refuses.
  it('moves a slot on a paused or bankless template to the banked one, while an entry is left', () => {
    const shared = [
      {
        familyKey: 'stats',
        mechanicFit: { closest: 'EXCELLENT' },
        variants: [
          { key: 'gestation' },
          { key: 'weight', status: 'paused' },
          { key: 'speed' },
        ],
        bank: [{ key: 'g1', variant: 'gestation', brief: 'g1' }],
      },
    ];
    const { plans, unplanned } = planFamilyBank({
      families: shared,
      slots: [
        { familyKey: 'stats', variantKey: 'weight' },
        { familyKey: 'stats', variantKey: 'speed' },
      ],
      seed: 'job',
    });
    expect(plans.get(0)).toEqual({
      familyKey: 'stats',
      entry: { key: 'g1', variant: 'gestation', brief: 'g1' },
      variantKey: 'gestation',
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

  it('freshOnly stops at the last unused entry instead of repeating', () => {
    const twoSlots = {
      families: [{ familyKey: 'stats', bank: bank.slice(0, 2) }],
      slots: [
        { familyKey: 'stats', variantKey: 'gestation' },
        { familyKey: 'stats', variantKey: 'gestation' },
      ],
      seed: 'job',
      used: new Set(['family-bank:stats:g1']),
    };
    expect(planFamilyBank(twoSlots).plans.size).toBe(2);
    const fresh = planFamilyBank({ ...twoSlots, freshOnly: true });
    expect([fresh.plans.size, fresh.unplanned]).toEqual([1, [1]]);
    expect(fresh.plans.get(0)!.entry.key).toBe('g2');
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

describe('the entry’s own reasons for its wrong options', () => {
  const entry: FamilyBankEntry = {
    key: 'rhino-horn-keratin',
    brief: 'Rhino horn is keratin.',
    prompt: 'قرن وحيد القرن من إيش مصنوع؟',
    options: ['كيراتين', 'عظم', 'عاج', 'غضروف'],
    reasons: ['the myth', 'tusks are ivory', 'the nose is cartilage'],
  };

  it('reads one reason per wrong option and refuses any other count', () => {
    expect(
      parseFamilyBank([{ ...entry, variant: 'fix-the-myth' }], MC),
    ).toEqual({ entries: [{ ...entry, variant: 'fix-the-myth' }] });
    for (const reasons of [
      ['a', 'b'],
      ['a', 'b', 'c', 'd'],
      ['a', '', 'c'],
    ]) {
      const parsed = parseFamilyBank([{ ...entry, reasons }], MC);
      expect('error' in parsed && parsed.error).toContain(
        'one reason per wrong option',
      );
    }
    const { options: _o, ...noOptions } = entry;
    void _o;
    const parsed = parseFamilyBank([noOptions], MC);
    expect('error' in parsed && parsed.error).toContain('one reason');
  });

  it('pins each reason to the id its option got in the draft', () => {
    const applied = applyFamilyBankEntry({}, entry, 'seed-r');
    const rationale = familyBankRationale(entry, applied)!;
    const options = (
      applied.answerPayload as {
        options: { id: string; label: { ar: string } }[];
        correctOptionId: string;
      }
    ).options;
    const label = (id: string) => options.find((o) => o.id === id)?.label.ar;
    expect(rationale.map((r) => [label(r.optionId), r.why])).toEqual([
      ['عظم', 'the myth'],
      ['عاج', 'tusks are ivory'],
      ['غضروف', 'the nose is cartilage'],
    ]);
    const { reasons: _r, ...bare } = entry;
    void _r;
    expect(familyBankRationale(bare, applied)).toBeUndefined();
  });

  it('never pins a reason to an empty id: an option it cannot find is skipped', () => {
    const applied = applyFamilyBankEntry({}, entry, 'seed-r');
    const payload = applied.answerPayload as {
      options: { id: string; label: { ar: string } }[];
    };
    // «عاج» is not on the draft any more (the draft was changed after).
    const changed = {
      ...applied,
      answerPayload: {
        ...payload,
        options: payload.options.map((option) =>
          option.label.ar === 'عاج'
            ? { ...option, label: { ar: 'ناب' } }
            : option,
        ),
      },
    };
    const rationale = familyBankRationale(entry, changed)!;
    expect(rationale.every((r) => r.optionId !== '')).toBe(true);
    expect(rationale.map((r) => r.why)).toEqual([
      'the myth',
      'the nose is cartilage',
    ]);
  });
});

describe('two entries about one animal in a batch', () => {
  it('draws another animal while one is left', () => {
    const bank: FamilyBankEntry[] = [
      { key: 'rhino-a', brief: 'a', subject: ['وحيد القرن'] },
      { key: 'rhino-b', brief: 'b', subject: ['وحيد القرن'] },
      { key: 'tiger', brief: 'c', subject: ['نمر'] },
    ];
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const { plans } = planFamilyBank({
        families: [{ familyKey: 'myth', bank }],
        slots: [{ familyKey: 'myth' }, { familyKey: 'myth' }],
        seed,
      });
      const subjects = [...plans.values()].map((p) => p.entry.subject![0]);
      expect(new Set(subjects).size).toBe(2);
    }
  });
});

describe('an entry rated for difficulty (GTA «وجه الشخصية», 2026-12-12)', () => {
  it('reads easy, medium or hard and refuses any other level', () => {
    const entry = { key: 'cj', brief: 'CJ', difficulty: 'easy' };
    expect(parseFamilyBank([entry], { variantKeys: [] })).toEqual({
      entries: [entry],
    });
    const parsed = parseFamilyBank([{ ...entry, difficulty: 'expert' }], {
      variantKeys: [],
    });
    expect('error' in parsed && parsed.error).toContain('difficulty');
  });

  it('draws an entry at the slot’s difficulty while one is left, any other after', () => {
    const bank: FamilyBankEntry[] = [
      { key: 'cj', brief: 'a', difficulty: 'easy' },
      { key: 'tommy', brief: 'b', difficulty: 'easy' },
      { key: 'billy', brief: 'c', difficulty: 'hard' },
      { key: 'joey', brief: 'd', difficulty: 'hard' },
      { key: 'plain', brief: 'e' },
    ];
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const { plans, unplanned } = planFamilyBank({
        families: [{ familyKey: 'face', bank }],
        slots: [
          { familyKey: 'face', difficulty: 'easy' },
          { familyKey: 'face', difficulty: 'hard' },
          { familyKey: 'face', difficulty: 'easy' },
          { familyKey: 'face', difficulty: 'easy' },
        ],
        seed,
      });
      expect(unplanned).toEqual([]);
      expect(plans.get(0)!.entry.difficulty).toBe('easy');
      expect(plans.get(1)!.entry.difficulty).toBe('hard');
      expect(plans.get(2)!.entry.difficulty).toBe('easy');
      // No easy entry left: the slot still gets one.
      expect(plans.get(3)!.entry.difficulty).not.toBe('easy');
    }
  });
});

describe('a typed answer the bank fixes (GTA القنبلة, 2026-12-12)', () => {
  const MATCH = { answerModes: ['match'], variantKeys: [] };
  const BOTH = {
    answerModes: ['match', 'multiple_choice'],
    variantKeys: ['cover', 'map'],
  };
  const cj = {
    key: 'cj',
    brief: 'CJ from San Andreas',
    prompt: 'في GTA، مين هذي الشخصية؟',
    accepted: ['CJ', 'Carl Johnson', 'سي جي'],
  };

  it('reads accepted answers on a match family and refuses them elsewhere', () => {
    expect(parseFamilyBank([cj], MATCH)).toEqual({ entries: [cj] });
    expect(parseFamilyBank([cj], MC)).toEqual({
      error: expect.stringContaining('not answered by match'),
    });
    expect(parseFamilyBank([{ ...cj, accepted: [] }], MATCH)).toEqual({
      error: expect.stringContaining('1 to 10 accepted answers'),
    });
    expect(
      parseFamilyBank(
        [{ ...cj, accepted: Array.from({ length: 11 }, (_, i) => `n${i}`) }],
        MATCH,
      ),
    ).toEqual({ error: expect.stringContaining('1 to 10') });
    // A text card can be right in many ways («دولار، غير أمريكا»).
    const card = (names: number) => ({
      key: 'except-dollar',
      brief: 'دول عملتها الدولار غير أمريكا.',
      cardText: 'دولار، غير أمريكا',
      accepted: Array.from({ length: names }, (_, i) => `دولة ${i}`),
    });
    expect(parseFamilyBank([card(80)], MATCH)).toEqual({ entries: [card(80)] });
    expect(parseFamilyBank([card(81)], MATCH)).toEqual({
      error: expect.stringContaining('1 to 80'),
    });
    expect(parseFamilyBank([{ ...cj, accepted: ['CJ', 'CJ'] }], MATCH)).toEqual(
      { error: expect.stringContaining('twice') },
    );
  });

  it('lets one family carry a typed template and a multiple-choice one, never both on one entry', () => {
    const cover = { ...cj, key: 'sa-cover', variant: 'cover' };
    const map = {
      key: 'sa-map',
      variant: 'map',
      brief: 'map',
      options: ['GTA San Andreas', 'GTA V', 'GTA IV', 'GTA III'],
    };
    expect(parseFamilyBank([cover, map], BOTH)).toEqual({
      entries: [cover, map],
    });
    expect(
      parseFamilyBank([{ ...map, accepted: ['San Andreas'] }], BOTH),
    ).toEqual({ error: expect.stringContaining('both options and accepted') });
  });

  it('writes the accepted answers over the model’s and tells the model', () => {
    const draft = applyFamilyBankEntry(
      {
        prompt: { ar: 'مين هذا؟' },
        answerPayload: { mode: 'match', acceptedAnswers: ['Sweet'] },
      },
      cj,
      'seed',
    );
    expect(draft.prompt).toEqual({ ar: 'في GTA، مين هذي الشخصية؟' });
    expect(draft.answerPayload).toEqual({
      mode: 'match',
      acceptedAnswers: ['CJ', 'Carl Johnson', 'سي جي'],
    });
    expect(familyBankBrief(cj)).toContain('«CJ»، «Carl Johnson»، «سي جي»');
  });
});

describe('familyBankLibraryNames', () => {
  it('puts the subject and answer first and keeps the other spellings apart', () => {
    expect(
      familyBankLibraryNames({
        key: 'starfish-island',
        brief: 'The locator map of Starfish Island.',
        subject: ['Starfish Island'],
        accepted: ['Starfish Island', 'Starfish', 'ستارفش ايلاند'],
      }),
    ).toEqual({
      names: ['Starfish Island'],
      aliases: ['Starfish', 'ستارفش ايلاند'],
    });
  });

  it('keeps a character answer that differs from the subject among the names', () => {
    expect(
      familyBankLibraryNames({
        key: 'carl-johnson',
        brief: 'CJ.',
        subject: ['Carl Johnson'],
        accepted: ['CJ', 'Carl Johnson', 'سي جي'],
      }),
    ).toEqual({ names: ['Carl Johnson', 'CJ'], aliases: ['سي جي'] });
  });

  it('gives nothing for an entry with no names', () => {
    expect(familyBankLibraryNames({ key: 'k', brief: 'b' })).toEqual({
      names: [],
      aliases: [],
    });
  });
});

describe('cardText and bankEntryCardText', () => {
  const MATCH = { answerModes: ['match'], variantKeys: ['missing-word'] };

  it('validates optional cardText in parseFamilyBank (non-empty and <= 160 chars)', () => {
    const valid = {
      key: 'slam-dunk-mustaheel',
      variant: 'missing-word',
      brief: '«سلام دانك» (شارة سبيستون).',
      cardText: '  فليس هنالك ____  ',
      accepted: ['مستحيل'],
    };
    expect(parseFamilyBank([valid], MATCH)).toEqual({
      entries: [{ ...valid, cardText: 'فليس هنالك ____' }],
    });
    expect(
      parseFamilyBank([{ ...valid, cardText: '   ' }], MATCH),
    ).toEqual({
      error: expect.stringContaining('cardText'),
    });
    expect(
      parseFamilyBank([{ ...valid, cardText: 'أ'.repeat(161) }], MATCH),
    ).toEqual({
      error: expect.stringContaining('cardText'),
    });
  });

  it('returns explicit cardText when given, or extracts it from brief', () => {
    const fromBrief: FamilyBankEntry = {
      key: 'slam-dunk-mustaheel',
      brief:
        '«سلام دانك» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «فليس هنالك ____». والجواب «مستحيل».',
    };
    expect(bankEntryCardText(fromBrief)).toBe('فليس هنالك ____');

    expect(
      bankEntryCardText({ ...fromBrief, cardText: '  قد لمعت ____  ' }),
    ).toBe('قد لمعت ____');

    expect(
      bankEntryCardText({
        key: 'plain',
        brief: '«سلام دانك» (شارة سبيستون). بلا نص بطاقة.',
      }),
    ).toBeUndefined();

    expect(
      bankEntryCardText({
        key: 'too-long',
        brief: `نص البطاقة (cardText) حرفيًا: «${'أ'.repeat(161)}».`,
      }),
    ).toBeUndefined();
  });
});

describe('verifyBankDirectCandidate', () => {
  const entry: FamilyBankEntry = {
    key: 'slam-dunk-mustaheel',
    brief: '«سلام دانك» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «فليس هنالك ____».',
    readings: [
      {
        source: 'kalimat.anghami.com',
        url: 'https://kalimat.anghami.com/lyrics/38992177',
        quote: 'فليس هنالك مستحيل',
      },
      {
        source: 'aghanilyrics.com',
        url: 'https://aghanilyrics.com/songlyrics.php?lyrics=47522',
        quote: 'فليس هنالك مستحيل',
      },
    ],
  };

  it('grounds bankDirect candidates from catalog readings with SUPPORTED state', () => {
    const result = verifyBankDirectCandidate({
      authoring: {
        bankDirect: true,
        familyBankEntry: 'slam-dunk-mustaheel',
        assignedSlot: { familyKey: 'lyric-missing-word' },
      },
      factualClaims: familyBankClaims(entry),
      families: [{ familyKey: 'lyric-missing-word', bank: [entry] }],
    });
    expect(result).toEqual({
      state: 'SUPPORTED',
      automaticAdvance: true,
      claims: [
        {
          claim:
            'kalimat.anghami.com (https://kalimat.anghami.com/lyrics/38992177): «فليس هنالك مستحيل»',
          state: 'SUPPORTED',
          evidence: [
            {
              sourceId: 'family-bank:lyric-missing-word:slam-dunk-mustaheel:0',
              sourceName: 'kalimat.anghami.com',
              url: 'https://kalimat.anghami.com/lyrics/38992177',
              excerpt: 'فليس هنالك مستحيل',
              retrievedAt: '',
              relation: 'supports',
            },
          ],
          attempts: 0,
          reason: 'FACT_SOURCE_VERIFIED_BANK',
        },
        {
          claim:
            'aghanilyrics.com (https://aghanilyrics.com/songlyrics.php?lyrics=47522): «فليس هنالك مستحيل»',
          state: 'SUPPORTED',
          evidence: [
            {
              sourceId: 'family-bank:lyric-missing-word:slam-dunk-mustaheel:1',
              sourceName: 'aghanilyrics.com',
              url: 'https://aghanilyrics.com/songlyrics.php?lyrics=47522',
              excerpt: 'فليس هنالك مستحيل',
              retrievedAt: '',
              relation: 'supports',
            },
          ],
          attempts: 0,
          reason: 'FACT_SOURCE_VERIFIED_BANK',
        },
      ],
    });
  });

  it('returns null for non-bankDirect candidates or fewer than 2 readings/claims', () => {
    expect(
      verifyBankDirectCandidate({
        authoring: { familyBankEntry: 'slam-dunk-mustaheel' },
        factualClaims: familyBankClaims(entry),
        families: [{ familyKey: 'lyric-missing-word', bank: [entry] }],
      }),
    ).toBeNull();
    expect(
      verifyBankDirectCandidate({
        authoring: { bankDirect: true },
        factualClaims: ['only one claim'],
      }),
    ).toBeNull();
  });
});

describe('«مين أقرب» bank sliders with two named ends (Music, 2026-12-14)', () => {
  const TIMELINE = { answerModes: ['closest'], variantKeys: ['between-songs'] };
  const reading = (quote: string) => ({
    source: 'Wikipedia',
    url: 'https://ar.wikipedia.org/wiki/x',
    quote,
  });
  const readings = [
    reading('الأماكن نزلت 2000'),
    reading('مقادير نزلت 1981'),
    reading('أغنية ثالثة نزلت 2019'),
  ];
  const between = {
    key: 'al-amaken-on-the-line',
    brief: 'موضع «الأماكن» بين «مقادير» و«أغنية حديثة»',
    prompt: 'وين تقع «الأماكن» بين «مقادير» و«أغنية حديثة»؟',
    correctValue: 19,
    slider: {
      mode: 'between-anchors',
      min: 0,
      max: 38,
      step: 1,
      leftAnchor: 'مقادير',
      rightAnchor: 'أغنية حديثة',
    },
    readings,
  };
  const references = {
    key: 'al-amaken-year',
    brief: 'سنة «الأماكن» بين مرجعين',
    prompt: 'متى نزلت «الأماكن»؟',
    correctValue: 2000,
    slider: {
      mode: 'numeric-references',
      min: 1981,
      max: 2019,
      step: 1,
      unit: 'سنة',
      leftAnchor: 'مقادير',
      rightAnchor: 'أغنية حديثة',
    },
    readings,
  };
  const parsed = (raw: unknown) => parseFamilyBank([raw], TIMELINE);

  it('keeps a numeric-range entry written before the modes exactly as it was', () => {
    const plain = {
      key: 'plain',
      brief: 'رقم',
      correctValue: 5,
      slider: { min: 0, max: 10, step: 1, unit: 'كم' },
      readings: [reading('5')],
    };
    expect(parsed(plain)).toEqual({
      entries: [
        {
          key: 'plain',
          brief: 'رقم',
          readings: [reading('5')],
          correctValue: 5,
          slider: { min: 0, max: 10, step: 1, unit: 'كم' },
        },
      ],
    });
  });

  it('reads a between-anchors line, off its middle, with no unit', () => {
    const off = { ...between, correctValue: 6 };
    expect(parsed(off)).toEqual({
      entries: [
        expect.objectContaining({
          correctValue: 6,
          slider: {
            mode: 'between-anchors',
            min: 0,
            max: 38,
            step: 1,
            leftAnchor: 'مقادير',
            rightAnchor: 'أغنية حديثة',
          },
        }),
      ],
    });
    // A mark left in the middle of a bare line would win.
    expect(parsed(between)).toEqual({
      error: expect.stringContaining('middle fifth'),
    });
    expect(parsed({ ...off, slider: { ...off.slider, unit: 'سنة' } })).toEqual({
      error: expect.stringContaining('takes no unit'),
    });
  });

  it('reads a numeric-references slider whose target sits strictly between its references', () => {
    expect(parsed(references)).toEqual({
      entries: [
        expect.objectContaining({
          slider: expect.objectContaining({
            mode: 'numeric-references',
            unit: 'سنة',
            leftAnchor: 'مقادير',
            rightAnchor: 'أغنية حديثة',
          }),
        }),
      ],
    });
    expect(parsed({ ...references, correctValue: 1981 })).toEqual({
      error: expect.stringContaining('strictly between'),
    });
    expect(
      parsed({
        ...references,
        slider: { ...references.slider, unit: undefined },
      }),
    ).toEqual({ error: expect.stringContaining('{min, max, step, unit}') });
  });

  it.each([
    ['a missing end', { rightAnchor: undefined }],
    ['an empty end', { leftAnchor: '  ' }],
    ['the same label twice', { rightAnchor: 'مقادير' }],
    ['an end longer than 80 characters', { leftAnchor: 'س'.repeat(81) }],
  ])('refuses an anchored slider with %s', (_label, change) => {
    for (const entry of [{ ...between, correctValue: 6 }, references]) {
      expect(
        parsed({ ...entry, slider: { ...entry.slider, ...change } }),
      ).toEqual({
        error: expect.stringContaining('leftAnchor and rightAnchor'),
      });
    }
  });

  it('refuses an unknown mode, and named ends on a bare numeric slider', () => {
    expect(
      parsed({ ...references, slider: { ...references.slider, mode: 'x' } }),
    ).toEqual({ error: expect.stringContaining('slider mode') });
    expect(
      parsed({
        ...references,
        slider: { ...references.slider, mode: undefined },
      }),
    ).toEqual({ error: expect.stringContaining('names its ends') });
  });

  it('stores each slider the way the screen and the runtime read it', () => {
    const [line] = (
      parsed({ ...between, correctValue: 6 }) as {
        entries: FamilyBankEntry[];
      }
    ).entries;
    const [refs] = (parsed(references) as { entries: FamilyBankEntry[] })
      .entries;
    expect(familyBankClosestSlider(line.slider!)).toEqual({
      mode: 'between-anchors',
      min: 0,
      max: 38,
      step: 1,
      leftAnchor: 'مقادير',
      rightAnchor: 'أغنية حديثة',
    });
    // A reference slider is a numeric line carrying its two named ends.
    expect(
      applyFamilyBankEntry({ prompt: { ar: 'x' } }, refs, 'seed')
        .mechanicPayload,
    ).toEqual({
      closestSlider: {
        mode: 'numeric-range',
        min: 1981,
        max: 2019,
        step: 1,
        unit: 'سنة',
        leftAnchor: 'مقادير',
        rightAnchor: 'أغنية حديثة',
      },
    });
    expect(familyBankBrief(line)).toContain('Write no number');
    expect(familyBankBrief(refs)).toContain('«مقادير» (1981)');
  });

  it('is Bank-Direct only with the question, the number and enough readings', () => {
    const [line] = (
      parsed({ ...between, correctValue: 6 }) as {
        entries: FamilyBankEntry[];
      }
    ).entries;
    expect(closestBankDirectReadings(line.slider!)).toBe(3);
    expect(isClosestBankDirectEntry(line)).toBe(true);
    expect(
      isClosestBankDirectEntry({ ...line, readings: readings.slice(0, 2) }),
    ).toBe(false);
    expect(isClosestBankDirectEntry({ ...line, prompt: undefined })).toBe(
      false,
    );
    const plain: FamilyBankEntry = {
      key: 'plain',
      brief: 'رقم',
      prompt: 'كم؟ رقم',
      correctValue: 5,
      slider: { min: 0, max: 10, step: 1, unit: 'كم' },
      readings: [reading('5')],
    };
    expect(closestBankDirectReadings(plain.slider!)).toBe(1);
    expect(isClosestBankDirectEntry(plain)).toBe(true);
  });
});

describe('a closest entry with a plural unit, or its answer in words (عالم الدول, 2026-12-24)', () => {
  const COUNTRIES = {
    answerModes: ['closest'],
    variantKeys: ['count', 'area'],
  };
  const reading = (quote: string) => ({
    source: 'CIA World Factbook archive',
    url: 'https://raw.githubusercontent.com/factbook/factbook.json/master/x.json',
    quote,
  });
  const numbers = {
    key: 'num-stan-countries',
    variant: 'count',
    brief: 'سبع دول آخر اسمها «ستان».',
    prompt: 'كم دولة آخر اسمها «ستان»؟',
    correctValue: 7,
    slider: {
      mode: 'numeric-range',
      min: 0,
      max: 40,
      step: 1,
      unit: 'دولة',
      unitPlural: 'دول',
    },
    readings: [reading('7')],
  };
  const line = {
    key: 'lin-kr-area',
    variant: 'area',
    brief: 'كوريا الجنوبية بين الكويت وعُمان بالمساحة.',
    prompt: 'وين تجي كوريا الجنوبية بالمساحة بين الكويت وعُمان؟',
    correctValue: 28,
    answerLabel: 'عُمان قد كوريا الجنوبية 3 مرات',
    slider: {
      mode: 'between-anchors',
      min: 0,
      max: 100,
      step: 1,
      leftAnchor: 'الكويت',
      rightAnchor: 'عُمان',
    },
    readings: [reading('99,720'), reading('17,818'), reading('309,500')],
  };
  const parse = (raw: unknown) => parseFamilyBank([raw], COUNTRIES);
  const entryOf = (raw: unknown) => {
    const result = parse(raw);
    if ('error' in result) throw new Error(result.error);
    return result.entries[0];
  };
  const errorOf = (raw: unknown) => {
    const result = parse(raw);
    return 'error' in result ? result.error : '';
  };

  it('reads the plural beside the unit and stores both on the item', () => {
    const parsed = entryOf(numbers);
    expect(parsed.slider).toMatchObject({ unit: 'دولة', unitPlural: 'دول' });
    expect(familyBankClosestSlider(parsed.slider!)).toEqual({
      mode: 'numeric-range',
      min: 0,
      max: 40,
      step: 1,
      unit: 'دولة',
      unitPlural: 'دول',
    });
  });

  it('reads the answer in words from beside the number and stores it on the line', () => {
    const parsedLine = entryOf(line);
    expect(parsedLine.slider!.answerLabel).toBe(
      'عُمان قد كوريا الجنوبية 3 مرات',
    );
    expect(familyBankClosestSlider(parsedLine.slider!)).toEqual({
      ...line.slider,
      answerLabel: 'عُمان قد كوريا الجنوبية 3 مرات',
    });
  });

  it('refuses answer words that are too long, or on a slider that shows its number', () => {
    expect(errorOf({ ...line, answerLabel: 'س'.repeat(41) })).toContain(
      'answerLabel',
    );
    expect(errorOf({ ...line, answerLabel: '  ' })).toContain('answerLabel');
    expect(errorOf({ ...numbers, answerLabel: 'سبع دول' })).toContain(
      'answerLabel',
    );
    // On an entry with no slider there is no line to say it of.
    expect(
      errorOf({ ...line, slider: undefined, correctValue: undefined }),
    ).toContain('answerLabel');
  });

  it('reads a year on a line with no unit, and stores it as a year', () => {
    const year = {
      ...numbers,
      prompt: 'متى انفتح نفق المانش؟',
      correctValue: 1994,
      slider: {
        min: 1960,
        max: 2026,
        step: 1,
        displayFormat: 'calendar-year',
      },
    };
    const parsed = entryOf(year);
    expect(parsed.slider).toEqual(year.slider);
    expect(isClosestBankDirectEntry(parsed)).toBe(true);
    expect(familyBankClosestSlider(parsed.slider!)).toEqual({
      mode: 'numeric-range',
      ...year.slider,
    });
    expect(
      errorOf({ ...year, slider: { ...year.slider, unit: 'سنة' } }),
    ).toContain('displayFormat');
    expect(
      errorOf({ ...year, slider: { ...year.slider, displayFormat: 'date' } }),
    ).toContain('displayFormat');
    expect(
      errorOf({
        ...line,
        slider: { ...line.slider, displayFormat: 'calendar-year' },
      }),
    ).toContain('displayFormat');
    expect(
      errorOf({
        ...year,
        correctValue: 1994.5,
        slider: { ...year.slider, step: 0.5 },
      }),
    ).toContain('whole number');
  });

  it('refuses a plural with no unit, a long one, and one on a bare line', () => {
    expect(
      errorOf({ ...numbers, slider: { ...numbers.slider, unit: undefined } }),
    ).toContain('unitPlural');
    for (const unitPlural of ['', 'س'.repeat(21), 7])
      expect(
        errorOf({ ...numbers, slider: { ...numbers.slider, unitPlural } }),
      ).toContain('unitPlural');
    expect(
      errorOf({ ...line, slider: { ...line.slider, unitPlural: 'دول' } }),
    ).toContain('unitPlural');
  });

  it('leaves an entry without either exactly as it was', () => {
    const slider = {
      mode: 'numeric-range',
      min: 0,
      max: 40,
      step: 1,
      unit: 'دولة',
    };
    expect(entryOf({ ...numbers, slider }).slider).toStrictEqual(slider);
    const bare = entryOf({ ...line, answerLabel: undefined });
    expect(bare.slider).toStrictEqual(line.slider);
    expect(familyBankClosestSlider(bare.slider!)).toStrictEqual(line.slider);
  });
});

describe('parseFamilyBank: tags of questions that must not meet', () => {
  const entry = (tags: unknown) => ({
    key: 'cap-ma-rabat',
    brief: 'الرباط عاصمة المغرب.',
    tags,
  });

  it('reads them', () => {
    const tags = ['pair:cap-ma-rabat+lan-hassan-ii-mosque', 'country:ma'];
    expect(parseFamilyBank([entry(tags)], MC)).toEqual({
      entries: [entry(tags)],
    });
  });

  it.each<[string, unknown]>([
    ['no list', 'country:ma'],
    ['an empty list', []],
    ['an empty tag', ['country:ma', ' ']],
    ['a tag past 80 characters', ['x'.repeat(81)]],
    ['more than twelve', Array.from({ length: 13 }, (_, i) => `t${i}`)],
  ])('refuses %s', (_what, tags) => {
    expect(parseFamilyBank([entry(tags)], MC)).toEqual({
      error: expect.stringContaining('tags') as string,
    });
  });
});

describe('parseFamilyBank: what the picture of an entry must show (عالم الدول, 2026-12-24)', () => {
  const entry = (over: Record<string, unknown>) => ({
    key: 'lan-pisa-tower',
    brief: 'برج بيزا في إيطاليا.',
    ...over,
  });

  it('keeps what must show, what must not and the part to measure', () => {
    const photo = {
      pictureShows: 'the leaning white tower',
      pictureHides: ['a sign, caption or flag that names the country'],
      colourTargetPart: 'the marble',
    };
    expect(parseFamilyBank([entry(photo)], MC)).toEqual({
      entries: [entry(photo)],
    });
  });

  it.each([
    ['an empty pictureShows', { pictureShows: ' ' }],
    ['a list of things to show', { pictureShows: ['a tower'] }],
    ['an empty list of things to hide', { pictureHides: [] }],
    ['a blank thing to hide', { pictureHides: ['a sign', ' '] }],
    ['a sentence to hide', { pictureHides: 'a sign' }],
    ['a blank part to measure', { colourTargetPart: ' ' }],
  ])('refuses %s', (_what, photo) => {
    expect(parseFamilyBank([entry(photo)], MC)).toEqual({
      error: expect.stringContaining('picture') as string,
    });
  });
});

describe('the whole picture behind one with something taken off it', () => {
  const at = (name: string) => ({
    url: `https://media.playakwaan.com/${name}.webp`,
    pageUrl: 'https://www.fut.gg/players/1/',
    licence: 'unknown',
  });
  const entry = (over: Record<string, unknown>) => ({
    key: 'card-1',
    brief: 'بطاقة في FIFA 19.',
    ...over,
  });
  const error = { error: expect.stringContaining('wholePicture') as string };

  it('is written as what the reveal shows, and never as the question’s own', () => {
    const pair = { picture: at('asked'), wholePicture: at('whole') };
    const bank = parseFamilyBank([entry(pair)], MC);
    expect(bank).toEqual({ entries: [entry(pair)] });
    const [read] = (bank as { entries: FamilyBankEntry[] }).entries;
    const draft = applyFamilyBankEntry({}, read, 'seed');
    expect(draft.revealMedia).toEqual({
      type: 'image',
      assets: [{ url: pair.wholePicture.url }],
    });
    expect(draft).not.toHaveProperty('media');
    expect(JSON.stringify(familyBankMediaIntents(read))).not.toContain('whole');
    expect(familyBankBrief(read)).not.toContain('whole');
  });

  it('leaves every other entry without one', () => {
    const draft = applyFamilyBankEntry({}, entry({ picture: at('a') }), 'seed');
    expect(draft).not.toHaveProperty('revealMedia');
  });

  it.each([
    ['one alone', { wholePicture: at('whole') }],
    ['the asked one again', { picture: at('a'), wholePicture: at('a') }],
    ['half of one', { picture: at('a'), wholePicture: { url: 'x' } }],
  ])('refuses %s', (_what, pictures) => {
    expect(parseFamilyBank([entry(pictures)], MC)).toEqual(error);
  });
});

describe('isRyoBankDirectEntry: an «اقرأ خصمك» question the bank fixes whole', () => {
  const whole: FamilyBankEntry = {
    key: 'cap-ma-rabat',
    brief: 'الرباط عاصمة المغرب.',
    subject: ['المغرب'],
    prompt: 'وش عاصمة المغرب؟',
    options: ['الرباط', 'الدار البيضاء', 'مراكش', 'طنجة'],
    reasons: ['أكبر مدينة', 'مدينة سياحية', 'على المضيق'],
    readings: [{ source: 'CIA World Factbook', quote: 'Rabat' }],
  };

  it('is one with its question, four options, three reasons, a reading and a subject', () => {
    expect(isRyoBankDirectEntry(whole)).toBe(true);
  });

  it.each<[string, Partial<FamilyBankEntry>]>([
    ['no question', { prompt: undefined }],
    ['no options', { options: undefined, reasons: undefined }],
    [
      'three options',
      {
        options: whole.options!.slice(0, 3),
        reasons: whole.reasons!.slice(0, 2),
      },
    ],
    ['no reasons', { reasons: undefined }],
    ['no reading', { readings: undefined }],
    ['no subject', { subject: undefined }],
    [
      'a number on a slider',
      {
        correctValue: 7,
        slider: { min: 0, max: 40, step: 1, unit: 'دولة' },
      },
    ],
    ['typed answers', { accepted: ['الرباط'] }],
  ])('is not one with %s', (_missing, over) => {
    expect(isRyoBankDirectEntry({ ...whole, ...over })).toBe(false);
  });
});

describe('planFamilyBank: another template of the family before FAMILY_BANK_EXHAUSTED (2026-12-14)', () => {
  const entry = (key: string, variant?: string): FamilyBankEntry =>
    ({ key, brief: key, ...(variant ? { variant } : {}) }) as FamilyBankEntry;
  const family = (
    bank: FamilyBankEntry[],
    variants: Array<{ key: string; status?: string; pausedFor?: string[] }> = [
      { key: 'a' },
      { key: 'b' },
    ],
  ) => ({ familyKey: 'fam', bank, variants });
  const slot = (variantKey?: string) => ({
    familyKey: 'fam',
    ...(variantKey ? { variantKey } : {}),
  });
  const plan = (
    f: ReturnType<typeof family>,
    slots: Array<ReturnType<typeof slot>>,
    used: string[] = [],
  ) =>
    planFamilyBank({
      families: [f],
      slots,
      seed: 'job',
      used: new Set(used.map((key) => `family-bank:fam:${key}`)),
      mechanicKey: 'bomb',
    });

  it('draws the slot’s own template while it has an entry, and keeps the template', () => {
    const result = plan(family([entry('a1', 'a'), entry('b1', 'b')]), [
      slot('a'),
    ]);
    expect(result.plans.get(0)).toEqual({
      familyKey: 'fam',
      entry: entry('a1', 'a'),
    });
    expect(result.unplanned).toEqual([]);
  });

  it('counts an entry written for no template as the slot’s own', () => {
    const result = plan(family([entry('any'), entry('b1', 'b')]), [slot('a')]);
    expect(result.plans.get(0)?.entry.key).toBe('any');
    expect(result.plans.get(0)?.variantKey).toBeUndefined();
  });

  it('moves a slot to another template when its own has nothing left, and says which', () => {
    const result = plan(
      family([entry('a1', 'a'), entry('b1', 'b'), entry('b2', 'b')]),
      [slot('a'), slot('a'), slot('a')],
    );
    expect(result.unplanned).toEqual([]);
    const drawn = [0, 1, 2].map((ordinal) => result.plans.get(ordinal)!);
    expect(new Set(drawn.map((p) => p.entry.key))).toEqual(
      new Set(['a1', 'b1', 'b2']),
    );
    for (const p of drawn) {
      expect(p.variantKey).toBe(p.entry.variant === 'a' ? undefined : 'b');
    }
  });

  it('refuses only when no entry is left for any open template', () => {
    const result = plan(family([entry('a1', 'a'), entry('b1', 'b')]), [
      slot('a'),
      slot('a'),
      slot('a'),
    ]);
    expect(result.plans.size).toBe(2);
    expect(result.unplanned).toEqual([2]);
  });

  it('never draws an entry of a template paused, or closed to the challenge', () => {
    const paused = plan(
      family(
        [entry('a1', 'a'), entry('b1', 'b')],
        [{ key: 'a' }, { key: 'b', status: 'paused' }],
      ),
      [slot('a'), slot('a')],
    );
    expect(paused.plans.get(0)?.entry.key).toBe('a1');
    expect(paused.unplanned).toEqual([1]);
    const closed = plan(
      family(
        [entry('a1', 'a'), entry('b1', 'b')],
        [{ key: 'a' }, { key: 'b', pausedFor: ['bomb'] }],
      ),
      [slot('a'), slot('a')],
    );
    expect(closed.unplanned).toEqual([1]);
  });

  it('prefers another template’s fresh entry to repeating one the library holds', () => {
    const result = plan(
      family([entry('a1', 'a'), entry('b1', 'b')]),
      [slot('a')],
      ['a1'],
    );
    expect(result.plans.get(0)).toEqual({
      familyKey: 'fam',
      entry: entry('b1', 'b'),
      variantKey: 'b',
    });
  });

  it('still reuses a library entry rather than refuse, when nothing fresh is left', () => {
    const result = plan(
      family([entry('a1', 'a'), entry('b1', 'b')]),
      [slot('a')],
      ['a1', 'b1'],
    );
    expect(result.plans.get(0)?.entry.key).toBe('a1');
    expect(result.unplanned).toEqual([]);
  });
});

describe('FIFA players spread evenly (owner, 2027-01-01)', () => {
  const card = (player: string, n: number): FamilyBankEntry => ({
    key: `${player}-${n}`,
    brief: player,
    tags: [`old-card-${player}`],
  });
  const players = ['messi', 'xavi', 'kaka', 'pele'];
  const families = [
    {
      familyKey: 'card-rating',
      bank: players.flatMap((player) =>
        Array.from({ length: player === 'messi' ? 20 : 3 }, (_, n) =>
          card(player, n),
        ),
      ),
    },
  ];
  const plan = (count: number, seed: string, uses?: Record<string, number>) => {
    const { plans } = planFamilyBank({
      families,
      slots: Array.from({ length: count }, () => ({
        familyKey: 'card-rating',
      })),
      seed,
      ...(uses ? { playerUses: new Map(Object.entries(uses)) } : {}),
    });
    return [...plans.values()].map(({ entry }) => entry.brief);
  };

  it('gives every player a card before any a second', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const drawn = plan(8, seed);
      expect(new Set(drawn.slice(0, 4)).size).toBe(4);
      expect(new Set(drawn.slice(4)).size).toBe(4);
    }
  });

  it('starts with the players the Scope asked about least', () => {
    const uses = {
      'old-card-messi': 9,
      'old-card-xavi': 2,
      'old-card-kaka': 1,
    };
    for (const seed of ['a', 'b', 'c', 'd']) {
      const drawn = plan(3, seed, uses);
      expect(drawn[0]).toBe('pele');
      expect([...drawn].sort()).toEqual(['kaka', 'pele', 'pele']);
    }
  });

  it('counts a player in every question with a card of theirs', () => {
    const draft = (...drawTags: string[]) => ({
      mechanicPayload: { drawTags },
    });
    expect(
      playerUsesOf([
        draft('old-card-messi'),
        draft('old-card-fifa-16', 'old-card-messi'),
        draft('song:1'),
        {},
        null,
      ]),
    ).toEqual(new Map([['old-card-messi', 2]]));
  });
});
