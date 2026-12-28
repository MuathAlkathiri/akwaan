import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes } from 'mongoose';
import {
  FACT_REASONS,
  FACT_STATUSES,
  type EngineFact,
  type FactReason,
  type FactSaudiEvidence,
  type FactSource,
  type FactStatus,
  type FactTrail,
} from '../domain/engine-facts';
import { FACT_KINDS, type FactKind } from '../domain/fact-recipe';

/**
 * One fact the engine found and checked, for one family. A fact that was
 * refused stays, with its reason, so the same thing is not searched again.
 */
@Schema({ collection: 'engine_facts', timestamps: true })
export class EngineFactDocument implements EngineFact {
  @Prop({ type: String, required: true }) worldKey!: string;
  @Prop({ type: String, required: true }) scopeKey!: string;
  @Prop({ type: String, required: true }) familyKey!: string;
  @Prop({ type: String, required: true }) key!: string;
  @Prop({ type: String, enum: FACT_KINDS, required: true }) kind!: FactKind;
  @Prop({ type: String, default: '' }) variant!: string;
  @Prop({ type: [String], required: true }) names!: string[];
  @Prop({ type: [String], default: [] }) aliases!: string[];
  @Prop({ type: String, default: null }) form!: string | null;
  @Prop({ type: SchemaTypes.Mixed, default: null })
  value!: string | number | null;
  @Prop({ type: String, default: null }) valueKey!: string | null;
  @Prop({ type: Number, default: null }) year!: number | null;
  @Prop({ type: Number, default: null }) month!: number | null;
  @Prop({ type: Number, default: null }) madeYear?: number | null;
  @Prop({ type: String, enum: ['easy', 'medium'], default: 'medium' })
  difficulty!: 'easy' | 'medium';
  @Prop({ type: SchemaTypes.Mixed, default: [] }) sources!: FactSource[];
  @Prop({ type: SchemaTypes.Mixed, default: [] }) saudi!: FactSaudiEvidence[];
  @Prop({ type: String, enum: FACT_STATUSES, required: true })
  status!: FactStatus;
  @Prop({
    type: String,
    enum: [...Object.keys(FACT_REASONS), null],
    default: null,
  })
  reason!: FactReason | null;
  @Prop({ type: Date, required: true }) checkedAt!: Date;
  @Prop({ type: Date, default: null }) recheckAt!: Date | null;
  @Prop({ type: SchemaTypes.Mixed, default: null }) trail?: FactTrail | null;
  @Prop({ type: Number }) rules?: number;
}

export const EngineFactSchema =
  SchemaFactory.createForClass(EngineFactDocument);

EngineFactSchema.index(
  { worldKey: 1, scopeKey: 1, familyKey: 1, key: 1 },
  { unique: true },
);
EngineFactSchema.index({ status: 1, worldKey: 1, scopeKey: 1 });
