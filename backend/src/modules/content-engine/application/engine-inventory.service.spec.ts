import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  EngineInventoryService,
  STALL_THRESHOLD_MS,
  humanApprovedByMechanic,
  isStalled,
} from './engine-inventory.service';
import {
  explainEngineReason,
  isSetupProblem,
} from '../domain/engine-job-explanation';

const NOW = new Date('2026-12-04T12:00:00.000Z');
const minutesAgo = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000);

const mechanic = (mechanicKey: string, eligible = true) => ({
  mechanicKey,
  eligible,
});

const options = {
  limits: { minTargetCount: 1, maxTargetCount: 40 },
  engine: { submissionReady: true, blockedCode: null, blockedReason: null },
  mechanics: [
    { mechanicKey: 'read-your-opponent', name: 'اقرأ خصمك' },
    { mechanicKey: 'closest', name: 'مين أقرب' },
    { mechanicKey: 'bomb', name: 'القنبلة' },
  ],
  worlds: [
    {
      worldKey: 'football',
      scopes: [
        {
          scopeKey: 'saudi-league',
          name: 'الدوري السعودي',
          mechanics: [
            mechanic('read-your-opponent'),
            mechanic('closest'),
            mechanic('bomb', false),
          ],
        },
        {
          scopeKey: 'world-cup',
          name: 'كأس العالم',
          mechanics: [mechanic('read-your-opponent')],
        },
      ],
    },
    {
      worldKey: 'anime',
      scopes: [
        {
          scopeKey: 'naruto',
          name: 'ناروتو',
          mechanics: [mechanic('closest')],
        },
      ],
    },
  ],
};

const family = (byMechanic: Record<string, number>) => ({
  byMechanic: Object.fromEntries(
    Object.entries(byMechanic).map(([key, humanApprovedCount]) => [
      key,
      { humanApprovedCount },
    ]),
  ),
});

const job = (
  id: string,
  target: [string, string, string],
  fields: Record<string, unknown>,
) => ({
  _id: new Types.ObjectId(id),
  worldKey: target[0],
  scopeKey: target[1],
  mechanicKey: target[2],
  targetCount: 20,
  attempts: 1,
  cancellationRequested: false,
  awaitingReviewReason: null,
  lastError: null,
  leaseExpiresAt: null,
  createdAt: minutesAgo(120),
  ...fields,
});

const JOB_STALLED = '64b7f0c2a1b2c3d4e5f60001';
const JOB_FAILED = '64b7f0c2a1b2c3d4e5f60002';
const JOB_RUNNING = '64b7f0c2a1b2c3d4e5f60003';

const build = (
  overrides: {
    coverage?: (input: { worldKey: string; scopeKey: string }) => unknown;
    latest?: unknown[];
    progress?: unknown[];
    pending?: unknown[];
    pendingJobs?: unknown[];
    engine?: Record<string, unknown>;
  } = {},
) => {
  const latest = overrides.latest ?? [];
  const jobs = {
    aggregate: jest.fn(() => ({
      exec: async () => latest.map((row) => ({ job: row })),
    })),
    find: jest.fn(() => ({
      select: () => ({
        lean: () => ({ exec: async () => overrides.pendingJobs ?? [] }),
      }),
    })),
  };
  const candidates = {
    aggregate: jest.fn((pipeline: Array<{ $match?: unknown }>) => ({
      exec: async () =>
        (pipeline[0].$match as { reviewStatus?: string }).reviewStatus
          ? (overrides.pending ?? [])
          : (overrides.progress ?? []),
    })),
  };
  const admin = {
    options: jest.fn(async () => ({
      ...options,
      engine: { ...options.engine, ...overrides.engine },
    })),
  };
  const coverage = {
    getCoverage: jest.fn(
      async (input: { worldKey: string; scopeKey: string }) =>
        overrides.coverage?.(input) ?? {
          families: {},
          unclassified: family({}),
        },
    ),
  };
  const service = new EngineInventoryService(
    jobs as never,
    candidates as never,
    admin as never,
    coverage as never,
  );
  return { service, coverage, jobs, candidates };
};

describe('humanApprovedByMechanic', () => {
  it('counts every family under each mechanic, not one family per best-fit mechanic', () => {
    const counts = humanApprovedByMechanic({
      families: {
        'shirt-season': family({ 'read-your-opponent': 4, closest: 2 }),
        'top-scorer': family({ 'read-your-opponent': 3 }),
      },
      unclassified: family({ closest: 1 }),
    } as never);
    expect(counts.get('read-your-opponent')).toBe(7);
    expect(counts.get('closest')).toBe(3);
    expect(counts.get('bomb')).toBeUndefined();
  });
});

