import type { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { ComposedVisualService } from './composed-visual.service';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import { parseFamilyBlock } from '../domain/canonical-families';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import {
  verifyBankDirectCandidate,
  type FamilyBankEntry,
} from '../domain/family-bank';

/**
 * «اقرأ خصمك» Bank-Direct (عالم الدول, 2026-12-24): a text batch whose every
 * slot is a bank entry that fixes the whole item — the question, its four
 * options, a reason for each wrong one and a sourced reading — is written by
 * the engine from the bank. Nobody is asked, nobody judges it and nothing is
 * spent: its wording was approved, so no model may word it again.
 *
 * The entries are the owner's approved ones, word for word. They go through
 * the real parser, the generator and the screen as the orchestrator calls
 * them.
 */
const WORLD = 'world';
const SCOPE = 'arab-countries';
const MECHANIC = 'read-your-opponent';

const CAPITAL = {
  key: 'cap-ma-rabat',
  variant: 'capital-of',
  difficulty: 'easy',
  brief: 'الرباط عاصمة المغرب، مو الدار البيضاء.',
  subject: ['المغرب', 'Morocco'],
  prompt: 'وش عاصمة المغرب؟',
  options: ['الرباط', 'الدار البيضاء', 'مراكش', 'طنجة'],
  reasons: [
    'أكبر مدينة وأشهرها',
    'أشهر مدينة سياحية',
    'مدينة معروفة على المضيق',
  ],
  readings: [
    {
      source: 'CIA World Factbook archive: Morocco, Capital',
      url: 'https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mo.json',
      quote: 'Rabat',
    },
  ],
};
const BORDER = {
  key: 'bor-sa-not-syria',
  variant: 'no-border',
  difficulty: 'easy',
  brief: 'سوريا ما لها حدود مع السعودية، بينهم الأردن والعراق.',
  subject: ['السعودية', 'سوريا'],
  prompt: 'أي دولة من هذي ما لها حدود مع السعودية؟',
  options: ['سوريا', 'العراق', 'الأردن', 'عُمان'],
  reasons: [
    'حدوده مع السعودية 811 كيلو',
    'حدوده مع السعودية 731 كيلو',
    'حدودها مع السعودية 658 كيلو',
  ],
  readings: [
    {
      source: 'CIA World Factbook archive: Saudi Arabia, Border countries',
      url: 'https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json',
      quote:
        'Iraq 811 km; Jordan 731 km; Kuwait 221 km; Oman 658 km; Qatar 87 km; UAE 457 km; Yemen 1,307 km',
    },
  ],
};
const PHRASE = {
  key: 'phr-lb-hi-kifak',
  variant: 'who-says',
  difficulty: 'easy',
  brief: '«هاي، كيفك، سافا» تحية لبنانية بثلاث لغات.',
  subject: ['هاي، كيفك، سافا', 'لبنان'],
  prompt: 'وين يقولون «هاي، كيفك، سافا»؟',
  options: ['لبنان', 'سوريا', 'الأردن', 'مصر'],
  reasons: ['لهجتهم قريبة', 'يقولون «كيفك» بعد', 'يدخلون كلام أجنبي'],
  readings: [
    {
      source: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Languages_of_Lebanon',
      quote:
        'the typical greeting "hi, كيفك؟, ça va?", which combines English, Levantine and French',
    },
  ],
};

const familyOf = (familyKey: string, name: string, entry: typeof CAPITAL) => ({
  familyKey,
  name,
  description: 'سؤال نصي من قائمة مراجعة.',
  playerSolve: 'اقرأ واختر.',
  modality: 'text',
  evidenceType: 'none',
  scalability: 'HIGH',
  mechanicFit: { [MECHANIC]: 'EXCELLENT' },
  answerModes: ['multiple_choice'],
  status: 'active',
  variants: [{ key: entry.variant, name: 'قالب', brief: 'سؤال من القائمة' }],
  capacity: 1,
  bank: [entry],
});

const FAMILIES = [
  familyOf('country-capital', 'وش العاصمة؟', CAPITAL),
  familyOf('country-borders', 'وش حدودها؟', BORDER),
  familyOf('country-phrase', 'جملة من عندهم', PHRASE),
];

const parseFamilies = (families: unknown[]) =>
  parseFamilyBlock(
    `\`\`\`akwaan-families\n${JSON.stringify(
      { version: 1, scope: `${WORLD}.${SCOPE}`, families },
      null,
      2,
    )}\n\`\`\``,
    'KNOWLEDGE.md',
    { worldKey: WORLD, scopeKey: SCOPE },
  ) as unknown as Array<{ familyKey: string; bank: FamilyBankEntry[] }>;

type Family = ReturnType<typeof parseFamilies>[number];
type Row = {
  draft: {
    prompt: { ar: string };
    answerPayload: {
      mode: string;
      options: Array<{ id: string; label: { ar: string } }>;
      correctOptionId: string;
    };
    mechanicPayload?: Record<string, unknown>;
  };
  authoring: Record<string, unknown> & {
    assignedSlot: { familyKey: string };
  };
  factualClaims: string[];
};

/** What a model following the brief writes for one slot. */
const modelWrites = (slotIndex: number) => ({
  slotIndex,
  concept: 'فكرة من الموديل',
  prompt: 'سؤال من الموديل؟',
  options: ['أول', 'ثاني', 'ثالث', 'رابع'].map((label, i) => ({
    id: 'abcd'[i],
    label,
  })),
  correctOptionId: 'a',
  distractorRationale: ['b', 'c', 'd'].map((optionId) => ({
    optionId,
    why: 'سبب من الموديل',
  })),
  estimatedConfidence: { band: 'even', why: 'رأي الموديل' },
  factualClaims: ['كلام من الموديل'],
});

async function run(
  written: Family[],
  over: {
    jobId?: string;
    slot?: Record<string, unknown>;
    /** Families of the batch the engine draws, after the written ones. */
    drawn?: string[];
    composer?: unknown;
  } = {},
) {
  const families = [
    ...written,
    ...(over.drawn ?? []).map(
      (familyKey) => ({ familyKey, bank: [] }) as unknown as Family,
    ),
  ];
  const config = { get: () => undefined } as unknown as ConfigService;
  const updateOne = jest.fn(() => ({
    exec: async () => ({ matchedCount: 1 }),
  }));
  const reserve = jest.fn(async () => ({ reservedMicros: 1000 }));
  const settle = jest.fn(async () => ({ actualMicros: 800 }));
  const generateText = jest.fn(async () => ({
    text: JSON.stringify({
      candidates: families.map((_family, index) => modelWrites(index)),
    }),
    usage: { promptTokens: 50, completionTokens: 100 },
  }));
  const generator = new CandidateGeneratorService(
    { updateOne } as never,
    { holdsLease: async () => true } as never,
    { reserve, settle } as never,
    config,
    { generateText } as never,
    over.composer as never,
  );
  await generator.generate({
    jobId: over.jobId ?? '6b1ee54083296ae0accb548',
    leaseEpoch: 1,
    attempt: 1,
    count: families.length,
    context: {
      mechanicKey: MECHANIC,
      worldKey: WORLD,
      scopeKey: SCOPE,
      global: 'G',
      mechanic: 'M',
      world: 'W',
      scope: 'S',
      knowledge: 'K',
      exemplars: '',
      historicalExemplars: '',
      exemplarDiagnostics: [],
      sources: {},
      canonicalFamilies: { families },
      contextHash: 'a'.repeat(64),
      effectiveRules: {
        version: 1,
        digest: 'b'.repeat(64),
        rules: [],
        resolved: [],
        conflicts: [],
        structuredSources: [],
      },
    } as unknown as ResolvedAuthoringContext,
    generationPlan: {
      ...new GenerationPlannerService().plan({
        worldKey: WORLD,
        scopeKey: SCOPE,
        mechanicKey: MECHANIC,
        count: families.length,
      }),
      slots: families.map((family, slotIndex) => ({
        slotIndex,
        familyKey: family.familyKey,
        familyNameAr: 'ع',
        familyModality: 'text',
        evidenceType: 'none',
        variantKey: family.bank[0]?.variant,
        mode: 'exploitation',
        difficulty: 'medium',
        cognitiveTask: 't',
        creativeAngle: 'a',
        mechanicFit: 'EXCELLENT',
        selectionReason: 'r',
        ...over.slot,
      })),
    } as never,
  } as never);
  const stored = (
    updateOne.mock.calls as unknown as Array<
      [unknown, { $set?: object; $setOnInsert?: object }]
    >
  ).map(([, update]) => ({
    ...update.$setOnInsert,
    ...update.$set,
  })) as Row[];
  const screen = new DeterministicScreenService(config);
  screen.beginBatch();
  const blockers = stored.map((row, index) =>
    screen
      .screen(
        row.draft as never,
        {
          ...row.authoring,
          familyCompliance: evaluateFamilyCompliance({
            assignedFamilyKey: row.authoring.assignedSlot.familyKey,
            draft: row.draft as never,
            authoring: row.authoring,
          }),
        },
        {
          candidateId: `c${index}`,
          worldKey: WORLD,
          scopeKey: SCOPE,
          mechanicKey: MECHANIC,
        },
      )
      .findings.filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code),
  );
  return { stored, blockers, generateText, reserve, settle };
}

