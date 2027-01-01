import { ConfigService } from '@nestjs/config';
import { Connection, createConnection, Types } from 'mongoose';
import type { AuthoringContextService } from '../../src/modules/content-engine/application/authoring-context.service';
import { EngineAutopilotService } from '../../src/modules/content-engine/application/engine-autopilot.service';
import { EngineAutopilotStore } from '../../src/modules/content-engine/application/engine-autopilot.store';
import type { EngineInventoryService } from '../../src/modules/content-engine/application/engine-inventory.service';
import type {
  EngineAdminActor,
  EngineJobAdminService,
  SubmitJobRequest,
} from '../../src/modules/content-engine/application/engine-job-admin.service';
import { GenerationJobService } from '../../src/modules/content-engine/application/generation-job.service';
import { DEFAULT_AUTOPILOT_SETTINGS } from '../../src/modules/content-engine/domain/autopilot-settings';
import type { Hold } from '../../src/modules/content-engine/domain/autopilot.types';
import {
  EngineAutopilotHoldDocument,
  EngineAutopilotHoldSchema,
} from '../../src/modules/content-engine/schemas/engine-autopilot-hold.schema';
import {
  EngineAutopilotRoundDocument,
  EngineAutopilotRoundSchema,
} from '../../src/modules/content-engine/schemas/engine-autopilot-round.schema';
import {
  EngineAutopilotSettingsDocument,
  EngineAutopilotSettingsSchema,
} from '../../src/modules/content-engine/schemas/engine-autopilot-settings.schema';
import {
  EngineCandidateDocument,
  EngineCandidateSchema,
} from '../../src/modules/content-engine/schemas/engine-candidate.schema';
import {
  EngineCostEntryDocument,
  EngineCostEntrySchema,
} from '../../src/modules/content-engine/schemas/engine-cost-entry.schema';
import {
  EngineJobDocument,
  EngineJobSchema,
} from '../../src/modules/content-engine/schemas/engine-job.schema';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import {
  ContentItem,
  ContentItemSchema,
} from '../../src/modules/world-content/schemas/content-item.schema';
import { isolatedTestDatabaseUri } from '../helpers/test-database';

const HOUR = '2026-12-24T09';
const at = (iso: string) => new Date(`2026-12-24T${iso}Z`);

/**
 * What the hourly round remembers, against a real database: one round an hour
 * between two servers, and the day's spend, are properties of Mongo filters a
 * mock would only repeat back.
 */
