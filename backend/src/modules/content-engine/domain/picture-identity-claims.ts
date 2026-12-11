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
 * والصورة تُظهر ذئبًا واحدًا كاملًا» reached the web check). Only talk about
 * the picture actually shown is matched, never a bare word that can mean
 * something else:
 *
 * - «في الصورة» / «في هذه الصورة» / «في هاللقطة» (so «الظاهر في الصورة» too);
 * - «الصورة» / «اللقطة» as the subject of a verb of showing («والصورة تُظهر
 *   ذئبًا»), so a song or film called «الصورة» is not matched;
 * - «هالصورة» / «هذه الصورة» / «هذه اللقطة» + «لـ» («هالصورة لذئب»);
 * - «في الإطار» at the end of a clause («الذئب كامل في الإطار»), never «في
 *   إطار» / «داخل إطار» ("within") or «في الإطار الزمني»;
 * - «المصوَّر» after a subject noun («الحيوان المصور»): alone it is also "the
 *   photographer".
 *
 * Diacritics are dropped before matching, so «المصوَّر» and «المصور» read
 * alike. `\b` does not see Arabic letters, so a word's start is "not after
 * an Arabic letter" and its end "not before one".
 */
const AR = '\\u0621-\\u064A';
const START = `(?:^|[^${AR}])`;
const END = `(?![${AR}])`;
const THIS = '(?:ال|هال|هذه\\s+ال|هذي\\s+ال)';
const PICTURE = '(?:صور[ةه]|لقط[ةه])';
const SHOWS = '(?:تظهر|يظهر|توضح|يوضح|تبين|يبين|تعرض|يعرض)';
const SUBJECT_NOUN =
  '(?:الحيوان|الطائر|الطير|الكائن|المخلوق|السمكة|الحشرة|الزاحف|النبات)';
const ABOUT_THE_PICTURE_AR = new RegExp(
  [
    `${START}في\\s+${THIS}${PICTURE}${END}`,
    `${START}[وف]?${THIS}${PICTURE}\\s+(?:هي\\s+|هو\\s+)?${SHOWS}${END}`,
    `${START}[وف]?(?:هال|هذه\\s+ال|هذي\\s+ال)${PICTURE}\\s+(?:هي\\s+)?ل[${AR}]`,
    `${START}في\\s+الإطار\\s*(?:$|[.,،؛;!?…])`,
    `${START}${SUBJECT_NOUN}\\s+المصور[ةه]?${END}`,
  ].join('|'),
  'u',
);

/** Arabic diacritics (tashkeel and the dagger alif), dropped before matching. */
const DIACRITICS = /[ً-ٰٟ]/gu;

export const SETTLED_BY_PICTURE_CHECK = 'SETTLED_BY_PICTURE_CHECK';

export function isPictureIdentityClaim(claim: string): boolean {
  return (
    ABOUT_THE_PICTURE.test(claim) ||
    ABOUT_THE_PICTURE_AR.test(claim.replace(DIACRITICS, ''))
  );
}

/**
 * Worlds whose mixed claims are cut into clauses («fact، والصورة تُظهر …»).
 * Everywhere else a claim about the picture is settled whole, as before:
 * cutting free prose is only safe where it has been tried on the World's
 * own claims (animals rounds 2–3).
 */
const CLAUSE_SPLIT_WORLDS: ReadonlySet<string> = new Set(['animals']);

/** Short words a full stop ends without ending the sentence. */
const ABBREVIATIONS: ReadonlySet<string> = new Set([
  'approx',
  'ca',
  'cf',
  'dr',
  'etc',
  'fig',
  'ft',
  'jr',
  'kg',
  'km',
  'lb',
  'lbs',
  'mr',
  'mrs',
  'ms',
  'mt',
  'no',
  'oz',
  'prof',
  'sp',
  'spp',
  'sr',
  'st',
  'subsp',
  'var',
  'vs',
]);

const DIGIT = /[0-9٠-٩۰-۹]/u;

/** Whether the full stop at `at` closes an abbreviation («e.g.», «U.S.», «St.»). */
function closesAbbreviation(text: string, at: number): boolean {
  const word = /([^\s(«"']+)$/u.exec(text.slice(0, at))?.[1] ?? '';
  if (!word) return false;
  // One letter («J.»), or dots inside the word («e.g», «U.S»).
  if (/^\p{L}$/u.test(word) || word.includes('.')) return true;
  return ABBREVIATIONS.has(word.toLowerCase());
}

/**
 * A claim cut into its clauses, at «،», «؛», commas, semicolons and full
 * stops that end a sentence. A comma between two digits («1,500») and a
 * full stop inside a number («3.5») or after an abbreviation («e.g.»,
 * «U.S.», «approx.») do not cut.
 */
function clausesOf(claim: string): string[] {
  const clauses: string[] = [];
  let start = 0;
  for (let at = 0; at < claim.length; at += 1) {
    const char = claim[at];
    const before = claim[at - 1] ?? '';
    const after = claim[at + 1] ?? '';
    let cut = false;
    if (char === '؛' || char === ';') cut = true;
    else if (char === ',' || char === '،' || char === '٬')
      cut = !(DIGIT.test(before) && DIGIT.test(after));
    else if (char === '.')
      cut = /\s/u.test(after) && !closesAbbreviation(claim, at);
    if (!cut) continue;
    clauses.push(claim.slice(start, at));
    start = at + 1;
  }
  clauses.push(claim.slice(start));
  return clauses.map((clause) => clause.trim()).filter(Boolean);
}

/**
 * The claim split into what the web can check and what only the picture
 * check can: the clauses that do not talk about the picture, joined back,
 * and the ones that do. Outside `CLAUSE_SPLIT_WORLDS` a claim about the
 * picture is settled whole.
 */
function splitClaim(
  claim: string,
  splitClauses: boolean,
): { web?: string; settled?: string } {
  if (!isPictureIdentityClaim(claim)) return { web: claim };
  if (!splitClauses) return { settled: claim };
  const clauses = clausesOf(claim);
  const about = clauses.filter(isPictureIdentityClaim);
  const rest = clauses.filter((clause) => !isPictureIdentityClaim(clause));
  // Every clause is about the picture, or the clauses cannot be told apart.
  if (!rest.length || !about.length) return { settled: claim };
  const comma = /[ء-ي]/u.test(claim) ? '، ' : ', ';
  return { web: rest.join(comma), settled: about.join(comma) };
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
export function splitPictureIdentityClaims(
  row: {
    draft?: unknown;
    authoring?: unknown;
    factualClaims?: readonly string[] | null;
  },
  options: { worldKey?: string } = {},
): { web: string[]; settled: string[] } {
  const claims = [...(row.factualClaims ?? [])];
  if (!isRetrievedPictureMatch(row)) return { web: claims, settled: [] };
  const splitClauses = CLAUSE_SPLIT_WORLDS.has(options.worldKey ?? '');
  const web: string[] = [];
  const settled: string[] = [];
  for (const claim of claims) {
    const split = splitClaim(claim, splitClauses);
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
