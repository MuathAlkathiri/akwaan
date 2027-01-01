import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { BombState } from '../persistence/bomb.schemas';

const FRESH_MS = 5_000;

interface Settings {
  enabled: boolean;
  /** The post on X that results are replies to, when there is one. */
  postId: string | null;
}

/** What Admin sets: whether the page is on, and the post. Off until then. */
@Injectable()
export class BombSwitch {
  private known?: Settings & { at: number };

  constructor(
    @InjectModel(BombState.name) private readonly model: Model<BombState>,
  ) {}

  async read(): Promise<Settings> {
    if (!this.known || Date.now() - this.known.at > FRESH_MS) {
      const row = await this.model.findById('switch').lean();
      this.known = {
        enabled: row?.enabled === true,
        postId: row?.postId ?? null,
        at: Date.now(),
      };
    }
    const { enabled, postId } = this.known;
    return { enabled, postId };
  }

  async on(): Promise<boolean> {
    return (await this.read()).enabled;
  }

  async set(change: Partial<Settings>): Promise<void> {
    await this.model.updateOne(
      { _id: 'switch' },
      { $set: change },
      { upsert: true },
    );
    this.forget();
  }

  forget(): void {
    this.known = undefined;
  }
}
