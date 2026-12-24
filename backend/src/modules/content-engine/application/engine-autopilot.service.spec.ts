import { ConflictException, Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { CanonicalFamily } from '../domain/canonical-family.types';
import { HOLD_MS, holdId } from '../domain/autopilot-holds';
import { MAX_PRICE_CHECKS, type RoundRow } from '../domain/autopilot-round';
import { DEFAULT_AUTOPILOT_SETTINGS } from '../domain/autopilot-settings';
import type {
  AutopilotSettings,
  CellKey,
  EndedBatch,
  FamilyDecision,
  Hold,
  RoundResult,
} from '../domain/autopilot.types';
import type { AuthoringContextService } from './authoring-context.service';
import type { ContentEngineReviewService } from './content-engine-review.service';
import { EngineAutopilotService } from './engine-autopilot.service';
import type { EngineAutopilotStore } from './engine-autopilot.store';
import type { EngineInventoryService } from './engine-inventory.service';
import type {
  EngineAdminActor,
  EngineJobAdminService,
  SubmitJobRequest,
} from './engine-job-admin.service';
import type { GenerationJobService } from './generation-job.service';

const NOW = new Date('2026-12-24T12:00:30Z');
const HOUR = '2026-12-24T12';
const TOMORROW = new Date(NOW.getTime() + HOLD_MS);
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

const closest = (worldKey: string, scopeKey: string): CellKey => ({
  worldKey,
  scopeKey,
  mechanicKey: 'closest',
});
/** Two Worlds players can open, two cells each, in the list's order. */
const CELLS = [
  closest('animals', 'wild'),
  closest('animals', 'sea'),
  closest('movies', 'arab'),
  closest('movies', 'foreign'),
];
const [FIRST, SECOND] = CELLS.map(holdId);

type Priced = Awaited<ReturnType<EngineJobAdminService['preflight']>>;
type Price = Partial<Priced>;
/** 1.5 SAR and 30 searches for fifteen questions. */
const priceOf = (asked: number): Price => ({
  submissionReady: true,
  planDigest: `plan of ${asked}`,
  totalEstimatedMicros: asked * 100_000,
  estimatedSearches: asked * 2,
});
const refusal = (blockedCode: string, over: Price = {}): Price => ({
  submissionReady: false,
  blockedCode,
  blockedReason: `${blockedCode}: the engine's own words`,
  ...over,
});

interface State {
  serverKey?: string;
  settings?: Partial<AutopilotSettings>;
  ready?: number | Error;
  spentMicros?: number;
  searches?: number;
  open?: Array<{ jobId: string; running: boolean }>;
  otherRoundOpen?: boolean;
  engineReady?: boolean;
  cells?: CellKey[];
  stock?: number;
  holds?: Hold[];
  ended?: EndedBatch[];
  decisions?: Record<string, FamilyDecision[]>;
  /** What a cell's price check answers, instead of its price. */
  price?: Record<string, (asked: number) => Price>;
}

/** 30 missing in every cell, nothing waiting or spent, both switches on. */
function world(state: State = {}) {
  const cells = state.cells ?? CELLS;
  const settings = {
    ...DEFAULT_AUTOPILOT_SETTINGS,
    enabled: true,
    ...state.settings,
  };
  const open = [...(state.open ?? [])];
  const holds = new Map(
    (state.holds ?? []).map((hold) => [holdId(hold), hold]),
  );
  const rounds = new Map<string, RoundResult | null>();

  const store = {
    settings: async () => ({ ...settings }),
    claimHour: async (hour: string) => {
      if (rounds.has(hour)) return false;
      rounds.set(hour, null);
      return true;
    },
    otherRoundOpen: async () => state.otherRoundOpen ?? false,
    finishRound: async (hour: string, result: RoundResult) => {
      rounds.set(hour, result);
    },
    openBatches: async () => [...open],
    today: async () => ({
      spentMicros: state.spentMicros ?? 0,
      searches: state.searches ?? 0,
    }),
    endedBatches: async () => state.ended ?? [],
    holds: async () => [...holds.values()],
    saveHold: async (hold: Hold) => {
      holds.set(holdId(hold), hold);
    },
    decisions: async (cell: CellKey) => state.decisions?.[holdId(cell)] ?? [],
  };
  const stock = {
    inventory: async () => ({
      engine: {
        submissionReady: state.engineReady ?? true,
        problem:
          state.engineReady === false
            ? { raw: 'PROVIDER_CREDENTIALS_MISSING: no key' }
            : null,
      },
      rows: cells.map((cell): RoundRow => ({
        ...cell,
        ready: state.stock ?? 0,
        awaitingReview: 0,
        paused: false,
        latestJob: null,
      })),
    }),
  };
  // Nothing but the count: a review, approve or publish call would throw.
  const reviews = {
    inbox: async () => {
      if (state.ready instanceof Error) throw state.ready;
      return { entries: [], counts: { ready: state.ready ?? 0 } };
    },
  };
  const admin = {
    options: async () => ({
      worlds: [...new Set(cells.map((cell) => cell.worldKey))].map(
        (worldKey) => ({
          worldKey,
          runtimeStatus: 'active',
          scopes: cells
            .filter((cell) => cell.worldKey === worldKey)
            .map(({ scopeKey }) => ({ scopeKey, runtimeStatus: 'active' })),
        }),
      ),
    }),
    preflight: jest.fn(async (request: SubmitJobRequest): Promise<Price> =>
      (state.price?.[holdId(request)] ?? priceOf)(request.targetCount),
    ),
    submit: jest.fn<
      ReturnType<EngineJobAdminService['submit']>,
      [SubmitJobRequest, EngineAdminActor?]
    >(async () => {
      const jobId = `job-${open.length + 1}`;
      open.push({ jobId, running: false });
      return { jobId, created: true, contextHash: 'context' };
    }),
  };
  const jobs = { requestCancellation: jest.fn(async () => true) };
  const contexts = {
    resolveCanonicalFamiliesForScope: () => ({
      families: [
        { familyKey: 'x', name: 'وين تعيش' },
        { familyKey: 'y', name: 'كم عمره' },
        { familyKey: 'z', name: 'موقوفة', pausedFor: ['closest'] },
      ] as unknown as CanonicalFamily[],
    }),
  };

  return {
    service: new EngineAutopilotService(
      {
        get: () => state.serverKey ?? 'true',
      } as unknown as ConfigService,
      store as unknown as EngineAutopilotStore,
      stock as unknown as EngineInventoryService,
      reviews as unknown as ContentEngineReviewService,
      admin as unknown as EngineJobAdminService,
      jobs as unknown as GenerationJobService,
      contexts as unknown as AuthoringContextService,
    ),
    settings,
    admin,
    jobs,
    rounds,
    hold: (id: string) => holds.get(id),
    holds: () => [...holds.values()],
    /** World and count of every submit. */
    asked: () =>
      admin.submit.mock.calls.map(([request]) => [
        request.worldKey,
        request.targetCount,
      ]),
    /** The counts a cell was priced at. */
    priced: (id: string) =>
      admin.preflight.mock.calls
        .filter(([request]) => holdId(request) === id)
        .map(([request]) => request.targetCount),
  };
}

const stoppedFamily = (familyKey: string): Hold => ({
  ...CELLS[0],
  familyKey,
  familyName: null,
  state: 'stopped',
  until: null,
  reasonCode: null,
  failures: 0,
  judgedThrough: null,
  clearedAt: null,
  detail: { approved: 2, decided: 10 },
});
const decided = (
  familyKey: string,
  approved: number,
  total: number,
): FamilyDecision[] =>
  Array.from({ length: total }, (_, i) => ({
    familyKey,
    approved: i < approved,
    duplicate: false,
    decidedAt: ago(i),
  }));
const failed = (createdAt: Date): EndedBatch => ({
  ...CELLS[0],
  jobId: `failed-${+createdAt}`,
  status: 'failed',
  reason: 'FAMILY_BANK_EXHAUSTED: nothing left',
  asked: 15,
  shortfall: null,
  createdAt,
});

describe('EngineAutopilotService', () => {
  beforeEach(() => {
    for (const level of ['log', 'warn', 'error'] as const) {
      jest.spyOn(Logger.prototype, level).mockImplementation(() => undefined);
    }
  });
  afterEach(() => jest.restoreAllMocks());

  it.each<[string, State, string | null]>([
    ['the switch is off', { settings: { enabled: false } }, null],
    ['the server key is off', { serverKey: 'false' }, null],
    ['100 wait', { ready: 100 }, 'waiting_full'],
    ['91 wait', { ready: 91 }, 'waiting_full'],
    [
      'the inbox cannot be counted',
      { ready: new Error('down') },
      'inbox_unreadable',
    ],
    ['the day’s money is spent', { spentMicros: 5_000_000 }, 'day_money'],
    ['the day’s searches are done', { searches: 200 }, 'day_searches'],
    [
      'an automatic batch still runs',
      { open: [{ jobId: 'job-1', running: true }] },
      'busy',
    ],
    ['the round before it has not finished', { otherRoundOpen: true }, 'busy'],
    ['the engine takes no batches', { engineReady: false }, 'engine_refused'],
    ['every cell is full', { stock: 30 }, 'nothing_to_ask'],
  ])('starts nothing when %s', async (_name, state, stop) => {
    const w = world(state);
    const result = await w.service.runRound(NOW);
    expect(result?.stop ?? null).toBe(stop);
    expect(w.admin.preflight).not.toHaveBeenCalled();
    expect(w.admin.submit).not.toHaveBeenCalled();
    // Off leaves no record, so switching on starts within a minute.
    expect([...w.rounds]).toEqual(stop === null ? [] : [[HOUR, result]]);
  });

  it('starts two batches from two Worlds, once an hour', async () => {
    const w = world();
    const result = await w.service.runRound(NOW);
    expect(w.asked()).toEqual([
      ['animals', 15],
      ['movies', 15],
    ]);
    expect(result).toEqual({
      stop: null,
      reason: null,
      batches: [
        { ...CELLS[0], jobId: 'job-1', asked: 15 },
        { ...CELLS[2], jobId: 'job-2', asked: 15 },
      ],
    });
    const intents = w.admin.submit.mock.calls.map(([request, actor]) => {
      expect(request).toMatchObject({
        planDigest: 'plan of 15',
        automatic: {
          leaveOutFamilyKeys: ['animal-voice-mimic', 'voice-mimic'],
        },
      });
      expect(actor).toEqual({ actorId: 'autopilot', actorEmail: 'autopilot' });
      return request.batchIntentId;
    });
    expect(new Set(intents).size).toBe(2);
    for (const intent of intents) {
      expect(intent).toMatch(/^auto-2026122412-[0-9a-f]{8}$/);
    }
    // The price was for the very batch that was started.
    expect(
      w.admin.preflight.mock.calls.map(([request]) => request.batchIntentId),
    ).toEqual(intents);

    expect(await w.service.runRound(NOW)).toBeNull();
    expect(w.asked()).toHaveLength(2);
  });

  it('never passes the waiting limit', async () => {
    const w = world({ ready: 80 });
    await w.service.runRound(NOW);
    expect(w.asked().map(([, count]) => count)).toEqual([10, 10]);
  });

  it('asks for what the families still have', async () => {
    const w = world({
      price: {
        [FIRST]: (asked) =>
          asked > 6
            ? refusal('BATCH_EXCEEDS_FAMILY_ROOM', { maxTargetCount: 6 })
            : priceOf(asked),
      },
    });
    await w.service.runRound(NOW);
    expect(w.asked()[0]).toEqual(['animals', 6]);
    expect(w.priced(FIRST)).toEqual([15, 6]);
  });

  it('a cell with no families is listed and passed over', async () => {
    const w = world({ price: { [FIRST]: () => refusal('NO_FAMILIES') } });
    await w.service.runRound(NOW);
    expect(w.holds()).toEqual([
      expect.objectContaining({
        ...CELLS[0],
        familyKey: null,
        state: 'needs_families',
        reasonCode: 'NO_FAMILIES',
        until: TOMORROW,
      }),
    ]);
    expect(w.asked()).toEqual([
      ['animals', 15],
      ['movies', 15],
    ]);
  });

  it('a cell that has families again leaves that list', async () => {
    const w = world({
      holds: [
        {
          ...stoppedFamily('x'),
          familyKey: null,
          state: 'needs_families',
          reasonCode: 'NO_FAMILIES',
          until: ago(1),
          failures: 1,
          detail: null,
        },
      ],
    });
    await w.service.runRound(NOW);
    expect(w.priced(FIRST)).toEqual([15]);
    // What its batches gave before is still remembered.
    expect(w.hold(FIRST)).toMatchObject({
      state: 'clear',
      until: null,
      reasonCode: null,
      failures: 1,
      clearedAt: null,
    });
  });

  it('fits the day', async () => {
    const w = world({ spentMicros: 4_000_000 });
    expect(await w.service.runRound(NOW)).toMatchObject({ stop: null });
    expect(w.asked()).toEqual([['animals', 10]]);
    expect(w.priced(FIRST)).toEqual([15, 10]);
  });

  it('gives a batch up when fewer questions still cost too much', async () => {
    // Ten are not two thirds of the price of fifteen.
    const dear = (asked: number): Price => ({
      ...priceOf(asked),
      totalEstimatedMicros: asked === 15 ? 1_500_000 : 1_100_000,
    });
    const w = world({
      spentMicros: 4_000_000,
      price: Object.fromEntries(CELLS.map((cell) => [holdId(cell), dear])),
    });
    expect(await w.service.runRound(NOW)).toEqual({
      stop: 'day_money',
      reason: null,
      batches: [],
    });
    expect(w.asked()).toEqual([]);
  });

  it('says which limit left it nothing to start', async () => {
    const stopOf = async (state: State) =>
      (await world(state).service.runRound(NOW))?.stop;
    expect(await stopOf({ spentMicros: 4_500_000 })).toBe('day_money');
    expect(await stopOf({ searches: 185 })).toBe('day_searches');
  });

  it('a broken cell never blocks the rest', async () => {
    const w = world({
      price: {
        [FIRST]: () => {
          throw new Error('no such plan');
        },
        [SECOND]: () => refusal('SCOPE_ARCHIVED'),
      },
    });
    expect(await w.service.runRound(NOW)).toMatchObject({ stop: null });
    expect(w.asked()).toEqual([
      ['movies', 15],
      ['movies', 15],
    ]);
    expect(w.holds()).toEqual([]);
  });

  it('prices no more than twenty cells an hour', async () => {
    const cells = Array.from({ length: 30 }, (_, i) =>
      closest('animals', `scope-${i}`),
    );
    const w = world({
      cells,
      price: Object.fromEntries(
        cells.map((cell) => [holdId(cell), () => refusal('SCOPE_ARCHIVED')]),
      ),
    });
    expect(await w.service.runRound(NOW)).toMatchObject({
      stop: 'nothing_to_ask',
    });
    expect(w.admin.preflight).toHaveBeenCalledTimes(MAX_PRICE_CHECKS);
  });

  it('switched off between two batches, starts no second one', async () => {
    const w = world();
    const submit = w.admin.submit.getMockImplementation()!;
    w.admin.submit.mockImplementationOnce(async (...call) => {
      w.settings.enabled = false;
      return submit(...call);
    });
    await w.service.runRound(NOW);
    expect(w.asked()).toEqual([['animals', 15]]);
    expect(w.jobs.requestCancellation.mock.calls).toEqual([['job-1']]);
  });

  it('switching off lets a batch that began go on', async () => {
    const w = world({
      open: [
        { jobId: 'began', running: true },
        { jobId: 'waits', running: false },
      ],
    });
    await w.service.cancelOpen();
    expect(w.jobs.requestCancellation.mock.calls).toEqual([['waits']]);
    // The server key stops that one too.
    await w.service.cancelOpen({ running: true });
    expect(w.jobs.requestCancellation.mock.calls).toEqual([
      ['waits'],
      ['began'],
      ['waits'],
    ]);
  });

  it('a stopped family is left out', async () => {
    const w = world({ holds: [stoppedFamily('x')] });
    await w.service.runRound(NOW);
    expect(
      w.admin.submit.mock.calls.map(
        ([request]) => request.automatic?.leaveOutFamilyKeys,
      ),
    ).toEqual([
      ['animal-voice-mimic', 'voice-mimic', 'x'],
      ['animal-voice-mimic', 'voice-mimic'],
    ]);
  });

  it('a weak family stops in this cell', async () => {
    const w = world({
      decisions: {
        [FIRST]: [
          ...decided('x', 4, 10),
          ...decided('y', 5, 10),
          // Paused by hand already: there is nothing to stop.
          ...decided('z', 0, 10),
        ],
      },
    });
    await w.service.runRound(NOW);
    expect(w.holds()).toEqual([
      expect.objectContaining({
        ...CELLS[0],
        familyKey: 'x',
        familyName: 'وين تعيش',
        state: 'stopped',
        until: null,
        detail: { approved: 4, decided: 10 },
      }),
    ]);
    expect(w.admin.submit.mock.calls[0][0].automatic).toEqual({
      leaveOutFamilyKeys: ['animal-voice-mimic', 'voice-mimic', 'x'],
    });
  });

  it('counts a family again from when the owner brought it back', async () => {
    const back: Hold = {
      ...stoppedFamily('x'),
      state: 'clear',
      clearedAt: ago(5),
      detail: null,
    };
    const w = world({
      holds: [back],
      decisions: { [FIRST]: decided('x', 0, 14) },
    });
    await w.service.runRound(NOW);
    expect(w.hold(`${FIRST}/x`)).toEqual(back);
  });

  it('a cell that failed twice is not asked a third time', async () => {
    const w = world({ ended: [failed(ago(120)), failed(ago(60))] });
    await w.service.runRound(NOW);
    expect(w.priced(FIRST)).toEqual([]);
    expect(w.hold(FIRST)).toMatchObject({
      state: 'stopped',
      reasonCode: 'FAMILY_BANK_EXHAUSTED',
      failures: 2,
      detail: { produced: 0, asked: 15 },
    });
  });

  it('prices again once after a drift', async () => {
    const drift = () =>
      new ConflictException({ code: 'PREFLIGHT_PLAN_DRIFT', message: 'moved' });
    const once = world();
    once.admin.submit.mockRejectedValueOnce(drift());
    const result = await once.service.runRound(NOW);
    expect(once.priced(FIRST)).toEqual([15, 15]);
    expect(result?.batches.map((batch) => holdId(batch))).toEqual([
      FIRST,
      holdId(CELLS[2]),
    ]);

    // Moving again is this cell's trouble, not the round's.
    const twice = world();
    twice.admin.submit
      .mockRejectedValueOnce(drift())
      .mockRejectedValueOnce(drift());
    const rest = await twice.service.runRound(NOW);
    expect(twice.priced(FIRST)).toEqual([15, 15]);
    expect(rest?.batches.map((batch) => holdId(batch))).toEqual([
      SECOND,
      holdId(CELLS[2]),
    ]);
  });

  it('the engine’s own refusal ends the round', async () => {
    const w = world({
      price: { [FIRST]: () => refusal('MONTHLY_BUDGET_EXCEEDED') },
    });
    expect(await w.service.runRound(NOW)).toEqual({
      stop: 'engine_refused',
      reason: "MONTHLY_BUDGET_EXCEEDED: the engine's own words",
      batches: [],
    });
    expect(w.admin.preflight).toHaveBeenCalledTimes(1);
  });

  it('spent search credit turns away only the cells that search', async () => {
    const spent = () => refusal('SEARCH_CREDITS_EXHAUSTED');
    const one = world({ price: { [FIRST]: spent } });
    expect(await one.service.runRound(NOW)).toMatchObject({ stop: null });
    expect(one.asked()).toHaveLength(2);

    const all = world({
      price: Object.fromEntries(CELLS.map((cell) => [holdId(cell), spent])),
    });
    expect(await all.service.runRound(NOW)).toEqual({
      stop: 'engine_refused',
      reason: "SEARCH_CREDITS_EXHAUSTED: the engine's own words",
      batches: [],
    });
  });
});
