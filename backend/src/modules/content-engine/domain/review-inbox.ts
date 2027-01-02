import { PROVEN_HISTORICAL_DUPLICATE_PATTERN } from './overlap-acknowledgment';

/**
 * The owner's review inbox: every engine question that still waits for a
 * decision, or was accepted and never reached the game.
 */
export type InboxSection = 'ready' | 'publish_failed' | 'needs_work';

export interface InboxEntry {
  candidateId: string;
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  section: InboxSection;
  createdAt: string | null;
}

/** Why the last accept did not end in a published question. */
export interface PublishFailure {
  code: string;
  message: string;
  at: Date;
  /** The candidate's revision after the failure; an edit makes it stale. */
  revision: number;
}

/** Refusals of a rule that is gone (owner, 2026-12-22): never today's reason. */
const RETIRED_REFUSALS: readonly string[] = [
  'Contradictory factual evidence requires detailed review',
];

/** The last refusal, unless the question or the rule has changed since. */
export function currentPublishFailure<
  T extends Pick<PublishFailure, 'message' | 'revision'>,
>(failure: T | null | undefined, reviewRevision: number): T | null {
  return failure &&
    failure.revision === reviewRevision &&
    !RETIRED_REFUSALS.includes(failure.message)
    ? failure
    : null;
}

/** Coded refusals about the moment and not about the question. */
const PASSING_REFUSALS: readonly string[] = [
  'HISTORICAL_VERIFICATION_INCOMPLETE',
  'MEDIA_REVIEW_SERVICE_UNAVAILABLE',
  'MEDIA_REVISION_CONFLICT',
  'UNKNOWN_ERROR',
];

/**
 * Refusals the owner can settle without a new question revision (a picture or
 * its rights): only the question's state now says whether a retry can work.
 */
export const FIXED_OUTSIDE_THE_QUESTION: readonly string[] = [
  'MEDIA_NOT_READY',
  'QUICK_REVIEW_INELIGIBLE',
];

/**
 * Refusals about another question or a closed place. Rejecting the twin,
 * reopening the Scope or mending the rule lifts them without a new revision;
 * a try that comes too early only gets the same refusal again.
 */
const LIFTED_ELSEWHERE: readonly string[] = [
  'HISTORICAL_DUPLICATE_OR_OVERLAP',
  'DUPLICATE_IN_BATCH',
  'CHALLENGE_TYPE_EXCLUDED_BY_SCOPE',
  'COMPATIBLE_CHALLENGE_TYPE_ARCHIVED',
  'CONTENT_SCOPE_ARCHIVED',
  'CONTENT_WORLD_ARCHIVED',
  // «خمّن المخفي»: a clash with another animal. Taking that one out lifts it.
  // A question refused before 2027-01-02 may have met only itself.
  'QASSA_ATHAR_ALREADY_IN_WORLD',
  'QASSA_ATHAR_DUPLICATE_IN_BATCH',
  'QASSA_ATHAR_TWIN',
  'QASSA_ATHAR_CONFLICT',
  'QASSA_ATHAR_WORLD_CONFLICT',
];

/**
 * Whether accepting the unchanged question again could end differently. Every
 * rule that judges the question refuses with its own CODE; anything else (a
 * lost race, a database error) may pass next time.
 */
export const retryCanSucceed = (code: string): boolean =>
  !/^[A-Z0-9]+(_[A-Z0-9]+)+$/.test(code) ||
  PASSING_REFUSALS.includes(code) ||
  LIFTED_ELSEWHERE.includes(code) ||
  PROVEN_HISTORICAL_DUPLICATE_PATTERN.test(code);

const SECTION_ORDER: readonly InboxSection[] = [
  'ready',
  'publish_failed',
  'needs_work',
];

export function inboxSection(input: {
  reviewStatus: string;
  reviewRevision: number;
  quickReview: { eligible: boolean; eligibleWithMediaSteps: boolean };
  publishFailure?: PublishFailure | null;
}): InboxSection {
  // The queue only holds approved questions that never published.
  if (input.reviewStatus === 'approved') return 'publish_failed';
  if (currentPublishFailure(input.publishFailure, input.reviewRevision))
    return 'publish_failed';
  return input.quickReview.eligible || input.quickReview.eligibleWithMediaSteps
    ? 'ready'
    : 'needs_work';
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Scope after Scope inside each section, so the reviewer keeps one subject in mind. */
export function sortInbox(entries: InboxEntry[]): InboxEntry[] {
  return [...entries].sort(
    (a, b) =>
      SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) ||
      compare(a.worldKey, b.worldKey) ||
      compare(a.scopeKey, b.scopeKey) ||
      compare(a.mechanicKey, b.mechanicKey) ||
      compare(a.createdAt ?? '', b.createdAt ?? '') ||
      compare(a.candidateId, b.candidateId),
  );
}
