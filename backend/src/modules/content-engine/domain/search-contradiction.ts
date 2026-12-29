import type { RetrievedFactEvidence } from './fact-verification.types';

type EvidenceRow = Pick<RetrievedFactEvidence, 'relation'> &
  Partial<Pick<RetrievedFactEvidence, 'sourceName' | 'url' | 'excerpt'>>;

/** What the automated search found against one question, for the owner to read. */
export interface SearchContradiction {
  sources: Array<{ name: string | null; url: string | null; excerpt: string }>;
}

/**
 * Whether the automated search disagrees with a question, and what it found.
 *
 * It warns and is audited; it never blocks an owner's own accept (owner,
 * 2026-12-22). The search labels some evidence wrongly, so this returns the
 * text itself and never says the answer is wrong. A claim called contradicted
 * whose evidence only mentions it still counts, with whatever there is.
 */
export function searchContradictionOf(candidate: {
  status?: string | null;
  factVerification?: unknown;
}): SearchContradiction | null {
  const fact = candidate.factVerification as {
    state?: string;
    claims?: Array<{
      state?: string;
      critical?: boolean;
      evidence?: EvidenceRow[];
    }>;
  } | null;
  // A detail the answer does not rest on is told in `check-notes.ts`.
  const claims = (Array.isArray(fact?.claims) ? fact.claims : []).filter(
    (claim) => claim.critical !== false,
  );
  const against = claims.flatMap((claim) => {
    const evidence = Array.isArray(claim.evidence) ? claim.evidence : [];
    const contradicting = evidence.filter(
      (row) => row.relation === 'contradicts',
    );
    if (contradicting.length) return [contradicting];
    return claim.state === 'CONTRADICTED' ? [evidence] : [];
  });
  if (
    !against.length &&
    candidate.status !== 'fact_blocked' &&
    fact?.state !== 'CONTRADICTED'
  )
    return null;
  return {
    sources: against
      .flat()
      .filter((row) => row.excerpt?.trim())
      .map((row) => ({
        name: row.sourceName?.trim() || null,
        url: row.url?.trim() || null,
        excerpt: row.excerpt!.trim(),
      })),
  };
}

/** What a tap is told when it cannot publish because of the search. */
export const SEARCH_REFUSALS = {
  /** The page did not say that it showed what the search found. */
  SEARCH_CONTRADICTION_NOT_SHOWN:
    'البحث لقى كلام يخالف الجواب. حدّث الصفحة واقرأه، وبعدها قرّر.',
  /** The search can still find something, without a new question revision. */
  SEARCH_NOT_FINISHED: 'باقي نفحص هذا السؤال. حدّث الصفحة بعد ما تخلص الدفعة.',
} as const;

export type SearchRefusal = keyof typeof SEARCH_REFUSALS;

/** The part of a batch that says whether it can still check a question. */
export type CheckingJob = {
  status: string;
  cancellationRequested?: boolean;
};

/** A batch in one of these can still write what the search found. */
const CHECKING_JOB_STATUSES: readonly string[] = ['queued', 'leased'];

/**
 * Whether the question's own search can still end after a decision. A batch
 * that ended, even badly, checks nothing more, so nothing waits for it. Nor
 * does one cancelled while it waits in the queue: it never starts again.
 */
export const searchNotFinished = (
  candidate: { factVerification?: unknown },
  job: CheckingJob | null | undefined,
): boolean =>
  !candidate.factVerification &&
  CHECKING_JOB_STATUSES.includes(job?.status ?? '') &&
  !(job?.status === 'queued' && job.cancellationRequested);

/** Why this tap may not publish the question, or null. */
export function searchRefusal(
  candidate: { status?: string | null; factVerification?: unknown },
  job: CheckingJob | null | undefined,
  contradictionShown: boolean | undefined,
): SearchRefusal | null {
  if (searchNotFinished(candidate, job)) return 'SEARCH_NOT_FINISHED';
  return searchContradictionOf(candidate) && contradictionShown !== true
    ? 'SEARCH_CONTRADICTION_NOT_SHOWN'
    : null;
}
