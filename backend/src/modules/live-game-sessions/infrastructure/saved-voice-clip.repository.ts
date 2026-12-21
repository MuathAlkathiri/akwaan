import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { SavedVoiceClip } from './saved-voice-clip.schema';

const DUPLICATE_KEY = 11000;

@Injectable()
export class SavedVoiceClipRepository {
  constructor(
    @InjectModel(SavedVoiceClip.name)
    private readonly model: Model<SavedVoiceClip>,
  ) {}

  /** False when this take already has a record. */
  async insert(clip: SavedVoiceClip): Promise<boolean> {
    try {
      await this.model.create(clip);
      return true;
    } catch (error) {
      if ((error as { code?: unknown }).code === DUPLICATE_KEY) return false;
      throw error;
    }
  }

  findById(id: string): Promise<SavedVoiceClip | null> {
    return this.model.findById(id).lean<SavedVoiceClip>().exec();
  }

  async deleteById(id: string): Promise<void> {
    await this.model.deleteOne({ _id: id });
  }

  /** Newest first. */
  page(input: { before?: Date; limit: number }): Promise<SavedVoiceClip[]> {
    return this.model
      .find(input.before ? { consentAt: { $lt: input.before } } : {})
      .sort({ consentAt: -1 })
      .limit(input.limit)
      .lean<SavedVoiceClip[]>()
      .exec();
  }
}
