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

/**
 * The same in Arabic (animals/wild round 3: «الذئب الرمادي حيوان معروف يعوي،
 * والصورة تُظهر ذئبًا واحدًا كاملًا» reached the web check). «الصورة»,
 * «هالصورة», «اللقطة» with any of و/ف/ب before them, and «في الإطار». A bare
 * «بصورة» («in a manner») is ordinary prose and is not matched. `\b` does not
 * see Arabic letters, so the start is "not after an Arabic letter".
 */
const ABOUT_THE_PICTURE_AR =
  /(?:^|[^\u0621-\u064A])[وفب]?(?:ال|هال|هذه\s+ال|هذي\s+ال)(?:صور[ةه]|لقط[ةه])(?![\u0621-\u064A])|(?:في|داخل)\s+(?:ال)?إطار|(?:^|[^\u0621-\u064A])المصوَّ?ر(?![\u0621-\u064A])/u;

export const SETTLED_BY_PICTURE_CHECK = 'SETTLED_BY_PICTURE_CHECK';

export function isPictureIdentityClaim(claim: string): boolean {
  return ABOUT_THE_PICTURE.test(claim) || ABOUT_THE_PICTURE_AR.test(claim);
}

/**
 * A claim cut into its clauses, at «،», «؛», commas, semicolons and full
 * stops. A claim that joins a fact about the animal to a sentence about the
 * picture is two claims written as one.
 */
function clausesOf(claim: string): string[] {
  return claim
    .split(/\s*[،؛,;]\s*|\.\s+/u)
    .map((clause) => clause.trim())
    .filter(Boolean);
}

/**
 * The claim split into what the web can check and what only the picture
 * check can: the clauses that do not talk about the picture, joined back,
 * and the ones that do.
 */
function splitClaim(claim: string): { web?: string; settled?: string } {
  if (!isPictureIdentityClaim(claim)) return { web: claim };
  const clauses = clausesOf(claim);
  const about = clauses.filter(isPictureIdentityClaim);
  const rest = clauses.filter((clause) => !isPictureIdentityClaim(clause));
  // Every clause is about the picture, or the clauses cannot be told apart.
  if (!rest.length || !about.length) return { settled: claim };
  return { web: rest.join('، '), settled: about.join('، ') };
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
  const web: string[] = [];
  const settled: string[] = [];
  for (const claim of claims) {
    const split = splitClaim(claim);
    if (split.web) web.push(split.web);
    if (split.settled) settled.push(split.settled);
  }
  return { web, settled };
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
