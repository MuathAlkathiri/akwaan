import { MAX_JOB_ATTEMPTS } from '../domain/content-engine.constants';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { EngineBudgetService } from './engine-budget.service';
import {
  EngineLeaseRecoverySweeper,
  INTERRUPTED_ATTEMPTS_EXHAUSTED,
} from './engine-lease-recovery.sweeper';
import { GenerationJobService, LeasedJob } from './generation-job.service';

/**
 * A deploy that replaces the instance mid-batch kills the run and leaves the
 * job `leased` for ever. The sweeper is what notices, and resumes it.
 */
type Lapsed = {
  jobId: string;
  leaseEpoch: number;
  attempts: number;
  cancellationRequested: boolean;
};

const lapsed = (over: Partial<Lapsed> = {}): Lapsed => ({
  jobId: '6b12e0a1a5c86bd1e5fed6b5',
  leaseEpoch: 1,
  attempts: 1,
  cancellationRequested: false,
  ...over,
});

const leasedFrom = (job: Lapsed): LeasedJob => ({
  jobId: job.jobId,
  leaseEpoch: job.leaseEpoch + 1,
  mechanicKey: 'bomb',
  worldKey: 'video-games',
  scopeKey: 'call-of-duty',
  targetCount: 20,
  attempts: job.attempts + 1,
});

const setup = (
  rows: Lapsed[],
  {
    enabled = true,
    leaseById = jest.fn(async (input: { jobId: string }) => {
      const row = rows.find((candidate) => candidate.jobId === input.jobId);
      return row ? leasedFrom(row) : null;
    }),
    run = jest.fn(async () => undefined),
  }: {
    enabled?: boolean;
    leaseById?: jest.Mock;
    run?: jest.Mock;
  } = {},
) => {
  const calls: string[] = [];
  const jobs = {
    enabled: jest.fn(() => enabled),
    findExpiredLeases: jest.fn(async () => rows),
    settleExpiredLease: jest.fn(async () => true),
    leaseById: jest.fn(async (input: { jobId: string }) => {
      calls.push(`lease:${input.jobId}`);
      return leaseById(input);
    }),
  };
  const budget = {
    reclaimStaleReservations: jest.fn(async (input: { jobId: string }) => {
      calls.push(`reclaim:${input.jobId}`);
      return 0;
    }),
  };
  const orchestrator = { run };
  const sweeper = new EngineLeaseRecoverySweeper(
    jobs as unknown as GenerationJobService,
    budget as unknown as EngineBudgetService,
    orchestrator as unknown as ContentEngineOrchestratorService,
  );
  return { sweeper, jobs, budget, run, leaseById, calls };
};

