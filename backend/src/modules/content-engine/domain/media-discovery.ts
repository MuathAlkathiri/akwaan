/**
 * Finding a real image for a subject (roadmap §30.22, "retrieve" acquisition).
 *
 * Discovery answers one question — *which existing images could show this
 * subject?* — and nothing else. It downloads nothing, stores nothing and
 * decides nothing: a discovered image is a suggestion a human picks from, and
 * the pick then goes through `EngineImageIngestionService`, which is the only
 * thing that fetches bytes and the only thing that writes them.
 *
 * Discovery is never evidence of rights. A provider reports the licence a page
 * *claims*; every ingested asset still starts `UNKNOWN` in the rights record
 * and is cleared or acknowledged there, by a person.
 */

export const MEDIA_DISCOVERY_DEFAULT_LIMIT = 6;
export const MEDIA_DISCOVERY_MAX_LIMIT = 20;
/** Shorter side, in pixels, below which an image is not worth showing on a TV. */
export const MEDIA_DISCOVERY_MIN_SHORT_SIDE = 400;

export interface MediaDiscoveryQuery {
  /**
   * What must be in the picture, as a search phrase. Use the name the subject
   * is catalogued under — for most providers that is its Latin-script name.
   */
  subject: string;
  /** Other phrases, tried in order only while results are still short. */
  alternatives?: string[];
  /**
   * Phrases tried *before* the subject.
   *
   * Providers are asked phrase by phrase and stop once the limit is filled,
   * so order decides what comes back, not length. A crest search that leads
   * with the plain club name returns the club name written across every
   * result; leading with a phrasing that favours the mark alone returns a
   * better mix at the same cost — the same limit, the same number of vision
   * checks.
   */
  leadPhrases?: string[];
  /** What sort of thing the subject is, where the caller knows. */
  kind?: string;
  /** The subject's Wikipedia article, where the caller knows it. */
  article?: string;
  /** Which providers to ask. Defaults to the primary ones. */
  tier?: MediaDiscoveryTier;
  limit?: number;
  minShortSide?: number;
}

export interface DiscoveredMediaLicence {
  /** As the provider states it, e.g. "CC BY-SA 4.0". Never normalised. */
  name: string | null;
  url: string | null;
  attributionRequired: boolean | null;
}

export interface DiscoveredMedia {
  provider: string;
  /** Position in the provider's own ordering for the phrase, from 0. */
  rank: number;
  /** The phrase that found it. */
  matchedPhrase: string;
  title: string;
  /**
   * What the file's page says it shows, plain and cut short. NASA's files are
   * titled «PIA21268 - …Sand Dune»; only the description says Mars.
   */
  description?: string;
  /**
   * What to download: a rendition sized for use where the provider offers one,
   * so a 40 MB original never has to be fetched to be refused.
   */
  downloadUrl: string;
  /** Dimensions of `downloadUrl`. */
  width: number;
  height: number;
  /** The full-size file and its page, for provenance and for a human to open. */
  originalUrl: string;
  pageUrl: string;
  originalMimetype: string;
  licence: DiscoveredMediaLicence;
  /** Plain text; provider markup is stripped. */
  author: string | null;
  credit: string | null;
  /**
   * True when the provider reached this file through the subject's own
   * catalogue entry rather than by matching words. Evidence about *what the
   * picture shows*; it says nothing about rights.
   */
  subjectVerified?: boolean;
  /** A small copy for showing in a list, where the provider has one. */
  previewUrl?: string;
}

export type MediaDiscoveryErrorCode =
  | 'DISCOVERY_INVALID_QUERY'
  | 'DISCOVERY_TIMEOUT'
  | 'DISCOVERY_HTTP_STATUS'
  | 'DISCOVERY_BAD_RESPONSE'
  | 'DISCOVERY_FAILED'
  /** The search provider's paid balance is spent (Brave answers 402). */
  | 'DISCOVERY_CREDITS_EXHAUSTED'
  /** This batch has made all the paid searches it may make. */
  | 'DISCOVERY_BATCH_LIMIT';

export class MediaDiscoveryError extends Error {
  constructor(
    readonly code: MediaDiscoveryErrorCode,
    message: string,
    readonly status?: number,
    /** Set when the source is only busy, so asking again may work. */
    readonly busy?: { retryAfterMs: number },
  ) {
    super(`${code}: ${message}`);
    this.name = 'MediaDiscoveryError';
  }
}

export interface MediaDiscoverySearchOptions {
  limit: number;
  kind?: string;
  article?: string;
  signal?: AbortSignal;
  /** What one search may still spend waiting; every request draws from it. */
  retryWait?: RetryWait;
}

export interface RetryWait {
  leftMs: number;
}

/**
 * All the waiting one search may do for a busy source, over every phrase and
 * provider. A question looks at most twice, so a picture costs it 40 seconds.
 */
export const MEDIA_DISCOVERY_RETRY_WAIT_MS = 20_000;

