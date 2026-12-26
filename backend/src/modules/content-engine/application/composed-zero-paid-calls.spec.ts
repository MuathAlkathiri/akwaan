import type { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';
import {
  isEngineComposed,
  verifyComposedVisualCandidate,
} from '../domain/composed-visual-verification';
import { parseFamilyBlock } from '../domain/canonical-families';
import { CandidateGeneratorService } from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { ComposedVisualService } from './composed-visual.service';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { FactVerificationService } from './fact-verification.service';
import { computeGenerationPlanDigest } from './generation-planner.service';
import { MediaDiscoveryService } from './media-discovery.service';

/**
 * Owner rule, 2026-12-16: a question the engine composes 100% itself makes no
 * paid call. On production, 23 fully composed batches since 12-10 still paid
 * for 420 fact assessments and the Serper searches behind them.
 *
 * The orchestrator, generator, composer, fact check and media stage here are
 * the real ones. Only the things that cost money are spies, plus the budget,
 * which every paid model call must reserve with first.
 */
type Row = Record<string, any> & { ordinal: number; status: string };
type Family = { familyKey: string; variantKey?: string };

const MODEL_FAMILY: Family = { familyKey: 'weapon-on-sight' };
const FIRST_LETTERS: Family = {
  familyKey: 'bomb-first-letters',
  variantKey: 'in-order',
};
const NUMBERS: Family = { familyKey: 'bomb-number-puzzles' };
const FLAG: Family = { familyKey: 'country-flag', variantKey: 'whole-flag' };

const modelItem = (slotIndex: number) => ({
  slotIndex,
  concept: 'The axe on sight.',
  imageSubject: 'Leviathan Axe',
  imageSubjectAr: 'فأس ليفياثان',
  imageKind: 'object',
  imageMustNotShow: [],
  imageAltText: 'فأس جليدي.',
  prompt: 'وش اسم هذا السلاح؟',
  acceptedAnswers: ['فأس ليفياثان', 'Leviathan Axe'],
  factualClaims: ['Kratos received the axe from Faye.'],
});

function engine(options: {
  families: Family[];
  mechanicKey?: string;
  scopeKey?: string;
  /** Job ordinals the screen drops, so a replacement round has to run. */
  drop?: number[];
  /** Entity ids of the Bomb questions the Scope already has. */
  library?: string[];
  /** The Scope's catalogue, when the test needs its real angles. */
  catalog?: object[];
}) {
  const mechanicKey = options.mechanicKey ?? BOMB_SLUG;
  const worldKey = 'puzzles';
  const scopeKey = options.scopeKey ?? 'wordplay-letters';
  const count = options.families.length;
  const base = {
    worldKey,
    scopeKey,
    mechanicKey,
    count,
    difficulty: 'medium',
    difficultyQuotas: { medium: count },
    archetypes: [],
    decisionLoopGuidelines: [],
    antiPatterns: [],
    correctnessRequirements: [],
    mediaIntent: {
      gameplayMediaRequired: false,
      displayArtworkPolicy: 'none',
      allowedAspectRatios: [],
    },
    slots: options.families.map((family, slotIndex) => ({
      slotIndex,
      familyNameAr: 'عائلة',
      ...family,
      ...(family === MODEL_FAMILY
        ? {
            familyModality: 'image',
            evidenceType: 'image',
            imageAcquisition: 'retrieve',
          }
        : {}),
      mode: 'exploitation',
      difficulty: 'medium',
    })),
  };
  const plan = { ...base, digest: computeGenerationPlanDigest(base as never) };

  const rows: Row[] = [];
  const candidates = {
    find: () => ({
      sort: () => ({
        lean: () => ({
          exec: async () =>
            structuredClone([...rows].sort((a, b) => a.ordinal - b.ordinal)),
        }),
      }),
    }),
    updateOne: (
      filter: { _id?: string; ordinal?: number },
      update: { $set: Record<string, unknown> },
    ) => ({
      exec: async () => {
        let row = rows.find((entry) =>
          filter._id
            ? entry._id === filter._id
            : entry.ordinal === filter.ordinal,
        );
        if (!row) {
          row = {
            _id: `c${filter.ordinal}`,
            ordinal: filter.ordinal!,
            status: 'generated',
          };
          rows.push(row);
        }
        Object.assign(row, update.$set);
        return { matchedCount: 1 };
      },
    }),
  };
  const jobs = {
    findById: async () => ({
      stageCheckpoints: { context_resolved: { pinnedPlan: plan } },
    }),
    checkpoint: async () => undefined,
    recordReplacementRounds: jest.fn(async () => undefined),
    awaitReview: jest.fn(async () => undefined),
    releaseForRetry: jest.fn(async () => undefined),
    fail: jest.fn(async () => undefined),
    renew: async () => true,
    isCancellationRequested: async () => false,
    holdsLease: async () => true,
  };
  const config = {
    get: (key: string) =>
      ({
        CONTENT_ENGINE_ENABLED: 'true',
        ENGINE_GENERATION_MODEL: 'fake-model',
        ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
        ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
      })[key],
  } as unknown as ConfigService;

  // Everything that costs money.
  const paid = {
    reserve: jest.fn(async () => ({ reservedMicros: 1 })),
    generate: jest.fn(async (input: { prompt: string }) => {
      void input;
      return {
        text: JSON.stringify({
          candidates: options.families.map((_, index) => modelItem(index)),
        }),
        usage: { promptTokens: 1, completionTokens: 1 },
      };
    }),
    retrieve: jest.fn(async ({ claim }: { claim: string }) => [
      {
        sourceId: 's',
        sourceName: 'Source',
        url: 'https://source.example/a',
        excerpt: claim,
        retrievedAt: new Date().toISOString(),
        relation: 'mentions' as const,
      },
    ]),
    assess: jest.fn(async ({ evidence }: { evidence: object[] }) =>
      evidence.map((entry) => ({ ...entry, relation: 'supports' })),
    ),
    judge: jest.fn(async (input: { candidateId: string }) => {
      void input;
      return { recommendation: 'PASS' };
    }),
    vision: jest.fn(async (input: { reservationKey: string }) => {
      void input;
      return { status: 'clear' };
    }),
    serperImages: jest.fn(async (phrase: string) => [
      {
        provider: 'serper',
        rank: 0,
        matchedPhrase: phrase,
        title: 'Leviathan Axe',
        downloadUrl: 'https://img.example/axe.jpg',
        originalUrl: 'https://img.example/axe.jpg',
        pageUrl: 'https://img.example/axe',
        width: 1280,
        height: 960,
        originalMimetype: 'image/jpeg',
        licence: { name: null, url: null, attributionRequired: null },
        author: null,
        credit: null,
      },
    ]),
  };
  const budget = {
    reserve: paid.reserve,
    settle: async () => ({ actualMicros: 1 }),
    hasLedgerEntry: async () => false,
    reservationIds: async () => [],
  };
  const asset = (acquisition: string, name: string) => ({
    status: 'resolved',
    asset: {
      url: `/uploads/${name}`,
      mimetype: 'image/png',
      width: 1200,
      height: 675,
      sha256: name,
    },
    provenance: { acquisition, provider: 'test' },
    rights: { status: 'UNKNOWN', source: 'unrecorded' },
    storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
  });
  const ingestion = {
    ingestBytes: async () => asset('generate', 'drawn.png'),
    ingestRemote: async () => asset('retrieve', 'axe.jpg'),
  };
  const generator = new CandidateGeneratorService(
    candidates as never,
    jobs as never,
    budget as never,
    config,
    { generateText: paid.generate } as never,
    new ComposedVisualService(
      { toPng: async () => Buffer.from('png') } as never,
      ingestion as never,
    ),
  );
  const generated = jest.spyOn(generator, 'generate');
  const enrichment = new CandidateMediaEnrichmentService(
    new MediaDiscoveryService([
      { name: 'serper', tier: 'fallback', search: paid.serperImages } as never,
    ]),
    ingestion as never,
    { isAvailable: () => true, check: paid.vision } as never,
  );
  enrichment.pause = async () => undefined;

  let screened = 0;
  const service = new ContentEngineOrchestratorService(
    candidates as never,
    jobs as never,
    budget as never,
    {
      resolve: () => ({
        mechanicKey,
        worldKey,
        scopeKey,
        global: 'G',
        mechanic: 'M',
        world: 'W',
        scope: 'S',
        knowledge: 'K',
        exemplars: '',
        historicalExemplars: '',
        exemplarDiagnostics: [],
        sources: {},
        canonicalFamilies: options.catalog ? { families: options.catalog } : {},
        contextHash: 'c'.repeat(64),
        effectiveRules: {
          version: 1,
          rules: [],
          resolved: [],
          conflicts: [],
          digest: 'd'.repeat(64),
          structuredSources: [],
        },
      }),
    } as never,
    generator,
    {
      createSession: () => ({
        historicalRecords: (options.library ?? []).map((entityId) => ({
          mechanicKeys: [BOMB_SLUG],
          draft: { metadata: { entityId } },
        })),
      }),
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
      beginBatch: () => undefined,
      seedBatch: () => undefined,
      screen: () =>
        options.drop?.includes(screened++)
          ? {
              passed: false,
              findings: [
                {
                  code: 'DUPLICATE_HISTORICAL_CONTENT',
                  severity: 'blocking',
                  message: 'x',
                },
              ],
            }
          : { passed: true, findings: [] },
    } as never,
    new FactVerificationService(
      config,
      { retrieve: paid.retrieve } as never,
      { isAvailable: () => true, assess: paid.assess } as never,
    ),
    { evaluate: () => ({ preDraft: { blockers: [] } }) } as never,
    { judge: paid.judge } as never,
    undefined,
    config,
    enrichment,
  );
  return {
    paid,
    rows,
    jobs,
    generated,
    run: async () => {
      await service.run({
        jobId: 'job-1',
        leaseEpoch: 1,
        attempts: 1,
        mechanicKey,
        worldKey,
        scopeKey,
        targetCount: count,
      } as never);
      // A job that failed would also have paid for nothing.
      expect(jobs.fail).not.toHaveBeenCalled();
      expect(jobs.releaseForRetry).not.toHaveBeenCalled();
      expect(jobs.awaitReview).toHaveBeenCalledWith(
        expect.objectContaining({ reason: 'PHASE_1C_EVALUATION_COMPLETE' }),
      );
    },
  };
}

const expectNothingPaid = (paid: Record<string, jest.Mock>) =>
  expect(
    Object.fromEntries(
      Object.entries(paid).map(([name, spy]) => [name, spy.mock.calls.length]),
    ),
  ).toEqual(Object.fromEntries(Object.keys(paid).map((name) => [name, 0])));

describe('a question the engine composes whole makes no paid call', () => {
  it.each([
    [
      'drawn Bomb cards',
      BOMB_SLUG,
      'wordplay-letters',
      [FIRST_LETTERS, NUMBERS],
    ],
    [
      'drawn Closest cards',
      'closest',
      'wordplay-letters',
      [
        { familyKey: 'sentence-dots-count', variantKey: 'count-dots' },
        { familyKey: 'battery-level' },
      ],
    ],
    [
      'Top-5 tables',
      'top-5',
      'world-cup',
      [{ familyKey: 'top5-winners' }, { familyKey: 'top5-scorers' }],
    ],
  ])('%s', async (_name, mechanicKey, scopeKey, families) => {
    const job = engine({ families, mechanicKey, scopeKey });
    await job.run();

    expectNothingPaid(job.paid);
    expect(job.rows).toHaveLength(2);
    for (const row of job.rows) {
      expect(row.status).toBe('awaiting_review');
      expect(row.authoring.composedVisual.familyKey).toBe(
        row.authoring.assignedSlot.familyKey,
      );
      expect(row.factVerification).toMatchObject({
        state: 'SUPPORTED',
        claims: [{ reason: 'VERIFIED_BY_COMPOSED_VISUAL' }],
      });
    }
  });

  it('never draws the ranked table of an angle the catalogue paused', async () => {
    const file = resolve(
      __dirname,
      '../../../../../ai/.opencode/skills/worlds/football/scopes/premier-league/KNOWLEDGE.md',
    );
    const catalog = parseFamilyBlock(readFileSync(file, 'utf8'), file, {
      worldKey: 'football',
      scopeKey: 'premier-league',
    });
    const titles = async (families: typeof catalog) => {
      const job = engine({
        families: Array.from({ length: 30 }, () => ({
          familyKey: 'top5-scorers',
          variantKey: 'season',
        })),
        mechanicKey: 'top-5',
        scopeKey: 'premier-league',
        catalog: families,
      });
      await job.run();
      return job.rows.map((row) => String(row.draft.mechanicPayload.title));
    };
    const drawn = await titles(catalog);
    expect(drawn).toHaveLength(30);
    expect(new Set(drawn).size).toBeGreaterThan(3);
    expect(drawn.filter((title) => title.includes('تاريخ'))).toEqual([]);
    // With the angle open the same batch does draw it, so the pause decides.
    const open = await titles(
      catalog.map((family) => ({
        ...family,
        variants: family.variants?.map(({ status, ...rest }) => {
          void status;
          return rest;
        }),
      })),
    );
    expect(open.some((title) => title.includes('تاريخ'))).toBe(true);
  });

  it('still pays nothing when dropped questions are written again', async () => {
    // One of the first two is dropped, then its first replacement too.
    const job = engine({ families: [FIRST_LETTERS, NUMBERS], drop: [1, 2] });
    await job.run();

    expect(job.generated).toHaveBeenCalledTimes(3);
    expect(job.rows.map((row) => row.status)).toEqual([
      'awaiting_review',
      'screened_reject',
      'screened_reject',
      'awaiting_review',
    ]);
    expectNothingPaid(job.paid);
  });

  it('draws the flags a Scope has left, each with what keeps it apart', async () => {
    const flag = (code: string) => `composed:bomb:flag-${code}`;
    const job = engine({
      // Four flags are left, and their slots stand between another family's.
      families: [NUMBERS, FLAG, NUMBERS, FLAG, NUMBERS, FLAG],
      scopeKey: 'north-america',
      library: ['us', 'ca'].map(flag),
      // The first one is refused, so the fourth is drawn in its place.
      drop: [1],
    });
    await job.run();

    expectNothingPaid(job.paid);
    expect(
      job.rows
        .filter(
          (row) => row.authoring.assignedSlot.familyKey === 'country-flag',
        )
        .map((row) => [
          row.draft.metadata.entityId,
          row.draft.mechanicPayload.drawTags,
          row.authoring.assignedSlot.difficulty,
        ])
        .sort(),
    ).toEqual([
      [flag('cu'), ['country:cu'], 'hard'],
      [flag('jm'), ['country:jm'], 'medium'],
      [flag('mx'), ['country:mx'], 'medium'],
      [flag('pa'), ['country:pa'], 'hard'],
    ]);
  });

  it('in a mixed batch, pays only for the question a model wrote', async () => {
    const job = engine({
      families: [FIRST_LETTERS, MODEL_FAMILY],
      // A Scope whose Bomb pictures are searched for, as a real mixed one is.
      scopeKey: 'god-of-war',
    });
    await job.run();

    const { paid } = job;
    expect(job.rows.map((row) => row.status)).toEqual([
      'awaiting_review',
      'awaiting_review',
    ]);
    const written = job.rows[1];
    expect(paid.generate).toHaveBeenCalledTimes(1);
    // Every fact search is for the written question's own claim.
    expect(
      new Set(paid.retrieve.mock.calls.map(([input]) => input.claim)),
    ).toEqual(new Set(['Kratos received the axe from Faye.']));
    expect(paid.assess).toHaveBeenCalled();
    expect(paid.judge.mock.calls.map(([input]) => input.candidateId)).toEqual([
      written.candidateId,
    ]);
    expect(paid.vision).toHaveBeenCalled();
    for (const [input] of paid.vision.mock.calls)
      expect(input.reservationKey).toContain(written.candidateId);
    expect(paid.serperImages).toHaveBeenCalled();
    for (const [phrase] of paid.serperImages.mock.calls)
      expect(phrase).toContain('Leviathan Axe');
  });

  it('in a mixed batch, replaces a dropped composed question for free', async () => {
    const job = engine({
      families: [FIRST_LETTERS, MODEL_FAMILY],
      scopeKey: 'god-of-war',
      drop: [0],
    });
    await job.run();

    expect(job.generated).toHaveBeenCalledTimes(2);
    expect(job.rows[2]).toMatchObject({
      status: 'awaiting_review',
      authoring: { composedVisual: { familyKey: 'bomb-first-letters' } },
    });
    // The first batch's call only: the round had nothing to ask a model.
    expect(job.paid.generate).toHaveBeenCalledTimes(1);
    expect(job.paid.judge).toHaveBeenCalledTimes(1);
  });
});

describe('what counts as composed whole', () => {
  it.each([
    ['an FC card', { familyKey: 'masked-player-card', cardId: 'fc27:1' }],
    ['a lyric card', { familyKey: 'lyric-missing-word' }],
    ['a crafting grid', { familyKey: 'crafting-grid' }],
  ])('not %s: a model wrote part of it', (_name, composedVisual) => {
    expect(isEngineComposed({ composedVisual })).toBe(false);
    expect(
      verifyComposedVisualCandidate({
        authoring: { composedVisual },
        factualClaims: ['claim'],
      }),
    ).toBeNull();
  });

  it('an item whose picture failed is still not paid for', () => {
    expect(
      verifyComposedVisualCandidate({
        authoring: {
          composedVisual: {
            familyKey: 'battery-level',
            failureReason: 'COMPOSED_VISUAL_RASTERIZATION_FAILED',
          },
        },
        factualClaims: ['claim'],
      })?.state,
    ).toBe('SUPPORTED');
  });
});
