import {
  AmbiguousProviderOutcomeError,
  BudgetExceededError,
} from '../domain/content-engine.constants';
import { FACT_SOURCE_VERIFIED_BANK } from '../domain/family-bank';
import {
  candidateConcurrency,
  ENGINE_CANDIDATE_CONCURRENCY,
  runPool,
  runTogether,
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
    cancelled?: () => boolean;
    holdsLease?: () => boolean;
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
      isCancellationRequested: async () => parts.cancelled?.() ?? false,
      cancelLeased: async () => undefined,
      holdsLease: async () => parts.holdsLease?.() ?? true,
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
  const planMedia = (options?: { firstOrdinal: number }) =>
    (
      service as unknown as {
        planMedia: (job: unknown, options?: unknown) => Promise<void>;
      }
    ).planMedia(
      {
        jobId: 'job-1',
        leaseEpoch: 1,
        mechanicKey: 'read-your-opponent',
        worldKey: 'w',
        scopeKey: 's',
      },
      options,
    );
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

describe('the fact check of several questions', () => {
  const watched = (result: (id: string) => unknown = () => supported) => {
    let now = 0;
    const seen = { most: 0, ids: [] as string[] };
    const verify = jest.fn(
      async (_claims: string[], { candidateId }: { candidateId: string }) => {
        seen.ids.push(candidateId);
        seen.most = Math.max(seen.most, ++now);
        // The later question finishes first.
        await new Promise((done) =>
          setTimeout(done, 12 - Number(candidateId.slice(1))),
        );
        now -= 1;
        return result(candidateId);
      },
    );
    return { verify, seen };
  };
  const ten = () => Array.from({ length: 10 }, (_, n) => question(`q${n + 1}`));

  it.each([
    [{}, 4],
    [{ [ENGINE_CANDIDATE_CONCURRENCY]: '1' }, 1],
  ])('runs up to the setting together (%o)', async (env, most) => {
    const { verify, seen } = watched((id) =>
      id === 'q3'
        ? { state: 'CONTRADICTED', claims: [], of: id }
        : { ...supported, of: id },
    );
    const rows = ten();
    await engine(rows, { verify, env }).run();
    expect(seen.most).toBe(most);
    expect(verify).toHaveBeenCalledTimes(10);
    // Each verdict is on its own question, and only the wrong one is blocked.
    for (const row of rows) {
      expect(row.factVerification).toMatchObject({ of: row._id });
      expect(row.status).toBe(
        row._id === 'q3' ? 'fact_blocked' : 'awaiting_review',
      );
    }
  });

  it('starts no new question once the job is cancelled', async () => {
    let cancelled = false;
    const { verify, seen } = watched((id) => {
      if (id === 'q4') cancelled = true;
      return supported;
    });
    await engine(ten(), { verify, cancelled: () => cancelled }).run();
    expect(seen.ids.sort()).toEqual(['q1', 'q2', 'q3', 'q4']);
  });

  it('writes nothing and starts nothing after the lease is lost', async () => {
    let held = true;
    const { verify, seen } = watched((id) => {
      if (id === 'q4') held = false;
      return supported;
    });
    const rows = ten();
    await engine(rows, { verify, holdsLease: () => held })
      .run()
      .catch(() => undefined);
    expect(seen.ids.length).toBe(4);
    expect(rows.filter((row) => row.factVerification)).toEqual([]);
  });

  it('goes on from the claims a stopped run had checked', async () => {
    const known = { claim: 'claim', state: 'SUPPORTED', evidence: [] };
    const rows = [
      question('q1', { status: 'screened_pass', factProgress: [known] }),
      question('q2', {
        status: 'screened_pass',
        factVerification: { ...supported, before: true },
      }),
    ];
    const verify = jest.fn(
      async (
        _claims: string[],
        context: { onChecked: (r: unknown[]) => Promise<void> },
      ) => {
        await context.onChecked([known, known]);
        expect(rows[0].factProgress).toEqual([known, known]);
        return supported;
      },
    );
    await engine(rows, { verify: verify as never }).run();
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls[0][1]).toMatchObject({ checked: [known] });
    expect(rows[0]).toMatchObject({
      factVerification: supported,
      factProgress: [],
    });
    expect(rows[1].factVerification).toMatchObject({ before: true });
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

  /** A real-photo question about this animal, in one family. */
  const animal = (
    id: string,
    name: string,
    over: Record<string, unknown> = {},
  ) =>
    question(id, {
      status: 'awaiting_review',
      authoring: {
        ...picture(true),
        catalogAnswer: { status: 'matched', answer: name },
      },
      ...over,
    });
  const holding = (url: string, sha256 = url) => ({
    set: {
      mediaPlan: [
        {
          slotKey: 'item-image',
          purpose: 'gameplay',
          required: true,
          status: 'resolved',
          asset: { url, sha256 },
          provenance: { sourceUrl: url },
        },
      ],
    },
    resolved: ['item-image'],
    unresolved: [],
  });

  it('run together for the real photos of different animals', async () => {
    const { enrich, seen } = inFlight();
    const rows = ['أسد', 'نمر', 'فيل', 'زرافة', 'دب'].map((name, n) =>
      animal(`q${n + 1}`, name),
    );
    await engine(rows, { enrich }).planMedia();
    expect(seen.most).toBe(4);
    expect(rows.map((row) => row.status)).toEqual(
      rows.map(() => 'awaiting_review'),
    );
  });

  it('take turns for one animal, and spend nothing on its second picture', async () => {
    const { enrich, seen } = inFlight();
    const rows = [animal('q1', 'أسد'), animal('q2', 'أسد')];
    await engine(rows, { enrich }).planMedia();
    expect(seen.most).toBe(1);
    expect(enrich).toHaveBeenCalledTimes(1);
    expect(rows[1]).toMatchObject({ status: 'screened_reject' });
    expect(String(rows[1].failureReason)).toContain('REPEATED_IN_BATCH');
  });

  it('still look for the second of one animal when the first found nothing', async () => {
    const enrich = jest
      .fn()
      .mockResolvedValueOnce({
        set: {},
        resolved: [],
        unresolved: ['item-image'],
      })
      .mockResolvedValue(holding('/second.jpg'));
    const rows = [animal('q1', 'أسد'), animal('q2', 'أسد')];
    await engine(rows, { enrich }).planMedia();
    expect(rows[0].status).toBe('screened_reject');
    expect(rows[1].status).toBe('awaiting_review');
  });

  it('let one question take a file, and give it back when it is not used', async () => {
    type Given = {
      claimSources: (urls: string[]) => boolean;
      releaseSources: (urls: string[]) => void;
    };
    const said: Record<string, boolean[]> = {};
    const enrich = jest.fn(
      async (given: Given & { check: { candidateId: string } }) => {
        const { candidateId: id } = given.check;
        if (id === 'q1') {
          said[id] = [given.claimSources(['/same.jpg'])];
          await new Promise((done) => setTimeout(done, 15));
          given.releaseSources(['/same.jpg']);
          return holding('/one.jpg');
        }
        await tick();
        said[id] = [given.claimSources(['/other.jpg', '/same.jpg'])];
        await new Promise((done) => setTimeout(done, 30));
        said[id].push(given.claimSources(['/same.jpg']));
        return holding('/same.jpg');
      },
    );
    await engine([animal('q1', 'أسد'), animal('q2', 'نمر')], {
      enrich: enrich as never,
    }).planMedia();
    expect(said).toEqual({ q1: [true], q2: [false, true] });
  });

  it('park the second of two animals that ended with one file', async () => {
    const enrich = jest.fn(
      async ({ check }: { check: { candidateId: string } }) =>
        holding(`/${check.candidateId}.jpg`, 'same-bytes'),
    );
    const rows = [animal('q1', 'أسد'), animal('q2', 'نمر')];
    await engine(rows, { enrich }).planMedia();
    expect(rows.map((row) => row.status).sort()).toEqual([
      'awaiting_review',
      'screened_reject',
    ]);
  });

  it('know every picture an earlier round attached before they look', async () => {
    const enrich = jest.fn(async () => holding('/new.jpg'));
    const settled = animal('q2', 'أسد', {
      status: 'awaiting_review',
      mediaPlan: holding('/old.jpg').set.mediaPlan,
      draft: { prompt: { ar: '؟' } },
    });
    const rows = [animal('q3', 'أسد'), animal('q4', 'نمر'), settled];
    await engine(rows, { enrich }).planMedia({ firstOrdinal: 3 });
    expect(enrich).toHaveBeenCalledTimes(1);
    expect(enrich).toHaveBeenCalledWith(
      expect.objectContaining({ excludeSourceUrls: ['/old.jpg'] }),
    );
    expect(rows[0].status).toBe('screened_reject');
  });
});

describe('runTogether', () => {
  it('never lets more than the limit in, and lets the next in after a failure', async () => {
    const inTurn = runTogether(2);
    let now = 0;
    let most = 0;
    const results = await Promise.allSettled(
      [1, 2, 3, 4, 5].map((n) =>
        inTurn(async () => {
          most = Math.max(most, ++now);
          await tick();
          now -= 1;
          if (n === 2) throw new Error('two');
          return n;
        }),
      ),
    );
    expect(most).toBe(2);
    expect(results.map((result) => result.status)).toEqual([
      'fulfilled',
      'rejected',
      'fulfilled',
      'fulfilled',
      'fulfilled',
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