describe('isStalled', () => {
  it('flags a queued or leased batch quiet for longer than the threshold', () => {
    const quiet = new Date(NOW.getTime() - STALL_THRESHOLD_MS - 1);
    expect(isStalled({ status: 'queued' }, quiet, NOW)).toBe(true);
    expect(isStalled({ status: 'leased' }, quiet, NOW)).toBe(true);
    expect(isStalled({ status: 'queued' }, null, NOW)).toBe(true);
  });

  it('leaves a recently active batch and any settled batch alone', () => {
    expect(isStalled({ status: 'leased' }, minutesAgo(2), NOW)).toBe(false);
    expect(isStalled({ status: 'failed' }, minutesAgo(600), NOW)).toBe(false);
    expect(isStalled({ status: 'awaiting_review' }, minutesAgo(600), NOW)).toBe(
      false,
    );
  });
});

describe('explainEngineReason', () => {
  it('gives a setup error its code and a one-sentence Arabic fix', () => {
    const pricing = explainEngineReason(
      'No configured pricing for openrouter/anthropic/claude-haiku-5.5; refusing to reserve budget',
    );
    expect(pricing).toMatchObject({ code: 'PRICING_NOT_CONFIGURED' });
    expect(pricing?.fix).toMatch(/سعر/);
    expect(isSetupProblem(pricing?.code)).toBe(true);
    expect(
      explainEngineReason(
        'PROVIDER_CREDENTIALS_MISSING: OPENROUTER_API_KEY is required',
      ),
    ).toMatchObject({ code: 'PROVIDER_CREDENTIALS_MISSING' });
  });

  it('explains run failures in Arabic without inventing a fix', () => {
    const lapsed = explainEngineReason(
      'attempt limit reached after lease expiry',
    );
    expect(lapsed).toMatchObject({ code: 'ATTEMPT_LIMIT_REACHED', fix: null });
    expect(lapsed?.message).toMatch(/[؀-ۿ]/);
    expect(
      explainEngineReason('PLANNER_FAILURE: NO_SLOTS - nothing fits'),
    ).toMatchObject({ code: 'PLANNER_FAILURE' });
  });

  it('keeps an unknown reason visible instead of hiding it', () => {
    expect(explainEngineReason('something odd happened')).toEqual({
      code: 'UNKNOWN',
      message: 'تعثّرت الدفعة لسبب تقني.',
      fix: null,
      raw: 'something odd happened',
    });
    expect(explainEngineReason(null)).toBeNull();
    expect(explainEngineReason('   ')).toBeNull();
  });
});

