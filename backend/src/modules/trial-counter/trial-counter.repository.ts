import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { TRIAL_SOURCES, riyadhDay } from './trial-counter.domain';
import type { TrialEvent, TrialSource } from './trial-counter.domain';
import { trialSums, trialTotals } from './trial-counter.report';
import type {
  TrialCountFilter,
  TrialCountKey,
  TrialSum,
  TrialTotals,
} from './trial-counter.report';
import { TrialCounter } from './trial-counter.schema';

export interface TrialCount {
  packId: string;
  version: number;
  source: TrialSource;
  event: TrialEvent;
}

export interface TrialReport {
  /** Every pack ever counted, whatever the filter. */
  packs: string[];
  totals: TrialTotals;
  /** Every known source, counted or not. */
  bySource: { source: TrialSource; totals: TrialTotals }[];
  /** Days with something counted, newest first. */
  byDay: { day: string; totals: TrialTotals }[];
}

@Injectable()
export class TrialCounterRepository {
  constructor(
    @InjectModel(TrialCounter.name)
    private readonly model: Model<TrialCounter>,
  ) {}

  async add(count: TrialCount, now = new Date()): Promise<void> {
    const { packId, version, source, event } = count;
    await this.model.updateOne(
      { day: riyadhDay(now), packId, version, source, event },
      { $inc: { count: 1 } },
      { upsert: true },
    );
  }

  async report(filter: TrialCountFilter): Promise<TrialReport> {
    const sums = (...keys: TrialCountKey[]) =>
      this.model.aggregate<TrialSum>(trialSums(filter, keys));
    const [packs, all, perSource, perDay] = await Promise.all([
      this.model.distinct('packId'),
      sums(),
      sums('source'),
      sums('day'),
    ]);
    const days = [...new Set(perDay.map((sum) => sum.day as string))];
    return {
      packs: packs.sort(),
      totals: trialTotals(all),
      bySource: TRIAL_SOURCES.map((source) => ({
        source,
        totals: trialTotals(perSource.filter((sum) => sum.source === source)),
      })),
      byDay: days
        .sort()
        .reverse()
        .map((day) => ({
          day,
          totals: trialTotals(perDay.filter((sum) => sum.day === day)),
        })),
    };
  }
}
