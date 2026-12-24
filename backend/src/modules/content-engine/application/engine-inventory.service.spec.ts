import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ChallengeLauncherRegistry } from '../../match/application/challenge-launcher.registry';
import { BombChallengeLauncher } from '../../match/application/bomb-challenge.launcher';
import { ClosestChallengeLauncher } from '../../match/application/closest-challenge.launcher';
import { RyoChallengeLauncher } from '../../match/application/ryo-challenge.launcher';
import {
  EngineInventoryService,
  summarize,
  STALL_THRESHOLD_MS,
  isStalled,
} from './engine-inventory.service';
import { LaunchRequirementsReader } from './launch-requirements.reader';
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
  onBoard: true,
});

const id = (n: number) => `64b7f0c2a1b2c3d4e5f6${String(n).padStart(4, '0')}`;
const CHALLENGE_IDS: Record<string, string> = {
  'read-your-opponent': id(1),
  closest: id(2),
  bomb: id(3),
};
const SCOPE_IDS: Record<string, string> = {
  'saudi-league': id(11),
  'world-cup': id(12),
  naruto: id(13),
};

const options = {
  limits: { minTargetCount: 1, maxTargetCount: 40 },
  engine: { submissionReady: true, blockedCode: null, blockedReason: null },
  mechanics: [
    {
      mechanicKey: 'read-your-opponent',
      name: 'اقرأ خصمك',
      runtimeChallengeTypeId: CHALLENGE_IDS['read-your-opponent'],
    },
    {
      mechanicKey: 'closest',
      name: 'مين أقرب',
      runtimeChallengeTypeId: CHALLENGE_IDS.closest,
    },
    {
      mechanicKey: 'bomb',
      name: 'القنبلة',
      runtimeChallengeTypeId: CHALLENGE_IDS.bomb,
    },
  ],
  worlds: [
    {
      worldKey: 'football',
      runtimeWorldId: '64b7f0c2a1b2c3d4e5f6aaaa',
      scopes: [
        {
          runtimeScopeId: SCOPE_IDS['saudi-league'],
          scopeKey: 'saudi-league',
          name: 'الدوري السعودي',
          mechanics: [
            mechanic('read-your-opponent'),
            mechanic('closest'),
            mechanic('bomb', false),
          ],
        },
        {
          runtimeScopeId: SCOPE_IDS['world-cup'],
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
          runtimeScopeId: SCOPE_IDS.naruto,
          scopeKey: 'naruto',
          name: 'ناروتو',
          mechanics: [mechanic('closest')],
        },
      ],
    },
  ],
};

const ANSWER_MODE: Record<string, string> = {
  'read-your-opponent': 'multiple_choice',
  closest: 'closest',
  bomb: 'match',
};

/** `count` ready items of one challenge in one Scope, as the model reads them. */
const readyItems = (
  scopeKey: string,
  mechanicKey: string,
  count: number,
  mode = ANSWER_MODE[mechanicKey],
) =>
  Array.from({ length: count }, (_, i) => ({
    _id: `${scopeKey}-${mechanicKey}-${mode}-${i}`,
    worldId: 'w',
    scopeId: SCOPE_IDS[scopeKey],
    compatibleChallengeTypeIds: [CHALLENGE_IDS[mechanicKey]],
    answerPayload: { mode, options: [{ id: 'a' }, { id: 'b' }] },
  }));

