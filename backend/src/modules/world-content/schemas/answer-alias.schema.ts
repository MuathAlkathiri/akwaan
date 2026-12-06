import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { World } from './world.schema';
import { ANSWER_ALIAS_KINDS } from '../domain/answer-alias.policy';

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

  /**
   * Scopes the name belongs to, for Combo's answer suggestions. Absent or empty
   * means the name applies to the whole World. Optional, so every row written
   * before Combo autocomplete keeps meaning exactly what it meant.
   */
  @Prop({ type: [Types.ObjectId], default: undefined })
  scopeIds?: Types.ObjectId[];

  /** What the name names (character, place…); suggestions only mix one kind. */
  @Prop({ type: String, enum: ANSWER_ALIAS_KINDS })
  kind?: string;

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
// One key per Scope, not per World: the same name may be two characters in
// two Scopes. A World-wide name (no scopeIds) still clashes with another
// World-wide one here; a World-wide name against a scoped one is checked by
// AnswerAliasAdminService, since an index cannot express "overlaps".
AnswerAliasSchema.index(
  { worldId: 1, canonicalKey: 1, scopeIds: 1 },
  { unique: true },
);
