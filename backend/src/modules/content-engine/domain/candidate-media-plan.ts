import type { EffectiveStatus } from '../../media-rights/domain/media-rights.policy';
import {
  MEDIA_CONTRACT_VERSION,
  MediaAcquisition,
  MediaPurpose,
  MediaRequirementEntry,
  MediaSlotRequirement,
  mediaRequirementsDigest,
  resolveMediaRequirements,
} from './media-requirements';

/**
 * Candidate media state (roadmap §30.22 Track B, Phase 1).
 *
 * Lives beside the draft on `EngineCandidateDocument`, never inside it: the
 * draft becomes a `CreateContentItemDto` and is validated with
 * `forbidNonWhitelisted`. The asset a slot resolves to is written into the
 * draft separately; this plan is the evidence of where it came from and of the
 * human media decision about it.
 *
 * Media decisions are versioned by `mediaReviewRevision`, independently of the
 * text `reviewRevision`. Reviewing, replacing or rejecting an image therefore
 * never invalidates a factual or quality assessment, and a text edit never
 * silently re-approves an image.
 */

export type CandidateMediaSlotStatus =
  'planned' | 'resolved' | 'failed' | 'skipped';
export type CandidateMediaReviewStatus = 'pending' | 'approved' | 'rejected';
export type CandidateMediaRightsStatus = EffectiveStatus;

export interface CandidateMediaAsset {
  url: string;
  mimetype?: string;
  width?: number;
  height?: number;
  sha256?: string;
}

export interface CandidateMediaProvenance {
  acquisition: MediaAcquisition;
  provider: string;
  sourceUrl?: string;
  model?: string;
  licenceNote?: string;
  /** Ledger reservation that paid for it, when it cost anything. */
  reservationId?: string;
  derivedFromSlot?: string;
  /**
   * The proposed image these bytes were cut out of — a crest cropped away
   * from the club name printed beside it. Distinct from `sourceUrl`, which
   * says where bytes were fetched from: a crop is fetched from nowhere, and
   * without this its origin is lost at the moment the rights record needs it.
   */
  derivedFromUrl?: string;
  /** Retrieval evidence (Phase 2): what was asked for and what answered. */
  requestedUrl?: string;
  finalUrl?: string;
  redirects?: string[];
  retrievedAt?: string;
  responseContentType?: string | null;
  byteSize?: number;
  /** The Admin who supplied the asset, for manual uploads. */
  actorId?: string;
  /** Library entry id when the asset was selected from `engine_media_library`. */
  libraryEntryId?: string;
  /** Where in its recording a clip was cut, so a reviewer can move it. */
  clip?: { startSeconds: number; durationSeconds: number };
}

/**
 * Rights as observed, never as decided by this plan. `media-rights` remains
 * the record of clearance; this is a snapshot for review.
 */
export interface CandidateMediaRights {
  status: CandidateMediaRightsStatus;
  source: 'media-rights' | 'provider' | 'unrecorded';
  licence?: string | null;
  rightsHolder?: string | null;
  observedAt?: string;
}

/** What the authoritative rights record says about one asset right now. */
export interface LiveMediaRights {
  status: CandidateMediaRightsStatus;
  licence?: string | null;
  rightsHolder?: string | null;
}

/**
 * An admin's explicit acceptance of an asset whose rights are not CLEARED.
 * It suppresses nothing and clears nothing: the rights status is unchanged,
 * and the warning is still reported, marked as acknowledged. It is bound to
 * one asset URL and one observed rights status, so a replaced asset or a
 * changed status needs a fresh acknowledgment.
 */
export interface CandidateMediaRightsAcknowledgement {
  assetUrl: string;
  rightsStatus: CandidateMediaRightsStatus;
  actorId: string;
  actorEmail: string;
  at: string;
  mediaReviewRevision: number;
  note: string;
}

/** The human media decision for one slot, bound to one asset and revision. */
export interface CandidateMediaReview {
  status: CandidateMediaReviewStatus;
  assetUrl: string;
  mediaReviewRevision: number;
  actorId: string;
  actorEmail: string;
  at: string;
  reasonCode?: string | null;
  explanation?: string | null;
}

