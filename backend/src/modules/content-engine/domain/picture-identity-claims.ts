import type {
  ClaimVerificationResult,
  FactVerificationResult,
} from './fact-verification.types';

/**
 * "The animal pictured is a kangaroo, shown whole in frame."
 *
 * For a question answered by naming what a retrieved picture shows, that
 * claim is about the picture, and the picture is not on the web: searching
 * for it can only find other pictures. Animals/wild round 2 got three
 * meaningless answers for three such claims — the giraffe SUPPORTED by a
 * stock-photo page, the wolf UNSUPPORTED and passed anyway, and the kangaroo
 * CONTRADICTED before its picture had even been fetched, which blocked the
 * question as a fact failure when what it lacked was a picture.
 *
 * What the picture shows is settled by the vision check against the
 * accepted answers, after the picture is found. So for exactly these
 * questions — match mode, a gameplay picture the engine retrieves — a claim
 * worded about the picture is not sent to the web check; it is recorded as
 * settled by the picture check. Every other claim is checked as before.
 */
const ABOUT_THE_PICTURE =
  /\b(?:pictured|depicted|in\s+(?:the|this)\s+(?:picture|photo|photograph|image|frame)|(?:the|this)\s+(?:picture|photo|photograph|image)\s+(?:shows|is\s+of)|shown\s+(?:whole\s+)?in\s+(?:the\s+)?frame|whole\s+in\s+frame)\b/i;

export const SETTLED_BY_PICTURE_CHECK = 'SETTLED_BY_PICTURE_CHECK';

export function isPictureIdentityClaim(claim: string): boolean {
  return ABOUT_THE_PICTURE.test(claim);
}

/** A question answered by naming the picture the engine retrieves for it. */
export function isRetrievedPictureMatch(row: {
  draft?: unknown;
  authoring?: unknown;
}): boolean {
  const mode = (row.draft as { answerPayload?: { mode?: unknown } } | null)
    ?.answerPayload?.mode;
  const slot = (row.authoring as { assignedSlot?: unknown } | null)
    ?.assignedSlot as
    { evidenceType?: unknown; imageAcquisition?: unknown } | undefined;
  return (
    mode === 'match' &&
    slot?.evidenceType === 'image' &&
    slot?.imageAcquisition === 'retrieve'
  );
}

/** The claims to search the web for, and those the picture check settles. */
export function splitPictureIdentityClaims(row: {
  draft?: unknown;
  authoring?: unknown;
  factualClaims?: readonly string[] | null;
}): { web: string[]; settled: string[] } {
  const claims = [...(row.factualClaims ?? [])];
  if (!isRetrievedPictureMatch(row)) return { web: claims, settled: [] };
  return {
    web: claims.filter((claim) => !isPictureIdentityClaim(claim)),
    settled: claims.filter((claim) => isPictureIdentityClaim(claim)),
  };
}

/**
 * The web check's result with the picture's claims recorded beside it. They
 * do not move the verdict: with nothing else to check it is `UNRESOLVED`
 * (a person reviews), never `CONTRADICTED`.
 */
export function withPictureSettledClaims(
  result: FactVerificationResult,
  settled: readonly string[],
  webClaimCount: number,
): FactVerificationResult {
  if (!settled.length) return result;
  const recorded: ClaimVerificationResult[] = settled.map((claim) => ({
    claim,
    state: 'UNRESOLVED',
    evidence: [],
    attempts: 0,
    reason: SETTLED_BY_PICTURE_CHECK,
  }));
  return webClaimCount === 0
    ? { state: 'UNRESOLVED', claims: recorded, automaticAdvance: false }
    : { ...result, claims: [...result.claims, ...recorded] };
}