describe('Content Engine autopilot store', () => {
  let database: Connection;

  /** One server's store; two of them share the database. */
  const open = () =>
    new EngineAutopilotStore(
      database.model(
        EngineAutopilotSettingsDocument.name,
        EngineAutopilotSettingsSchema,
      ),
      database.model(
        EngineAutopilotRoundDocument.name,
        EngineAutopilotRoundSchema,
      ),
      database.model(
        EngineAutopilotHoldDocument.name,
        EngineAutopilotHoldSchema,
      ),
      database.model(EngineJobDocument.name, EngineJobSchema),
      database.model(EngineCandidateDocument.name, EngineCandidateSchema),
      database.model(EngineCostEntryDocument.name, EngineCostEntrySchema),
      database.model(ContentItem.name, ContentItemSchema),
    );
  let store: EngineAutopilotStore;

  beforeAll(async () => {
    database = await createConnection(
      isolatedTestDatabaseUri('content-engine-autopilot'),
    ).asPromise();
    store = open();
  });
  afterEach(async () => {
    for (const name of Object.keys(database.collections)) {
      await database.collection(name).deleteMany({});
    }
  });
  afterAll(async () => {
    await database.dropDatabase();
    await database.close();
  });

  /** A job as the engine writes it, with the times a test needs. */
  const job = async (fields: Record<string, unknown> = {}) => {
    const _id = new Types.ObjectId();
    await database.collection('engine_jobs').insertOne({
      _id,
      requestHash: String(_id),
      createdBy: 'autopilot',
      worldKey: 'football',
      scopeKey: 'saudi-league',
      mechanicKey: 'closest',
      targetCount: 15,
      status: 'awaiting_review',
      cancellationRequested: false,
      createdAt: at('09:00:00'),
      ...fields,
    });
    return String(_id);
  };
  const paid = (
    jobId: string,
    createdAt: Date,
    actualMicros: number | null,
    reservedMicros = 9_000_000,
  ) =>
    database.collection('engine_cost_ledger').insertOne({
      reservationId: `${jobId}:${+createdAt}`,
      jobId,
      actualMicros,
      reservedMicros,
      status: actualMicros === null ? 'reserved' : 'reconciled',
      createdAt,
    });

  it('gives one hour to one round', async () => {
    const claims = await Promise.all(
      [open(), open()].map((server) => server.claimHour(HOUR, at('09:00:05'))),
    );
    expect(claims.sort()).toEqual([false, true]);
    expect(await store.claimHour('2026-12-24T10', at('10:00:05'))).toBe(true);
  });

  it('keeps what a round did, and knows another that has not finished', async () => {
    expect(await store.lastRound()).toBeNull();
    await store.claimHour(HOUR, at('09:59:30'));
    expect(await store.lastRound()).toMatchObject({
      hour: HOUR,
      startedAt: at('09:59:30'),
      finishedAt: null,
      stop: null,
      batches: [],
    });

    await store.claimHour('2026-12-24T10', at('10:00:30'));
    const open = (since: Date) => store.otherRoundOpen('2026-12-24T10', since);
    expect(await open(at('09:50:30'))).toBe(true);
    // Its server died: it does not hold the others back for good.
    expect(await open(at('10:00:00'))).toBe(false);
    const batch = {
      worldKey: 'animals',
      scopeKey: 'wild',
      mechanicKey: 'closest',
      jobId: 'job-1',
      asked: 15,
    };
    await store.finishRound(
      HOUR,
      { stop: 'day_money', reason: null, batches: [batch] },
      at('10:00:40'),
    );
    expect(await open(at('09:50:30'))).toBe(false);

    await store.finishRound(
      '2026-12-24T10',
      {
        stop: 'engine_refused',
        reason: 'MONTHLY_BUDGET_EXCEEDED',
        batches: [],
      },
      at('10:00:41'),
    );
    expect(await store.lastRound()).toEqual({
      hour: '2026-12-24T10',
      startedAt: at('10:00:30'),
      finishedAt: at('10:00:41'),
      stop: 'engine_refused',
      reason: 'MONTHLY_BUDGET_EXCEEDED',
      batches: [],
    });
  });

  it('keeps the settings a patch does not name', async () => {
    expect(await store.settings()).toEqual(DEFAULT_AUTOPILOT_SETTINGS);
    await store.saveSettings({ enabled: true });
    await store.saveSettings({ stockTarget: 40, mechanicKeys: undefined });
    expect(await store.settings()).toEqual({
      ...DEFAULT_AUTOPILOT_SETTINGS,
      enabled: true,
      stockTarget: 40,
    });
    await store.saveSettings({ excludedWorldKeys: [] });
    expect((await store.settings()).excludedWorldKeys).toEqual([]);
  });

  it('starts the day at midnight in Riyadh, by when the money was spent', async () => {
    const now = at('22:00:00');
    const across = await job({
      createdAt: at('20:30:00'),
      searchUsage: { factSearches: 30, pictureSearches: 1, cacheHits: 0 },
    });
    await paid(across, at('20:40:00'), 1_000_000);
    await paid(across, at('21:10:00'), 400_000);
    const running = await job({
      status: 'leased',
      createdAt: at('21:30:00'),
      searchUsage: { factSearches: 7, pictureSearches: 2, cacheHits: 5 },
    });
    await paid(running, at('21:31:00'), null, 500_000);
    const owners = await job({
      createdBy: 'owner',
      createdAt: at('21:40:00'),
      searchUsage: { factSearches: 50, pictureSearches: 0, cacheHits: 0 },
    });
    await paid(owners, at('21:41:00'), 3_000_000);
    expect(await store.today(now)).toEqual({
      spentMicros: 900_000,
      searches: 9,
    });
  });

  it('counts only its own open batches', async () => {
    await job({ status: 'queued', createdBy: 'owner' });
    await job({ status: 'queued', cancellationRequested: true });
    await job({ status: 'awaiting_review' });
    const running = await job({
      status: 'leased',
      cancellationRequested: true,
    });
    expect(await store.openBatches()).toEqual([
      { jobId: running, running: true },
    ]);
    const queued = await job({ status: 'queued' });
    expect(await store.openBatches()).toContainEqual({
      jobId: queued,
      running: false,
    });
  });

  it('lists its ended batches oldest first, each with why it ended', async () => {
    const shortfall = {
      target: 15,
      produced: 4,
      reason: 'failed_check',
      stoppedBy: null,
    };
    const second = await job({
      createdAt: at('09:10:00'),
      awaitingReviewReason: 'PHASE_1C_EVALUATION_COMPLETE',
      lastError: 'socket hang up',
      shortfall,
    });
    const first = await job({
      createdAt: at('09:05:00'),
      status: 'failed',
      lastError: 'FAMILY_BANK_EXHAUSTED: no unused bank entry fits slot(s) 2',
    });
    await job({ createdAt: at('09:15:00'), status: 'leased' });
    await job({ createdAt: at('09:16:00'), createdBy: 'owner' });
    await job({ createdAt: at('08:00:00') });
    const cell = {
      worldKey: 'football',
      scopeKey: 'saudi-league',
      mechanicKey: 'closest',
    };
    expect(await store.endedBatches(at('09:00:00'))).toEqual([
      {
        ...cell,
        jobId: first,
        status: 'failed',
        reason: 'FAMILY_BANK_EXHAUSTED: no unused bank entry fits slot(s) 2',
        asked: 15,
        shortfall: null,
        createdAt: at('09:05:00'),
      },
      {
        ...cell,
        jobId: second,
        status: 'awaiting_review',
        reason: 'PHASE_1C_EVALUATION_COMPLETE',
        asked: 15,
        shortfall,
        createdAt: at('09:10:00'),
      },
    ]);
  });

  it('remembers a cell and each of its families apart', async () => {
    const cell: Hold = {
      worldKey: 'food',
      scopeKey: 'sweets-coffee',
      mechanicKey: 'closest',
      familyKey: null,
      familyName: null,
      state: 'paused',
      until: at('21:00:00'),
      reasonCode: 'failed_check',
      failures: 1,
      judgedThrough: at('09:00:00'),
      clearedAt: null,
      detail: { produced: 4, asked: 15 },
    };
    const family: Hold = {
      ...cell,
      familyKey: 'snack-prices',
      familyName: 'أسعار السناكات',
      state: 'stopped',
      until: null,
      detail: { approved: 4, decided: 10 },
    };
    await store.saveHold(cell);
    await store.saveHold(family);
    const twice: Hold = { ...cell, state: 'stopped', until: null, failures: 2 };
    await store.saveHold(twice);
    const holds = await store.holds();
    expect(holds).toHaveLength(2);
    expect(holds).toEqual(expect.arrayContaining([twice, family]));
  });

  it('counts the World’s «مين أقرب» questions by family: waiting and published', async () => {
    let ordinal = 0;
    const waiting = async (
      jobId: string,
      familyKey: string,
      over: Record<string, unknown> = {},
    ) => {
      const _id = new Types.ObjectId();
      await database.collection('engine_candidates').insertOne({
        _id,
        candidateId: String(_id),
        jobId,
        ordinal: (ordinal += 1),
        status: 'awaiting_review',
        reviewStatus: 'pending',
        publishedContentItemId: null,
        authoring: { assignedSlot: { familyKey } },
        ...over,
      });
    };
    const worldId = new Types.ObjectId();
    const published = (over: Record<string, unknown> = {}) =>
      database.collection('content_items').insertOne({
        worldId,
        status: ContentItemStatus.READY,
        answerPayload: { mode: ChallengeAnswerMode.CLOSEST },
        metadata: { familyKey: 'goals' },
        ...over,
      });
    const mine = await job();
    const byHand = await job({ createdBy: 'owner', scopeKey: 'world-cup' });
    await waiting(mine, 'goals');
    await waiting(byHand, 'goals');
    await waiting(byHand, 'titles');
    await waiting(mine, 'goals', { reviewStatus: 'rejected' });
    await waiting(await job({ mechanicKey: 'bomb' }), 'goals');
    await waiting(await job({ worldKey: 'animals' }), 'goals');
    await published();
    await published({ status: ContentItemStatus.DRAFT });
    await published({ worldId: new Types.ObjectId() });
    await published({ answerPayload: { mode: 'multiple-choice' } });

    expect(await store.closestHeld('football', String(worldId))).toEqual(
      new Map([
        ['goals', 3],
        ['titles', 1],
      ]),
    );
    expect((await store.closestHeld('football', null)).get('goals')).toBe(2);
  });

  it('reads the decisions of a cell under its old names too', async () => {
    const decided = async (
      jobId: string,
      familyKey: string | null,
      reviewStatus: string,
      reviewDecision: Record<string, unknown> | null,
    ) => {
      const _id = new Types.ObjectId();
      await database.collection('engine_candidates').insertOne({
        _id,
        candidateId: String(_id),
        jobId,
        ordinal: 0,
        reviewStatus,
        reviewDecision,
        authoring: { assignedSlot: familyKey ? { familyKey } : {} },
      });
    };
    const now = await job();
    const old = await job({
      createdBy: 'owner',
      worldKey: 'test',
      scopeKey: 'scope-1785790461277',
    });
    const other = await job({ mechanicKey: 'bomb' });
    await decided(now, 'titles', 'approved', {
      decision: 'approved',
      decidedAt: at('09:00:00'),
    });
    await decided(old, 'goals', 'rejected', {
      reasonCode: 'DUPLICATE',
      decidedAt: '2026-12-01T10:00:00.000Z',
    });
    await decided(other, 'titles', 'approved', { decidedAt: at('09:00:00') });
    await decided(await job(), 'titles', 'pending', null);
    await decided(await job(), null, 'approved', { decidedAt: at('09:00:00') });

    const decisions = await store.decisions({
      worldKey: 'football',
      scopeKey: 'saudi-league',
      mechanicKey: 'closest',
    });
    expect(decisions).toHaveLength(2);
    expect(decisions).toEqual(
      expect.arrayContaining([
        {
          familyKey: 'titles',
          approved: true,
          duplicate: false,
          decidedAt: at('09:00:00'),
        },
        {
          familyKey: 'goals',
          approved: false,
          duplicate: true,
          decidedAt: new Date('2026-12-01T10:00:00.000Z'),
        },
      ]),
    );
  });

  describe('the round on top of it', () => {
    /** One server: its own services over the shared database. */
    const server = () => {
      const config = { get: () => 'true' } as unknown as ConfigService;
      const jobs = new GenerationJobService(
        database.model(EngineJobDocument.name, EngineJobSchema),
        config,
      );
      const rows = ['football', 'movies', 'food'].map((worldKey) => ({
        worldKey,
        scopeKey: 'any',
        mechanicKey: 'closest',
        ready: 0,
        awaitingReview: 0,
        paused: false,
        latestJob: null,
      }));
      return new EngineAutopilotService(
        config,
        open(),
        {
          inventory: async () => ({ engine: { submissionReady: true }, rows }),
        } as unknown as EngineInventoryService,
        { inbox: async () => ({ entries: [], counts: { ready: 0 } }) } as never,
        {
          options: async () => ({ worlds: [] }),
          preflight: async () => ({
            submissionReady: true,
            planDigest: 'plan',
            totalEstimatedMicros: 1_000_000,
            estimatedSearches: 10,
          }),
          submit: (request: SubmitJobRequest, actor: EngineAdminActor) =>
            jobs.submit({
              worldKey: request.worldKey,
              scopeKey: request.scopeKey,
              mechanicKey: request.mechanicKey,
              targetCount: request.targetCount,
              contextRevision: String(request.batchIntentId),
              createdBy: actor.actorId,
            }),
        } as unknown as EngineJobAdminService,
        jobs,
        {
          resolveCanonicalFamiliesForScope: () => ({ families: [] }),
        } as unknown as AuthoringContextService,
      );
    };
    const batches = () =>
      database.collection('engine_jobs').countDocuments({
        createdBy: 'autopilot',
        status: 'queued',
      });
    beforeEach(() => store.saveSettings({ enabled: true }));

    it('two instances, one hour: one pair of batches', async () => {
      const results = await Promise.all(
        [server(), server()].map((one) => one.runRound(at('09:00:30'))),
      );
      expect(results.filter(Boolean)).toEqual([
        expect.objectContaining({ stop: null }),
      ]);
      expect(await batches()).toBe(2);
      expect(await store.lastRound()).toMatchObject({
        hour: HOUR,
        finishedAt: expect.any(Date),
        batches: [{ asked: 15 }, { asked: 15 }],
      });
    });

    it('minute 59: the next hour starts nothing beside its batches', async () => {
      const one = server();
      expect(await one.runRound(at('09:59:30'))).toMatchObject({ stop: null });
      expect(await one.runRound(at('10:00:30'))).toMatchObject({
        stop: 'busy',
        batches: [],
      });
      expect(await batches()).toBe(2);
    });
  });
});
