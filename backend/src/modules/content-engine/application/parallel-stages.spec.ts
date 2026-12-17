import {
  AmbiguousProviderOutcomeError,
  BudgetExceededError,
} from '../domain/content-engine.constants';
import { FACT_SOURCE_VERIFIED_BANK } from '../domain/family-bank';
import {
  candidateConcurrency,
  ENGINE_CANDIDATE_CONCURRENCY,
  runPool,
} from '../domain/run-pool';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';

type Row = Record<string, unknown> & { _id: string };

const LIVE = {
  CONTENT_ENGINE_ENABLED: 'true',
  ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
  ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
};
const tick = () => new Promise((done) => setTimeout(done, 1));
const supported = { state: 'SUPPORTED', claims: [] };

const picture = (photographOnly = false) => ({
  assignedSlot: {
    slotIndex: 0,
    familyKey: 'place',
    familyModality: 'image',
    evidenceType: 'image',
    imageAcquisition: 'retrieve',
  },
  mediaIntent: {
    slotKey: 'item-image',
    subject: 'a place',
    kind: 'place',
    mustNotShow: [],
    ...(photographOnly ? { photographOnly: true } : {}),
  },
});
const question = (id: string, over: Record<string, unknown> = {}): Row => ({
  _id: id,
  candidateId: id,
  ordinal: Number(id.replace(/\D/g, '')),
  status: 'generated',
  draft: { prompt: { ar: 'سؤال؟' } },
  factualClaims: ['claim'],
  authoring: {},
  ...over,
});

