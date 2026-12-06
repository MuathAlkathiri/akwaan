import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  COUNT_CACHE_MS,
  COUNT_CONCURRENCY,
  DEFAULT_CELL_TARGET,
  EngineInventoryService,
  summarize,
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
      runtimeWorldId: '64b7f0c2a1b2c3d4e5f6aaaa',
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
      runtimeWorldId: null,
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

describe('EngineInventoryService speed', () => {
  const manyScopes = (count: number) => ({
    ...options,
    worlds: [
      {
        worldKey: 'football',
        scopes: Array.from({ length: count }, (_, i) => ({
          scopeKey: `scope-${i}`,
          name: null,
          mechanics: [mechanic('read-your-opponent'), mechanic('closest')],
        })),
      },
    ],
  });

  const harness = (scopeCount: number) => {
    let inFlight = 0;
    let maxInFlight = 0;
    const getCoverage = jest.fn(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight -= 1;
      return { families: {}, unclassified: family({ closest: 1 }) };
    });
    let latest: unknown[] = [];
    const service = new EngineInventoryService(
      {
        aggregate: jest.fn(() => ({
          exec: async () => latest.map((row) => ({ job: row })),
        })),
        find: jest.fn(),
      } as never,
      { aggregate: jest.fn(() => ({ exec: async () => [] })) } as never,
      { options: jest.fn(async () => manyScopes(scopeCount)) } as never,
      { getCoverage } as never,
    );
    return {
      service,
      getCoverage,
      maxInFlight: () => maxInFlight,
      setLatest: (rows: unknown[]) => (latest = rows),
    };
  };

  it('reads Scopes with bounded concurrency, once each', async () => {
    const h = harness(10);
    const result = await h.service.inventory({ now: NOW });
    expect(h.getCoverage).toHaveBeenCalledTimes(10);
    expect(h.maxInFlight()).toBe(COUNT_CONCURRENCY);
    expect(result.rows).toHaveLength(20);
  });

  it('reuses approved counts within the cache window and recounts after it', async () => {
    const h = harness(3);
    await h.service.inventory({ now: NOW });
    await h.service.inventory({
      now: new Date(NOW.getTime() + COUNT_CACHE_MS - 1),
    });
    expect(h.getCoverage).toHaveBeenCalledTimes(3);
    await h.service.inventory({
      now: new Date(NOW.getTime() + COUNT_CACHE_MS + 1),
    });
    expect(h.getCoverage).toHaveBeenCalledTimes(6);
  });

  it('shares a count already being taken instead of starting another', async () => {
    const h = harness(3);
    await Promise.all([
      h.service.inventory({ now: NOW }),
      h.service.inventory({ now: NOW }),
    ]);
    expect(h.getCoverage).toHaveBeenCalledTimes(3);
  });

  it('keeps batch progress live while counts are cached', async () => {
    const h = harness(1);
    await h.service.inventory({ now: NOW });
    h.setLatest([
      job(JOB_RUNNING, ['football', 'scope-0', 'closest'], {
        status: 'leased',
        updatedAt: minutesAgo(1),
        leaseExpiresAt: new Date(NOW.getTime() + 60_000),
      }),
    ]);
    const later = await h.service.inventory({
      now: new Date(NOW.getTime() + 1_000),
    });
    expect(h.getCoverage).toHaveBeenCalledTimes(1);
    expect(
      later.rows.find((r) => r.mechanicKey === 'closest')?.latestJob,
    ).toMatchObject({ jobId: JOB_RUNNING, phase: 'running' });
  });

  it('projects only the row fields before grouping the latest jobs', async () => {
    const { service, jobs } = build();
    await service.inventory({ now: NOW });
    const pipeline = (
      jobs.aggregate.mock.calls as unknown as Array<
        [Array<Record<string, Record<string, unknown>>>]
      >
    )[0][0];
    const project = pipeline.find((stage) => stage.$project)?.$project;
    expect(project).toBeDefined();
    expect(project).not.toHaveProperty('generationSpec');
    expect(project).not.toHaveProperty('stageCheckpoints');
    expect(pipeline.findIndex((stage) => stage.$project)).toBeLessThan(
      pipeline.findIndex((stage) => stage.$group),
    );
  });
});

