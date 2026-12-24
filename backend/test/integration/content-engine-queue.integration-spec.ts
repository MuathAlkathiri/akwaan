import { ConfigService } from '@nestjs/config';
import { Connection, createConnection, Model } from 'mongoose';
import type { ContentEngineOrchestratorService } from '../../src/modules/content-engine/application/content-engine-orchestrator.service';
import { EngineJobQueueService } from '../../src/modules/content-engine/application/engine-job-queue.service';
import { GenerationJobService } from '../../src/modules/content-engine/application/generation-job.service';
import {
  EngineJobDocument,
  EngineJobSchema,
} from '../../src/modules/content-engine/schemas/engine-job.schema';
import { isolatedTestDatabaseUri } from '../helpers/test-database';

/**
 * The server-side queue against a real database: its order, its one running
 * job per admin, and two instances starting work at the same moment are all
 * properties of Mongo filters a mock would only repeat back.
 */
describe('Content Engine job queue', () => {
  let database: Connection;
  let model: Model<EngineJobDocument>;
  let jobs: GenerationJobService;

  beforeAll(async () => {
    database = await createConnection(
      isolatedTestDatabaseUri('content-engine-queue'),
    ).asPromise();
    model = database.model<EngineJobDocument>(
      EngineJobDocument.name,
      EngineJobSchema,
    );
    await model.init();
    jobs = new GenerationJobService(model, {
      get: (key: string) => (key === 'CONTENT_ENGINE_ENABLED' ? 'true' : ''),
    } as unknown as ConfigService);
  });
  afterEach(() => model.deleteMany({}));
  afterAll(async () => {
    await database.dropDatabase();
    await database.close();
  });

  const submit = async (revision: string, createdBy: string | null) =>
    (
      await jobs.submit({
        mechanicKey: 'read-your-opponent',
        worldKey: 'video-games',
        scopeKey: 'overwatch',
        targetCount: 5,
        contextRevision: revision,
        createdBy,
      })
    ).jobId;

  /** An instance: its own queue service, whose runs end when told to. */
  const instance = () => {
    const ends: Array<() => void> = [];
    const started: string[] = [];
    const queue = new EngineJobQueueService(
      jobs,
      {
        run: async (job: { jobId: string; leaseEpoch: number }) => {
          started.push(job.jobId);
          await new Promise<void>((resolve) => ends.push(resolve));
          await jobs.awaitReview({ ...job, reason: 'done' });
        },
      } as unknown as ContentEngineOrchestratorService,
      { get: () => 'true' } as unknown as ConfigService,
    );
    return {
      queue,
      started,
      finishAll: async () => {
        while (ends.length) {
          ends.shift()!();
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        await queue.idle();
      },
    };
  };

  it('never runs two jobs of one admin when two instances start at once', async () => {
    const first = instance();
    const second = instance();
    const ids: string[] = [];
    for (let i = 0; i < 6; i += 1) ids.push(await submit(`race-${i}`, 'owner'));
    await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        (i % 2 ? first : second).queue.startNext('owner'),
      ),
    );
    expect(await model.countDocuments({ status: 'leased' })).toBe(1);
    expect([...first.started, ...second.started]).toEqual([ids[0]]);

    await Promise.all([first.finishAll(), second.finishAll()]);
    expect(await model.countDocuments({ status: 'awaiting_review' })).toBe(6);
    expect([...first.started, ...second.started]).toEqual(ids);
  });

  it.each([
    ['the owner’s batch', 'an automatic one', 'autopilot', 'owner'],
    ['an automatic batch', 'the owner’s', 'owner', 'autopilot'],
  ])('%s does not wait for %s', async (_waits, _runs, busy, waiting) => {
    const { queue, started, finishAll } = instance();
    const running = await submit('running', busy);
    await jobs.leaseById({ jobId: running, owner: `admin:${busy}` });
    const next = await submit('next', waiting);
    expect(await queue.startNext(busy)).toBeNull();
    expect(await queue.startNext(waiting)).toBe(next);
    await finishAll();
    expect(started).toEqual([next]);
  });

  it('says where each job stands in its own admin’s queue', async () => {
    const a = await submit('a', 'owner');
    const x = await submit('x', 'other');
    const b = await submit('b', 'owner');
    const positions = await jobs.queuePositions(['owner', 'other']);
    expect([a, b, x].map((id) => positions.get(id))).toEqual([1, 2, 1]);
  });

  it('never starts a job from before the queue until someone runs it', async () => {
    const { queue, started, finishAll } = instance();
    const old = await submit('old', 'owner');
    await model.collection.updateOne({}, { $unset: { queuedAt: 1 } });
    expect(await queue.startAll()).toEqual([]);
    await jobs.enqueue(old);
    expect(await queue.startAll()).toEqual([old]);
    await finishAll();
    expect(started).toEqual([old]);
  });

  it('lets the other jobs go before one released for a retry', async () => {
    const a = await submit('a', 'owner');
    const b = await submit('b', 'owner');
    const leased = await jobs.leaseById({ jobId: a, owner: 'admin:owner' });
    expect(await jobs.hasRunning('owner')).toBe(true);
    await jobs.releaseForRetry(a, leased!.leaseEpoch, 'socket hang up');
    expect((await jobs.nextQueued('owner'))?.jobId).toBe(b);
    await jobs.requestCancellation(b);
    expect(await jobs.nextQueued('owner')).toBeNull();
    const later = new Date(Date.now() + 61_000);
    expect((await jobs.nextQueued('owner', later))?.jobId).toBe(a);
  });
});
