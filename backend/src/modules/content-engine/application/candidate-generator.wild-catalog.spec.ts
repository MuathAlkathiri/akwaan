import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { CandidateGeneratorService } from './candidate-generator.service';
import { GenerationPlannerService } from './generation-planner.service';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import { CanonicalFamilyCatalog } from '../domain/canonical-family.types';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';

/**
 * Animals/wild round 2, the engine's half: the catalog's names, difficulty,
 * fixed options and fixed numbers are written by the engine over what the
 * model returned, and the picture intent carries what the search and the
 * vision check need. Families without these fields are covered by every
 * other generator spec, unchanged.
 */
const ROOT = resolve(__dirname, '../../../../..');
const KNOWLEDGE = resolve(
  ROOT,
  'ai/.opencode/skills/worlds/animals/scopes/wild/KNOWLEDGE.md',
);

const wildCatalog = (): CanonicalFamilyCatalog =>
  resolveCanonicalFamilies(
    [
      {
        slot: 'knowledge',
        source: KNOWLEDGE,
        text: readFileSync(KNOWLEDGE, 'utf8'),
      },
    ],
    { worldKey: 'animals', scopeKey: 'wild' },
  );

interface Stored {
  factualClaims: string[];
  draft: {
    prompt: { ar: string };
    answerPayload: Record<string, unknown>;
    mechanicPayload?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  };
  authoring: Record<string, unknown> & {
    assignedSlot: { difficulty?: string; variantKey?: string };
    mediaIntent?: Record<string, unknown>;
  };
}

const run = async (input: {
  mechanicKey: string;
  familyKey: string;
  variantKey?: string;
  difficulty?: string;
  item: Record<string, unknown>;
  jobId?: string;
  /** Changes the parsed catalog before the run (a bank on a family). */
  catalog?: (catalog: CanonicalFamilyCatalog) => void;
}): Promise<Stored> => {
  const updateOne = jest.fn(() => ({
    exec: async () => ({ matchedCount: 1 }),
  }));
  const generator = new CandidateGeneratorService(
    { updateOne } as never,
    { holdsLease: async () => true } as never,
    {
      reserve: jest.fn(async () => ({ reservedMicros: 1000 })),
      settle: jest.fn(async () => ({ actualMicros: 800 })),
    } as never,
    { get: () => undefined } as unknown as ConfigService,
    {
      generateText: jest.fn(async () => ({
        text: JSON.stringify({ candidates: [input.item] }),
        usage: { promptTokens: 50, completionTokens: 100 },
      })),
    } as never,
  );
  const catalog = wildCatalog();
  input.catalog?.(catalog);
  const base = new GenerationPlannerService().plan({
    worldKey: 'animals',
    scopeKey: 'wild',
    mechanicKey: input.mechanicKey,
    count: 1,
    catalog,
    seed: `wild-catalog-${input.familyKey}`,
  });
  await generator.generate({
    jobId: input.jobId ?? `job-${input.familyKey}`,
    leaseEpoch: 1,
    attempt: 1,
    context: {
      mechanicKey: input.mechanicKey,
      worldKey: 'animals',
      scopeKey: 'wild',
      global: 'G',
      mechanic: 'M',
      world: 'W',
      scope: 'S',
      knowledge: 'K',
      canonicalFamilies: catalog,
      contextHash: 'c'.repeat(64),
      effectiveRules: { digest: 'r'.repeat(64) },
    } as never,
    count: 1,
    generationPlan: {
      ...base,
      slots: (base.slots ?? []).map((slot) => ({
        ...slot,
        familyKey: input.familyKey,
        evidenceType: catalog.families.find(
          (family) => family.familyKey === input.familyKey,
        )?.evidenceType,
        ...(input.variantKey ? { variantKey: input.variantKey } : {}),
        ...(input.difficulty ? { difficulty: input.difficulty } : {}),
      })),
    } as never,
  });
  const [, update] = updateOne.mock.calls[0] as unknown as [
    unknown,
    { $set: Stored },
  ];
  return update.$set;
};

const picture = (over: Record<string, unknown> = {}) => ({
  slotIndex: 0,
  concept: 'A grey wolf howling.',
  imageSubject: 'Grey wolf howling',
  imageSubjectAr: 'ذئب يعوي',
  imageKind: 'other',
  imageMustNotShow: ['text'],
  imageAltText: 'ذئب كامل داخل الإطار يعوي.',
  prompt: 'وش هذا الحيوان؟',
  acceptedAnswers: ['ذئب', 'Wolf'],
  factualClaims: ['Grey wolves howl to keep in touch with their pack.'],
  ...over,
});