/**
 * Another image discovery found for the same slot and did not use. Metadata
 * only — nothing was downloaded — kept so a reviewer who dislikes the attached
 * image can switch without searching again. Like every discovered image it
 * says what a page claims about licence and author, not what is cleared.
 */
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
  /**
   * `audio` for a clip offered to an audio slot (D-130): width and height are
   * 0, and the reviewer's browser fetches and sends up the chosen file.
   * Absent means an image, as every suggestion was before.
   */
  mediaType?: 'audio';
  /** The audio file's own type, as its host reported it. */
  mimetype?: string;
  /** How long the recording is, when its host says (a YouTube video). */
  durationSeconds?: number;
}

/**
 * What a model saw when it looked at an image for the answer written on it.
 * `unchecked` means nobody looked (the check is off, or the call failed) —
 * never that the image is fine. `off-subject`: asked to confirm the picture
 * shows the named subject (and, for a game Scope, shows it inside the game),
 * the model said it does not. Advisory: a person still reviews every image.
 */
/** Structured vision-check verdict for a Cars Odd Piece original photo. */
export interface OddPieceOriginalVisualCheckDetails {
  showsTargetVehicle: boolean;
  generationMatches: boolean | 'unsure';
  viewMatches: boolean;
  partVisible: boolean;
  partFrameShare: number;
  targetIsMainSubject: boolean;
  revealingText: boolean;
  /** Tight boxes around each instance of the part, normalized [0, 1]. */
  partBoxes?: Array<{ x: number; y: number; width: number; height: number }>;
  /** The target's own badge on the part; kept pixel-for-pixel after the edit. */
  badgeBoxes?: Array<{ x: number; y: number; width: number; height: number }>;
}

export interface MediaVisualCheck {
  status: 'clear' | 'leaks' | 'unchecked' | 'off-subject';
  /** The text seen in the image, or why it gives the answer away. */
  evidence?: string;
  /**
   * On a `clear` real photo of a place: writing in it that names nothing, so
   * the reviewer is told it is there.
   */
  readableText?: string;
  /** Chromatic hue (0..359) measured from the requested part for `colour-hue` items. */
  extractedHue?: number;
  /** Representative `#RRGGBB` hex colour sampled for `colour-hue` items. */
  extractedHex?: string;
  /** Structured verdict from `checkOddPieceOriginal` for Cars Odd Piece originals. */
  oddPieceCheck?: OddPieceOriginalVisualCheckDetails;
  /**
   * On a `leaks` verdict: whether the look read any writing in the picture.
   * False means the leak is something shown, not written, so no text
   * removal can clear it.
   */
  hasReadableText?: boolean;
  /**
   * On a `leaks` verdict, when the look was asked: whether the picture shows
   * the subject at all. A leak is decided before the subject is, so a
   * leaking picture may be of something else.
   */
  depictsSubject?: boolean;
  /**
   * On a `leaks` verdict of a real picture (`realPicture`): it would be
   * `clear` but for its own readable name, and is still recognised without
   * it. Only such a picture is worth a paid edit.
   */
  cleanable?: boolean;
  /** Why a `leaks` picture that is not `cleanable` stays unusable. */
  otherProblem?: string;
}

export interface CandidateMediaSlot {
  slotKey: string;
  purpose: MediaPurpose;
  required: boolean;
  status: CandidateMediaSlotStatus;
  /** The answer-visibility check of `asset`, when it came from discovery. */
  visualCheck?: MediaVisualCheck | null;
  /** Alternatives to `asset`, when the asset came from discovery. */
  suggestions?: CandidateMediaSuggestion[] | null;
  asset?: CandidateMediaAsset | null;
  provenance?: CandidateMediaProvenance | null;
  rights?: CandidateMediaRights | null;
  rightsAcknowledgement?: CandidateMediaRightsAcknowledgement | null;
  review?: CandidateMediaReview | null;
  failureReason?: string | null;
  /** Sanitized diagnostic detail for a failed slot (max ~300 chars, no secrets or data URIs). */
  failureDetail?: string | null;
  /**
   * The suggestion a reviewer chose whose file this host cannot fetch itself
   * (YouTube). A tool on the owner's machine reads it, fetches the sound and
   * sends it up; attaching any asset clears it.
   */
  pendingFetch?: CandidateMediaPendingFetch | null;
  /**
   * Voice clips the owner's fetch tool cut from the slot's YouTube results,
   * stored but not attached; the reviewer picks one. Best (lowest rank) first.
   */
  preparedClips?: CandidatePreparedClip[] | null;
  /** Set when the fetch tool finished preparing this slot, clips or none. */
  preparation?: CandidateVoicePreparation | null;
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
  asset: CandidateMediaAsset;
  provenance: CandidateMediaProvenance;
  rights: CandidateMediaRights;
  preparedAt: string;
}

