import { isDeepStrictEqual } from 'node:util';

import type { SearchUsage } from '../domain/search-request-budget';
import type { CreditNotice } from '../domain/service-credits';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { computeGenerationPlanDigest } from './generation-planner.service';

/**
 * The orchestrator over a job, its rows and its ledger, kept like the database
 * keeps them, with every paid service a spy. For specs only.
 */
export type HarnessRow = Record<string, any> & {
  _id: string;
  ordinal: number;
  status: string;
};

export const PICTURE_SLOT = {
  familyKey: 'dishes',
  familyModality: 'image',
  evidenceType: 'image',
  imageAcquisition: 'retrieve',
};
export const TEXT_SLOT = {
  familyKey: 'general',
  familyModality: 'text',
  evidenceType: 'none',
};

export function engineRun(options: {
  answers: string[][];
  slots?: object[];
  mechanicKey?: string;
  env?: Record<string, string>;
  credits?: object;
  taste?: object;
  /** The taste Submit priced and stored with the job. */
  approvedTaste?: object;
  verify?: jest.Mock;
  judge?: jest.Mock;
  enrich?: (input: Record<string, any>) => Promise<Record<string, any>> | null;
  noPicture?: string[];
  mediaReason?: string;
  target?: number;
}) {
  const target = options.target ?? options.answers[0].length;
  const mechanicKey = options.mechanicKey ?? 'bomb';
  const slots = Array.from({ length: target }, (_, slotIndex) => ({
    slotIndex,
    familyNameAr: 'عائلة',
    mode: 'exploitation',
    difficulty: 'easy',
    ...(options.slots?.[slotIndex] ?? PICTURE_SLOT),
  }));
  const base = {
    worldKey: 'food',
    scopeKey: 'restaurants-fast-food',
    mechanicKey,
    count: target,
    difficulty: 'easy',
    difficultyQuotas: { easy: target },
    archetypes: [],
    decisionLoopGuidelines: [],
    antiPatterns: [],
    correctnessRequirements: [],
    mediaIntent: { allowedAspectRatios: [] },
    slots,
  };
  const plan = { ...base, digest: computeGenerationPlanDigest(base as never) };
  const rows: HarnessRow[] = [];
  const events: string[] = [];
  const stored: Record<string, any> = {
    stageCheckpoints: {
      context_resolved: { pinnedPlan: plan },
      ...(options.approvedTaste
        ? { pending: { approvedTaste: options.approvedTaste } }
        : {}),
    },
  };
  const ledger: string[] = [];
  let leaseHeld = true;
  const answers = options.answers.map((batch) => [...batch]);

  const generate = jest.fn(async (input: Record<string, any>) => {
    events.push('generate');
    ledger.push(
      input.replacement
        ? `job-1:generation:r${input.replacement.round}:1`
        : 'job-1:generation:1',
    );
    const first = input.replacement?.firstOrdinal ?? 0;
    (answers.shift() ?? []).forEach((answer, index) => {
      const ordinal = first + index;
      rows.push({
        _id: `c${ordinal}`,
        candidateId: `c${ordinal}`,
        ordinal,
        status: 'generated',
        findings: [],
        factualClaims: [`${answer} is a dish`],
        draft: {
          prompt: { ar: 'وش هذا الطبق؟' },
          answerPayload: { mode: 'match', acceptedAnswers: [answer] },
        },
        authoring: {
          ...(input.generationPlan.slots[index].mediaIntent
            ? { mediaIntent: input.generationPlan.slots[index].mediaIntent }
            : {}),
          assignedSlot: {
            ...input.generationPlan.slots[index],
            slotIndex: input.replacement?.slotIndexes[index] ?? index,
          },
        },
      });
    });
  });
  const verify =
    options.verify ?? jest.fn(async () => ({ state: 'SUPPORTED', claims: [] }));
  const judge =
    options.judge ?? jest.fn(async () => ({ recommendation: 'PASS' }));
  const enrich = jest.fn(async (input: Record<string, any>) => {
    const own = await options.enrich?.(input);
    if (own) return own;
    if (input.mediaPlan[0]?.asset?.url)
      return { set: {}, resolved: [], unresolved: [], tried: [] };
    const [answer] = input.check.acceptedAnswers;
    const missing = options.noPicture?.includes(answer);
    return {
      set: {
        mediaPlan: [
          {
            ...input.mediaPlan[0],
            ...(missing
              ? {
                  failureReason:
                    options.mediaReason ?? 'MEDIA_DISCOVERY_NO_RESULT',
                }
              : {
                  status: 'resolved',
                  failureReason: null,
                  asset: { url: `/uploads/${answer}.jpg` },
                }),
          },
        ],
        ...(missing
          ? {}
          : {
              'draft.media': {
                type: 'image',
                assets: [{ url: `/uploads/${answer}.jpg` }],
              },
            }),
      },
      resolved: [],
      unresolved: [],
      tried: [`https://img.example/${answer}`],
    };
  });
  const spy =
    (name: string, mock: jest.Mock) =>
    (...args: unknown[]) => {
      events.push(name);
      return mock(...args) as unknown;
    };
  const jobs = {
    findById: async () => stored,
    checkpoint: jest.fn(async () => undefined),
    recordReplacementRounds: jest.fn(async (input: { rounds: unknown[] }) => {
      stored.replacementRounds = structuredClone(input.rounds);
    }),
    recordCreditNotices: jest.fn(
      async (_jobId: string, notices: CreditNotice[]) => {
        const known = (stored.creditNotices ??= []) as CreditNotice[];
        for (const notice of notices)
          if (!known.some((one) => isDeepStrictEqual(one, notice)))
            known.push(notice);
      },
    ),
    recordSearchUsage: jest.fn(async (_jobId: string, more: SearchUsage) => {
      const usage = (stored.searchUsage ??= {});
      for (const [key, count] of Object.entries(more))
        usage[key] = (usage[key] ?? 0) + count;
    }),
    awaitReview: jest.fn(async () => undefined),
    releaseForRetry: jest.fn(async () => undefined),
    fail: jest.fn(async () => undefined),
    renew: jest.fn(async () => true),
    isCancellationRequested: jest.fn(async () => false),
    cancelLeased: jest.fn(async () => undefined),
    holdsLease: async () => leaseHeld,
  };
  const env: Record<string, string> = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
    ENGINE_CANDIDATE_CONCURRENCY: '1',
    ...options.env,
  };
  const set = (row: Record<string, any>, changes: Record<string, unknown>) => {
    for (const [path, value] of Object.entries(changes)) {
      const keys = path.split('.');
      const last = keys.pop()!;
      let at = row;
      for (const key of keys) at = at[key] ??= {};
      at[last] = value;
    }
  };
  const args: unknown[] = [
    {
      find: () => ({
        sort: () => ({
          lean: () => ({ exec: async () => structuredClone(rows) }),
        }),
      }),
      updateOne: (
        filter: { _id: string },
        update: { $set: Record<string, unknown> },
      ) => ({
        exec: async () => {
          set(
            rows.find((row) => row._id === filter._id)!,
            update.$set,
          );
          return { matchedCount: 1 };
        },
      }),
    },
    jobs,
    {
      hasLedgerEntry: async () => ledger.length > 0,
      reservationIds: async (_job: string, stage: string) =>
        stage === 'generation' ? ledger : [],
    },
    {
      resolve: () => ({
        mechanicKey,
        worldKey: 'food',
        scopeKey: 'restaurants-fast-food',
        historicalExemplars: '',
        mechanic: '',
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
    },
    { generate },
    {
      createSession: () => undefined,
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
      beginBatch: jest.fn(),
      seedBatch: jest.fn(),
      screen: () => ({ passed: true, findings: [] }),
    },
    { verify: spy('verify', verify) },
    { evaluate: () => ({ preDraft: { blockers: [] } }) },
    { judge: spy('judge', judge) },
    undefined,
    { get: (key: string) => env[key] },
    { isAvailable: () => true, enrich: spy('enrich', enrich) },
  ];
  // The credit check comes after six services unused here, the owner's taste
  // after one more.
  args.push(
    ...Array.from({ length: 6 }, () => undefined),
    options.credits,
    undefined,
    options.taste,
  );
  const service = new (
    ContentEngineOrchestratorService as unknown as new (
      ...input: unknown[]
    ) => ContentEngineOrchestratorService
  )(...args);
  return {
    rows,
    events,
    stored,
    jobs,
    generate,
    verify,
    judge,
    enrich,
    run: (attempts = 1) =>
      service.run({
        jobId: 'job-1',
        leaseEpoch: attempts,
        attempts,
        mechanicKey,
        worldKey: 'food',
        scopeKey: 'restaurants-fast-food',
        targetCount: target,
      } as never),
    loseLease: () => (leaseHeld = false),
    regainLease: () => (leaseHeld = true),
    ended: () =>
      jobs.awaitReview.mock.calls.at(-1)?.[0 as never] as unknown as Record<
        string,
        any
      >,
  };
}