describe('a wild picture question takes the catalog’s names and difficulty', () => {
  it('writes the wolf’s line, each name once after normalization', async () => {
    const stored = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-full-photo',
      variantKey: 'in-action',
      difficulty: 'medium',
      item: picture(),
    });
    expect(stored.draft.answerPayload.acceptedAnswers).toEqual([
      'الذئب',
      'الذئب الرمادي',
      'Wolf',
    ]);
    expect(stored.authoring.catalogAnswer).toEqual({
      status: 'matched',
      answer: 'الذئب',
    });
    expect(stored.authoring.assignedSlot.difficulty).toBe('medium');
  });

  it('makes a very easy picture easy, and a model’s easy medium elsewhere', async () => {
    const giraffe = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-full-photo',
      variantKey: 'adult',
      difficulty: 'hard',
      item: picture({ acceptedAnswers: ['زرافة', 'Giraffe'] }),
    });
    expect(giraffe.authoring.assignedSlot.difficulty).toBe('easy');
    const rhino = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-close-up',
      variantKey: 'feature',
      difficulty: 'easy',
      item: picture({ acceptedAnswers: ['وحيد القرن', 'Rhino'] }),
    });
    expect(rhino.authoring.assignedSlot.difficulty).toBe('medium');
  });

  it('leaves a challenge outside `answersFor` its own names', async () => {
    const ask = (challenge: string) =>
      run({
        mechanicKey: BOMB_SLUG,
        familyKey: 'animal-full-photo',
        item: picture({ acceptedAnswers: ['كوالا', 'Koala'] }),
        catalog: (catalog) => {
          catalog.families.find(
            ({ familyKey }) => familyKey === 'animal-full-photo',
          )!.answersFor = [challenge];
        },
      });
    expect((await ask('combo')).authoring.catalogAnswer).toBeUndefined();
    expect((await ask(BOMB_SLUG)).authoring.catalogAnswer).toEqual({
      status: 'unknown',
    });
  });

  it('stamps an answer the catalog does not list, and keeps the model’s names', async () => {
    const stored = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-full-photo',
      item: picture({ acceptedAnswers: ['كوالا', 'Koala'] }),
    });
    expect(stored.authoring.catalogAnswer).toEqual({ status: 'unknown' });
    expect(stored.draft.answerPayload.acceptedAnswers).toEqual([
      'كوالا',
      'Koala',
    ]);
  });

  it('tells the search and the vision check what the catalog asks of a close-up', async () => {
    const zebra = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-close-up',
      variantKey: 'pattern',
      item: picture({
        imageSubject: 'Plains zebra neck stripes close-up',
        acceptedAnswers: ['حمار وحشي', 'Zebra'],
      }),
    });
    expect(zebra.authoring.mediaIntent).toMatchObject({
      photographOnly: true,
      partFillsFrame: true,
      searchPhrases: ['Plains zebra close-up'],
    });
    const panda = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-close-up',
      variantKey: 'face-detail',
      item: picture({ acceptedAnswers: ['باندا'] }),
    });
    // A head template is not one part filling the frame, but it is still a
    // close-up of the catalog's part (animals prod-1: requiredPart was empty
    // on 11 of 12 close-ups, so a peacock head passed for a feather eye).
    expect(panda.authoring.mediaIntent).toMatchObject({
      photographOnly: true,
      closeUp: true,
      species: 'Giant panda',
    });
    expect(panda.authoring.mediaIntent).not.toHaveProperty('partFillsFrame');
    expect(
      (panda.authoring.mediaIntent as { requiredPart?: string }).requiredPart,
    ).toEqual(expect.any(String));
    expect(panda.draft.answerPayload.acceptedAnswers).toContain('دب الباندا');
  });

  it.each(['pattern', 'feature', 'face-detail'])(
    'gives every close-up under %s the catalog part, the species and the close-up flag (prod-1)',
    async (variantKey) => {
      const stored = await run({
        mechanicKey: BOMB_SLUG,
        familyKey: 'animal-close-up',
        variantKey,
        item: picture({
          imageSubject: 'Red kangaroo close-up',
          acceptedAnswers: ['كنغر', 'Kangaroo'],
        }),
        jobId: `job-close-up-${variantKey}`,
      });
      const kangaroo = wildCatalog()
        .families.find((f) => f.familyKey === 'animal-close-up')!
        .answers!.find((a) => a.answer === 'الكنغر')!;
      expect(stored.authoring.catalogAnswer).toEqual({
        status: 'matched',
        answer: 'الكنغر',
      });
      expect(stored.authoring.mediaIntent).toMatchObject({
        closeUp: true,
        species: kangaroo.search,
        requiredPart: kangaroo.closeUpPart,
      });
    },
  );

  it('gives a close-up whose answer is not in the catalog no part, so its picture cannot pass', async () => {
    const stored = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-close-up',
      variantKey: 'face-detail',
      item: picture({ acceptedAnswers: ['كوالا', 'Koala'] }),
      jobId: 'job-close-up-koala',
    });
    expect(stored.authoring.mediaIntent).toMatchObject({ closeUp: true });
    expect(stored.authoring.mediaIntent).not.toHaveProperty('requiredPart');
  });

  it('names the horn as the part a rhino close-up must show (round 3)', async () => {
    const rhino = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-close-up',
      variantKey: 'feature',
      item: picture({
        imageSubject: 'White rhinoceros horn close-up',
        imageAltText: 'لقطة مقرّبة لقرن على خطم حيوان ضخم.',
        acceptedAnswers: ['وحيد القرن', 'Rhino'],
      }),
    });
    expect(rhino.authoring.mediaIntent).toMatchObject({
      partFillsFrame: true,
      requiredPart: 'the horn on the snout',
    });
  });

  it('no longer accepts «Alligator» for the crocodile', async () => {
    for (const familyKey of ['animal-close-up', 'animal-full-photo']) {
      const stored = await run({
        mechanicKey: BOMB_SLUG,
        familyKey,
        item: picture({ acceptedAnswers: ['تمساح', 'Crocodile', 'Alligator'] }),
      });
      expect(stored.draft.answerPayload.acceptedAnswers).toEqual([
        'التمساح',
        'تمساح النيل',
        'Crocodile',
      ]);
    }
  });

  /**
   * Animals prod-1: «Dromedary kneeling» found nothing although Commons holds
   * hundreds of camels, and a loose subject brought back another species.
   * The catalog's species name is now searched after the model's subject,
   * and the vision check confirms that species; every picture is looked at
   * before it is attached, so a catalogue photo is never attached unseen.
   */
  it('gives a full photo the catalog species to search after its own subject, and to confirm', async () => {
    const stored = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-full-photo',
      variantKey: 'in-action',
      item: picture(),
    });
    expect(stored.authoring.mediaIntent).toMatchObject({
      photographOnly: true,
      species: 'Grey wolf',
      searchPhrases: ['Grey wolf'],
    });
    expect(stored.authoring.mediaIntent).not.toHaveProperty('closeUp');
    expect(stored.authoring.mediaIntent).not.toHaveProperty('requiredPart');
  });
});

