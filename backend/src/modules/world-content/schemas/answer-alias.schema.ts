import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { World } from './world.schema';

const ReviewedEquivalenceSchema = {
  itemIds: {
    type: [String],
    required: true,
    validate: [
      (value: string[]) => value.length === 2,
      'two item ids required',
    ],
  },
  answersFingerprints: {
    type: [String],
    required: true,
    validate: [
      (value: string[]) => value.length === 2,
      'two fingerprints required',
    ],
  },
};

@Schema({ timestamps: true, collection: 'answer_aliases' })
export class AnswerAlias extends Document {
  @Prop({ type: Types.ObjectId, ref: World.name, required: true, index: true })
  worldId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  canonicalKey: string;

  @Prop({
    type: [String],
    required: true,
    validate: [
      (value: string[]) => value.length >= 1 && value.length <= 12,
      'forms must have 1..12 entries',
    ],
  })
  forms: string[];

  @Prop({ trim: true })
  note?: string;

  /** Human-reviewed item equivalences, bound to both authored-answer fingerprints. */
  @Prop({ type: [ReviewedEquivalenceSchema], default: [] })
  reviewedEquivalences?: Array<{
    itemIds: [string, string];
    answersFingerprints: [string, string];
  }>;

  @Prop({ required: true, trim: true })
  createdBy: string;

  createdAt: Date;
  updatedAt: Date;
}

export const AnswerAliasSchema = SchemaFactory.createForClass(AnswerAlias);
AnswerAliasSchema.index({ worldId: 1, canonicalKey: 1 }, { unique: true });