/**
 * `primary` providers state a licence and are asked first. `fallback` ones find
 * more but say nothing about rights, so they are asked only when the primary
 * ones came up empty, and their results are only ever shown to a person.
 */
export type MediaDiscoveryTier = 'primary' | 'fallback';

/** One place images can be found. Stateless; safe to call concurrently. */
export interface MediaDiscoveryProvider {
  readonly name: string;
  /** Absent means `primary`. */
  readonly tier?: MediaDiscoveryTier;
  search(
    phrase: string,
    options: MediaDiscoverySearchOptions,
  ): Promise<DiscoveredMedia[]>;
}

export const ENGINE_MEDIA_DISCOVERY_PROVIDERS = Symbol(
  'ENGINE_MEDIA_DISCOVERY_PROVIDERS',
);

export interface MediaDiscoveryReport {
  provider: string;
  phrase: string;
  status: 'ok' | 'failed';
  /** Results the provider returned, before size filtering and de-duplication. */
  returned: number;
  code?: MediaDiscoveryErrorCode;
  detail?: string;
}

export interface MediaDiscoveryResult {
  candidates: DiscoveredMedia[];
  /** One entry per provider call actually made, in order. */
  reports: MediaDiscoveryReport[];
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#039;': "'",
  '&nbsp;': ' ',
};

/**
 * Provider metadata arrives as HTML fragments (a linked author name, a credit
 * line with markup). Stored provenance is plain text.
 */
export function plainText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|nbsp|#0?39);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();
  return text || null;
}

/**
 * The provenance line kept beside an ingested asset. Names what the page
 * claimed and where — enough for a person to check it, not a rights decision.
 */
export function licenceNoteOf(media: DiscoveredMedia): string {
  const parts = [
    media.licence.name ?? NOT_STATED,
    media.author ? `by ${media.author}` : null,
    `via ${media.provider}`,
    media.pageUrl,
  ].filter((part): part is string => Boolean(part));
  return parts.join(' — ');
}

const NOT_STATED = 'licence not stated';
/** Terms that do not allow use in a game that is sold. */
const CLOSED_LICENCE =
  /\b(?:NC|ND|non-?commercial|no-?derivatives|fair use|non-?free|all rights reserved)\b/i;
const NEEDS_NO_CREDIT = /public domain|\bPDM?\b|\bCC[ -]?0\b|no restrictions/i;

/**
 * Whether a file states a licence we can use and, where the licence asks for
 * credit, who to credit. Only what the page claims; `media-rights` clears it.
 */
export function statesUsableLicence(
  media: Pick<DiscoveredMedia, 'licence' | 'author'>,
): boolean {
  const name = media.licence.name?.trim();
  if (!name || CLOSED_LICENCE.test(name)) return false;
  return (
    Boolean(media.author?.trim()) ||
    media.licence.attributionRequired === false ||
    NEEDS_NO_CREDIT.test(name)
  );
}

/** The same question of a stored note (`licenceNoteOf`). */
export function noteStatesUsableLicence(note: string | undefined): boolean {
  const text = note?.trim();
  if (!text || text.startsWith(NOT_STATED)) return false;
  const [name] = text.split(' — ');
  return (
    !CLOSED_LICENCE.test(name) &&
    (NEEDS_NO_CREDIT.test(name) || / — by \S/.test(text))
  );
}

/** Normalised, de-duplicated search phrases: lead phrases, subject, rest. */
export function discoveryPhrases(query: MediaDiscoveryQuery): string[] {
  const seen = new Set<string>();
  const phrases: string[] = [];
  for (const raw of [
    ...(query.leadPhrases ?? []),
    query.subject,
    ...(query.alternatives ?? []),
  ]) {
    if (typeof raw !== 'string') continue;
    const phrase = raw.replace(/\s+/g, ' ').trim();
    const key = phrase.toLowerCase();
    if (!phrase || seen.has(key)) continue;
    seen.add(key);
    phrases.push(phrase);
  }
  return phrases;
}

export function discoveryLimit(limit: number | undefined): number {
  if (limit === undefined) return MEDIA_DISCOVERY_DEFAULT_LIMIT;
  if (!Number.isInteger(limit) || limit < 1) {
    throw new MediaDiscoveryError(
      'DISCOVERY_INVALID_QUERY',
      'limit must be a positive integer',
    );
  }
  return Math.min(limit, MEDIA_DISCOVERY_MAX_LIMIT);
}

/** Words that describe what a subject is, not which one it is. */
const SUBJECT_NOISE = new Set([
  'fc',
  'afc',
  'cf',
  'sc',
  'the',
  'of',
  'club',
  'football',
  'نادي',
  'ملعب',
  'استاد',
]);

/**
 * One-character words that tell two subjects apart: a digit («قراند 3» is not
 * «قراند 4») and a Roman numeral or sequel letter ("GTA V" is not "GTA", and
 * "Grand Theft Auto V" is not "Grand Theft Auto IV"). Every other single
 * character is still dropped — a stray letter, an Arabic «و» written apart.
 */