/** The orchestrator over rows that keep what is written to them. */
function engine(
  rows: Row[],
  parts: {
    verify?: jest.Mock;
    judge?: jest.Mock;
    evaluate?: jest.Mock;
    enrich?: jest.Mock;
    families?: unknown[];
    env?: Record<string, string>;
  } = {},
) {
  const verify = parts.verify ?? jest.fn(async () => supported);
  const judge =
    parts.judge ?? jest.fn(async () => ({ recommendation: 'PASS' }));
  const enrich =
    parts.enrich ??
    jest.fn(async () => ({ set: {}, resolved: [], unresolved: [] }));
  const awaitReview = jest.fn(async () => undefined);
  const releaseForRetry = jest.fn(async () => undefined);
  const env: Record<string, string> = { ...LIVE, ...parts.env };
  const service = new ContentEngineOrchestratorService(
    {
      find: () => ({
        sort: () => ({
          lean: () => ({ exec: async () => rows.map((row) => ({ ...row })) }),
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
    {
      checkpoint: async () => undefined,
      awaitReview,
      releaseForRetry,
      renew: async () => undefined,
      isCancellationRequested: async () => false,
      holdsLease: async () => true,
    } as never,
    {
      hasLedgerEntry: async () => false,
      reservationIds: async () => [],
    } as never,
    {
      resolve: () => ({
        mechanicKey: 'read-your-opponent',
        worldKey: 'w',
        scopeKey: 's',
        mechanic: '',
        historicalExemplars: '',
        contextHash: 'c'.repeat(64),
        canonicalFamilies: { families: parts.families ?? [] },
        effectiveRules: {
          version: 1,
          digest: 'd'.repeat(64),
          rules: [],
          resolved: [],
          conflicts: [],
          structuredSources: [],
        },
      }),
    } as never,
    { generate: jest.fn() } as never,
    {
      createSession: () => undefined,
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
      beginBatch: jest.fn(),
      seedBatch: jest.fn(),
      screen: () => ({ passed: true, findings: [] }),
    } as never,
    { verify } as never,
    {
      evaluate: parts.evaluate ?? (() => ({ preDraft: { blockers: [] } })),
    } as never,
    { judge } as never,
    undefined as never,
    { get: (key: string) => env[key] } as never,
    { isAvailable: () => true, enrich } as never,
  );
  const run = () =>
    service.run({
      jobId: 'job-1',
      leaseEpoch: 1,
      attempts: 1,
      mechanicKey: 'read-your-opponent',
      worldKey: 'w',
      scopeKey: 's',
      targetCount: rows.length,
    } as never);
  const planMedia = () =>
    (
      service as unknown as { planMedia: (job: unknown) => Promise<void> }
    ).planMedia({
      jobId: 'job-1',
      leaseEpoch: 1,
      mechanicKey: 'read-your-opponent',
      worldKey: 'w',
      scopeKey: 's',
    });
  return {
    run,
    planMedia,
    verify,
    judge,
    enrich,
    awaitReview,
    releaseForRetry,
  };
}

describe('the judge beside the fact check', () => {
  it('runs while the facts are still being checked', async () => {
    let judged!: () => void;
    const judging = new Promise<void>((done) => (judged = done));
    const rows = [question('q1')];
    // Deadlocks, and times out, if the judge waits for the fact check.
    const { run } = engine(rows, {
      verify: jest.fn(async () => {
        await judging;
        return supported;
      }),
      judge: jest.fn(async () => {
        judged();
        return { recommendation: 'PASS' };
      }),
    });
    await run();
    expect(rows[0]).toMatchObject({
      status: 'awaiting_review',
      factVerification: supported,
      qualityEvaluation: { recommendation: 'PASS' },
    });
  });

  it.each([
    ['a spent budget', new BudgetExceededError('batch', 1, 0)],
    ['an unknown outcome', new AmbiguousProviderOutcomeError('quality', 'x')],
    ['any other failure', new Error('socket hang up')],
  ])('sends the question on unjudged after %s', async (_name, failure) => {
    const rows = [question('q1'), question('q2')];
    const { run, awaitReview, releaseForRetry } = engine(rows, {
      judge: jest.fn(async () => {
        throw failure;
      }),
    });
    await run();
    expect(releaseForRetry).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalled();
    for (const row of rows) {
      expect(row).toMatchObject({
        status: 'awaiting_review',
        qualityEvaluation: { error: expect.any(String) },
      });
    }
  });

  it('keeps a contradicted question blocked, whatever the judge says', async () => {
    const rows = [question('q1')];
    const { run } = engine(rows, {
      verify: jest.fn(async () => ({ state: 'CONTRADICTED', claims: [] })),
      judge: jest.fn(async () => {
        await tick();
        return { recommendation: 'PASS' };
      }),
    });
    await run();
    expect(rows[0].status).toBe('fact_blocked');
  });

  it('spends nothing on a question the free checks blocked', async () => {
    const rows = [question('q1')];
    const { run, verify, judge, enrich } = engine(rows, {
      evaluate: jest.fn(() => ({ preDraft: { blockers: ['NO'] } })),
    });
    await run();
    expect(rows[0].status).toBe('screened_reject');
    expect(verify).not.toHaveBeenCalled();
    expect(judge).not.toHaveBeenCalled();
    expect(enrich).not.toHaveBeenCalled();
  });

  it('finishes one judgement before the rest, so they read its cache', async () => {
    const order: string[] = [];
    const rows = [1, 2, 3].map((n) => question(`q${n}`));
    const { run } = engine(rows, {
      judge: jest.fn(async ({ candidateId }: { candidateId: string }) => {
        order.push(`start ${candidateId}`);
        await tick();
        order.push(`end ${candidateId}`);
        return { recommendation: 'PASS' };
      }),
    });
    await run();
    expect(order.slice(0, 4)).toEqual([
      'start q1',
      'end q1',
      'start q2',
      'start q3',
    ]);
  });

  it('still looks for the picture of a question it would reject', async () => {
    const rows = [question('q1', { authoring: picture() })];
    const { run, enrich } = engine(rows, {
      judge: jest.fn(async () => ({ recommendation: 'REJECT' })),
      enrich: jest.fn(async () => ({
        set: {
          mediaPlan: [
            {
              slotKey: 'item-image',
              purpose: 'gameplay',
              required: true,
              status: 'resolved',
              asset: { url: '/a.jpg' },
            },
          ],
        },
        resolved: ['item-image'],
        unresolved: [],
      })),
    });
    await run();
    expect(enrich).toHaveBeenCalledTimes(1);
    expect(rows[0]).toMatchObject({
      status: 'awaiting_review',
      qualityEvaluation: { recommendation: 'REJECT' },
      mediaPlan: [{ status: 'resolved' }],
    });
  });
});

describe('facts a bank already holds', () => {
  const bank = (readings?: unknown[]) => [
    {
      familyKey: 'f',
      bank: [{ key: 'e', brief: 'b', ...(readings ? { readings } : {}) }],
    },
  ];
  const banked = () =>
    question('q1', {
      authoring: { familyBankEntry: 'e', assignedSlot: { familyKey: 'f' } },
    });

  it('are not searched for, and the question says why', async () => {
    const rows = [banked()];
    const { run, verify } = engine(rows, {
      families: bank([{ source: 'S', quote: 'Q', url: 'https://s.example' }]),
    });
    await run();
    expect(verify).not.toHaveBeenCalled();
    expect(rows[0].factVerification).toMatchObject({
      state: 'SUPPORTED',
      claims: [{ reason: FACT_SOURCE_VERIFIED_BANK, attempts: 0 }],
    });
  });

  it('are searched for when the entry names no source', async () => {
    const { run, verify } = engine([banked()], { families: bank() });
    await run();
    expect(verify).toHaveBeenCalledTimes(1);
  });

  it('cover a pinned song, and not a clue the model wrote', async () => {
    const rows = [
      question('q1', { authoring: { pinnedSong: 'a', factsFromBank: true } }),
      question('q2', { authoring: { pinnedSong: 'b' } }),
    ];
    const { run, verify } = engine(rows);
    await run();
    expect(verify).toHaveBeenCalledTimes(1);
    expect(rows[0].factVerification).toMatchObject({
      claims: [{ reason: FACT_SOURCE_VERIFIED_BANK }],
    });
  });
});

describe('media lookups', () => {
  const inFlight = () => {
    let now = 0;
    const seen = { most: 0 };
    const enrich = jest.fn(
      async ({ check }: { check: { candidateId: string } }) => {
        now += 1;
        seen.most = Math.max(seen.most, now);
        // The later question finishes first.
        await new Promise((done) =>
          setTimeout(done, 20 - Number(check.candidateId.slice(1))),
        );
        now -= 1;
        return {
          set: {
            mediaPlan: [
              {
                slotKey: 'item-image',
                purpose: 'gameplay',
                required: true,
                status: 'resolved',
                asset: {
                  url: `/${check.candidateId}.jpg`,
                  sha256: check.candidateId,
                },
              },
            ],
          },
          resolved: ['item-image'],
          unresolved: [],
        };
      },
    );
    return { enrich, seen };
  };
  const rowsOf = (count: number, photographOnly = false) =>
    Array.from({ length: count }, (_, n) =>
      question(`q${n + 1}`, {
        status: 'awaiting_review',
        authoring: picture(photographOnly),
      }),
    );

  it.each([
    [{}, 4],
    [{ [ENGINE_CANDIDATE_CONCURRENCY]: '2' }, 2],
    [{ [ENGINE_CANDIDATE_CONCURRENCY]: '1' }, 1],
  ])('run together up to the limit (%o)', async (env, most) => {
    const { enrich, seen } = inFlight();
    const rows = rowsOf(6);
    await engine(rows, { enrich, env }).planMedia();
    expect(seen.most).toBe(most);
    // Each question has its own picture, whichever came back first.
    expect(rows.map((row) => row.mediaPlan)).toEqual(
      rows.map((row) => [
        expect.objectContaining({
          asset: expect.objectContaining({ url: `/${row._id}.jpg` }),
        }),
      ]),
    );
  });

  it('take turns where a batch may not repeat a photograph', async () => {
    const { enrich, seen } = inFlight();
    await engine(rowsOf(3, true), { enrich }).planMedia();
    expect(seen.most).toBe(1);
    expect(enrich.mock.calls.map(([{ check }]) => check.candidateId)).toEqual([
      'q1',
      'q2',
      'q3',
    ]);
  });
});

describe('runPool', () => {
  it('starts nothing new after a failure, and waits for what is running', async () => {
    const done: string[] = [];
    await expect(
      runPool(
        [
          async () => {
            throw new Error('first');
          },
          async () => {
            await tick();
            done.push('second');
          },
          async () => {
            done.push('third');
          },
        ],
        2,
      ),
    ).rejects.toThrow('first');
    expect(done).toEqual(['second']);
  });

  it('reads a sane limit', () => {
    const of = (value?: string) => candidateConcurrency({ get: () => value });
    expect([of(), of('0'), of('x'), of('3'), of('500')]).toEqual([
      4, 4, 4, 3, 10,
    ]);
  });
});
