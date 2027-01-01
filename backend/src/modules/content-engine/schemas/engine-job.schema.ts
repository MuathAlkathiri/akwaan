import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type {
  JobShortfall,
  ReplacementRound,
} from '../domain/replacement-rounds';
import type { SearchUsage } from '../domain/search-request-budget';
import type { CreditNotice } from '../domain/service-credits';
import { HydratedDocument, SchemaTypes } from 'mongoose';
import {
  ENGINE_PIPELINE_STAGES,
  ENGINE_JOB_STATUSES,
  EnginePipelineStage,
  EngineJobStatus,
} from '../domain/content-engine.constants';
import { GenerationSpecification } from '../domain/generation-specification';

/**
 * One generation job.
 *
 * Durability lives in three fields and one index:
 *
 *   requestHash   unique — the same request submitted twice is one job
 *   leaseOwner/   who holds it and until when
 *   leaseExpiresAt
 *   leaseEpoch    a fencing token, incremented on every claim
 *
 * `leaseEpoch` is what makes a *stale* worker harmless rather than merely
 * unlikely. A worker that pauses past its expiry, loses the lease to another
 * process and then wakes up still believes it owns the job; every write it
 * makes is conditioned on its epoch, so the write matches nothing and the job
 * is untouched. Expiry alone does not give that guarantee — it only decides who
 * may claim next.
 */
@Schema({ collection: 'engine_jobs', timestamps: true })
export class EngineJobDocument {
  /**
   * Caller-supplied identity of the request: mechanic + world + scope + target
   * count + prompt revision. Two submissions that hash alike are the same work.
   */
  @Prop({ type: String, required: true })
  requestHash!: string;

  @Prop({ type: String, required: true })
  mechanicKey!: string;

  @Prop({ type: String, required: true })
  worldKey!: string;

  @Prop({ type: String, required: true })
  scopeKey!: string;

  @Prop({ type: Number, required: true, min: 1 })
  targetCount!: number;

  /**
   * Versioned, immutable generation specification captured at submission time.
   * Absent on legacy jobs created before Phase A; execution fails closed when
   * provenance is missing or incomplete.
   */
  @Prop({ type: String, default: null })
  specVersion?: string | null;

  @Prop({ type: SchemaTypes.Mixed, default: null })
  generationSpec?: GenerationSpecification | null;

  @Prop({ type: String, default: null })
  planDigest?: string | null;

  /** Authenticated Admin actor attribution captured at submission and run time. */
  @Prop({ type: String, default: null })
  createdBy?: string | null;

  @Prop({ type: String, default: null })
  createdByEmail?: string | null;

  @Prop({ type: String, default: null })
  lastExecutedBy?: string | null;

  @Prop({ type: String, default: null })
  lastExecutedByEmail?: string | null;

  @Prop({
    type: String,
    required: true,
    enum: ENGINE_JOB_STATUSES,
    default: 'queued',
  })
  status!: EngineJobStatus;

  /**
   * The job's place in its admin's queue: the oldest starts first, and none
   * before this time (a job released for a retry waits a little). Null on a
   * job from before the queue, which only a press on «شغّل» starts.
   */
  @Prop({ type: Date, default: null })
  queuedAt?: Date | null;

  @Prop({ type: String, default: null })
  leaseOwner!: string | null;

  @Prop({ type: Date, default: null })
  leaseExpiresAt!: Date | null;

  /** Fencing token. Monotonic per job; never reset. */
  @Prop({ type: Number, required: true, default: 0 })
  leaseEpoch!: number;

  /** Charged attempts, including the ones that failed. */
  @Prop({ type: Number, required: true, default: 0 })
  attempts!: number;

  /** Set when a job reaches `failed`, so a human can see why without logs. */
  @Prop({ type: String, default: null })
  lastError!: string | null;

  /**
   * Cancellation is a *request*, not an interruption. An in-flight provider
   * call cannot be unsent, so the worker observes this between stages and the
   * outstanding reservation still reconciles.
   */
  @Prop({ type: Boolean, required: true, default: false })
  cancellationRequested!: boolean;

  @Prop({ type: Number, required: true, default: 0 })
  reservedMicros!: number;

  @Prop({ type: Number, required: true, default: 0 })
  spentMicros!: number;

  @Prop({
    type: String,
    required: true,
    enum: ENGINE_PIPELINE_STAGES,
    default: 'pending',
  })
  pipelineStage!: EnginePipelineStage;

  /** Stage name -> immutable completion evidence used for crash recovery. */
  @Prop({ type: Object, required: true, default: {} })
  stageCheckpoints!: Record<string, Record<string, unknown>>;

  @Prop({ type: String, default: null })
  awaitingReviewReason!: string | null;

  /**
   * The replacement rounds this job started, each written before its paid
   * call, so a job that comes back after a crash resumes the round it was in
   * instead of starting one more.
   */
  @Prop({ type: [Object], default: undefined })
  replacementRounds?: ReplacementRound[];

  /** How far short of its target the job ended, and why; null when it did not. */
  @Prop({ type: Object, default: null })
  shortfall?: JobShortfall | null;

  /** Balances that ran out, or were low, while the job ran; absent if none. */
  @Prop({ type: [Object], default: undefined })
  creditNotices?: CreditNotice[];

  /** Other things the owner should know of the batch, in Arabic. */
  @Prop({ type: [String], default: undefined })
  notes?: string[];

  /** Searches the job made; absent on a job from before they were counted. */
  @Prop({ type: Object, default: undefined })
  searchUsage?: SearchUsage;
}

export type EngineJob = HydratedDocument<EngineJobDocument>;
export const EngineJobSchema = SchemaFactory.createForClass(EngineJobDocument);

/** The lock behind idempotent submission. Two racing inserts: one survives. */
EngineJobSchema.index({ requestHash: 1 }, { unique: true });

/** Drives both "what may I claim" and the expired-lease recovery sweep. */
EngineJobSchema.index({ status: 1, leaseExpiresAt: 1 });
EngineJobSchema.index({ worldKey: 1, scopeKey: 1 });
/** The admin's queue, oldest first, and whether they have a job running. */
EngineJobSchema.index({ status: 1, createdBy: 1, queuedAt: 1 });
