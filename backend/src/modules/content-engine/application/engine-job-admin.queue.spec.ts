import { ConfigService } from '@nestjs/config';
import { buildGenerationSpecification } from '../domain/generation-specification';
import {
  BudgetExceededError,
  PricingUnavailableError,
} from '../domain/content-engine.constants';
import { isStalled } from './engine-inventory.service';
import { AuthoringContextService } from './authoring-context.service';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { EngineJobAdminService } from './engine-job-admin.service';

/** The Admin seam's side of the server-side queue. */
const actor = { actorId: 'owner', actorEmail: '' };
const JOB = '6b12e0a1a5c86bd1e5fed6b5';

const jobRow = (over: Record<string, unknown> = {}) => ({
  _id: JOB,
  status: 'queued',
  queuedAt: new Date(),
  createdBy: 'owner',
  mechanicKey: 'read-your-opponent',
  worldKey: 'w',
  scopeKey: 's',
  targetCount: 5,
  attempts: 0,
  cancellationRequested: false,
  ...over,
});

const build = (row: Record<string, unknown>, busy: boolean) => {
  const queue = {
    startNext: jest.fn(async () => null),
    isBusy: jest.fn(async () => busy),
    add: jest.fn(async () => undefined),
  };
  const runJob = jest.fn(async () => ({ jobId: JOB }));
  const jobs = {
    findById: jest.fn(async () => row),
    list: jest.fn(async () => ({ items: [row], nextCursor: null })),
    queuePositions: jest.fn(async () => new Map([[JOB, 3]])),
  };
  const service = new EngineJobAdminService(
    { aggregate: async () => [] } as never,
    jobs as never,
    {
      spentForJob: async () => ({
        spentMicros: 0,
        reservedMicros: 0,
        calls: 0,
      }),
    } as never,
    {} as never,
    { runJob } as never,
    { get: () => undefined } as unknown as ConfigService,
    ...(Array.from({ length: 10 }, () => undefined) as never[]),
    queue as never,
  );
  return { service, queue, runJob, jobs };
};

const completeSpec = buildGenerationSpecification({
  config: {
    get: (key: string) =>
      ({ ENGINE_PROVIDER_NAME: 'fake', ENGINE_GENERATION_MODEL: 'm' })[key],
  } as unknown as ConfigService,
  context: {
    worldKey: 'w',
    scopeKey: 's',
    mechanicKey: 'read-your-opponent',
    contextHash: 'c'.repeat(64),
    effectiveRules: {
      version: 1,
      digest: 'r'.repeat(64),
      rules: [],
      resolved: [],
      conflicts: [],
      structuredSources: [],
    },
  },
  targetCount: 5,
});

describe('EngineJobAdminService and the queue', () => {
  it('tells where a waiting batch stands, in one job and in the list', async () => {
    const { service } = build(jobRow(), false);
    expect(await service.status(JOB)).toMatchObject({ queuePosition: 3 });
    expect((await service.listJobs()).items[0]).toMatchObject({
      queuePosition: 3,
    });
  });

  it('gives no place to a running batch or one from before the queue', async () => {
    for (const row of [
      jobRow({ status: 'leased' }),
      jobRow({ queuedAt: null }),
    ]) {
      const { service, jobs } = build(row, false);
      expect(await service.status(JOB)).toMatchObject({ queuePosition: null });
      expect(jobs.queuePositions).not.toHaveBeenCalled();
    }
  });

  it('puts a pressed batch in the queue while another of the admin’s runs', async () => {
    const { service, queue, runJob } = build(
      jobRow({ generationSpec: completeSpec }),
      true,
    );
    expect(await service.runJob(JOB, actor)).toEqual({
      jobId: JOB,
      alreadyRunning: true,
    });
    expect(queue.add).toHaveBeenCalledWith(JOB);
    expect(runJob).not.toHaveBeenCalled();
  });

  it('starts the next one when a pressed batch ends', async () => {
    const { service, queue, runJob } = build(
      jobRow({ generationSpec: completeSpec }),
      false,
    );
    await service.runJob(JOB, actor);
    expect(runJob).toHaveBeenCalled();
    expect(queue.startNext).toHaveBeenCalledWith('owner');
  });

  it('does not call a batch waiting for its turn stalled', () => {
    const now = new Date('2026-12-16T12:00:00Z');
    const quiet = new Date('2026-12-16T09:00:00Z');
    expect(isStalled({ status: 'queued', queuedAt: quiet }, quiet, now)).toBe(
      false,
    );
    expect(isStalled({ status: 'queued', queuedAt: null }, quiet, now)).toBe(
      true,
    );
  });
});

describe('a batch its budget refuses', () => {
  it.each([
    new BudgetExceededError('batch', 5, 1),
    new PricingUnavailableError('anthropic', 'm'),
  ])('ends with its own reason instead of being retried', async (refusal) => {
    const fail = jest.fn(async () => undefined);
    const releaseForRetry = jest.fn(async () => undefined);
    const orchestrator = new ContentEngineOrchestratorService(
      {} as never,
      {
        fail,
        releaseForRetry,
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {} as never,
      {
        resolve: () => {
          throw refusal;
        },
      } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );
    await orchestrator.run({ jobId: JOB, leaseEpoch: 1 } as never);
    expect(fail).toHaveBeenCalledWith(JOB, 1, refusal.message);
    expect(releaseForRetry).not.toHaveBeenCalled();
  });
});

it('offers no family a batch could not draw from', () => {
  const config = { get: () => undefined } as unknown as ConfigService;
  const contexts = new AuthoringContextService(config);
  const service = new EngineJobAdminService(
    {} as never,
    {} as never,
    {} as never,
    contexts,
    {} as never,
    config,
  );
  const offered = (scopeKey: string, mechanicKey: string, worldKey: string) =>
    service
      .familiesFor({ worldKey, scopeKey, mechanicKey })
      .families.map(({ familyKey }) => familyKey);
  const songs = offered('saudi-music', 'closest', 'music');
  // Paused by the owner on 2026-12-14.
  expect(songs).not.toContain('artist-age-career');
  expect(songs).toEqual(
    expect.arrayContaining(['release-year', 'view-count', 'voice-mimic']),
  );
});