export interface CandidateVoicePreparation {
  finishedAt: string;
  /** Per result the tool could not use, why (e.g. «ما لقيت كلام»). */
  notes: Array<{ videoId: string; note: string }>;
}

export const MAX_PREPARED_CLIPS = 3;

/**
 * `chosenBy` of a clip the model chose by listening. Its start was not a
 * person's decision, so the clip waits for a person like any other.
 */
export const ENGINE_LISTEN = 'engine:listen';

/**
 * Adds a prepared clip: one per video (a newer cut replaces the older), best
 * rank first, at most `MAX_PREPARED_CLIPS`.
 */
export function withPreparedClip(
  clips: readonly CandidatePreparedClip[] | null | undefined,
  clip: CandidatePreparedClip,
): CandidatePreparedClip[] {
  return [
    ...(Array.isArray(clips) ? clips : []).filter(
      (entry) => entry.videoId !== clip.videoId,
    ),
    clip,
  ]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MAX_PREPARED_CLIPS);
}

export interface CandidateMediaPendingFetch {
  provider: string;
  /** One of the slot's own suggestions, by its `downloadUrl`. */
  downloadUrl: string;
  title: string;
  /** Where the reviewer said the clip starts; absent, the server listens for it. */
  startSeconds?: number;
  /**
   * The clip's exact length, when a pinned clip (`voice-mimic-clips.data.ts`),
   * the reviewer or the model that listened gave one: the server cuts
   * `startSeconds` to `startSeconds + durationSeconds` as it is. Absent, the
   * clip's length is the server's default.
   */
  durationSeconds?: number;
  chosenBy: string;
  chosenAt: string;
}

/** Why a slot is waiting on the owner's fetch tool. */
export const MEDIA_AWAITING_LOCAL_FETCH = 'AWAITING_LOCAL_FETCH';

/** What the fetch tool may report when it cannot bring a chosen clip. */
export const MEDIA_FETCH_FAILURE_REASONS = [
  'LOCAL_FETCH_FAILED',
  'START_BEYOND_RECORDING',
] as const;
export type MediaFetchFailureReason =
  (typeof MEDIA_FETCH_FAILURE_REASONS)[number];

/**
 * Records the reviewer's choice of a suggestion that must be fetched
 * elsewhere. Nothing is attached: an empty slot stays empty and says so, and a
 * filled one keeps its clip to play, no longer approved, until the new one
 * replaces it.
 */
export function requestMediaSlotFetch(
  state: MediaState,
  input: {
    slotKey: string;
    expectedMediaReviewRevision: number;
    pendingFetch: CandidateMediaPendingFetch;
  },
): { mediaPlan: CandidateMediaSlot[]; mediaReviewRevision: number } {
  const revision = revisionOf(state);
  if (input.expectedMediaReviewRevision !== revision) {
    throw new CandidateMediaTransitionError(
      'MEDIA_REVISION_CONFLICT',
      'Candidate media changed; reload before choosing a clip',
    );
  }
  const plan = Array.isArray(state.mediaPlan) ? [...state.mediaPlan] : [];
  const index = plan.findIndex((slot) => slot.slotKey === input.slotKey);
  if (index === -1) {
    throw new CandidateMediaTransitionError(
      'MEDIA_SLOT_UNKNOWN',
      'That slot is not on this candidate',
    );
  }
  plan[index] = {
    ...plan[index],
    pendingFetch: input.pendingFetch,
    failureReason: MEDIA_AWAITING_LOCAL_FETCH,
    failureDetail: null,
    review: null,
  };
  return { mediaPlan: plan, mediaReviewRevision: revision + 1 };
}

export type MediaFindingCode =
  | 'MEDIA_REQUIRED_SLOT_MISSING'
  | 'MEDIA_REQUIRED_SLOT_UNRESOLVED'
  | 'MEDIA_FETCH_PENDING'
  | 'MEDIA_REVIEW_REQUIRED'
  | 'MEDIA_REVIEW_REJECTED'
  | 'MEDIA_REVIEW_STALE'
  | 'MEDIA_DRAFT_MISMATCH'
  | 'MEDIA_RIGHTS_BLOCKED'
  | 'MEDIA_RIGHTS_ACKNOWLEDGMENT_REQUIRED'
  | 'MEDIA_RIGHTS_NOT_CLEARED'
  | 'MEDIA_DECORATIVE_UNAVAILABLE'
  | 'MEDIA_SLOT_UNREGISTERED';

