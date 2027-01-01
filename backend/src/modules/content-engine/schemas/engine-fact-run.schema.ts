import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes } from 'mongoose';
import type { FactTrail } from '../domain/engine-facts';

export const FACT_RUN_STATUSES = ['running', 'done', 'failed'] as const;
export type FactRunStatus = (typeof FACT_RUN_STATUSES)[number];

/** Why a collection job ended. */
export const FACT_RUN_ENDS = [
  /** It read as many subjects as it was asked to. */
  'target',
  /** Every search of the recipe was made: no more is to be found this way. */
  'sources-finished',
  /** Its own money limit, or the month's. */
  'budget',
  /** The search service would not answer. */
  'search-unavailable',
  'error',
  /** The server stopped under it. */
  'interrupted',
  /** An admin stopped it. */
  'stopped',
] as const;
export type FactRunEnd = (typeof FACT_RUN_ENDS)[number];

/** One collection job of one family. Its money is in the ledger, under `runId`. */
@Schema({ collection: 'engine_fact_runs', timestamps: true })
export class EngineFactRunDocument {
  @Prop({ type: String, required: true, unique: true }) runId!: string;
  @Prop({ type: String, required: true }) worldKey!: string;
  @Prop({ type: String, required: true }) scopeKey!: string;
  @Prop({ type: String, required: true }) familyKey!: string;
  /** The family while it runs, and gone after: one job a family at a time. */
  @Prop({ type: String }) runningKey?: string;
  @Prop({ type: String, required: true }) startedBy!: string;
  @Prop({ type: Number, required: true }) target!: number;
  @Prop({ type: Number, default: null }) year!: number | null;
  @Prop({ type: String, enum: FACT_RUN_STATUSES, default: 'running' })
  status!: FactRunStatus;
  @Prop({ type: String, default: null }) end!: FactRunEnd | null;
  @Prop({ type: String, default: null }) error!: string | null;
  /** The searches for subjects that were made, so the next job goes on. */
  @Prop({ type: [String], default: [] }) searched!: string[];
  /** Facts looked at, by what became of them. */
  @Prop({ type: SchemaTypes.Mixed, default: {} })
  counts!: Record<string, number>;
  /** The rules of its searches; those of older ones are made again. */
  @Prop({ type: Number }) rules?: number;
  /** An admin asked it to stop; it does before its next subject. */
  @Prop({ type: Boolean }) stopAsked?: boolean;
  /** Things no page could be read about: they are not kept as facts. */
  @Prop({ type: SchemaTypes.Mixed, default: [] })
  unread!: Array<{ names: string[]; trail: FactTrail }>;
  @Prop({ type: Date, required: true }) aliveAt!: Date;
  @Prop({ type: Date, default: null }) endedAt!: Date | null;
}

export const EngineFactRunSchema = SchemaFactory.createForClass(
  EngineFactRunDocument,
);

EngineFactRunSchema.index({ runningKey: 1 }, { unique: true, sparse: true });
EngineFactRunSchema.index({
  worldKey: 1,
  scopeKey: 1,
  familyKey: 1,
  createdAt: -1,
});
