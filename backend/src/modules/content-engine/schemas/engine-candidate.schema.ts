import type { ClaimVerificationResult } from '../domain/fact-verification.types';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes } from 'mongoose';
import type { PublishFailure } from '../domain/review-inbox';

export const CANDIDATE_STATUSES = [
  'generated',
  'screened_pass',
  'screened_reject',
  'fact_blocked',
  'awaiting_review',
  'generation_failed',
] as const;
export type CandidateStatus = (typeof CANDIDATE_STATUSES)[number];

export const CANDIDATE_REVIEW_STATUSES = [
  'pending',
  'approved',
  'rejected',
] as const;
export type CandidateReviewStatus = (typeof CANDIDATE_REVIEW_STATUSES)[number];

@Schema({ _id: false })
export class CandidateReviewEvent {
  @Prop({ type: String, required: true })
  action!:
    | 'edited'
    | 'assessment_invalidated'
    | 'assessed'
    | 'approved'
    | 'rejected'
    | 'draft_created'
    | 'ready_published'
    | 'approval_carried_forward';

  @Prop({ type: String, required: true }) actorId!: string;
  @Prop({ type: String, required: true }) actorEmail!: string;
  @Prop({ type: Date, required: true }) occurredAt!: Date;
  @Prop({ type: Number, required: true }) revision!: number;
  @Prop({ type: String, default: null }) reasonCode!: string | null;
  @Prop({ type: String, default: null }) explanation!: string | null;
  @Prop({ type: Object, default: null }) details!: Record<
    string,
    unknown
  > | null;
}
export const CandidateReviewEventSchema =
  SchemaFactory.createForClass(CandidateReviewEvent);

/** One screening finding. `deferred` is a check that cannot run yet. */
@Schema({ _id: false })
export class ScreenFinding {
  @Prop({ type: String, required: true })
  code!: string;

  @Prop({
    type: String,
    required: true,
    enum: ['blocking', 'warning', 'deferred'],
  })
  severity!: 'blocking' | 'warning' | 'deferred';

  @Prop({ type: String, required: true })
  message!: string;

  /** R4-A: server-computed overlap fingerprint; only on POTENTIAL_OVERLAP_*. */
  @Prop({ type: String, default: undefined })
  fingerprint?: string;

  /** R4-A: the compared evidence the fingerprint binds (reference and versions). */
  @Prop({ type: Object, default: undefined })
  evidence?: {
    candidateContentHash: string;
    reasonCode: string | null;
    reference: { kind: string; id: string; contentHash: string };
  };
}
export const ScreenFindingSchema = SchemaFactory.createForClass(ScreenFinding);

/**
 * One generated candidate, before any human sees it.
 *
 * This is **not** a ContentItem and never becomes one here. It holds a draft
 * shaped like `CreateContentItemDto` plus the evidence of how it was judged, so
 * that Phase 1c can verify and judge it and Phase 1d can publish it through the
 * ordinary Admin service. Nothing in this collection is canonical content.
 *
 * `(jobId, ordinal)` is unique: a job that is retried after a crash regenerates
 * into the same slots rather than accumulating duplicates, which is what makes
 * recovery safe to run more than once.
 */
@Schema({ collection: 'engine_candidates', timestamps: true })
export class EngineCandidateDocument {
  @Prop({ type: String, required: true })
  candidateId!: string;

  @Prop({ type: String, required: true })
  jobId!: string;

  /** Position within the batch. Stable across regeneration. */
  @Prop({ type: Number, required: true })
  ordinal!: number;

  @Prop({ type: String, required: true, enum: CANDIDATE_STATUSES })
  status!: CandidateStatus;

  /** Shaped as `CreateContentItemDto`. Never written to ContentItem here. */
  @Prop({ type: Object, default: null })
  draft!: Record<string, unknown> | null;

  @Prop({ type: [ScreenFindingSchema], default: [] })
  findings!: ScreenFinding[];

  /** Reproducibility: which context and which prompt produced this. */
  @Prop({ type: String, required: true })
  contextHash!: string;

  @Prop({ type: String, required: true })
  promptVersion!: string;

  @Prop({ type: String, required: true })
  provider!: string;

  @Prop({ type: String, required: true })
  model!: string;

  /** The attempt that produced it, so a retry is distinguishable. */
  @Prop({ type: Number, required: true, default: 0 })
  attempt!: number;

  @Prop({ type: String, default: null })
  failureReason!: string | null;

