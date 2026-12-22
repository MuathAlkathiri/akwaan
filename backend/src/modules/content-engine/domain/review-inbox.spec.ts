import { inboxSection, sortInbox } from './review-inbox';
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
});
