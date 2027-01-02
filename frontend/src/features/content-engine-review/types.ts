import type { ContentItem } from "@/features/world-management/types";

export type ReviewStatus = "pending" | "approved" | "rejected";
export type FactualState =
  "SUPPORTED" | "UNSUPPORTED" | "CONTRADICTED" | "UNRESOLVED";

export type FactualOverrideCode =
  "ACCEPTED_WITH_EVIDENCE" | "CLAIM_NOT_ANSWER_CRITICAL" | "CLAIM_CORRECTED";

export interface ReviewEligibility {
  assessmentCurrent: boolean;
  assessmentStale: boolean;
  evidenceCount: number;
  requiresFactualOverride: boolean;
  allowedFactualOverrideCodes: FactualOverrideCode[];
  canApprove: boolean;
  canCreateDraft: boolean;
  approvalBlockers: string[];
  quickReview?: {
    eligible: boolean;
    reasons: string[];
    /** Quick approval is possible once these media actions are taken with it. */
    eligibleWithMediaSteps?: boolean;
    mediaSteps?: Array<{
      slotKey: string;
      review: boolean;
      acknowledgeRights: boolean;
    }>;
    /**
     * «مو مكرر»: quick approval is possible once the reviewer says the
     * overlapping question below is not a repeat. Send every step's
     * fingerprint back as `overlapAcknowledgments`.
     */
    eligibleWithNotDuplicate?: boolean;
    notDuplicateSteps?: NotDuplicateStep[];
  };
  /** Server-reported reasons a DRAFT cannot be created (stale/untrusted approval). */
  draftBlockers?: string[];
  /** §30.22 media readiness. Absent on servers before Phase 1. */
  mediaReadiness?: CandidateMediaReadiness;
}

/** One overlapping question the reviewer can wave through as «مو مكرر». */
export interface NotDuplicateStep {
  fingerprint: string;
  code:
    | "POTENTIAL_OVERLAP_HISTORICAL_CONTENT"
    | "POTENTIAL_OVERLAP_HISTORICAL_DRAFT"
    | "POTENTIAL_OVERLAP_APPROVED_CANDIDATE"
    | "POTENTIAL_OVERLAP_IN_BATCH";
  reasonCode: string | null;
  reference: {
    kind: "CANONICAL_READY" | "CANONICAL_DRAFT" | "APPROVED_CANDIDATE" | "BATCH_CANDIDATE";
    id: string;
  };
  /** The overlapping question's text; the button is never offered without it. */
  prompt: string | null;
  answer: string | null;
}

/** Rights as the server reads them; EXPIRED is derived, never stored. */
export type MediaRightsStatus =
  "UNKNOWN" | "PENDING" | "CLEARED" | "BLOCKED" | "EXPIRED";

/** A part of a recording, in seconds. */
export interface ClipWindow {
  startSeconds: number;
  durationSeconds: number;
}

export interface CandidateMediaSlot {
  slotKey: string;
  purpose: "gameplay" | "decorative";
  required: boolean;
  status: "planned" | "resolved" | "failed" | "skipped";
  asset?: {
    url: string;
    mimetype?: string;
    width?: number;
    height?: number;
    sha256?: string;
  } | null;
  provenance?: {
    acquisition: "retrieve" | "generate" | "edit" | "upload";
    provider: string;
    sourceUrl?: string;
    finalUrl?: string;
    redirects?: string[];
    licenceNote?: string;
    model?: string;
    retrievedAt?: string;
    byteSize?: number;
    actorId?: string;
    libraryEntryId?: string;
    /** The part of the recording this clip is. */
    clip?: ClipWindow;
  } | null;
  rights?: {
    status: MediaRightsStatus;
    source: "media-rights" | "provider" | "unrecorded";
    licence?: string | null;
    rightsHolder?: string | null;
    observedAt?: string;
  } | null;
  rightsAcknowledgement?: {
    assetUrl: string;
    rightsStatus: MediaRightsStatus;
    actorEmail: string;
    at: string;
    note: string;
  } | null;
  review?: {
    status: "pending" | "approved" | "rejected";
    assetUrl: string;
    mediaReviewRevision: number;
    actorEmail: string;
    at: string;
    reasonCode?: string | null;
    explanation?: string | null;
  } | null;
  failureReason?: string | null;
  failureDetail?: string | null;
  /** A YouTube result the reviewer chose; the fetch tool has not sent it yet. */
  pendingFetch?: {
    provider: string;
    downloadUrl: string;
    title: string;
    startSeconds?: number;
    durationSeconds?: number;
    /** The admin who chose it, or `engine:listen`. */
    chosenBy?: string;
    chosenAt: string;
  } | null;
  visualCheck?: MediaVisualCheck | null;
  /** Other images discovery found for this slot; one can be chosen instead. */
  suggestions?: CandidateMediaSuggestion[] | null;
  /**
   * Voice clips the owner's fetch tool cut from the slot's YouTube results,
   * stored but not attached. Best (lowest rank) first, at most 3.
   */
  preparedClips?: CandidatePreparedClip[] | null;
  /**
   * The server's read-time mark: this slot asks for a spoken line, so the
   * fetch tool prepares clips for it. Never stored.
   */
  voiceClip?: boolean;
  /** Set when the fetch tool finished preparing this slot, clips or none. */
  preparation?: {
    finishedAt: string;
    /** Per result the tool could not use, why (e.g. «ما لقيت كلام»). */
    notes: { videoId: string; note: string }[];
  } | null;
}