describe('EngineLeaseRecoverySweeper', () => {
  afterEach(() => jest.useRealTimers());

  it('resumes a job whose lease lapsed, under a fresh fenced lease', async () => {
    const job = lapsed();
    const { sweeper, jobs, run } = setup([job]);

    await expect(sweeper.sweep()).resolves.toEqual({
      resumed: job.jobId,
      failed: 0,
      cancelled: 0,
    });
    await sweeper.idle();

    // Only a lapsed lease may be claimed — never a queued job nobody ran.
    expect(jobs.leaseById).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: job.jobId,
        requireExpiredLease: true,
        owner: expect.stringMatching(/^recovery:/),
      }),
    );
    // The orchestrator resumes from checkpoints under the new epoch.
    expect(run).toHaveBeenCalledWith(leasedFrom(job));
  });

  it('reclaims the dead run’s reservations before claiming, never after', async () => {
    // After the claim the job holds a live lease again, and the budget would
    // (rightly) refuse to reclaim — stranding the dead run's money for good.
    const job = lapsed();
    const { sweeper, budget, calls } = setup([job]);
    await sweeper.sweep();
    await sweeper.idle();
    expect(budget.reclaimStaleReservations).toHaveBeenCalledWith({
      staleAfterMs: 0,
      jobId: job.jobId,
    });
    expect(calls).toEqual([`reclaim:${job.jobId}`, `lease:${job.jobId}`]);
  });

  it('does not run a job another instance claimed first', async () => {
    const { sweeper, run } = setup([lapsed()], {
      leaseById: jest.fn(async () => null),
    });
    await expect(sweeper.sweep()).resolves.toEqual({
      resumed: null,
      failed: 0,
      cancelled: 0,
    });
    expect(run).not.toHaveBeenCalled();
  });

  it('fails a lapsed job that has used all its attempts, with a reason the Admin shows', async () => {
    const job = lapsed({ attempts: MAX_JOB_ATTEMPTS });
    const { sweeper, jobs, budget, run } = setup([job]);
    await expect(sweeper.sweep()).resolves.toEqual({
      resumed: null,
      failed: 1,
      cancelled: 0,
    });
    expect(jobs.settleExpiredLease).toHaveBeenCalledWith({
      jobId: job.jobId,
      leaseEpoch: job.leaseEpoch,
      status: 'failed',
      lastError: INTERRUPTED_ATTEMPTS_EXHAUSTED,
    });
    expect(budget.reclaimStaleReservations).toHaveBeenCalledWith({
      staleAfterMs: 0,
      jobId: job.jobId,
    });
    expect(jobs.leaseById).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  });

  it('cancels a lapsed job whose cancellation was requested, instead of resuming it', async () => {
    const job = lapsed({ cancellationRequested: true });
    const { sweeper, jobs, run } = setup([job]);
    await expect(sweeper.sweep()).resolves.toEqual({
      resumed: null,
      failed: 0,
      cancelled: 1,
    });
    expect(jobs.settleExpiredLease).toHaveBeenCalledWith({
      jobId: job.jobId,
      leaseEpoch: job.leaseEpoch,
      status: 'cancelled',
    });
    expect(run).not.toHaveBeenCalled();
  });

  it('carries one resumed run at a time per instance', async () => {
    let finish!: () => void;
    const run = jest.fn(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const a = lapsed({ jobId: 'aaaaaaaaaaaaaaaaaaaaaaaa' });
    const b = lapsed({ jobId: 'bbbbbbbbbbbbbbbbbbbbbbbb' });
    const { sweeper, jobs } = setup([a, b], { run });

    expect((await sweeper.sweep()).resumed).toBe(a.jobId);
    // Still running: the next pass leaves b for later.
    expect((await sweeper.sweep()).resumed).toBeNull();
    expect(jobs.leaseById).toHaveBeenCalledTimes(1);

    finish();
    await sweeper.idle();
    expect((await sweeper.sweep()).resumed).toBe(a.jobId);
  });

  it('survives a run that throws, and is free to resume again', async () => {
    const run = jest.fn(async () => {
      throw new Error('lease lost');
    });
    const { sweeper } = setup([lapsed()], { run });
    await sweeper.sweep();
    await expect(sweeper.idle()).resolves.toBeUndefined();
    expect((await sweeper.sweep()).resumed).not.toBeNull();
  });

  it('carries on when one job cannot be recovered', async () => {
    const leaseById = jest
      .fn()
      .mockRejectedValueOnce(new Error('mongo blip'))
      .mockImplementation(async (input: { jobId: string }) =>
        leasedFrom(lapsed({ jobId: input.jobId })),
      );
    const { sweeper } = setup(
      [
        lapsed({ jobId: 'aaaaaaaaaaaaaaaaaaaaaaaa' }),
        lapsed({ jobId: 'bbbbbbbbbbbbbbbbbbbbbbbb' }),
      ],
      { leaseById },
    );
    expect((await sweeper.sweep()).resumed).toBe('bbbbbbbbbbbbbbbbbbbbbbbb');
  });

  it('touches nothing when no lease has lapsed', async () => {
    // A live lease is never returned by findExpiredLeases, so a run that is
    // still renewing is never claimed or reclaimed.
    const { sweeper, jobs, budget, run } = setup([]);
    await expect(sweeper.sweep()).resolves.toEqual({
      resumed: null,
      failed: 0,
      cancelled: 0,
    });
    expect(jobs.leaseById).not.toHaveBeenCalled();
    expect(jobs.settleExpiredLease).not.toHaveBeenCalled();
    expect(budget.reclaimStaleReservations).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  });

  it('sweeps at boot and then every minute, because a dead lease may not have lapsed yet', async () => {
    jest.useFakeTimers();
    const { sweeper, jobs } = setup([]);
    await sweeper.onApplicationBootstrap();
    expect(jobs.findExpiredLeases).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(EngineLeaseRecoverySweeper.INTERVAL_MS);
    expect(jobs.findExpiredLeases).toHaveBeenCalledTimes(2);

    sweeper.onModuleDestroy();
  });

  it('stops sweeping on shutdown', async () => {
    jest.useFakeTimers();
    const { sweeper, jobs } = setup([lapsed()]);
    await sweeper.onApplicationBootstrap();
    const before = jobs.findExpiredLeases.mock.calls.length;

    sweeper.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(
      EngineLeaseRecoverySweeper.INTERVAL_MS * 3,
    );
    expect(jobs.findExpiredLeases).toHaveBeenCalledTimes(before);
    await expect(sweeper.sweep()).resolves.toEqual({
      resumed: null,
      failed: 0,
      cancelled: 0,
    });
  });

  it('does nothing at all while the engine is switched off', async () => {
    jest.useFakeTimers();
    const { sweeper, jobs } = setup([lapsed()], { enabled: false });
    await sweeper.onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(
      EngineLeaseRecoverySweeper.INTERVAL_MS * 2,
    );
    expect(jobs.findExpiredLeases).not.toHaveBeenCalled();
  });
});