const DISTINGUISHING_CHARACTER = /^(?:\d|[ivx])$/;

/** Arabic-Indic and Persian digits, read as the ASCII digits they are. */
const asciiDigits = (text: string): string =>
  text.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
    String((digit.charCodeAt(0) & 0xf) % 10),
  );

/** Comparable words of a name: no accents, no punctuation, no bracketed gloss. */
export function subjectTokens(text: string): string[] {
  return (
    asciiDigits(text)
      .replace(/\([^)]*\)/g, ' ')
      .normalize('NFD')
      .replace(/\p{M}+/gu, '')
      .toLowerCase()
      // "F.C." → "fc": dotted letters run together are one word.
      .replace(/\b([a-z])\.(?=[a-z]\b)/g, '$1')
      // "J. Smith", "I. Rakitić": a lone letter with a full stop before
      // another word is an initial, never a numeral, so it stays dropped
      // even when the letter is i, v or x.
      .replace(/\b[a-z]\.(?=\s*\p{L})/gu, ' ')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(
        (token) =>
          (token.length > 1 || DISTINGUISHING_CHARACTER.test(token)) &&
          !SUBJECT_NOISE.has(token),
      )
  );
}

/**
 * Whether a found file is named after the subject, in any of its spellings.
 *
 * Full-text search also matches descriptions and categories, so a painting of
 * foxes kept in a Leicester museum is a perfectly good hit for "Leicester
 * City F.C.". A file's own name is the one field its uploader wrote to say
 * what the picture shows, so it is the only evidence trusted enough to attach
 * a picture without a person looking first.
 */
export function titleNamesSubject(
  title: string,
  subjects: ReadonlyArray<string | undefined>,
): boolean {
  const inTitle = new Set(subjectTokens(title));
  return subjects.some((subject) => {
    const wanted = subject ? subjectTokens(subject) : [];
    return wanted.length > 0 && wanted.every((token) => inTitle.has(token));
  });
}

/** Words that tell a person how the picture is framed, not what is in it. */
const FRAMING_WORDS =
  /\b(?:(?:with\s+)?(?:the\s+)?(?:whole|full|entire)\s+body(?:\s+(?:in|inside|within)\s+(?:the\s+)?frame)?|(?:fills?|filling)\s+the\s+frame|(?:in|inside|within)\s+(?:the\s+)?frame)\b/gi;
/** Where a subject's name and pose end and its setting begins. */
const SETTING =
  /\s(?:in|on|at|with|against|among|inside|under|over|near|behind|through|across)\s/i;

/**
 * Shorter phrasings of a descriptive subject, for catalogues that match every
 * word.
 *
 * Animals/wild round 2 authored subjects like "Grey wolf howling in snow,
 * whole body in frame". Wikidata matches an entry's name exactly and Commons
 * full-text search needs every word: on such a phrase the only Commons hits
 * are scanned books whose OCR text happens to hold all the words (PDF and
 * DjVu, which are not pictures), so both answered nothing and four of five
 * pictures came from a web search — Pinterest. "Grey wolf howling" finds
 * Commons' own howling wolves.
 *
 * The authored phrase is still asked first; these come after it. Returns
 * nothing for a plain name, so a subject that was already a name searches
 * exactly as before.
 */
export function plainSubjectPhrases(subject: string): string[] {
  const phrase = subject.replace(/\s+/g, ' ').trim();
  const head = phrase.split(/[,;:]|\s[-–—]\s/)[0] ?? '';
  const named = head.replace(FRAMING_WORDS, ' ').replace(/\s+/g, ' ').trim();
  const cut = SETTING.exec(` ${named} `);
  const short = cut ? ` ${named} `.slice(0, cut.index).trim() : '';
  const seen = new Set([phrase.toLowerCase()]);
  const phrases: string[] = [];
  for (const candidate of [named, short]) {
    const key = candidate.toLowerCase();
    if (!candidate || seen.has(key) || subjectTokens(candidate).length === 0)
      continue;
    seen.add(key);
    phrases.push(candidate);
  }
  return phrases;
}

/**
 * Phrasings that favour a mark drawn without its owner's name on it.
 *
 * Most club crests carry the club's name, the leak screen refuses every one
 * that shows it, and the slot dies unresolved. These do not guarantee a clean
 * picture — nothing short of looking at it does, which is what the screen is
 * for — they only change which pictures are offered first. The screen stays
 * the gate; this is the odds.
 *
 * Deliberately few. Providers stop once the limit is filled, so a long list
 * would only push the plain subject out of reach when none of them match.
 */
export function markPhrasesWithoutText(subject: string): string[] {
  const name = subject.replace(/\s+/g, ' ').trim();
  if (!name) return [];
  return [`${name} crest icon`, `${name} emblem symbol only`];
}
