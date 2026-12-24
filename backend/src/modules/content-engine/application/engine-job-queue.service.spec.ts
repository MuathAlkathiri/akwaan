import type { ConfigService } from '@nestjs/config';
import { EngineLeaseRecoverySweeper } from './engine-lease-recovery.sweeper';
import { EngineJobQueueService } from './engine-job-queue.service';
import type { EngineBudgetService } from './engine-budget.service';
import type { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import type { GenerationJobService, LeasedJob } from './generation-job.service';

/**
 * The jobs collection as the queue sees it. The same rules against a real
 * database, two instances racing included, are in
 * `test/integration/content-engine-queue.integration-spec.ts`.
 */
type Row = {
  jobId: string;
  admin: string;
  status: string;
  lastError?: string;
};

const flush = async () => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
};

const setup = (rows: Row[], { enabled = true, serverKey = '' } = {}) => {
  const ends = new Map<string, (status: string, reason?: string) => void>();
  const started: string[] = [];
  const row = (jobId: string) => rows.find((item) => item.jobId === jobId)!;
  const jobs = {
    enabled: () => enabled,
    nextQueued: jest.fn(async (adminId: string) => {
      const next = rows.find(
        (item) => item.admin === adminId && item.status === 'queued',
      );
      return next ? { jobId: next.jobId, createdByEmail: null } : null;
    }),
    hasRunning: async (adminId: string) =>
      rows.some((item) => item.admin === adminId && item.status === 'leased'),
    adminsWithQueuedJobs: async () => [
      ...new Set(
        rows
          .filter((item) => item.status === 'queued')
          .map((item) => item.admin),
      ),
    ],
    leaseById: jest.fn(async ({ jobId }: { jobId: string }) => {
      if (row(jobId).status !== 'queued') return null;
      row(jobId).status = 'leased';
      return { jobId, attempts: 1 } as LeasedJob;
    }),
    findExpiredLeases: async () => [],
  };
  // The orchestrator writes the terminal state itself, then returns.
  const run = jest.fn(
    ({ jobId }: LeasedJob) =>
      new Promise<void>((resolve) => {
        started.push(jobId);
        ends.set(jobId, (status, reason) => {
          row(jobId).status = status;
          row(jobId).lastError = reason;
          resolve();
        });
      }),
  );
  const orchestrator = { run } as unknown as ContentEngineOrchestratorService;
  const service = () =>
    new EngineJobQueueService(
      jobs as unknown as GenerationJobService,
      orchestrator,
      { get: () => serverKey } as unknown as ConfigService,
    );
  const end = async (jobId: string, status: string, reason?: string) => {
    ends.get(jobId)!(status, reason);
    await flush();
  };
  return { jobs, orchestrator, queue: service(), service, started, end, run };
};

const queued = (jobId: string, admin = 'owner'): Row => ({
  jobId,
  admin,
  status: 'queued',
});

describe('EngineJobQueueService', () => {
  it.each(['awaiting_review', 'completed', 'failed', 'cancelled'])(
    'starts the oldest waiting job of the same admin when one ends %s',
    async (status) => {
      const { queue, started, end } = setup([
        queued('a'),
        queued('b'),
        queued('c'),
      ]);
      expect(await queue.startNext('owner')).toBe('a');
      expect(started).toEqual(['a']);
      await end('a', status);
      expect(started).toEqual(['a', 'b']);
    },
  );

  it('runs one job per admin, and two admins side by side', async () => {
    const { queue, started } = setup([
      queued('a'),
      queued('b'),
      queued('x', 'other'),
    ]);
    await queue.startNext('owner');
    expect(await queue.startNext('owner')).toBeNull();
    expect(await queue.startNext('other')).toBe('x');
    expect(started).toEqual(['a', 'x']);
  });

  it('claims once when two calls arrive together', async () => {
    const { queue, started } = setup([queued('a'), queued('b')]);
    await Promise.all([queue.startNext('owner'), queue.startNext('owner')]);
    expect(started).toEqual(['a']);
  });

  it('moves on from a job its budget refused', async () => {
    const rows = [queued('a'), queued('b')];
    const { queue, started, end } = setup(rows);
    await queue.startNext('owner');
    await end('a', 'failed', 'MONTHLY_BUDGET_EXCEEDED');
    expect(started).toEqual(['a', 'b']);
    expect(rows[0].lastError).toBe('MONTHLY_BUDGET_EXCEEDED');
  });

  it('moves on when a run throws', async () => {
    const rows = [queued('a'), queued('b')];
    const { queue, run, started } = setup(rows);
    run.mockImplementationOnce(async ({ jobId }) => {
      started.push(jobId);
      rows[0].status = 'failed';
      throw new Error('lease lost');
    });
    await queue.startNext('owner');
    await flush();
    expect(started).toEqual(['a', 'b']);
  });

  it('picks queued jobs up again after a restart, from the existing sweep', async () => {
    const { jobs, orchestrator, service, started } = setup([
      queued('a'),
      queued('b'),
      queued('x', 'other'),
    ]);
    const restarted = new EngineLeaseRecoverySweeper(
      jobs as unknown as GenerationJobService,
      {} as EngineBudgetService,
      orchestrator,
      service(),
    );
    await restarted.sweep();
    expect(started).toEqual(['a', 'x']);
    // The next pass finds both admins busy.
    await restarted.sweep();
    expect(started).toEqual(['a', 'x']);
  });

  it('leaves an admin alone whose job still runs on another instance', async () => {
    const { queue, started } = setup([
      { jobId: 'a', admin: 'owner', status: 'leased' },
      queued('b'),
    ]);
    expect(await queue.startAll()).toEqual([]);
    expect(started).toEqual([]);
  });

  it('the server key stops automatic batches only', async () => {
    const rows = () => [queued('auto', 'autopilot'), queued('mine')];
    const off = setup(rows());
    expect(await off.queue.startNext('autopilot')).toBeNull();
    expect(off.jobs.nextQueued).not.toHaveBeenCalled();
    expect(await off.queue.startNext('owner')).toBe('mine');

    const on = setup(rows(), { serverKey: 'true' });
    expect(await on.queue.startAll()).toEqual(['auto', 'mine']);
  });

  it('starts nothing with the engine off, for no admin, or on the way out', async () => {
    const off = setup([queued('a')], { enabled: false });
    expect(await off.queue.startNext('owner')).toBeNull();
    const { queue, started } = setup([queued('a')]);
    expect(await queue.startNext(null)).toBeNull();
    queue.onModuleDestroy();
    expect(await queue.startNext('owner')).toBeNull();
    expect(started).toEqual([]);
  });
});
