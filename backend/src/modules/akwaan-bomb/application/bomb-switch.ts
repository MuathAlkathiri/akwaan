import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { BombState } from '../persistence/bomb.schemas';

const FRESH_MS = 5_000;

/** Whether the page is on. Off until an admin turns it on. */
@Injectable()
export class BombSwitch {
  private known?: { enabled: boolean; at: number };

  constructor(
    @InjectModel(BombState.name) private readonly model: Model<BombState>,
  ) {}

  async on(): Promise<boolean> {
    if (!this.known || Date.now() - this.known.at > FRESH_MS) {
      const row = await this.model.findById('switch').lean();
      this.known = { enabled: row?.enabled === true, at: Date.now() };
    }
    return this.known.enabled;
  }

  async set(enabled: boolean): Promise<void> {
    await this.model.updateOne(
      { _id: 'switch' },
      { $set: { enabled } },
      { upsert: true },
    );
    this.known = { enabled, at: Date.now() };
  }

  forget(): void {
    this.known = undefined;
  }
}
