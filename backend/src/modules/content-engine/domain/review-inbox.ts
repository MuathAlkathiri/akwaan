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
  if (input.publishFailure?.revision === input.reviewRevision)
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