describe('a banked picture question names its library subject', () => {
  /**
   * GTA prod job 6b1dc16f83296ae0acc28773 (2026-12-13): the model wrote the
   * subject «Ganton locator map GTA San Andreas» and the Admin's «Ganton»
   * library map was not found. The entry's own names travel with the intent.
   */
  it("stamps the entry's names and other spellings on the media intent", async () => {
    const stored = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-full-photo',
      variantKey: 'in-action',
      item: picture({ imageSubject: 'Grey wolf howling at night, full body' }),
      catalog: (catalog) => {
        const family = catalog.families.find(
          (f) => f.familyKey === 'animal-full-photo',
        )!;
        family.bank = [
          {
            key: 'grey-wolf',
            brief: 'A grey wolf, whole in the frame.',
            subject: ['Grey wolf'],
            accepted: ['ذئب', 'Wolf'],
          },
        ];
      },
    });
    expect(stored.authoring.familyBankEntry).toBe('grey-wolf');
    expect(stored.authoring.mediaIntent).toMatchObject({
      subject: 'Grey wolf howling at night, full body',
      libraryNames: ['Grey wolf', 'ذئب'],
      libraryAliases: ['Wolf'],
    });
  });

  it('leaves an unbanked picture intent without library names', async () => {
    const stored = await run({
      mechanicKey: BOMB_SLUG,
      familyKey: 'animal-full-photo',
      variantKey: 'in-action',
      item: picture(),
    });
    expect(stored.authoring.mediaIntent).not.toHaveProperty('libraryNames');
    expect(stored.authoring.mediaIntent).not.toHaveProperty('libraryAliases');
  });
});

