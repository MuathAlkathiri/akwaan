import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type {
  EngineOverviewReader,
  EngineStats,
} from '../../admin-overview/domain/overview';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { EngineBudgetService } from './engine-budget.service';

/**
 * The engine's figures for the admin overview.
 *
 * Read-only. The budget comes from `EngineBudgetService.snapshot()`, so the
 * period key and the default cap are the ones the engine itself spends
 * against, and a month with no budget row reads as the configured cap with
 * nothing spent or reserved — no row is created.
 */
@Injectable()
export class EngineOverviewReaderService implements EngineOverviewReader {
  constructor(
    private readonly budget: EngineBudgetService,
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
  ) {}

  async read(input: { now: Date; since: Date }): Promise<EngineStats> {
    const [budget, failedJobs7, awaitingReviewJobs] = await Promise.all([
      this.budget.snapshot(input.now),
      this.jobs
        .countDocuments({ status: 'failed', updatedAt: { $gte: input.since } })
        .exec(),
      this.jobs.countDocuments({ status: 'awaiting_review' }).exec(),
    ]);
    return {
      periodKey: budget.periodKey,
      capMicros: budget.capMicros,
      spentMicros: budget.spentMicros,
      reservedMicros: budget.reservedMicros,
      failedJobs7,
      awaitingReviewJobs,
    };
  }
}