export interface MediaFinding {
  code: MediaFindingCode;
  slotKey: string;
  severity: 'blocking' | 'warning';
  message: string;
  /** Only on MEDIA_RIGHTS_NOT_CLEARED. */
  rightsStatus?: CandidateMediaRightsStatus;
  acknowledged?: boolean;
}

/** What the registry says about one slot, for the review surface. */
export interface CandidateMediaSlotDescriptor {
  slotKey: string;
  purpose: MediaPurpose;
  required: boolean;
  mediaType: 'image' | 'audio';
  /** Whether an Admin upload can fill this slot today. */
  uploadSupported: boolean;
  uploadUnsupportedReason: string | null;
}

export interface CandidateMediaReadiness {
  /** False for every candidate outside the media contract: nothing applies. */
  governed: boolean;
  /** Registry slots for the candidate's target, in registry order. */
  slots: CandidateMediaSlotDescriptor[];
  contractVersion: typeof MEDIA_CONTRACT_VERSION | null;
  requirementsDigest: string | null;
  mediaReviewRevision: number;
  requiredSlotKeys: string[];
  ready: boolean;
  blockers: MediaFinding[];
  warnings: MediaFinding[];
}

export interface CandidateMediaInput {
  /**
   * The assigned family's modality, from `authoring.assignedSlot`. A family
   * whose modality is a picture is asked for one even when its mechanic
   * declares no slot. Absent on an older candidate, which then behaves
   * exactly as it did.
   */
  familyModality?: string | null;
  mechanicKey?: string | null;
  scopeKey?: string | null;
  draft?: Record<string, unknown> | null;
  mediaPlan?: readonly CandidateMediaSlot[] | null;
  mediaReviewRevision?: number | null;
}