/** The real launchers, so a need here is the number a Match plays with. */
const requirements = () => {
  const registry = new ChallengeLauncherRegistry();
  const none = null as never;
  registry.register(new BombChallengeLauncher(registry, none, none));
  registry.register(new ClosestChallengeLauncher(registry, none, none));
  registry.register(new RyoChallengeLauncher(registry, none, none));
  return new LaunchRequirementsReader({ get: () => registry } as never);
};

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
    ready?: unknown[];
    families?: (scopeKey: string) => unknown[];
    options?: unknown;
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
      ...((overrides.options ?? options) as typeof options),
      engine: { ...options.engine, ...overrides.engine },
    })),
  };
  const contentItems = {
    find: jest.fn(() => ({
      select: () => ({
        lean: () => ({ exec: async () => overrides.ready ?? [] }),
      }),
    })),
  };
  const service = new EngineInventoryService(
    jobs as never,
    candidates as never,
    contentItems as never,
    { findByIds: async () => [] } as never,
    admin as never,
    {
      resolveCanonicalFamiliesForScope: ({
        scopeKey,
      }: {
        scopeKey: string;
      }) => ({
        families: overrides.families?.(scopeKey) ?? [],
      }),
    } as never,
    requirements(),
  );
  return { service, contentItems, jobs, candidates };
};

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
  it('returns one row per board cell with its need, stock and shortfall', async () => {
    const { service, contentItems } = build({
      ready: [
        ...readyItems('saudi-league', 'read-your-opponent', 10),
        ...readyItems('saudi-league', 'closest', 2),
        ...readyItems('world-cup', 'read-your-opponent', 1),
      ],
    });
    const result = await service.inventory({ now: NOW });
    expect(
      result.rows.map((row) => [
        row.scopeKey,
        row.mechanicKey,
        row.ready,
        row.need,
        row.shortfall,
        row.matchesLeft,
      ]),
    ).toEqual([
      ['naruto', 'closest', 0, 4, 4, 0],
      ['world-cup', 'read-your-opponent', 1, 4, 3, 1],
      ['saudi-league', 'closest', 2, 4, 2, 2],
      ['saudi-league', 'read-your-opponent', 10, 4, 0, 5],
    ]);
    // The ineligible bomb target is not a row; every Scope is one read.
    expect(contentItems.find).toHaveBeenCalledTimes(1);
    expect(result.targetMatches).toBe(5);
    expect(result.rows[2]).toMatchObject({
      scopeName: 'الدوري السعودي',
      mechanicName: 'مين أقرب',
      awaitingReview: 0,
      latestJob: null,
      unreadableReason: null,
      paused: false,
    });
    expect(result.rows[2]).not.toHaveProperty('runtimeScopeId');
    expect(result.limits.maxTargetCount).toBe(40);
  });

  it('puts the larger shortfall first between cells with the same Matches left', async () => {
    const withBomb = structuredClone(options);
    withBomb.worlds[0].scopes[0].mechanics[2].eligible = true;
    const { service } = build({ options: withBomb });
    const { rows } = await service.inventory({
      worldKey: 'football',
      now: NOW,
    });
    expect(rows.map((row) => [row.matchesLeft, row.shortfall])).toEqual([
      [0, 19],
      [0, 4],
      [0, 4],
      [0, 4],
    ]);
    expect(rows[0].mechanicKey).toBe('bomb');
  });

  it('follows the requested number of Matches', async () => {
    const { service } = build({
      ready: readyItems('naruto', 'closest', 4),
    });
    const [row] = (
      await service.inventory({
        worldKey: 'anime',
        targetMatches: 10,
        now: NOW,
      })
    ).rows;
    expect(row).toMatchObject({ need: 8, shortfall: 4, matchesLeft: 5 });
  });

  it('counts only items the launcher would accept', async () => {
    const { service } = build({
      ready: [
        ...readyItems('naruto', 'closest', 2),
        ...readyItems('naruto', 'closest', 3, 'match'),
        ...readyItems('naruto', 'bomb', 6),
      ],
    });
    const [row] = (await service.inventory({ worldKey: 'anime', now: NOW }))
      .rows;
    expect(row.ready).toBe(2);
  });

  it('leaves out a challenge that is not on the World board', async () => {
    const offBoard = structuredClone(options);
    offBoard.worlds[1].scopes[0].mechanics[0].onBoard = false;
    const { service } = build({ options: offBoard });
    const result = await service.inventory({ worldKey: 'anime', now: NOW });
    expect(result.rows).toEqual([]);
  });

  it('marks a cell paused when none of its families is open for the challenge', async () => {
    const { service } = build({
      families: (scopeKey) =>
        ({
          'saudi-league': [
            { familyKey: 'a', pausedFor: ['closest'] },
            { familyKey: 'b', mechanicFit: { closest: 'DO_NOT_FORCE' } },
          ],
          'world-cup': [
            { familyKey: 'a', status: 'paused' },
            { familyKey: 'b', variants: [{ key: 'v', status: 'paused' }] },
          ],
        })[scopeKey] ?? [],
    });
    const { rows } = await service.inventory({ now: NOW });
    expect(
      Object.fromEntries(
        rows.map((row) => [`${row.scopeKey}/${row.mechanicKey}`, row.paused]),
      ),
    ).toEqual({
      'saudi-league/closest': true,
      'saudi-league/read-your-opponent': false,
      'world-cup/read-your-opponent': true,
      // No catalog: the planner plans such a Scope without one.
      'naruto/closest': false,
    });
  });

  it('reports a Scope with no runtime record as unreadable, never as zero', async () => {
    const missing = structuredClone(options);
    missing.worlds[0].scopes[1].runtimeScopeId = null as never;
    const { service } = build({ options: missing });
    const result = await service.inventory({ worldKey: 'football', now: NOW });
    const worldCup = result.rows.find((row) => row.scopeKey === 'world-cup');
    expect(worldCup).toMatchObject({
      ready: null,
      shortfall: 0,
      matchesLeft: null,
      unreadableReason: 'RUNTIME_SCOPE_MISSING',
    });
    expect(result.rows[result.rows.length - 1]).toBe(worldCup);
    expect(result.unreadable).toEqual([
      {
        worldKey: 'football',
        scopeKey: 'world-cup',
        reason: 'RUNTIME_SCOPE_MISSING',
      },
    ]);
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

  it('says what each line is worth asking for: its shortfall, less what waits', async () => {
    const waiting = new Types.ObjectId(JOB_STALLED);
    const { service } = build({
      pending: [{ _id: JOB_STALLED, count: 3 }],
      pendingJobs: [
        {
          _id: waiting,
          worldKey: 'football',
          scopeKey: 'saudi-league',
          mechanicKey: 'closest',
        },
      ],
      families: (scopeKey) =>
        scopeKey === 'world-cup' ? [{ familyKey: 'a', status: 'paused' }] : [],
    });
    const { rows } = await service.inventory({ now: NOW });
    expect(
      Object.fromEntries(
        rows.map((row) => [
          `${row.scopeKey}/${row.mechanicKey}`,
          [row.shortfall, row.askable],
        ]),
      ),
    ).toEqual({
      'saudi-league/closest': [4, 1],
      'saudi-league/read-your-opponent': [4, 4],
      'world-cup/read-your-opponent': [4, 0],
      'naruto/closest': [4, 4],
    });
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

describe('EngineInventoryService reads', () => {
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

  // The rooms being played run in this process, and 95 Scopes read in one
  // stretch held them (production, 2026-12-24).
  it('lets other work run between one Scope and the next', async () => {
    const order: string[] = [];
    const { service } = build({
      families: (scopeKey) => {
        order.push(scopeKey);
        setImmediate(() => order.push('other work'));
        return [];
      },
    });
    await service.inventory({ now: NOW });
    expect(order.slice(0, 5)).toEqual([
      'saudi-league',
      'other work',
      'world-cup',
      'other work',
      'naruto',
    ]);
  });
});

describe('summarize', () => {
  const row = (
    worldKey: string,
    scopeKey: string,
    ready: number | null,
    shortfall: number,
    matchesLeft: number | null,
    extra: Record<string, unknown> = {},
  ) => ({
    worldKey,
    scopeKey,
    ready,
    shortfall,
    matchesLeft,
    awaitingReview: 0,
    latestJob: null,
    ...extra,
  });
  const latest = (phase: string) => ({ latestJob: { phase } });
  const read = (rows: unknown[], unreadable: unknown[] = []) =>
    ({
      generatedAt: NOW.toISOString(),
      targetMatches: 5,
      rows,
      unreadable,
    }) as never;

  it('counts empty, short and full cells, and takes the weakest as the World', () => {
    const result = summarize(
      read([
        row('football', 'a', 0, 4, 0),
        row('football', 'b', 12, 1, 4, {
          awaitingReview: 4,
          ...latest('running'),
        }),
        row('football', 'c', 13, 0, 5),
        row('football', 'd', 200, 0, 5, latest('stalled')),
      ]),
      [{ worldKey: 'football', name: 'كرة القدم' }],
    );
    expect(result).toEqual({
      generatedAt: NOW.toISOString(),
      targetMatches: 5,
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
          shortfall: 5,
          matchesLeft: 0,
          readyTotal: 225,
          awaitingReview: 4,
          runningJobs: 1,
          stalledJobs: 1,
          unreadableScopes: 0,
        },
      ],
    });
  });

  it('keeps unreadable cells out of the stock, and counts their Scopes', () => {
    const [world] = summarize(
      read(
        [
          row('anime', 'x', null, 0, null),
          row('anime', 'x', null, 0, null),
          row('anime', 'y', 3, 1, 4),
        ],
        [{ worldKey: 'anime', scopeKey: 'x', reason: 'boom' }],
      ),
      [{ worldKey: 'anime' }],
    ).worlds;
    expect(world).toMatchObject({
      worldName: null,
      cells: 3,
      unreadableCells: 2,
      emptyCells: 0,
      belowTarget: 1,
      readyTotal: 3,
      shortfall: 1,
      matchesLeft: 4,
      unreadableScopes: 1,
    });
  });

  it('lists every World, poorest first, and a World nothing could be counted for last', () => {
    const result = summarize(
      read([
        row('rich', 'a', 100, 0, 5),
        row('poor', 'a', 0, 13, 0),
        row('poor', 'b', 1, 3, 1),
        row('blind', 'a', null, 0, null),
        row('middling', 'a', 2, 2, 2),
      ]),
      ['blind', 'rich', 'idle', 'middling', 'poor'].map((worldKey) => ({
        worldKey,
      })),
    );
    expect(result.worlds.map((w) => [w.worldKey, w.shortfall])).toEqual([
      ['poor', 16],
      ['middling', 2],
      ['idle', 0],
      ['rich', 0],
      ['blind', 0],
    ]);
  });
});

describe('EngineInventoryService.summary', () => {
  it('summarises every World against the requested Matches', async () => {
    const { service } = build({
      ready: [
        ...readyItems('saudi-league', 'read-your-opponent', 7),
        ...readyItems('saudi-league', 'closest', 5),
      ],
    });
    const result = await service.summary({ now: NOW });
    expect(result.targetMatches).toBe(5);
    expect(
      result.worlds.map((w) => [
        w.worldKey,
        w.cells,
        w.emptyCells,
        w.fullCells,
        w.shortfall,
        w.matchesLeft,
      ]),
    ).toEqual([
      ['anime', 1, 1, 0, 4, 0],
      ['football', 3, 1, 2, 4, 0],
    ]);
    const stricter = await service.summary({ now: NOW, targetMatches: 10 });
    expect(stricter.worlds.map((w) => w.shortfall)).toEqual([12, 8]);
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