describe('a wild myth takes its options from the bank', () => {
  const ryo = (over: Record<string, unknown> = {}) => ({
    slotIndex: 0,
    concept: 'Who hunts in a pride.',
    prompt: 'من يسوي أغلب صيد الأسود في القطيع؟',
    options: [
      { id: 'a', label: 'الذكر صاحب اللبدة' },
      { id: 'b', label: 'اللبوات' },
      { id: 'c', label: 'الأشبال الكبيرة' },
      { id: 'd', label: 'الأسد الزعيم' },
    ],
    correctOptionId: 'b',
    distractorRationale: [
      { optionId: 'a', why: 'The king myth.' },
      { optionId: 'd', why: 'The same male again.' },
    ],
    estimatedConfidence: { band: 'even', why: 'A common belief.' },
    factualClaims: ['Lionesses do most of the hunting in a pride.'],
    ...over,
  });

  it('writes the drawn entry’s question and four options, the correct one marked', async () => {
    const stored = await run({
      mechanicKey: 'read-your-opponent',
      familyKey: 'myth-or-fact',
      item: ryo(),
      jobId: 'job-myth-1',
    });
    const key = stored.authoring.familyBankEntry as string;
    const entry = wildCatalog()
      .families.find((f) => f.familyKey === 'myth-or-fact')!
      .bank!.find((e) => e.key === key)!;
    expect(entry).toBeDefined();
    const payload = stored.draft.answerPayload as {
      options: { id: string; label: { ar: string } }[];
      correctOptionId: string;
    };
    expect(payload.options.map((o) => o.label.ar).sort()).toEqual(
      [...entry.options!].sort(),
    );
    expect(
      payload.options.find((o) => o.id === payload.correctOptionId)?.label.ar,
    ).toBe(entry.options![0]);
    if (entry.prompt) expect(stored.draft.prompt.ar).toBe(entry.prompt);
    expect(stored.draft.metadata?.entityId).toBe(
      `family-bank:myth-or-fact:${key}`,
    );
    // The model's reasons follow only the options that are still there.
    for (const reason of (stored.authoring.distractorRationale ?? []) as {
      optionId: string;
    }[])
      expect(reason.optionId).not.toBe(payload.correctOptionId);
  });

  /**
   * Round 3: a gorilla question was saved with the model's hyena concept and
   * hyena claims. The concept and claims are the entry's now, and so are the
   * question and options, so a note about another animal is recorded and
   * ignored, and the model's remarks go with it (2026-12-22).
   *
   * An entry with its reasons too asks no model at all (2026-12-24), so these
   * leave them out.
   */
  const reasonsOpen = (catalog: CanonicalFamilyCatalog) => {
    for (const family of catalog.families)
      for (const entry of family.bank ?? []) delete entry.reasons;
  };
  it('takes the concept and claims from the entry, and ignores a note about another animal', async () => {
    const offSubject = await run({
      mechanicKey: 'read-your-opponent',
      familyKey: 'myth-or-fact',
      item: ryo({
        concept: 'Koalas sleep for most of the day.',
        factualClaims: ['Koalas sleep up to 20 hours a day.'],
      }),
      jobId: 'job-myth-2',
      catalog: reasonsOpen,
    });
    const entry = wildCatalog()
      .families.find((f) => f.familyKey === 'myth-or-fact')!
      .bank!.find((e) => e.key === offSubject.authoring.familyBankEntry)!;
    expect(offSubject.authoring.concept).toBe(entry.brief);
    expect(offSubject.factualClaims).toEqual(
      entry.readings!.map(
        (r) => `${r.source}${r.url ? ` (${r.url})` : ''}: «${r.quote}»`,
      ),
    );
    expect(offSubject.authoring.familyBankSubject).toEqual({
      status: 'matched',
      ignoredConcept: 'Koalas sleep for most of the day.',
    });
    expect(offSubject.draft.prompt.ar).toBe(entry.prompt);
    expect(offSubject.authoring.estimatedConfidence).toBeUndefined();

    const onSubject = await run({
      mechanicKey: 'read-your-opponent',
      familyKey: 'myth-or-fact',
      item: ryo({
        concept: `About the ${entry.subject![entry.subject!.length - 1]}: ${entry.brief}`,
        ...(entry.prompt ? {} : { prompt: `سؤال عن ${entry.subject![0]}؟` }),
      }),
      jobId: 'job-myth-2',
      catalog: reasonsOpen,
    });
    expect(onSubject.authoring.familyBankEntry).toBe(entry.key);
    expect(onSubject.authoring.familyBankSubject).toEqual({
      status: 'matched',
    });
  });
});