const assetUrlsAt = (
  draft: Record<string, unknown> | null | undefined,
  path: string,
): string[] => {
  let cursor: unknown = draft;
  for (const segment of path.split('.')) {
    if (!cursor || typeof cursor !== 'object' || Array.isArray(cursor)) {
      return [];
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  const assets = (cursor as { assets?: unknown } | undefined)?.assets;
  if (!Array.isArray(assets)) return [];
  return assets
    .map((asset) => (asset as { url?: unknown })?.url)
    .filter((url): url is string => typeof url === 'string')
    .map((url) => url.trim())
    .filter(Boolean);
};

const resolvedUrl = (slot: CandidateMediaSlot | undefined): string | null => {
  const url = slot?.asset?.url?.trim();
  return slot?.status === 'resolved' && url ? url : null;
};

/**
 * Whether a candidate's media may be approved, and why not.
 *
 * Required slots come from the registry for the candidate's own target. The
 * plan only supplies evidence for them; a slot absent from the plan is
 * MEDIA_REQUIRED_SLOT_MISSING. Decorative media never blocks — the World
 * Question Fallback covers it — and rights never block unless explicitly
 * recorded as BLOCKED.
 */
export function evaluateCandidateMedia(
  input: CandidateMediaInput,
  registry?: readonly MediaRequirementEntry[],
): CandidateMediaReadiness {
  const requirements = resolveMediaRequirements(
    {
      mechanicKey: input.mechanicKey,
      scopeKey: input.scopeKey,
      familyModality: input.familyModality,
    },
    registry,
  );
  const plan = Array.isArray(input.mediaPlan) ? input.mediaPlan : [];
  const mediaReviewRevision =
    typeof input.mediaReviewRevision === 'number'
      ? input.mediaReviewRevision
      : 0;
  const governed = requirements.length > 0 || plan.length > 0;
  const blockers: MediaFinding[] = [];
  const warnings: MediaFinding[] = [];

  const slots: CandidateMediaSlotDescriptor[] = requirements.map(
    (requirement) => {
      const unsupported =
        requirement.uploadUnsupportedReason ??
        (!requirement.acquisition.includes('upload')
          ? 'UPLOAD_NOT_ACCEPTED'
          : null);
      return {
        slotKey: requirement.slotKey,
        purpose: requirement.purpose,
        required: requirement.required,
        mediaType: requirement.mediaType,
        uploadSupported: unsupported === null,
        uploadUnsupportedReason: unsupported,
      };
    },
  );

  if (!governed) {
    return {
      governed: false,
      slots,
      contractVersion: null,
      requirementsDigest: null,
      mediaReviewRevision,
      requiredSlotKeys: [],
      ready: true,
      blockers,
      warnings,
    };
  }

  const bySlot = new Map<string, CandidateMediaSlot>();
  for (const slot of plan) {
    if (slot && typeof slot.slotKey === 'string') {
      bySlot.set(slot.slotKey, slot);
    }
  }
  const registered = new Set(requirements.map((slot) => slot.slotKey));

  for (const requirement of requirements) {
    const slot = bySlot.get(requirement.slotKey);
    if (requirement.purpose === 'gameplay' && requirement.required) {
      blockers.push(
        ...gameplayBlockers(
          requirement,
          slot,
          input.draft,
          mediaReviewRevision,
        ),
      );
    } else {
      warnings.push(...decorativeWarnings(requirement.slotKey, slot));
    }
    if (slot) {
      // Rights gate only what will actually ship: the asset at this slot's
      // draft path. Anything else about this slot is reported, not enforced.
      const url = resolvedUrl(slot);
      const includedInDraft = Boolean(
        url && assetUrlsAt(input.draft, requirement.targetPath).includes(url),
      );
      warnings.push(...rightsFindings(slot, blockers, includedInDraft));
    }
  }

  // Plan entries the contract does not know cannot satisfy or create a
  // requirement. They are surfaced so a reviewer sees them, and never block.
  for (const slot of plan) {
    if (!slot || registered.has(slot.slotKey)) continue;
    warnings.push({
      code: 'MEDIA_SLOT_UNREGISTERED',
      slotKey: String(slot.slotKey ?? ''),
      severity: 'warning',
      message:
        'Media slot is not part of the media contract for this target; it neither satisfies nor creates a requirement.',
    });
    if (slot.purpose === 'decorative') {
      warnings.push(...decorativeWarnings(slot.slotKey, slot));
    }
    warnings.push(...rightsFindings(slot, blockers, false));
  }

  return {
    governed: true,
    slots,
    contractVersion: MEDIA_CONTRACT_VERSION,
    requirementsDigest: requirements.length
      ? mediaRequirementsDigest(requirements)
      : null,
    mediaReviewRevision,
    requiredSlotKeys: requirements
      .filter((slot) => slot.purpose === 'gameplay' && slot.required)
      .map((slot) => slot.slotKey),
    ready: blockers.length === 0,
    blockers,
    warnings,
  };
}

function gameplayBlockers(
  requirement: MediaSlotRequirement,
  slot: CandidateMediaSlot | undefined,
  draft: Record<string, unknown> | null | undefined,
  mediaReviewRevision: number,
): MediaFinding[] {
  const blocking = (
    code: MediaFindingCode,
    message: string,
  ): MediaFinding[] => [
    { code, slotKey: requirement.slotKey, severity: 'blocking', message },
  ];
  if (!slot) {
    return blocking(
      'MEDIA_REQUIRED_SLOT_MISSING',
      'Required gameplay media has no plan entry; the World fallback cannot substitute for it.',
    );
  }
  const url = resolvedUrl(slot);
  if (!url) {
    return blocking(
      'MEDIA_REQUIRED_SLOT_UNRESOLVED',
      `Required gameplay media is ${slot.status}${slot.failureReason ? ` (${slot.failureReason})` : ''}; an asset must be resolved or provided manually.`,
    );
  }
  if (slot.pendingFetch) {
    return blocking(
      'MEDIA_FETCH_PENDING',
      'Another clip was chosen for this slot and is on its way; the one here is about to be replaced.',
    );
  }
  const review = slot.review;
  if (!review || review.status === 'pending') {
    return blocking(
      'MEDIA_REVIEW_REQUIRED',
      'Required gameplay media needs a human media approval.',
    );
  }
  // A decision is bound to the asset it saw. The media revision is a CAS token,
  // not a validity window: a later rights acknowledgment on the same asset
  // bumps it without staling the review. A decision claiming a revision the
  // candidate never reached is inconsistent and treated as stale.
  if (
    review.assetUrl?.trim() !== url ||
    typeof review.mediaReviewRevision !== 'number' ||
    review.mediaReviewRevision > mediaReviewRevision
  ) {
    return blocking(
      'MEDIA_REVIEW_STALE',
      'The media decision was made for a different asset or media revision; review the current asset.',
    );
  }
  if (review.status === 'rejected') {
    return blocking(
      'MEDIA_REVIEW_REJECTED',
      'Required gameplay media was rejected; replace it or provide one manually.',
    );
  }
  if (!assetUrlsAt(draft, requirement.targetPath).includes(url)) {
    return blocking(
      'MEDIA_DRAFT_MISMATCH',
      `The approved asset is not the one at draft.${requirement.targetPath}.`,
    );
  }
  return [];
}

function decorativeWarnings(
  slotKey: string,
  slot: CandidateMediaSlot | undefined,
): MediaFinding[] {
  const usable =
    resolvedUrl(slot) !== null && slot?.review?.status !== 'rejected';
  if (usable) return [];
  return [
    {
      code: 'MEDIA_DECORATIVE_UNAVAILABLE',
      slotKey,
      severity: 'warning',
      message:
        'Decorative media is unavailable; the World Question Fallback applies.',
    },
  ];
}

/**
 * The rights policy for one resolved asset:
 *
 * - CLEARED: nothing to report;
 * - BLOCKED: a hard blocker, never acknowledgeable;
 * - UNKNOWN / PENDING / EXPIRED: a warning, whether or not the draft carries
 *   the asset and whether or not anyone has acknowledged it.
 *
 * **Softened on the owner's instruction, 2026-11-28.** Until then an
 * unacknowledged asset the draft would carry was a hard blocker (§30.22
 * decision 6), which left web-search images unapprovable: the quick path
 * refuses to acknowledge them by design, and no other screen calls the
 * acknowledgment endpoint, so a reviewer who wanted the image had nowhere to
 * record the decision. The owner chose to warn rather than block. The warning
 * still says the rights are not cleared, the approval still records who made
 * it, and BLOCKED is still a blocker — what is gone is the friction, which was
 * the only thing standing between an approval and an image nobody licensed.
 *
 * §30.22 decision 6 in the roadmap still describes the old rule and has not
 * been edited.
 *
 * Acknowledgment never changes the status itself.
 */
function rightsFindings(
  slot: CandidateMediaSlot,
  blockers: MediaFinding[],
  includedInDraft: boolean,
): MediaFinding[] {
  const url = resolvedUrl(slot);
  if (!url) return [];
  const status: CandidateMediaRightsStatus = slot.rights?.status ?? 'UNKNOWN';
  if (status === 'CLEARED') return [];
  if (status === 'BLOCKED') {
    blockers.push({
      code: 'MEDIA_RIGHTS_BLOCKED',
      slotKey: slot.slotKey,
      severity: 'blocking',
      rightsStatus: status,
      message:
        'Media rights are recorded as BLOCKED; this asset cannot be used.',
    });
    return [];
  }
  const ack = slot.rightsAcknowledgement;
  const acknowledged = Boolean(
    ack && ack.assetUrl?.trim() === url && ack.rightsStatus === status,
  );
  const carried = includedInDraft ? ' The canonical draft will carry it.' : '';
  return [
    {
      code: 'MEDIA_RIGHTS_NOT_CLEARED',
      slotKey: slot.slotKey,
      severity: 'warning',
      rightsStatus: status,
      acknowledged,
      message: acknowledged
        ? `Media rights are ${status}; an admin acknowledged this asset without clearing it.${carried}`
        : `Media rights are ${status} and nobody has cleared them; approving uses the asset anyway.${carried}`,
    },
  ];
}

export class CandidateMediaTransitionError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

interface MediaActor {
  actorId: string;
  actorEmail: string;
}

interface MediaState {
  mediaPlan?: readonly CandidateMediaSlot[] | null;
  mediaReviewRevision?: number | null;
}

const currentSlot = (state: MediaState, slotKey: string) => {
  const plan = Array.isArray(state.mediaPlan) ? state.mediaPlan : [];
  const index = plan.findIndex((slot) => slot.slotKey === slotKey);
  if (index === -1) {
    throw new CandidateMediaTransitionError(
      'MEDIA_SLOT_NOT_FOUND',
      `No media plan entry for slot "${slotKey}"`,
    );
  }
  return { plan, index, slot: plan[index] };
};

const revisionOf = (state: MediaState) =>
  typeof state.mediaReviewRevision === 'number' ? state.mediaReviewRevision : 0;

/**
 * Records a human media decision. Returns only media fields: the caller writes
 * them under a CAS on `mediaReviewRevision`, leaving `reviewRevision`,
 * `humanAssessment` and `reviewDecision` untouched.
 */
export function recordMediaReview(
  state: MediaState,
  input: MediaActor & {
    slotKey: string;
    expectedMediaReviewRevision: number;
    status: Exclude<CandidateMediaReviewStatus, 'pending'>;
    reasonCode?: string | null;
    explanation?: string | null;
    at: Date;
  },
): { mediaPlan: CandidateMediaSlot[]; mediaReviewRevision: number } {
  const revision = revisionOf(state);
  if (input.expectedMediaReviewRevision !== revision) {
    throw new CandidateMediaTransitionError(
      'MEDIA_REVISION_CONFLICT',
      'Candidate media changed; reload before reviewing',
    );
  }
  const { plan, index, slot } = currentSlot(state, input.slotKey);
  const url = resolvedUrl(slot);
  if (!url) {
    throw new CandidateMediaTransitionError(
      'MEDIA_SLOT_UNRESOLVED',
      'Only a resolved asset can be reviewed',
    );
  }
  if (input.status === 'rejected' && !input.explanation?.trim()) {
    throw new CandidateMediaTransitionError(
      'MEDIA_REJECTION_EXPLANATION_REQUIRED',
      'Rejecting media requires an explanation',
    );
  }
  const nextRevision = revision + 1;
  const next = [...plan];
  next[index] = {
    ...slot,
    review: {
      status: input.status,
      assetUrl: url,
      mediaReviewRevision: nextRevision,
      actorId: input.actorId,
      actorEmail: input.actorEmail,
      at: input.at.toISOString(),
      reasonCode: input.reasonCode ?? null,
      explanation: input.explanation?.trim() || null,
    },
  };
  return { mediaPlan: next, mediaReviewRevision: nextRevision };
}

/**
 * Acknowledges a non-CLEARED rights status for the slot's current asset. The
 * slot's `rights` snapshot is carried over untouched — acknowledgment is never
 * clearance.
 */
export function acknowledgeMediaRights(
  state: MediaState,
  input: MediaActor & {
    slotKey: string;
    expectedMediaReviewRevision: number;
    note: string;
    at: Date;
  },
): { mediaPlan: CandidateMediaSlot[]; mediaReviewRevision: number } {
  const revision = revisionOf(state);
  if (input.expectedMediaReviewRevision !== revision) {
    throw new CandidateMediaTransitionError(
      'MEDIA_REVISION_CONFLICT',
      'Candidate media changed; reload before acknowledging rights',
    );
  }
  const { plan, index, slot } = currentSlot(state, input.slotKey);
  const url = resolvedUrl(slot);
  if (!url) {
    throw new CandidateMediaTransitionError(
      'MEDIA_SLOT_UNRESOLVED',
      'Only a resolved asset can have its rights acknowledged',
    );
  }
  const status = slot.rights?.status ?? 'UNKNOWN';
  if (status === 'CLEARED') {
    throw new CandidateMediaTransitionError(
      'MEDIA_RIGHTS_ALREADY_CLEARED',
      'Cleared rights need no acknowledgment',
    );
  }
  if (status === 'BLOCKED') {
    throw new CandidateMediaTransitionError(
      'MEDIA_RIGHTS_BLOCKED',
      'BLOCKED rights cannot be acknowledged; change the rights record or replace the asset',
    );
  }
  if (!input.note?.trim()) {
    throw new CandidateMediaTransitionError(
      'MEDIA_RIGHTS_ACK_NOTE_REQUIRED',
      'A rights acknowledgment requires a note',
    );
  }
  const nextRevision = revision + 1;
  const next = [...plan];
  next[index] = {
    ...slot,
    rightsAcknowledgement: {
      assetUrl: url,
      rightsStatus: status,
      actorId: input.actorId,
      actorEmail: input.actorEmail,
      at: input.at.toISOString(),
      mediaReviewRevision: nextRevision,
      note: input.note.trim(),
    },
  };
  return { mediaPlan: next, mediaReviewRevision: nextRevision };
}

/** Append-only media history, kept apart from the text `reviewEvents`. */
export interface CandidateMediaEvent {
  action:
    | 'media_attached'
    | 'media_clip_prepared'
    | 'media_preparation_finished'
    | 'media_fetch_requested'
    | 'media_fetch_failed'
    | 'media_reviewed'
    | 'media_rights_acknowledged'
    | 'media_reviews_invalidated';
  slotKeys: string[];
  actorId: string;
  actorEmail: string;
  occurredAt: Date;
  /** The media revision this event produced. */
  mediaReviewRevision: number;
  /** The text revision at the time, for correlating with `reviewEvents`. */
  reviewRevision: number;
  details: Record<string, unknown>;
}

/**
 * Puts a new asset into a registry slot. The slot is rebuilt from the
 * requirement, so its purpose and required flag can only come from the
 * registry, and the previous media decision and rights acknowledgment are not
 * carried over — they were about a different asset.
 */
export function replaceMediaSlotAsset(
  state: MediaState,
  input: {
    requirement: Pick<MediaSlotRequirement, 'slotKey' | 'purpose' | 'required'>;
    expectedMediaReviewRevision: number;
    asset: CandidateMediaAsset;
    provenance: CandidateMediaProvenance;
    rights: CandidateMediaRights;
    visualCheck?: MediaVisualCheck | null;
  },
): {
  mediaPlan: CandidateMediaSlot[];
  mediaReviewRevision: number;
  previous: CandidateMediaSlot | null;
} {
  const revision = revisionOf(state);
  if (input.expectedMediaReviewRevision !== revision) {
    throw new CandidateMediaTransitionError(
      'MEDIA_REVISION_CONFLICT',
      'Candidate media changed; reload before replacing the asset',
    );
  }
  if (!input.asset?.url?.trim()) {
    throw new CandidateMediaTransitionError(
      'MEDIA_ASSET_INVALID',
      'A replacement asset needs a stored URL',
    );
  }
  const plan = Array.isArray(state.mediaPlan) ? [...state.mediaPlan] : [];
  const index = plan.findIndex(
    (slot) => slot.slotKey === input.requirement.slotKey,
  );
  const next: CandidateMediaSlot = {
    slotKey: input.requirement.slotKey,
    purpose: input.requirement.purpose,
    required: input.requirement.required,
    status: 'resolved',
    asset: input.asset,
    provenance: input.provenance,
    rights: input.rights,
    rightsAcknowledgement: null,
    review: null,
    failureReason: null,
    failureDetail: null,
    ...(input.visualCheck !== undefined
      ? { visualCheck: input.visualCheck }
      : {}),
  };
  const previous = index === -1 ? null : plan[index];
  if (index === -1) plan.push(next);
  else plan[index] = next;
  return { mediaPlan: plan, mediaReviewRevision: revision + 1, previous };
}

/**
 * A material question edit can change what an image is supposed to show, so
 * every media decision made against the old question is withdrawn. Rights
 * acknowledgments stay: they concern the asset, not the question.
 * Returns null when there was nothing to withdraw.
 */
export function invalidateMediaReviews(state: MediaState): {
  mediaPlan: CandidateMediaSlot[];
  mediaReviewRevision: number;
  invalidated: Array<{ slotKey: string; review: CandidateMediaReview }>;
} | null {
  const plan = Array.isArray(state.mediaPlan) ? state.mediaPlan : [];
  const invalidated: Array<{ slotKey: string; review: CandidateMediaReview }> =
    [];
  const next = plan.map((slot) => {
    if (!slot.review || slot.review.status === 'pending') return slot;
    invalidated.push({ slotKey: slot.slotKey, review: slot.review });
    return { ...slot, review: null };
  });
  if (!invalidated.length) return null;
  return {
    mediaPlan: next,
    mediaReviewRevision: revisionOf(state) + 1,
    invalidated,
  };
}

/**
 * Replaces each resolved slot's rights snapshot with the current record.
 * The rights record is authoritative and can change after attachment (for
 * example to BLOCKED), so gates read it live rather than trusting a snapshot.
 * Assets without a live status keep their snapshot.
 */
export function withLiveRights(
  plan: readonly CandidateMediaSlot[] | null | undefined,
  liveByUrl: ReadonlyMap<string, CandidateMediaRightsStatus | LiveMediaRights>,
  observedAt: Date,
): CandidateMediaSlot[] {
  return (Array.isArray(plan) ? plan : []).map((slot) => {
    const url = slot?.asset?.url?.trim();
    const found = url ? liveByUrl.get(url) : undefined;
    if (!found) return slot;
    const live: LiveMediaRights =
      typeof found === 'string' ? { status: found } : found;
    return {
      ...slot,
      rights: {
        ...(slot.rights ?? {}),
        status: live.status,
        source: 'media-rights',
        // Only what the record actually holds; absent stays absent.
        ...(live.licence !== undefined ? { licence: live.licence } : {}),
        ...(live.rightsHolder !== undefined
          ? { rightsHolder: live.rightsHolder }
          : {}),
        observedAt: observedAt.toISOString(),
      },
    };
  });
}
