import { MODULE_METADATA } from '@nestjs/common/constants';
import { ENGINE_OVERVIEW_READER } from '../../admin-overview/domain/overview';
import {
  DEFAULT_MONTHLY_CAP_SAR,
  sarToMicros,
} from '../domain/content-engine.constants';
import { ContentEngineModule } from '../content-engine.module';
import { EngineBudgetService } from './engine-budget.service';
import { EngineOverviewReaderService } from './engine-overview.reader';

const exec = <T>(value: T) => ({
  exec: async () => value,
  lean: () => ({ exec: async () => value }),
});

function budgetService(row: unknown, monthlyCapSar?: string) {
  const findOne = jest.fn(() => exec(row));
  const updateOne = jest.fn();
  const config = {
    get: (key: string) =>
      key === 'ENGINE_MONTHLY_CAP_SAR' ? monthlyCapSar : undefined,
  };
  const service = new EngineBudgetService(
    { findOne, updateOne } as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    config as never,
  );
  return { service, findOne, updateOne };
}

function jobsModel(counts: { failed: number; awaiting: number }) {
  const countDocuments = jest.fn((filter: { status: string }) =>
    exec(filter.status === 'failed' ? counts.failed : counts.awaiting),
  );
  return { countDocuments };
}

const now = new Date('2026-12-04T09:30:00.000Z');
const since = new Date('2026-11-27T21:00:00.000Z');

describe('EngineOverviewReaderService', () => {
  it('reads the current month from its budget row and counts the jobs', async () => {
    const { service, findOne } = budgetService({
      periodKey: '2026-12',
      capMicros: 250_000_000,
      spentMicros: 12_500_000,
      reservedMicros: 1_000_000,
    });
    const jobs = jobsModel({ failed: 3, awaiting: 5 });
    const reader = new EngineOverviewReaderService(service, jobs as never);

    await expect(reader.read({ now, since })).resolves.toEqual({
      periodKey: '2026-12',
      capMicros: 250_000_000,
      spentMicros: 12_500_000,
      reservedMicros: 1_000_000,
      failedJobs7: 3,
      awaitingReviewJobs: 5,
    });
    expect(findOne).toHaveBeenCalledWith({ periodKey: '2026-12' });
  });

  it('counts failed jobs updated since the window start, and every job awaiting review', async () => {
    const { service } = budgetService(null);
    const jobs = jobsModel({ failed: 0, awaiting: 0 });
    const reader = new EngineOverviewReaderService(service, jobs as never);

    await reader.read({ now, since });

    expect(jobs.countDocuments).toHaveBeenCalledWith({
      status: 'failed',
      updatedAt: { $gte: since },
    });
    expect(jobs.countDocuments).toHaveBeenCalledWith({
      status: 'awaiting_review',
    });
  });

  it('falls back to the configured cap and zeros when the month has no row, without writing one', async () => {
    const { service, updateOne } = budgetService(null, '40');
    const reader = new EngineOverviewReaderService(
      service,
      jobsModel({ failed: 1, awaiting: 2 }) as never,
    );

    await expect(reader.read({ now, since })).resolves.toEqual({
      periodKey: '2026-12',
      capMicros: sarToMicros(40),
      spentMicros: 0,
      reservedMicros: 0,
      failedJobs7: 1,
      awaitingReviewJobs: 2,
    });
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('uses the default monthly cap when none is configured', async () => {
    const { service } = budgetService(null);
    const reader = new EngineOverviewReaderService(
      service,
      jobsModel({ failed: 0, awaiting: 0 }) as never,
    );
    const stats = await reader.read({ now, since });
    expect(stats.capMicros).toBe(sarToMicros(DEFAULT_MONTHLY_CAP_SAR));
  });

  it('keys the period by the UTC month of `now`, like the engine spends', async () => {
    const { service, findOne } = budgetService(null);
    const reader = new EngineOverviewReaderService(
      service,
      jobsModel({ failed: 0, awaiting: 0 }) as never,
    );
    const stats = await reader.read({
      now: new Date('2027-01-01T00:30:00.000Z'),
      since,
    });
    expect(stats.periodKey).toBe('2027-01');
    expect(findOne).toHaveBeenCalledWith({ periodKey: '2027-01' });
  });

  it('lets a failed read reject so the overview can show the engine as unreadable', async () => {
    const { service } = budgetService(null);
    const jobs = {
      countDocuments: jest.fn(() => ({
        exec: async () => {
          throw new Error('mongo down');
        },
      })),
    };
    const reader = new EngineOverviewReaderService(service, jobs as never);
    await expect(reader.read({ now, since })).rejects.toThrow('mongo down');
  });
});

describe('ContentEngineModule wiring', () => {
  const metadata = (key: string) =>
    (Reflect.getMetadata(key, ContentEngineModule) ?? []) as unknown[];

  it('provides ENGINE_OVERVIEW_READER with the engine reader', () => {
    expect(metadata(MODULE_METADATA.PROVIDERS)).toContainEqual({
      provide: ENGINE_OVERVIEW_READER,
      useClass: EngineOverviewReaderService,
    });
  });

  it('exports ENGINE_OVERVIEW_READER so the admin overview can inject it', () => {
    expect(metadata(MODULE_METADATA.EXPORTS)).toContain(ENGINE_OVERVIEW_READER);
  });
});