/** A clip cut where a character speaks, waiting to be chosen. */
export interface CandidatePreparedClip {
  videoId: string;
  /** The slot suggestion it was cut from. */
  downloadUrl: string;
  /** The result's place in the slot's ranked list (0 = best). */
  rank: number;
  startSeconds: number;
  seconds: number;
  transcript?: string;
  /** What the voice check heard; absent when nobody listened. */
  voiceOk?: boolean;
  checkNote?: string;
  audioUrl: string;
}

export interface CandidateMediaSuggestion {
  provider: string;
  title: string;
  downloadUrl: string;
  pageUrl: string;
  width: number;
  height: number;
  licenceNote: string;
  previewUrl?: string;
  visualCheck?: MediaVisualCheck;
  /** `audio`: a wiki clip offered to an audio slot (D-130); width/height are 0. */
  mediaType?: "audio";
  mimetype?: string;
  /** A YouTube result's length. */
  durationSeconds?: number;
}

/** What a model saw when it looked at the image for the answer written on it. */
export interface MediaVisualCheck {
  status: "clear" | "leaks" | "unchecked" | "off-subject";
  evidence?: string;
  /** On a `clear` place photo: writing in it that names nothing. */
  readableText?: string;
}

export interface CandidateMediaFinding {
  code: string;
  slotKey: string;
  severity: "blocking" | "warning";
  message: string;
  rightsStatus?: MediaRightsStatus;
  acknowledged?: boolean;
}

/** What the registry declares for one slot of the candidate's target. */
export interface CandidateMediaSlotDescriptor {
  slotKey: string;
  purpose: "gameplay" | "decorative";
  required: boolean;
  mediaType: "image" | "audio";
  uploadSupported: boolean;
  uploadUnsupportedReason: string | null;
}

export interface CandidateMediaReadiness {
  governed: boolean;
  slots?: CandidateMediaSlotDescriptor[];
  contractVersion: string | null;
  requirementsDigest: string | null;
  mediaReviewRevision: number;
  requiredSlotKeys: string[];
  ready: boolean;
  blockers: CandidateMediaFinding[];
  warnings: CandidateMediaFinding[];
}

export interface CandidateMediaEvent {
  action:
    | "media_attached"
    | "media_reviewed"
    | "media_rights_acknowledged"
    | "media_reviews_invalidated";
  slotKeys: string[];
  actorEmail: string;
  occurredAt: string;
  mediaReviewRevision: number;
  reviewRevision: number;
  details: Record<string, unknown>;
}

/** R4-A server evidence bound into an `ovl1:` overlap fingerprint. */
export type OverlapReferenceKind =
  | "CANONICAL_READY"
  | "CANONICAL_DRAFT"
  | "APPROVED_CANDIDATE"
  | "BATCH_CANDIDATE";

export interface OverlapEvidence {
  candidateContentHash: string;
  reasonCode: string | null;
  reference: {
    kind: OverlapReferenceKind | string;
    id: string;
    contentHash: string;
  };
}

export interface ScreenFinding {
  code: string;
  severity: "blocking" | "warning" | "deferred";
  message: string;
  /** Present only on server-verifiable POTENTIAL_OVERLAP_* findings. */
  fingerprint?: string;
  evidence?: OverlapEvidence;
}

/** One overlap as described by a 409 approval conflict (`details.overlaps`). */
export interface ServerOverlapRequirement {
  fingerprint: string;
  code: string;
  reasonCode: string | null;
  reference: {
    kind: OverlapReferenceKind | string;
    id: string;
    contentHash: string;
  };
}

