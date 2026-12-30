import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MiniMatchDayDocument } from './mini-match-day.schema';

export interface MiniMatchDayKey {
  phoneKey: string;
  worldId: string;
  day: string;
}

@Injectable()
export class MiniMatchDayRepository {
  constructor(
    @InjectModel(MiniMatchDayDocument.name)
    private readonly model: Model<MiniMatchDayDocument>,
  ) {}

  async sessionFor(key: MiniMatchDayKey): Promise<string | undefined> {
    return (await this.model.findOne(key).lean().exec())?.sessionId;
  }

  /** The session holding the day after this call: this one, or an earlier one. */
  async claim(
    key: MiniMatchDayKey,
    sessionId: string,
    now: Date,
  ): Promise<string> {
    try {
      await this.model.create({ ...key, sessionId, createdAt: now });
      return sessionId;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return (await this.sessionFor(key)) ?? sessionId;
    }
  }

  async release(key: MiniMatchDayKey, sessionId: string): Promise<void> {
    await this.model.deleteOne({ ...key, sessionId }).exec();
  }
}
