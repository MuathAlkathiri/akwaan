import { inboxSection, retryCanSucceed, sortInbox } from './review-inbox';
import type { InboxEntry, InboxSection } from './review-inbox';

describe('review inbox', () => {
  const quick = { eligible: true, eligibleWithMediaSteps: false };
  const blocked = { eligible: false, eligibleWithMediaSteps: false };
  const failure = { code: 'X', message: 'م', at: new Date(), revision: 4 };

  it('is ready when one tap is enough, with or without media steps', () => {
    expect(
      inboxSection({
        reviewStatus: 'pending',
        reviewRevision: 1,
        quickReview: quick,
      }),
    ).toBe('ready');
    expect(
      inboxSection({
        reviewStatus: 'pending',
        reviewRevision: 1,
        quickReview: { eligible: false, eligibleWithMediaSteps: true },
      }),
    ).toBe('ready');
  });

  it('needs work when one tap is not enough', () => {
    expect(
      inboxSection({
        reviewStatus: 'pending',
        reviewRevision: 1,
        quickReview: blocked,
      }),
    ).toBe('needs_work');
  });

  it('is publish_failed when accepted and never published', () => {
    expect(
      inboxSection({
        reviewStatus: 'approved',
        reviewRevision: 2,
        quickReview: blocked,
      }),
    ).toBe('publish_failed');
  });

  it('is publish_failed when the last accept was refused, until it is edited', () => {
    const refused = {
      reviewStatus: 'pending',
      quickReview: quick,
      publishFailure: failure,
    };
    expect(inboxSection({ ...refused, reviewRevision: 4 })).toBe(
      'publish_failed',
    );
    expect(inboxSection({ ...refused, reviewRevision: 5 })).toBe('ready');
  });

  it('orders ready, publish_failed, needs_work; then World, Scope, challenge, oldest first', () => {
    const e = (
      candidateId: string,
      section: InboxSection,
      scopeKey: string,
      createdAt: string,
    ): InboxEntry => ({
      candidateId,
      section,
      worldKey: 'w',
      scopeKey,
      mechanicKey: 'closest',
      createdAt,
    });
    expect(
      sortInbox([
        e('work', 'needs_work', 'a', '2026-01-01'),
        e('b1', 'ready', 'b', '2026-01-01'),
        e('failed', 'publish_failed', 'a', '2026-01-01'),
        e('a2', 'ready', 'a', '2026-01-02'),
        e('a1', 'ready', 'a', '2026-01-01'),
        { ...e('a0', 'ready', 'a', '2026-01-03'), mechanicKey: 'bomb' },
      ]).map((x) => x.candidateId),
    ).toEqual(['a0', 'a1', 'a2', 'b1', 'failed', 'work']);
  });

  it.each([
    // Another question, or a closed place: lifted without a new revision.
    ['DUPLICATE_HISTORICAL_CONTENT', true],
    ['DUPLICATE_HISTORICAL_DRAFT', true],
    ['DUPLICATE_APPROVED_CANDIDATE', true],
    ['HISTORICAL_DUPLICATE_OR_OVERLAP', true],
    ['DUPLICATE_IN_BATCH', true],
    ['CHALLENGE_TYPE_EXCLUDED_BY_SCOPE', true],
    ['COMPATIBLE_CHALLENGE_TYPE_ARCHIVED', true],
    ['CONTENT_SCOPE_ARCHIVED', true],
    ['CONTENT_WORLD_ARCHIVED', true],
    // خمّن المخفي: the other animal can be rejected or taken down.
    ['QASSA_ATHAR_ALREADY_IN_WORLD', true],
    ['QASSA_ATHAR_DUPLICATE_IN_BATCH', true],
    ['QASSA_ATHAR_TWIN', true],
    ['QASSA_ATHAR_CONFLICT', true],
    ['QASSA_ATHAR_WORLD_CONFLICT', true],
    ['QASSA_ATHAR_PAYLOAD_INVALID', false],
    ['QASSA_ATHAR_SOURCE_MISSING', false],
    // Needs the owner's «مو مكرر» on the question's page.
    ['POTENTIAL_OVERLAP_HISTORICAL_CONTENT', false],
    ['OVERLAP_ACKNOWLEDGMENT_REQUIRED', false],
    ['OVERLAP_EVIDENCE_UNVERIFIABLE', false],
    // About the question itself.
    ['ANSWER_KEY_NOT_IN_LIBRARY', false],
    ['ANSWER_KEY_AMBIGUOUS', false],
    ['ANSWER_KIND_MISMATCH', false],
    ['MENTIONS_ISRAEL', false],
    ['ANSWER_LEAKAGE', false],
    ['DUPLICATE_ACCEPTED_ANSWER', false],
    ['DUPLICATE_ANSWER_OPTION_ID', false],
  ])(
    'whether the same accept can end differently after %s: %s',
    (code, can) => {
      expect(retryCanSucceed(code)).toBe(can);
    },
  );
});
