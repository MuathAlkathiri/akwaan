import {
  BudgetExceededError,
  LeaseLostError,
} from '../domain/content-engine.constants';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { CandidateParseError } from './candidate-generator.service';
import { GenerationJobService } from './generation-job.service';
import { computeGenerationPlanDigest } from './generation-planner.service';

/**
 * Replacement rounds (Phase B): what the engine drops it writes again, at
 * most twice, inside the same job, and a job that comes back after its server
 * died neither repeats nor loses a round.
 */
type Row = Record<string, unknown> & { ordinal: number; status: string };

const TARGET = 3;
const plan = () => {
  const base = {
    worldKey: 'animals',
    scopeKey: 'birds',
    mechanicKey: 'bomb',
    count: TARGET,
    difficulty: 'easy',
    difficultyQuotas: { easy: TARGET },
    archetypes: [],
    decisionLoopGuidelines: [],
    antiPatterns: [],
    correctnessRequirements: [],
    mediaIntent: {},
    slots: Array.from({ length: TARGET }, (_, slotIndex) => ({
      slotIndex,
      familyKey: `family-${slotIndex}`,
      familyNameAr: 'عائلة',
      familyModality: 'image',
      evidenceType: 'image',
      imageAcquisition: 'retrieve',
      mode: 'exploitation',
      difficulty: 'easy',
    })),
  };
  return { ...base, digest: computeGenerationPlanDigest(base as never) };
};

/** A job, its candidates and its ledger, kept like the database keeps them. */
const world = (options: {
  /** Answers the generator writes, call by call. */
  batches: string[][];
  /** Answers no picture is ever found for. */
  noPicture?: string[];
  /** Answers the library already holds. */
  repeats?: string[];
  rows?: Row[];
  ledger?: string[];
  rounds?: unknown[];
  onGenerate?: (call: number) => void;
  mediaReason?: string;
}) => {
  const rows: Row[] = options.rows ?? [];
  const ledger: string[] = options.ledger ?? [];
  const stored: Record<string, unknown> = {
    stageCheckpoints: { context_resolved: { pinnedPlan: plan() } },
    replacementRounds: options.rounds,
  };
  const calls: Array<Record<string, any>> = [];
  let epochHeld = true;
  const generate = jest.fn(async (input: Record<string, any>) => {
    calls.push(input);
    options.onGenerate?.(calls.length);
    const round = input.replacement?.round;
    ledger.push(
      round
        ? `${input.jobId}:generation:r${round}:${input.attempt}`
        : `${input.jobId}:generation:${input.attempt}`,
    );
    const first = input.replacement?.firstOrdinal ?? 0;
    (options.batches.shift() ?? []).forEach((answer, index) => {
      const ordinal = first + index;
      rows.push({
        _id: `c${ordinal}`,
        candidateId: `c${ordinal}`,
        ordinal,
        status: 'generated',
        findings: [],
        factualClaims: [],
        draft: {
          prompt: { ar: 'وش هذا الطير؟' },
          answerPayload: { mode: 'match', acceptedAnswers: [answer] },
        },
        authoring: {
          assignedSlot: {
            ...input.generationPlan.slots[index],
            slotIndex: input.replacement?.slotIndexes[index] ?? index,
          },
        },
      });
    });
  });
  const answerOf = (row: Record<string, unknown>) =>
    (row.draft as { answerPayload: { acceptedAnswers: string[] } })
      .answerPayload.acceptedAnswers[0];
  const seedBatch = jest.fn();
  const enrich = jest.fn(async (input: Record<string, any>) => {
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
      },
      resolved: [],
      unresolved: [],
      tried: [`https://img.example/${answer}`],
    };
  });
  const jobs = {
    findById: async () => stored,
    checkpoint: jest.fn(async () => {
      if (!epochHeld) throw new LeaseLostError('job-1', 1);
    }),
    recordReplacementRounds: jest.fn(
      async ({ rounds }: { rounds: unknown[] }) => {
        stored.replacementRounds = structuredClone(rounds);
      },
    ),
    awaitReview: jest.fn(async () => undefined),
    releaseForRetry: jest.fn(async () => undefined),
    fail: jest.fn(async () => undefined),
    renew: jest.fn(async () => true),
    isCancellationRequested: async () => false,
    holdsLease: async () => epochHeld,
  };
  const service = new ContentEngineOrchestratorService(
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
          Object.assign(
            rows.find((row) => row._id === filter._id)!,
            update.$set,
          );
          return { matchedCount: 1 };
        },
      }),
    } as never,
    jobs as never,
    {
      hasLedgerEntry: async () => ledger.length > 0,
      reservationIds: async (_job: string, stage: string) =>
        stage === 'generation' ? ledger : [],
    } as never,
    {
      resolve: () => ({
        mechanicKey: 'bomb',
        worldKey: 'animals',
        scopeKey: 'birds',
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
    } as never,
    { generate } as never,
    {
      createSession: () => undefined,
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
      beginBatch: jest.fn(),
      seedBatch,
      screen: jest.fn((draft: unknown) =>
        options.repeats?.includes(answerOf({ draft }))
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
      ),
    } as never,
    { verify: async () => ({ state: 'SUPPORTED', claims: [] }) } as never,
    { evaluate: () => ({ preDraft: { blockers: [] } }) } as never,
    { judge: async () => ({ recommendation: 'PASS' }) } as never,
    undefined as never,
    {
      get: (key: string) =>
        ({
          CONTENT_ENGINE_ENABLED: 'true',
          ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
          ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
        })[key],
    } as never,
    { isAvailable: () => true, enrich } as never,
  );
  const run = (attempts = 1) =>
    service.run({
      jobId: 'job-1',
      leaseEpoch: attempts,
      attempts,
      mechanicKey: 'bomb',
      worldKey: 'animals',
      scopeKey: 'birds',
      targetCount: TARGET,
    } as never);
  return {
    run,
    rows,
    calls,
    jobs,
    stored,
    ledger,
    enrich,
    seedBatch,
    loseLease: () => (epochHeld = false),
    regainLease: () => (epochHeld = true),
    reviewable: () =>
      rows.filter((row) => row.status === 'awaiting_review').map(answerOf),
    ended: () =>
      jobs.awaitReview.mock.calls.at(-1)?.[0 as never] as unknown as {
        reason: string;
        shortfall?: unknown;
      },
  };
};