export interface InvalidatedAssessmentSnapshot {
  invalidatedAtRevision: number;
  previousRevision: number;
  invalidatedBy?: string;
  invalidatedByEmail?: string;
  invalidatedAt?: string;
  reason?: string;
  changedFields?: string[];
  factVerification?: Record<string, unknown> | null;
  qualityEvaluation?: Record<string, unknown> | null;
  humanAssessment?: {
    factualState?: FactualState;
    factualExplanation?: string;
    assessedRevision?: number;
    reviewerEmail?: string;
  } | null;
  reviewDecision?: Record<string, unknown> | null;
}

export type SlotGenerationMode = "exploitation" | "exploration";

export interface CreativeSlotAssignment {
  slotIndex: number;
  familyKey: string;
  familyNameAr: string;
  mode: SlotGenerationMode;
  difficulty?: "easy" | "medium" | "hard" | string;
  cognitiveTask?: string;
  creativeAngle?: string;
  mechanicFit?: string;
  selectionReason?: string;
}

export interface FamilyComplianceStatus {
  assignedFamilyKey: string;
  detectedFamilyKey?: string;
  isCompliant: boolean;
  verificationMethod: "heuristic" | "manual_review" | "rule_evaluated";
  mismatchReason?: string;
  resolvedByReviewerId?: string;
}

export interface FamilyComplianceResolution {
  resolvedByReviewer: boolean;
  assignedFamilyKey: string;
  reviewerExplanation: string;
  resolvedAt?: string | Date;
}

export type InboxSection = "ready" | "publish_failed" | "needs_work";

/** One question of the review inbox, in the order the server gives. */
export interface InboxEntry {
  candidateId: string;
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  section: InboxSection;
  createdAt: string | null;
}

export interface ReviewCandidate {
  id: string;
  candidateId: string;
  jobId: string;
  status: string;
  reviewStatus: ReviewStatus;
  reviewRevision: number;
  draft: Partial<ContentItem> | null;
  /** Authoring rationale. Never part of the ContentItem; review context only. */
  authoring: {
    concept?: string;
    /** رسالة من المسافر: the article its clues were written from. */
    travelCallPlace?: { article?: string };
    /** القطها: the page behind each clue, and what the checks found weak. */
    laqathaFilm?: {
      clues?: Array<{ text: string; source: string; quote: string }>;
      notes?: Array<{ code: string; detail: string }>;
    };
    /** Music asked by ear: the answer, and the songs in the clip as they play. */
    songSound?: {
      answer: string;
      songs: Array<{ title: string; singer: string; source: string; url?: string; trackId?: number }>;
    };
    answerBasis?: "reasoning" | "knowledge-anchored";
    playerReasoningStrategy?: string;
    difficultyJustification?: string;
    audioIntent?: {
      slotKey: string;
      subject: string;
      subjectAr?: string;
      cue: string;
      sourceContext: string;
      songTrack?: { trackId: number; trackName: string };
    };
    mediaIntent?: {
      slotKey: string;
      subject: string;
      subjectAr?: string;
      kind: string;
      mustNotShow: string[];
      altText?: string;
      parts?: string[];
      assemblyInstruction?: string;
    };
    domainDescription?: string;
    stepsFromMin?: number;
    /** RYO: why each incorrect option is plausible, keyed by option id. */
    distractorRationale?: Array<{ optionId: string; why: string }>;
    /** RYO: an authoring hypothesis about table difficulty, not a measurement. */
    estimatedConfidence?: { band: string; why: string };
    /** Slice 3: Creative slot assignment from deterministic planner */
    assignedSlot?: CreativeSlotAssignment;
    /** Slice 3C: Family compliance evaluation */
    familyCompliance?: FamilyComplianceStatus;
  } | null;
  /** Why the owner's last accept was not published; `retry` is false when trying again cannot help. */
  publishFailure?: { code: string; message: string; retry?: boolean } | null;
  /** What the automated search found against the answer: shown before every accept. */
  searchContradiction?: {
    sources: Array<{ name: string | null; url: string | null; excerpt: string }>;
  } | null;
  /** What the checks could not settle; `alone`: never accepted with the whole batch. */
  checkNotes?: Array<{ text: string; alone: boolean }>;
  factualClaims: string[];
  findings: ScreenFinding[];
  factVerification: Record<string, unknown> | null;
  qualityEvaluation: Record<string, unknown> | null;
  compatibilityEvaluation: Record<string, unknown> | null;
  humanAssessment: {
    factualState: FactualState;
    factualExplanation: string;
    evidence: Array<{
      url: string;
      title?: string;
      note?: string;
      claimIndex?: number;
      claimText?: string;
    }>;
    quality: QualityRubric;
    assessedRevision?: number;
    reviewerEmail: string;
    assessedAt: string;
  } | null;
  lastInvalidatedAssessments?: InvalidatedAssessmentSnapshot | null;
  reviewEligibility?: ReviewEligibility;
  reviewDecision: {
    decision?: string;
    explanation?: string;
    factualOverrideCode?: string;
    factualOverrideExplanation?: string;
    exceptionalOverride?: boolean;
    familyComplianceResolution?: FamilyComplianceResolution | null;
    reviewerId?: string;
    reviewerEmail?: string;
    decidedAt?: string | Date;
    revision?: number;
    [key: string]: unknown;
  } | null;
  reviewEvents: Array<{
    action: string;
    actorEmail: string;
    occurredAt: string;
    revision: number;
    reasonCode?: string | null;
    explanation?: string | null;
    details?: Record<string, unknown> | null;
  }>;
  publishedContentItemId: string | null;
  /** §30.22 media state; empty/0 for candidates outside the media contract. */
  mediaPlan?: CandidateMediaSlot[];
  mediaReviewRevision?: number;
  mediaEvents?: CandidateMediaEvent[];
  canonicalTarget?: {
    worldId: string;
    worldKey?: string;
    scopeId: string;
    scopeKey?: string;
    scopeName?: string;
    challengeTypeId: string;
    mechanicKey?: string;
    challengeTypeName?: string;
    challengeAnswerMode?: string;
  } | null;
  targetResolutionError?: string | null;
  job: {
    id: string;
    mechanicKey: string;
    worldKey: string;
    scopeKey: string;
    status: string;
    specVersion?: string | null;
  } | null;
}