  /** Candidate assertions are kept out of the future ContentItem DTO. */
  @Prop({ type: [String], default: [] })
  factualClaims!: string[];

  /**
   * Authoring rationale: the concept, the player's intended route to a close
   * answer, and the model's own step-grid arithmetic. Deliberately outside
   * `draft`, which is validated against `CreateContentItemDto` with
   * `forbidNonWhitelisted` — and these never belong to gameplay anyway.
   */
  @Prop({ type: Object, default: null })
  authoring!: Record<string, unknown> | null;

  @Prop({ type: Object, default: null })
  factVerification!: Record<string, unknown> | null;

  /**
   * The claims already checked while the fact check of this question runs, so
   * a restart pays for none of them again. Cleared with the final verdict.
   */
  @Prop({ type: [Object], default: undefined })
  factProgress?: ClaimVerificationResult[];

  @Prop({ type: Object, default: null })
  qualityEvaluation!: Record<string, unknown> | null;

  @Prop({ type: Object, default: null })
  compatibilityEvaluation!: Record<string, unknown> | null;

  /** Human review is authoritative and uses this revision as its CAS token. */
  @Prop({ type: Number, required: true, default: 0 })
  reviewRevision!: number;

  @Prop({
    type: String,
    required: true,
    enum: CANDIDATE_REVIEW_STATUSES,
    default: 'pending',
  })
  reviewStatus!: CandidateReviewStatus;

  @Prop({ type: Object, default: null })
  humanAssessment!: Record<string, unknown> | null;

  /**
   * Historical snapshot of automated and human assessments invalidated by the
   * most recent material human edit. Kept separate from active assessment
   * fields so stale assessments can never satisfy approval gates.
   */
  @Prop({ type: Object, default: null })
  lastInvalidatedAssessments!: Record<string, unknown> | null;

  @Prop({ type: Object, default: null })
  reviewDecision!: Record<string, unknown> | null;

  @Prop({ type: [CandidateReviewEventSchema], default: [] })
  reviewEvents!: CandidateReviewEvent[];

  /**
   * §30.22 candidate media evidence (`CandidateMediaSlot[]`). Absent on every
   * candidate written before the media contract; absence is read as an empty
   * plan, and whether media is *required* is decided by the media-requirements
   * registry, never by this field.
   */
  @Prop({ type: [SchemaTypes.Mixed], default: undefined })
  mediaPlan?: Record<string, unknown>[];

  /**
   * CAS token for media-only decisions (review, rights acknowledgment).
   * Independent of `reviewRevision`, so media decisions never invalidate text
   * assessments. Absent means 0.
   */
  @Prop({ type: Number, default: undefined })
  mediaReviewRevision?: number;

  /**
   * Media-only history (`CandidateMediaEvent[]`), kept apart from
   * `reviewEvents` so text-review provenance and its consumers never see it.
   */
  @Prop({ type: [SchemaTypes.Mixed], default: undefined })
  mediaEvents?: Record<string, unknown>[];

  /** Convenience pointer only. Uniqueness is enforced by engine_draft_publications. */
  @Prop({ type: String, default: null })
  publishedContentItemId!: string | null;

  /**
   * Why the owner's last accept was not published. Never a decision and never
   * part of `reviewRevision`; cleared once the question is published.
   */
  @Prop({ type: Object, default: undefined })
  publishFailure?: PublishFailure | null;

  /** Last lease epoch allowed to mutate this candidate. */
  @Prop({ type: Number, required: true, default: 0 })
  writeEpoch!: number;
}

export type EngineCandidate = HydratedDocument<EngineCandidateDocument>;
export const EngineCandidateSchema = SchemaFactory.createForClass(
  EngineCandidateDocument,
);

EngineCandidateSchema.index({ candidateId: 1 }, { unique: true });
/** Idempotent regeneration: one candidate per slot per job. */
EngineCandidateSchema.index({ jobId: 1, ordinal: 1 }, { unique: true });
EngineCandidateSchema.index({ jobId: 1, status: 1 });
EngineCandidateSchema.index({ reviewStatus: 1, updatedAt: -1 });
/** Which questions already show a media-library picture. */
EngineCandidateSchema.index({ 'mediaPlan.asset.url': 1 });
/** Candidate-first completeness scan: bounded approved set in deterministic order. */
EngineCandidateSchema.index({
  reviewStatus: 1,
  publishedContentItemId: 1,
  _id: 1,
});