describe('a wild estimate takes its question and number from the bank', () => {
  const estimate = (over: Record<string, unknown> = {}) => ({
    slotIndex: 0,
    concept: 'How long a kangaroo carries.',
    answerBasis: 'knowledge-anchored',
    playerReasoningStrategy: 'Compare with nine human months.',
    prompt: 'كم يوم تستغرق أنثى الكنغر في الحمل قبل ما يولد صغيرها تقريبًا؟',
    domainDescription: 'days of gestation, up to 100',
    min: 0,
    max: 300,
    step: 5,
    correctValue: 35,
    stepsFromMin: 7,
    unit: 'يوم',
    factualClaims: ['Red kangaroo gestation is about 33 days.'],
    ...over,
  });

  it.each(['gestation', 'top-speed'])(
    'writes the %s entry’s prompt, number and slider over the model’s',
    async (variantKey) => {
      const stored = await run({
        mechanicKey: 'closest',
        familyKey: 'animal-stat-estimate',
        variantKey,
        item: estimate(),
        jobId: `job-estimate-${variantKey}`,
      });
      const entry = wildCatalog()
        .families.find((f) => f.familyKey === 'animal-stat-estimate')!
        .bank!.find((e) => e.key === stored.authoring.familyBankEntry)!;
      expect(entry.variant).toBe(variantKey);
      expect(stored.draft.prompt.ar).toBe(entry.prompt);
      expect(stored.draft.answerPayload).toEqual({
        mode: 'closest',
        correctValue: entry.correctValue,
      });
      expect(stored.draft.mechanicPayload?.closestSlider).toEqual({
        mode: 'numeric-range',
        ...entry.slider,
      });
      expect(stored.authoring.stepsFromMin).toBe(
        (entry.correctValue! - entry.slider!.min) / entry.slider!.step,
      );
      // The fact check reads the sources' own words, never the model's
      // «commonly cited as about 62 km/h» (round 3).
      expect(stored.authoring.concept).toBe(entry.brief);
      expect(entry.readings!.length).toBeGreaterThanOrEqual(2);
      expect(stored.factualClaims).toHaveLength(entry.readings!.length);
      for (const [i, reading] of entry.readings!.entries())
        expect(stored.factualClaims[i]).toContain(reading.quote);
      expect(stored.factualClaims).not.toContain(
        'Red kangaroo gestation is about 33 days.',
      );
    },
  );

  // Every weight is withheld (the template is paused). Before 2026-12-14 a
  // slot forced onto it was refused; now it draws a sourced entry of an open
  // template and becomes that question. A weight is still never asked.
  it('never asks a withheld weight: a slot forced onto it moves to an open template', async () => {
    const stored = await run({
      mechanicKey: 'closest',
      familyKey: 'animal-stat-estimate',
      variantKey: 'weight',
      item: estimate(),
      jobId: 'job-estimate-weight',
    });
    const entry = wildCatalog()
      .families.find((f) => f.familyKey === 'animal-stat-estimate')!
      .bank!.find((e) => e.key === stored.authoring.familyBankEntry)!;
    expect(['gestation', 'top-speed']).toContain(entry.variant);
    expect(stored.authoring.assignedSlot.variantKey).toBe(entry.variant);
    expect(stored.draft.prompt.ar).toBe(entry.prompt);
    expect(stored.draft.answerPayload).toEqual({
      mode: 'closest',
      correctValue: entry.correctValue,
    });
  });
});

describe('a family whose pictures are the real thing (realPicture)', () => {
  it('tells the search and the vision check so', async () => {
    const marked = (realPicture: boolean) =>
      run({
        mechanicKey: BOMB_SLUG,
        familyKey: 'animal-full-photo',
        variantKey: 'adult',
        item: picture(),
        catalog: (catalog) => {
          for (const family of catalog.families) {
            delete family.photographOnly;
            if (realPicture) family.realPicture = true;
          }
        },
      });
    expect((await marked(true)).authoring.mediaIntent).toMatchObject({
      realPicture: true,
      pictureRule: expect.stringMatching(/\S/),
    });
    expect((await marked(false)).authoring.mediaIntent).not.toHaveProperty(
      'realPicture',
    );
  });
});