describe('replacement rounds', () => {
  it('asks for nothing more when the batch is whole', async () => {
    const job = world({ batches: [['صقر', 'نسر', 'بومة']] });
    await job.run();
    expect(job.calls).toHaveLength(1);
    expect(job.ended()).toEqual(
      expect.objectContaining({ reason: 'PHASE_1C_EVALUATION_COMPLETE' }),
    );
    expect(job.ended()).not.toHaveProperty('shortfall');
  });

  it('writes the dropped slots again, told what was just dropped', async () => {
    const job = world({
      batches: [['صقر', 'غراب', 'بومة'], ['هدهد']],
      noPicture: ['غراب'],
    });
    await job.run();
    expect(job.calls).toHaveLength(2);
    const [, round] = job.calls;
    expect(round.count).toBe(1);
    expect(round.replacement).toEqual({
      round: 1,
      firstOrdinal: 3,
      slotIndexes: [1],
    });
    expect(round.generationPlan).toMatchObject({
      count: 1,
      slots: [{ slotIndex: 0, familyKey: 'family-1' }],
    });
    expect(round.existingPrompts).toEqual(['صقر', 'غراب', 'بومة']);
    expect(job.reviewable()).toEqual(['صقر', 'بومة', 'هدهد']);
    expect(job.rows[1]).toMatchObject({ status: 'screened_reject' });
    expect(job.ended()).not.toHaveProperty('shortfall');
    // The ones that stand are put back into the batch comparison.
    expect(job.seedBatch.mock.calls.at(-1)![0]).toHaveLength(2);
  });

  it('looks once more for a missing picture, past what it already saw', async () => {
    const job = world({
      batches: [['صقر', 'غراب', 'بومة'], ['هدهد']],
      noPicture: ['غراب'],
    });
    await job.run();
    const looks = job.enrich.mock.calls
      .map(([input]) => input)
      .filter((input) => input.check.acceptedAnswers[0] === 'غراب');
    expect(looks).toHaveLength(2);
    expect(looks[0]).not.toHaveProperty('retryAfter');
    expect(looks[1].retryAfter).toEqual(['https://img.example/غراب']);
  });

  it('stops after two rounds and says how far it got, and why', async () => {
    const job = world({
      batches: [
        ['صقر', 'غ1', 'غ2'],
        ['غ3', 'غ4'],
        ['غ5', 'مكرر'],
      ],
      noPicture: ['غ1', 'غ2', 'غ3', 'غ4', 'غ5'],
      repeats: ['مكرر'],
    });
    await job.run();
    expect(job.calls).toHaveLength(3);
    expect(job.ended().shortfall).toEqual({
      target: 3,
      produced: 1,
      reason: 'missing_picture',
      stoppedBy: null,
    });
  });

  it('stops where the budget refuses, and keeps the good batch', async () => {
    const job = world({
      batches: [['صقر', 'غراب', 'بومة']],
      noPicture: ['غراب'],
      onGenerate: (call) => {
        if (call === 2) throw new BudgetExceededError('batch', 10, 1);
      },
    });
    await job.run();
    expect(job.jobs.releaseForRetry).not.toHaveBeenCalled();
    expect(job.jobs.fail).not.toHaveBeenCalled();
    expect(job.reviewable()).toEqual(['صقر', 'بومة']);
    expect(job.ended().shortfall).toEqual({
      target: 3,
      produced: 2,
      reason: 'missing_picture',
      stoppedBy: 'budget',
    });
  });

  it('says the real songs ran out, and that nothing was dropped', async () => {
    const job = world({
      batches: [['صقر', 'نسر']],
      onGenerate: (call) => {
        if (call === 2)
          throw new CandidateParseError('FIRST_NOTE_SONGS_EXHAUSTED', 'none');
      },
    });
    await job.run();
    expect(job.reviewable()).toEqual(['صقر', 'نسر']);
    expect(job.ended().shortfall).toEqual({
      target: 3,
      produced: 2,
      reason: 'used_up',
      stoppedBy: 'used_up',
    });
  });

  it.each([
    ['SONG_SOUND_SONGS_EXHAUSTED', 'used_up'],
    ['SONG_SOUND_STORE_INCOMPLETE', 'service_down'],
  ])('keeps the song questions made before %s', async (code, stoppedBy) => {
    const job = world({
      batches: [['صقر', 'نسر']],
      onGenerate: (call) => {
        if (call === 2) throw new CandidateParseError(code, 'none');
      },
    });
    await job.run();
    expect(job.jobs.fail).not.toHaveBeenCalled();
    expect(job.reviewable()).toEqual(['صقر', 'نسر']);
    expect(job.ended().shortfall).toMatchObject({
      target: 3,
      produced: 2,
      stoppedBy,
    });
  });

  it('does not write more questions into a search that is down', async () => {
    const job = world({
      batches: [['صقر', 'غراب', 'بومة']],
      noPicture: ['غراب'],
      mediaReason: 'MEDIA_DISCOVERY_UNAVAILABLE',
    });
    await job.run();
    expect(job.calls).toHaveLength(1);
    expect(job.ended().shortfall).toMatchObject({
      reason: 'service_down',
      stoppedBy: 'service_down',
    });
  });
});