export interface QualityRubric {
  correctness: number;
  mechanicFit: number;
  clarity: number;
  multiplayerFit: number;
  originality: number;
  explanation: string;
}

export interface SpendingSummary {
  jobId: string;
  spentMicros: number;
  reservedMicros: number;
  spentSar: number;
  reservedSar: number;
  stages: Array<{
    stage: string;
    calls: number;
    actualMicros: number;
    reservedMicros: number;
    unknownUsage: number;
  }>;
}

export type VehiclePhotoView =
  | "exterior-front"
  | "exterior-rear"
  | "exterior-side"
  | "interior-cockpit";

export interface VehiclePhotoMetadata {
  make: string;
  model: string;
  generation: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  identityKey: string;
  view: VehiclePhotoView | null;
  visibleParts: string[];
  tagStatus: "tagged" | "rejected";
  tagReason: string;
  taggedBy: "vision";
  taggedAt: string;
}

export interface VehiclePhotoImportSummary {
  imported: number;
  duplicates: number;
  rejected: Array<{ file: string; reason: string }>;
  tagged: Array<{
    file: string;
    identityKey: string;
    view: VehiclePhotoView;
    visibleParts: string[];
  }>;
}

/** A picture the Admin chose, once, to stand for a named subject. */
export interface MediaLibraryEntry {
  id: string;
  name: string;
  nameAr: string | null;
  aliases: string[];
  kind: string;
  asset: {
    url: string;
    mimetype: string;
    width: number;
    height: number;
    sha256: string;
  };
  vehicle?: VehiclePhotoMetadata;
  provenance?: {
    provider: string;
    uploadedBy?: string;
    originalFilename?: string;
    sourceUrl?: string;
    licenceNote?: string;
  };
  /** Set on a picture kept from an approved question; absent on an upload. */
  approval?: { subject: string; worldKey: string; scopeKey: string };
  /** How many questions show this picture. Absent when it was not counted. */
  uses?: number;
  createdByEmail: string;
  createdAt: string | null;
}

/** Players known to authored lineups, with their library coverage. */
export interface PlayerFaceRow {
  latin: string | null;
  ar: string;
  teams: string[];
  neededFor: string[];
  hasFace: boolean;
  assetUrl: string | null;
}

export interface PlayerFacesCatalog {
  total: number;
  withFace: number;
  players: PlayerFaceRow[];
}

/** One picture a licensed provider offers for a subject, before it is stored. */
export interface MediaLibrarySuggestion {
  provider: string;
  title: string;
  downloadUrl: string;
  pageUrl: string;
  width: number;
  height: number;
  /** The licence as the provider stated it. Shown before anything is adopted. */
  licenceNote: string;
  previewUrl?: string;
}

export interface MediaLibrarySuggestions {
  /** The phrase actually searched — the Latin spelling where we hold one. */
  phrase: string;
  /** False when no discovery provider is switched on; not "nothing exists". */
  available: boolean;
  suggestions: MediaLibrarySuggestion[];
}
