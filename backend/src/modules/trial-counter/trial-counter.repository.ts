import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { riyadhDay } from './trial-counter.domain';
import type { TrialEvent, TrialSource } from './trial-counter.domain';
import { TrialCounter } from './trial-counter.schema';

export interface TrialCount {
  packId: string;
  version: number;
  source: TrialSource;
  event: TrialEvent;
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
}
