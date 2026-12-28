import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { TrialReplyPost } from './trial-reply-post.schema';

@Injectable()
export class TrialReplyPostRepository {
  constructor(
    @InjectModel(TrialReplyPost.name)
    private readonly model: Model<TrialReplyPost>,
  ) {}

  async find(packId: string): Promise<string | null> {
    const row = await this.model.findOne({ packId }).lean();
    return row?.postId ?? null;
  }

  list(): Promise<{ packId: string; postId: string }[]> {
    return this.model
      .find({}, { _id: 0, packId: 1, postId: 1 })
      .sort({ packId: 1 })
      .lean();
  }

  /** Sets the pack's post, or takes it away with `null`. */
  async save(packId: string, postId: string | null): Promise<void> {
    if (postId === null) await this.model.deleteOne({ packId });
    else
      await this.model.updateOne(
        { packId },
        { $set: { postId } },
        { upsert: true },
      );
  }
}