describe('summarize', () => {
  const row = (
    worldKey: string,
    scopeKey: string,
    approved: number | null,
    extra: Record<string, unknown> = {},
  ) => ({
    worldKey,
    scopeKey,
    scopeName: null,
    mechanicKey: `m-${scopeKey}`,
    mechanicName: null,
    approved,
    unreadableReason: approved === null ? 'boom' : null,
    awaitingReview: 0,
    latestJob: null,
    ...extra,
  });
  const latest = (phase: string) => ({ latestJob: { phase } });

  it('counts each readable cell as empty, below or at the target, and the shortfall', () => {
    const result = summarize(
      {
        generatedAt: NOW.toISOString(),
        rows: [
          row('football', 'a', 0),
          row('football', 'b', 59, { awaitingReview: 4, ...latest('running') }),
          row('football', 'c', 60),
          row('football', 'd', 200, latest('stalled')),
        ] as never,
        unreadable: [],
      },
      [{ worldKey: 'football', name: 'كرة القدم' }],
      60,
    );
    expect(result).toEqual({
      generatedAt: NOW.toISOString(),
      target: 60,
      worlds: [
        {
          worldKey: 'football',
          worldId: null,
          worldName: 'كرة القدم',
          cells: 4,
          emptyCells: 1,
          belowTarget: 1,
          fullCells: 2,
          unreadableCells: 0,
          shortfall: 60 + 1,
          approvedTotal: 319,
          awaitingReview: 4,
          runningJobs: 1,
          stalledJobs: 1,
          unreadableScopes: 0,
        },
      ],
    });
  });

  it('keeps unreadable cells out of empty and below, and counts their Scopes', () => {
    const [world] = summarize(
      {
        generatedAt: NOW.toISOString(),
        rows: [
          row('anime', 'x', null),
          row('anime', 'x', null),
          row('anime', 'y', 3),
        ] as never,
        unreadable: [{ worldKey: 'anime', scopeKey: 'x', reason: 'boom' }],
      },
      [{ worldKey: 'anime' }],
      60,
    ).worlds;
    expect(world).toMatchObject({
      worldName: null,
      cells: 3,
      unreadableCells: 2,
      emptyCells: 0,
      belowTarget: 1,
      approvedTotal: 3,
      shortfall: 57,
      unreadableScopes: 1,
    });
  });

  it('lists every World, poorest first, and a World nothing could be counted for last', () => {
    const result = summarize(
      {
        generatedAt: NOW.toISOString(),
        rows: [
          row('rich', 'a', 100),
          row('poor', 'a', 0),
          row('poor', 'b', 10),
          row('blind', 'a', null),
          row('middling', 'a', 30),
        ] as never,
        unreadable: [{ worldKey: 'blind', scopeKey: 'a', reason: 'boom' }],
      },
      [
        { worldKey: 'blind' },
        { worldKey: 'rich' },
        { worldKey: 'idle' },
        { worldKey: 'middling' },
        { worldKey: 'poor' },
      ],
      60,
    );
    expect(result.worlds.map((w) => [w.worldKey, w.shortfall])).toEqual([
      ['poor', 110],
      ['middling', 30],
      ['idle', 0],
      ['rich', 0],
      ['blind', 0],
    ]);
    expect(result.worlds.find((w) => w.worldKey === 'idle')!.cells).toBe(0);
  });
});

describe('EngineInventoryService.summary', () => {
  it('summarises every World from one read of options and of each Scope', async () => {
    const { service, coverage } = build({
      coverage: ({ scopeKey }) =>
        scopeKey === 'saudi-league'
          ? {
              families: { a: family({ 'read-your-opponent': 70, closest: 5 }) },
              unclassified: family({}),
            }
          : { families: {}, unclassified: family({}) },
    });
    const result = await service.summary({ now: NOW });
    expect(result.target).toBe(DEFAULT_CELL_TARGET);
    expect(result.generatedAt).toBe(NOW.toISOString());
    expect(
      result.worlds.map((w) => [
        w.worldKey,
        w.cells,
        w.emptyCells,
        w.belowTarget,
        w.fullCells,
        w.approvedTotal,
      ]),
    ).toEqual([
      ['football', 3, 1, 1, 1, 75],
      ['anime', 1, 1, 0, 0, 0],
    ]);
    expect(coverage.getCoverage).toHaveBeenCalledTimes(3);
  });

  it('applies the requested target', async () => {
    const { service } = build({
      coverage: () => ({
        families: { a: family({ 'read-your-opponent': 5, closest: 5 }) },
        unclassified: family({}),
      }),
    });
    const result = await service.summary({ now: NOW, target: 5 });
    expect(result.target).toBe(5);
    expect(result.worlds.every((w) => w.belowTarget === 0)).toBe(true);
    expect(result.worlds.every((w) => w.fullCells === w.cells)).toBe(true);
  });

  it('shares the per-Scope count cache with the per-World inventory', async () => {
    const { service, coverage } = build();
    await service.summary({ now: NOW });
    await service.inventory({ worldKey: 'football', now: NOW });
    expect(coverage.getCoverage).toHaveBeenCalledTimes(3);
  });
});

describe('worldId', () => {
  it('gives each summary row the alias-resolved runtime World id', async () => {
    const { service } = build();
    const result = await service.summary({ now: NOW });
    expect(
      Object.fromEntries(result.worlds.map((w) => [w.worldKey, w.worldId])),
    ).toEqual({ football: '64b7f0c2a1b2c3d4e5f6aaaa', anime: null });
  });

  it('puts the read World id at the top of the inventory, null for all Worlds', async () => {
    const { service } = build();
    expect(
      (await service.inventory({ worldKey: 'football', now: NOW })).worldId,
    ).toBe('64b7f0c2a1b2c3d4e5f6aaaa');
    expect(
      (await service.inventory({ worldKey: 'anime', now: NOW })).worldId,
    ).toBeNull();
    expect((await service.inventory({ now: NOW })).worldId).toBeNull();
  });
});
