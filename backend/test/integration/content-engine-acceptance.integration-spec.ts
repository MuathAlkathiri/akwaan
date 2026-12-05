import { ConfigModule } from '@nestjs/config';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Types } from 'mongoose';
import { resolve } from 'path';
import { ContentEngineModule } from '../../src/modules/content-engine/content-engine.module';
import { EngineAcceptanceService } from '../../src/modules/content-engine/application/engine-acceptance.service';
import { ENGINE_AI_PROVIDER } from '../../src/modules/content-engine/domain/content-engine.constants';
import { isolatedTestDatabaseUri } from '../helpers/test-database';

describe('engine acceptance with MongoDB', () => {
  let moduleRef: TestingModule;
  let db: Connection;
  let service: EngineAcceptanceService;
  const NOW = new Date('2026-12-04T12:00:00.000Z');
  const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000);

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({ ENGINE_AUTHORING_ROOT: resolve(__dirname, '../../..') }),
          ],
        }),
        MongooseModule.forRoot(isolatedTestDatabaseUri('engine-acceptance')),
        ContentEngineModule,
      ],
    })
      .overrideProvider(ENGINE_AI_PROVIDER)
      .useValue(null)
      .compile();
    db = moduleRef.get(getConnectionToken());
    service = moduleRef.get(EngineAcceptanceService);
  });

  afterAll(async () => {
    await db?.dropDatabase();
    await moduleRef?.close();
  });

  const job = async (
    fields: Record<string, unknown>,
    candidates: Array<{ status: string; reviewStatus: string }>,
    ledger: Array<{ actualMicros: number | null; reservedMicros: number }> = [],
  ) => {
    const _id = new Types.ObjectId();
    await db.collection('engine_jobs').insertOne({
      _id,
      requestHash: String(_id),
      worldKey: 'football',
      scopeKey: 'saudi-league',
      mechanicKey: 'closest',
      targetCount: 20,
      status: 'awaiting_review',
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      ...fields,
    });
    if (candidates.length) {
      await db.collection('engine_candidates').insertMany(
        candidates.map((c, ordinal) => ({
          candidateId: `${_id}-${ordinal}`,
          jobId: String(_id),
          ordinal,
          ...c,
        })),
      );
    }
    if (ledger.length) {
      await db.collection('engine_cost_ledger').insertMany(
        ledger.map((entry, i) => ({
          reservationId: `${_id}:stage:${i}`,
          jobId: String(_id),
          stage: 'generate',
          ...entry,
        })),
      );
    }
    return String(_id);
  };
  const many = (n: number, status: string, reviewStatus: string) =>
    Array.from({ length: n }, () => ({ status, reviewStatus }));

  it('counts the funnel, decisions, pending and spend from the real collections', async () => {
    await db.collection('engine_jobs').deleteMany({});
    await db.collection('engine_candidates').deleteMany({});
    await db.collection('engine_cost_ledger').deleteMany({});

    // Settled: 12 approved, 4 rejected, 1 failed, 3 screened out.
    await job(
      {},
      [
        ...many(12, 'approved', 'approved'),
        ...many(4, 'rejected', 'rejected'),
        ...many(1, 'generation_failed', 'pending'),
        ...many(3, 'screened_reject', 'pending'),
      ],
      [
        { actualMicros: 1_000_000, reservedMicros: 3_000_000 },
        { actualMicros: null, reservedMicros: 200_000 },
      ],
    );
    // Unsettled, stored under a World alias and a Scope alias.
    await job(
      { worldKey: 'test', scopeKey: 'scope-1785790461277' },
      [
        ...many(2, 'approved', 'approved'),
        ...many(5, 'awaiting_review', 'pending'),
      ],
      [{ actualMicros: 9_000_000, reservedMicros: 9_000_000 }],
    );
    // Excluded: still running, too old, another World filtered out below.
    await job({ status: 'leased' }, many(20, 'approved', 'approved'));
    await job({ createdAt: daysAgo(200) }, many(20, 'approved', 'approved'));
    await job(
      { worldKey: 'anime', scopeKey: 'naruto' },
      many(10, 'rejected', 'rejected'),
    );

    const football = await service.acceptance({
      now: NOW,
      days: 90,
      worldKey: 'كرة قدم',
    });
    expect(football.overall).toEqual({
      jobs: 2,
      generated: 27,
      generationFailed: 1,
      screenedOut: 3,
      reachedReview: 23,
      approved: 14,
      rejected: 4,
      pending: 5,
      spentMicros: 10_200_000,
      acceptanceRate: 14 / 18,
      approvedPer20: 12,
      microsPerApproved: 100_000,
    });
    expect(football.worlds.map((w) => w.worldKey)).toEqual(['football']);
    expect(football.cells).toHaveLength(1);
    expect(football.cells[0]).toMatchObject({
      worldKey: 'football',
      scopeKey: 'saudi-league',
      mechanicKey: 'closest',
      jobs: 2,
    });

    const all = await service.acceptance({ now: NOW, days: 90 });
    expect(all.worlds.map((w) => [w.worldKey, w.jobs])).toEqual([
      ['anime', 1],
      ['football', 2],
    ]);
    expect(all.worlds[0].acceptanceRate).toBe(0);
  });
});