const labelOf = (row: Row, id: string) =>
  row.draft.answerPayload.options.find((option) => option.id === id)!.label.ar;

describe('«اقرأ خصمك» Bank-Direct', () => {
  const families = parseFamilies(FAMILIES);

  it('writes an all-bank batch with no provider call and no budget reservation', async () => {
    const { stored, blockers, generateText, reserve, settle } =
      await run(families);
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(settle).not.toHaveBeenCalled();
    expect(stored).toHaveLength(3);
    // The screen a batch goes through finds nothing to stop in any of them.
    expect(blockers).toEqual([[], [], []]);
    for (const row of stored) expect(row.authoring.bankDirect).toBe(true);
  }, 60000);

  it('keeps the approved prompt word for word, and the source as its fact', async () => {
    const { stored } = await run(families);
    expect(stored.map((row) => row.draft.prompt)).toEqual(
      [CAPITAL, BORDER, PHRASE].map(({ prompt }) => ({ ar: prompt })),
    );
    stored.forEach((row, index) => {
      const [entry] = families[index].bank;
      expect(row.authoring.concept).toBe(entry.brief);
      expect(row.factualClaims).toHaveLength(1);
      expect(row.factualClaims[0]).toContain(entry.readings![0].quote);
      expect(
        verifyBankDirectCandidate({
          authoring: row.authoring,
          factualClaims: row.factualClaims,
          families,
        })?.state,
      ).toBe('SUPPORTED');
    });
  }, 60000);

  it("marks the list's first option as correct after the shuffle, and gives each wrong option its own reason", async () => {
    const places = new Set<string>();
    for (let seed = 0; seed < 20; seed += 1) {
      const { stored } = await run(families, { jobId: `job-${seed}` });
      stored.forEach((row, index) => {
        const [entry] = families[index].bank;
        const { options, correctOptionId } = row.draft.answerPayload;
        expect(labelOf(row, correctOptionId)).toBe(entry.options![0]);
        expect(options.map((option) => option.label.ar).sort()).toEqual(
          [...entry.options!].sort(),
        );
        places.add(correctOptionId);

        const reasons = row.authoring.distractorRationale as Array<{
          optionId: string;
          why: string;
        }>;
        expect(reasons).toHaveLength(3);
        for (const { optionId, why } of reasons)
          expect(why).toBe(
            entry.reasons![entry.options!.indexOf(labelOf(row, optionId)) - 1],
          );
      });
    }
    // The right answer is not always in one place.
    expect(places.size).toBeGreaterThan(1);
  }, 60000);

  it('writes the tags of the entry for the draw, and none where it has none', async () => {
    const tags = ['pair:cap-ma-rabat+lan-hassan-ii-mosque'];
    const { stored, blockers } = await run(
      parseFamilies([
        { ...FAMILIES[0], bank: [{ ...CAPITAL, tags }] },
        FAMILIES[1],
      ]),
    );
    expect(blockers).toEqual([[], []]);
    expect(stored[0].draft.mechanicPayload).toEqual({ drawTags: tags });
    expect(stored[1].draft.mechanicPayload).toBeUndefined();
  }, 60000);

  it('is not sent to the judge', async () => {
    const { stored } = await run(families);
    const mayJudge = (
      ContentEngineOrchestratorService.prototype as unknown as {
        mayJudge: (row: unknown) => boolean;
      }
    ).mayJudge;
    for (const row of stored)
      expect(
        mayJudge.call(
          {},
          {
            ...row,
            status: 'screened_pass',
            factVerification: { state: 'SUPPORTED' },
          },
        ),
      ).toBe(false);
  }, 60000);

  it('keeps a mixed batch on the paid path', async () => {
    const [capital, border, phrase] = JSON.parse(
      JSON.stringify(FAMILIES),
    ) as typeof FAMILIES;
    // One entry that leaves its reasons to the model takes the batch with it.
    delete (phrase.bank[0] as { reasons?: string[] }).reasons;
    const { stored, generateText, reserve } = await run(
      parseFamilies([capital, border, phrase]),
    );
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(reserve).toHaveBeenCalledTimes(1);
    for (const row of stored) expect(row.authoring.bankDirect).toBeUndefined();
    // The bank still fixes the words over what the model wrote.
    expect(stored[0].draft.prompt).toEqual({ ar: CAPITAL.prompt });
  }, 60000);

  it('writes a batch of bank questions and drawn puzzles for nothing', async () => {
    const drawn = { drawn: ['odd-one-among', 'count-the-legs'] };
    const composer = new ComposedVisualService(new SvgRasterizer(), {
      ingestBytes: jest.fn(async () => ({
        status: 'resolved',
        asset: {
          url: '/uploads/card.png',
          mimetype: 'image/png',
          width: 1200,
          height: 675,
          sha256: 'a',
        },
      })),
    } as never);
    const { stored, blockers, generateText, reserve } = await run(families, {
      ...drawn,
      composer,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(stored).toHaveLength(5);
    expect(blockers.flat()).toEqual([]);
    expect(stored.slice(3).map((row) => row.draft.prompt.ar)).toEqual([
      'مين الغريب بينهم؟',
      'كم رجل عندهم كلهم؟',
    ]);
    for (const row of stored)
      expect(row.draft.answerPayload.options).toHaveLength(4);
    // Nobody to draw them: the batch is the model's again.
    const without = await run(families, drawn);
    expect(without.generateText).toHaveBeenCalled();
  }, 60000);

  it('keeps a picture question on the paid path: its picture is still to be found', async () => {
    const { stored, generateText } = await run(families.slice(0, 1), {
      slot: { evidenceType: 'image', familyModality: 'image' },
    });
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(stored[0].authoring.bankDirect).toBeUndefined();
  }, 60000);
});
