import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { MAX_JOB_ATTEMPTS } from '../domain/content-engine.constants';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { EngineBudgetService } from './engine-budget.service';
import { GenerationJobService } from './generation-job.service';

/**
 * The database side of lease recovery. Every transition is one fenced write,
 * so what matters is exactly which documents each filter can match.
 */
const JOB_ID = '6b12e0a1a5c86bd1e5fed6b5';

type Chain = {
  sort: jest.Mock;
  limit: jest.Mock;
  lean: jest.Mock;
  exec: jest.Mock;
};

const query = <T>(value: T): Chain => {
  const chain: Chain = {
    sort: jest.fn(() => chain),
    limit: jest.fn(() => chain),
    lean: jest.fn(() => chain),
    exec: jest.fn(async () => value),
  };
  return chain;
};

const service = (model: Record<string, jest.Mock>) =>
  new GenerationJobService(
    model as unknown as Model<EngineJobDocument>,
    { get: () => 'true' } as unknown as ConfigService,
  );

describe('GenerationJobService lease recovery', () => {
  const now = new Date('2026-12-04T16:00:00.000Z');

  it('finds only leased jobs whose lease has lapsed, oldest lapse first', async () => {
    const chain = query([
      {
        _id: JOB_ID,
        leaseEpoch: 1,
        attempts: 1,
        cancellationRequested: false,
      },
    ]);
    const find = jest.fn(() => chain);
    await expect(service({ find }).findExpiredLeases({ now })).resolves.toEqual(
      [
        {
          jobId: JOB_ID,
          leaseEpoch: 1,
          attempts: 1,
          cancellationRequested: false,
        },
      ],
    );
    // A live lease (expiry in the future) cannot match.
    expect(find).toHaveBeenCalledWith(
      { status: 'leased', leaseExpiresAt: { $lt: now } },
      expect.anything(),
    );
    expect(chain.sort).toHaveBeenCalledWith({ leaseExpiresAt: 1 });
  });

  it('claims for recovery only a lapsed lease, never a queued job', async () => {
    const findOneAndUpdate = jest.fn(() => query(null));
    await service({ findOneAndUpdate }).leaseById({
      jobId: JOB_ID,
      owner: 'recovery:test',
      requireExpiredLease: true,
      now,
    });
    const [filter, update] = findOneAndUpdate.mock.calls[0] as unknown as [
      Record<string, unknown>,
      Record<string, unknown>,
    ];
    expect(filter).toMatchObject({
      cancellationRequested: false,
      attempts: { $lt: MAX_JOB_ATTEMPTS },
      $or: [{ status: 'leased', leaseExpiresAt: { $lt: now } }],
    });
    // The claim issues a strictly higher fencing epoch and spends an attempt.
    expect(update).toMatchObject({ $inc: { leaseEpoch: 1, attempts: 1 } });
  });

  it('keeps the Admin claim able to run a queued job', async () => {
    const findOneAndUpdate = jest.fn(() => query(null));
    await service({ findOneAndUpdate }).leaseById({
      jobId: JOB_ID,
      owner: 'admin:1',
      now,
    });
    const [filter] = findOneAndUpdate.mock.calls[0] as unknown as [
      Record<string, unknown>,
    ];
    expect(filter.$or).toEqual([
      { status: 'queued' },
      { status: 'leased', leaseExpiresAt: { $lt: now } },
    ]);
  });

  it('settles a lapsed lease only under its epoch and only while still lapsed', async () => {
    const updateOne = jest.fn(() => query({ modifiedCount: 1 }));
    await expect(
      service({ updateOne }).settleExpiredLease({
        jobId: JOB_ID,
        leaseEpoch: 3,
        status: 'failed',
        lastError: 'why',
        now,
      }),
    ).resolves.toBe(true);
    expect(updateOne).toHaveBeenCalledWith(
      {
        _id: JOB_ID,
        leaseEpoch: 3,
        status: 'leased',
        leaseExpiresAt: { $lt: now },
      },
      {
        $set: {
          status: 'failed',
          leaseOwner: null,
          leaseExpiresAt: null,
          lastError: 'why',
        },
      },
    );
  });

  it('reports a lost race when another instance moved the job first', async () => {
    const updateOne = jest.fn(() => query({ modifiedCount: 0 }));
    await expect(
      service({ updateOne }).settleExpiredLease({
        jobId: JOB_ID,
        leaseEpoch: 3,
        status: 'cancelled',
        now,
      }),
    ).resolves.toBe(false);
  });
});

describe('EngineBudgetService reclaim scoped to one job', () => {
  it('lists only that job’s open reservations', async () => {
    const chain = query([]);
    const find = jest.fn(() => chain);
    const budget = new EngineBudgetService(
      {} as never,
      { find } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );
    const now = new Date('2026-12-04T16:00:00.000Z');
    await expect(
      budget.reclaimStaleReservations({ staleAfterMs: 0, jobId: JOB_ID, now }),
    ).resolves.toBe(0);
    expect(find).toHaveBeenCalledWith({
      status: 'reserved',
      createdAt: { $lt: now },
      jobId: JOB_ID,
    });
  });
});
