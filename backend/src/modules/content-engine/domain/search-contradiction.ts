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
    claims?: Array<{ state?: string; evidence?: EvidenceRow[] }>;
  } | null;
  const claims = Array.isArray(fact?.claims) ? fact.claims : [];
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