describe('a replacement round whose server died', () => {
  it('carries on with the round’s own questions and buys nothing again', async () => {
    const job = world({
      batches: [['صقر', 'غراب', 'بومة'], ['هدهد']],
      noPicture: ['غراب'],
    });
    // The lease goes right after the round's candidates are written.
    job.jobs.recordReplacementRounds.mockImplementationOnce(
      async ({ rounds }: { rounds: unknown[] }) => {
        job.stored.replacementRounds = structuredClone(rounds);
        job.loseLease();
      },
    );
    await expect(job.run(1)).rejects.toBeInstanceOf(LeaseLostError);
    expect(job.rows.at(-1)).toMatchObject({ ordinal: 3, status: 'generated' });
    const looksBefore = job.enrich.mock.calls.length;

    job.regainLease();
    await job.run(2);
    expect(job.calls).toHaveLength(2);
    expect(job.reviewable()).toEqual(['صقر', 'بومة', 'هدهد']);
    expect(job.stored.replacementRounds).toHaveLength(1);
    expect(job.ended()).not.toHaveProperty('shortfall');
    // The first batch's pictures are not searched for again.
    expect(job.enrich.mock.calls.length - looksBefore).toBe(1);
  });

  const firstBatch = (): Row[] =>
    ['صقر', 'غراب', 'بومة'].map((answer, ordinal) => ({
      _id: `c${ordinal}`,
      candidateId: `c${ordinal}`,
      ordinal,
      status: ordinal === 1 ? 'screened_reject' : 'awaiting_review',
      findings:
        ordinal === 1
          ? [{ code: 'PICTURE_REQUIRED_NOT_FOUND', severity: 'blocking' }]
          : [],
      factVerification: { state: 'SUPPORTED' },
      compatibilityEvaluation: { preDraft: { blockers: [] } },
      qualityEvaluation: { recommendation: 'PASS' },
      draft: { answerPayload: { acceptedAnswers: [answer] } },
      authoring: { assignedSlot: { slotIndex: ordinal } },
    }));
  const round = { round: 1, firstOrdinal: 3, count: 1, slotIndexes: [1] };

  it('runs the same round when its paid call was never made', async () => {
    const job = world({
      batches: [['هدهد']],
      rows: firstBatch(),
      ledger: ['job-1:generation:1'],
      rounds: [round],
    });
    await job.run(2);
    expect(job.calls).toHaveLength(1);
    expect(job.calls[0].replacement).toMatchObject({
      round: 1,
      slotIndexes: [1],
    });
    expect(job.stored.replacementRounds).toHaveLength(1);
    expect(job.reviewable()).toEqual(['صقر', 'بومة', 'هدهد']);
  });

  it('never pays twice for a round whose reply was lost', async () => {
    const job = world({
      batches: [['هدهد']],
      rows: firstBatch(),
      ledger: ['job-1:generation:1', 'job-1:generation:r1:1'],
      rounds: [round],
    });
    await job.run(2);
    expect(job.calls).toHaveLength(0);
    expect(job.ended().shortfall).toEqual({
      target: 3,
      produced: 2,
      reason: 'missing_picture',
      stoppedBy: 'generation',
    });
  });

  it('still counts the rounds used before: two in all', async () => {
    const job = world({
      batches: [['غ2'], ['هدهد']],
      noPicture: ['غ2'],
      rows: firstBatch(),
      ledger: ['job-1:generation:1'],
      rounds: [
        { round: 1, firstOrdinal: 3, count: 1, slotIndexes: [1] },
        { round: 2, firstOrdinal: 4, count: 1, slotIndexes: [1] },
      ],
    });
    await job.run(2);
    expect(job.calls).toHaveLength(1);
    expect(job.calls[0].replacement.round).toBe(2);
    expect(job.ended().shortfall).toMatchObject({
      produced: 2,
      stoppedBy: null,
    });
  });
});

describe('recording a round', () => {
  it('is refused to a run that no longer holds the lease', async () => {
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 0 }),
    }));
    const service = new GenerationJobService(
      { updateOne } as never,
      { get: () => undefined } as never,
    );
    await expect(
      service.recordReplacementRounds({
        jobId: 'j',
        leaseEpoch: 4,
        rounds: [],
      }),
    ).rejects.toBeInstanceOf(LeaseLostError);
    expect(updateOne).toHaveBeenCalledWith(
      { _id: 'j', leaseEpoch: 4, status: 'leased' },
      expect.anything(),
    );
  });
});

describe('recording a spent balance', () => {
  it('adds it once, whichever run found it', async () => {
    const updateOne = jest.fn(() => ({ exec: async () => ({}) }));
    const service = new GenerationJobService(
      { updateOne } as never,
      { get: () => undefined } as never,
    );
    await service.recordCreditNotices('j', [
      { state: 'spent', service: 'serper' },
    ]);
    expect(updateOne).toHaveBeenCalledWith(
      { _id: 'j' },
      {
        $addToSet: {
          creditNotices: { $each: [{ service: 'serper', state: 'spent' }] },
        },
      },
    );
  });
});