describe('EngineInventoryService.inventory', () => {
  it('returns one row per eligible target, counted per mechanic, thinnest first', async () => {
    const { service, coverage } = build({
      coverage: ({ scopeKey }) =>
        scopeKey === 'saudi-league'
          ? {
              families: {
                a: family({ 'read-your-opponent': 9, closest: 1 }),
                b: family({ closest: 2 }),
              },
              unclassified: family({ 'read-your-opponent': 1 }),
            }
          : scopeKey === 'world-cup'
            ? {
                families: { a: family({ 'read-your-opponent': 5 }) },
                unclassified: family({}),
              }
            : { families: {}, unclassified: family({}) },
    });
    const result = await service.inventory({ now: NOW });
    expect(
      result.rows.map((row) => [row.scopeKey, row.mechanicKey, row.approved]),
    ).toEqual([
      ['naruto', 'closest', 0],
      ['saudi-league', 'closest', 3],
      ['world-cup', 'read-your-opponent', 5],
      ['saudi-league', 'read-your-opponent', 10],
    ]);
    // The ineligible bomb target is not a row; each Scope is read once.
    expect(result.rows.some((row) => row.mechanicKey === 'bomb')).toBe(false);
    expect(coverage.getCoverage).toHaveBeenCalledTimes(3);
    expect(result.rows[1]).toMatchObject({
      scopeName: 'الدوري السعودي',
      mechanicName: 'مين أقرب',
      awaitingReview: 0,
      latestJob: null,
      unreadableReason: null,
    });
    expect(result.limits.maxTargetCount).toBe(40);
    expect(result).not.toHaveProperty('targetCount');
  });

  it('reports a Scope it cannot count as unreadable, never as zero', async () => {
    const { service } = build({
      coverage: ({ scopeKey }) => {
        if (scopeKey === 'world-cup')
          throw new Error('Historical coverage items exceed safety limit');
        return { families: {}, unclassified: family({}) };
      },
    });
    const result = await service.inventory({
      worldKey: 'football',
      now: NOW,
    });
    const worldCup = result.rows.find((row) => row.scopeKey === 'world-cup');
    expect(worldCup).toMatchObject({
      approved: null,
      unreadableReason: 'Historical coverage items exceed safety limit',
    });
    expect(result.rows[result.rows.length - 1]).toBe(worldCup);
    expect(result.unreadable).toEqual([
      {
        worldKey: 'football',
        scopeKey: 'world-cup',
        reason: 'Historical coverage items exceed safety limit',
      },
    ]);
    expect(result.rows.every((row) => row.worldKey === 'football')).toBe(true);
  });

  it('refuses an unknown World', async () => {
    const { service } = build();
    await expect(
      service.inventory({ worldKey: 'nope', now: NOW }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('shows the latest batch with progress, stalls and Arabic failures', async () => {
    const { service } = build({
      latest: [
        job(JOB_STALLED, ['football', 'saudi-league', 'read-your-opponent'], {
          status: 'queued',
          updatedAt: minutesAgo(300),
          lastError: 'socket hang up',
        }),
        job(JOB_FAILED, ['football', 'saudi-league', 'closest'], {
          status: 'failed',
          updatedAt: minutesAgo(30),
          lastError:
            'No configured pricing for openrouter/x; refusing to reserve budget',
        }),
        job(JOB_RUNNING, ['football', 'world-cup', 'read-your-opponent'], {
          status: 'leased',
          updatedAt: minutesAgo(30),
          leaseExpiresAt: new Date(NOW.getTime() + 60_000),
        }),
      ],
      progress: [
        { _id: JOB_STALLED, generated: 6, lastWriteAt: minutesAgo(200) },
        // A candidate written a minute ago is progress, whatever the job row says.
        { _id: JOB_RUNNING, generated: 7, lastWriteAt: minutesAgo(1) },
      ],
    });
    const rows = (await service.inventory({ now: NOW })).rows;
    const byTarget = (scopeKey: string, mechanicKey: string) =>
      rows.find((r) => r.scopeKey === scopeKey && r.mechanicKey === mechanicKey)
        ?.latestJob;

    expect(byTarget('saudi-league', 'read-your-opponent')).toMatchObject({
      jobId: JOB_STALLED,
      status: 'queued',
      phase: 'stalled',
      stalled: true,
      resumable: true,
      generated: 6,
      targetCount: 20,
      lastError: { code: 'PROVIDER_TIMEOUT' },
      lastProgressAt: minutesAgo(200).toISOString(),
    });
    expect(byTarget('saudi-league', 'closest')).toMatchObject({
      phase: 'failed',
      stalled: false,
      resumable: false,
      generated: 0,
      lastError: { code: 'PRICING_NOT_CONFIGURED' },
    });
    expect(byTarget('saudi-league', 'closest')?.lastError?.fix).not.toBeNull();
    expect(byTarget('world-cup', 'read-your-opponent')).toMatchObject({
      phase: 'running',
      stalled: false,
      generated: 7,
    });
  });

  it('treats a batch handed over for any reason but a finished run as a failure', async () => {
    const { service } = build({
      latest: [
        job(JOB_FAILED, ['anime', 'naruto', 'closest'], {
          status: 'awaiting_review',
          updatedAt: minutesAgo(30),
          awaitingReviewReason: 'PLANNER_FAILURE: NO_SLOTS - nothing fits',
        }),
        job(JOB_RUNNING, ['football', 'world-cup', 'read-your-opponent'], {
          status: 'awaiting_review',
          updatedAt: minutesAgo(30),
          awaitingReviewReason: 'PHASE_1C_EVALUATION_COMPLETE',
        }),
      ],
    });
    const rows = (await service.inventory({ now: NOW })).rows;
    expect(rows.find((r) => r.scopeKey === 'naruto')?.latestJob).toMatchObject({
      phase: 'failed',
      lastError: { code: 'PLANNER_FAILURE' },
    });
    expect(
      rows.find((r) => r.scopeKey === 'world-cup')?.latestJob,
    ).toMatchObject({ phase: 'done', lastError: null });
  });

  it('counts candidates awaiting a decision per target', async () => {
    const { service } = build({
      pending: [
        { _id: JOB_STALLED, count: 4 },
        { _id: JOB_FAILED, count: 2 },
        { _id: JOB_RUNNING, count: 5 },
      ],
      pendingJobs: [
        {
          _id: new Types.ObjectId(JOB_STALLED),
          worldKey: 'football',
          scopeKey: 'saudi-league',
          mechanicKey: 'closest',
        },
        {
          _id: new Types.ObjectId(JOB_FAILED),
          worldKey: 'football',
          scopeKey: 'saudi-league',
          mechanicKey: 'closest',
        },
        {
          _id: new Types.ObjectId(JOB_RUNNING),
          worldKey: 'anime',
          scopeKey: 'naruto',
          mechanicKey: 'closest',
        },
      ],
    });
    const rows = (await service.inventory({ now: NOW })).rows;
    expect(
      rows.find(
        (r) => r.scopeKey === 'saudi-league' && r.mechanicKey === 'closest',
      )?.awaitingReview,
    ).toBe(6);
    expect(rows.find((r) => r.scopeKey === 'naruto')?.awaitingReview).toBe(5);
    expect(rows.find((r) => r.scopeKey === 'world-cup')?.awaitingReview).toBe(
      0,
    );
  });

  it('says in Arabic why a new batch cannot be submitted', async () => {
    const { service } = build({
      engine: {
        submissionReady: false,
        blockedCode: 'PRICING_NOT_CONFIGURED',
        blockedReason:
          'No configured pricing for openrouter/anthropic/claude-haiku-5.5; refusing to reserve budget',
      },
    });
    const { engine } = await service.inventory({ now: NOW });
    expect(engine.submissionReady).toBe(false);
    expect(engine.problem).toMatchObject({ code: 'PRICING_NOT_CONFIGURED' });
    expect(engine.problem?.fix).toBeTruthy();
  });
});
