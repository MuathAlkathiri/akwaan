import type {
  MediaDiscoveryCandidate,
  OddPieceMediaIntent,
} from './media-acquisition.ports';

/**
 * Words the generator adds to a search that describe the photo rather than
 * the car. Commons search matches every word, so each one can only remove
 * results: on staging (2026-12-06) "Jeep Grand Cherokee WK2 side profile
 * photograph" found nothing while "Jeep Grand Cherokee WK2" found 493.
 */
const PHOTO_WORDS =
  /(?:^|\s)(?:photograph|photo|image|picture|view|profile|close-up|closeup|shot|three-quarter)(?=\s|$)/gi;

/**
 * Angle words tried in order with the car's identity (without year). Every
 * fallback keeps an angle word: a cockpit part cannot be edited into a side
 * photo, so a wrong-angle hit is worse than none.
 */
const VIEW_SYNONYMS: Record<
  OddPieceMediaIntent['viewType'],
  readonly string[]
> = {
  'exterior-front': ['front'],
  'exterior-rear': ['rear', 'back'],
  'exterior-side': ['side'],
  'interior-cockpit': ['interior', 'dashboard', 'cockpit'],
};

const YEAR = /^(?:19|20)\d\d$/;

const CATEGORY_PREFIX_RE = /^category:/i;
const MAX_BENIGN_CATEGORY_EXTRA_TOKENS = 2;

const DISALLOWED_CATEGORY_EXTRA_TOKENS = new Set([
  'competition',
  'racing',
  'race',
  'motorsport',
  'motorsports',
  'rally',
  'drift',
  'convertible',
  'convertibles',
  'roadster',
  'roadsters',
  'spider',
  'spyder',
  'cabriolet',
  'cabriolets',
  'interior',
  'interiors',
  'exterior',
  'exteriors',
  'engine',
  'engines',
  'wheel',
  'wheels',
  'logo',
  'logos',
  'emblem',
  'emblems',
  'badge',
  'badges',
  'police',
  'taxi',
  'taxis',
  'concept',
  'concepts',
  'prototype',
  'prototypes',
  'scale',
  'toy',
  'toys',
  'diecast',
  'damaged',
  'crash',
  'crashed',
  'wrecked',
  'modified',
  'tuned',
  'custom',
  'customized',
  'replica',
  'replicas',
  'art',
  'drawing',
  'drawings',
  'by',
  'in',
  'at',
  'on',
  'of',
  'from',
  'with',
  'for',
]);

const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();

/**
 * Extracts make + model words from a hyphenated vehicle identity slug,
 * dropping 4-digit year tokens (e.g. `chevrolet-corvette-c7-2014` ->
 * `['chevrolet', 'corvette', 'c7']`).
 */
export function extractVehicleIdentityWords(
  targetVehicleIdentity: string,
): string[] {
  return (targetVehicleIdentity ?? '')
    .split('-')
    .map((word) => word.trim())
    .filter((word) => word && !YEAR.test(word));
}

/**
 * Builds `deepcat:"<Category>" <view>` file-search queries using the canonical
 * view synonyms for `viewType`. Strips any leading `Category:` prefix.
 */
export function oddPieceDeepcatQueries(
  categoryName: string,
  viewType: OddPieceMediaIntent['viewType'],
): string[] {
  const cleanCategory = squash(
    (categoryName ?? '').replace(CATEGORY_PREFIX_RE, '').replace(/"/g, ''),
  );
  if (!cleanCategory) return [];
  const synonyms = VIEW_SYNONYMS[viewType] ?? [];
  return synonyms.map((view) => `deepcat:"${cleanCategory}" ${view}`);
}

/**
 * Picks the cleanest Commons category name (without `Category:` prefix) from a
 * namespace-14 search result list for `targetVehicleIdentity`:
 * - Requires at least make + one model word in the identity.
 * - Requires the category title to contain the make and every model word.
 * - Rejects sub-categories with extra qualifier words such as "in competition",
 *   "convertibles", "racing", "by", "at the", etc.
 * - Prefers the fewest extra words (exact make + model title first).
 * - Returns `null` if nothing fits.
 */
export function selectBestVehicleCategory(
  titles: readonly string[],
  targetVehicleIdentity: string,
): string | null {
  const identityWords = extractVehicleIdentityWords(targetVehicleIdentity).map(
    (word) => word.toLowerCase(),
  );
  if (identityWords.length < 2) return null;

  let best: { name: string; extraCount: number } | null = null;

  for (const rawTitle of titles) {
    const name = squash((rawTitle ?? '').replace(CATEGORY_PREFIX_RE, ''));
    if (!name) continue;

    const tokens = name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    if (tokens.length < identityWords.length) continue;

    const consumed = new Set<number>();
    let allMatched = true;

    for (const word of identityWords) {
      let matchedIdx = -1;
      for (let i = 0; i < tokens.length; i += 1) {
        if (!consumed.has(i) && tokens[i] === word) {
          matchedIdx = i;
          break;
        }
      }
      if (matchedIdx >= 0) {
        consumed.add(matchedIdx);
        continue;
      }

      // Support hyphen/space splits such as `f150` matching `F-150` (`f` + `150`).
      let pairIdx = -1;
      for (let i = 0; i + 1 < tokens.length; i += 1) {
        if (
          !consumed.has(i) &&
          !consumed.has(i + 1) &&
          `${tokens[i]}${tokens[i + 1]}` === word
        ) {
          pairIdx = i;
          break;
        }
      }
      if (pairIdx >= 0) {
        consumed.add(pairIdx);
        consumed.add(pairIdx + 1);
        continue;
      }

      allMatched = false;
      break;
    }

    if (!allMatched) continue;

    const extraTokens = tokens.filter((_, idx) => !consumed.has(idx));
    if (extraTokens.length > MAX_BENIGN_CATEGORY_EXTRA_TOKENS) continue;
    if (
      extraTokens.some((token) => DISALLOWED_CATEGORY_EXTRA_TOKENS.has(token))
    ) {
      continue;
    }

    if (
      !best ||
      extraTokens.length < best.extraCount ||
      (extraTokens.length === best.extraCount &&
        (name.length < best.name.length ||
          (name.length === best.name.length &&
            name.localeCompare(best.name) < 0)))
    ) {
      best = { name, extraCount: extraTokens.length };
    }
  }

  return best?.name ?? null;
}

const INTERIOR_TITLE_WORDS = new Set([
  'interior',
  'dashboard',
  'cockpit',
  'cabin',
  'steering',
  'console',
  'infotainment',
  'instrument',
  'speedometer',
]);

const REQUIRED_VIEW_TITLE_WORDS: Record<
  OddPieceMediaIntent['viewType'],
  ReadonlySet<string>
> = {
  'exterior-front': new Set(['front', 'grille', 'headlight', 'headlights']),
  'exterior-rear': new Set([
    'rear',
    'back',
    'taillight',
    'taillights',
    'tailgate',
  ]),
  'exterior-side': new Set(['side', 'profile']),
  'interior-cockpit': INTERIOR_TITLE_WORDS,
};

const CONFLICTING_VIEW_TITLE_WORDS: Record<
  OddPieceMediaIntent['viewType'],
  ReadonlySet<string>
> = {
  'exterior-front': new Set([
    ...INTERIOR_TITLE_WORDS,
    'rear',
    'back',
    'taillight',
    'taillights',
    'tailgate',
    'trunk',
  ]),
  'exterior-rear': new Set([
    ...INTERIOR_TITLE_WORDS,
    'front',
    'grille',
    'headlight',
    'headlights',
  ]),
  // Commons names three-quarter shots "front left side" / "rear right side",
  // and those show the side, front and rear well: only the cabin conflicts.
  'exterior-side': new Set([...INTERIOR_TITLE_WORDS]),
  'interior-cockpit': new Set([
    'exterior',
    'front',
    'rear',
    'back',
    'side',
    'profile',
    'fender',
    'bumper',
    'hood',
    'grille',
    'headlight',
    'headlights',
    'taillight',
    'taillights',
    'tailgate',
    'trunk',
  ]),
};

const FILE_PREFIX_RE = /^file:/i;
const FILE_EXTENSION_RE = /\.(?:jpe?g|png|webp|gif|tiff?|svg)$/i;

const titleTokens = (title: string): string[] =>
  title
    .trim()
    .replace(FILE_PREFIX_RE, '')
    .replace(FILE_EXTENSION_RE, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const hasAnyToken = (
  tokens: readonly string[],
  words: ReadonlySet<string>,
): boolean => tokens.some((token) => words.has(token));

/**
 * The searches to try for the target car's photo, most specific first, with
 * duplicates dropped:
 *
 * 1. the generator's query as written;
 * 2. the same query without the photo words;
 * 3. the car's identity without its year, plus each view synonym for `viewType`
 *    (`ford-mustang-s550-2015`, interior → "ford mustang s550 interior",
 *    "ford mustang s550 dashboard", "ford mustang s550 cockpit").
 */
export function oddPieceDiscoveryQueries(
  intent: Pick<
    OddPieceMediaIntent,
    'targetSearchQuery' | 'targetVehicleIdentity' | 'viewType'
  >,
): string[] {
  const queries: string[] = [];
  const add = (query: string): void => {
    const clean = squash(query);
    if (
      clean &&
      !queries.some((q) => q.toLowerCase() === clean.toLowerCase())
    ) {
      queries.push(clean);
    }
  };

  add(intent.targetSearchQuery ?? '');
  add((intent.targetSearchQuery ?? '').replace(PHOTO_WORDS, ' '));

  const synonyms = VIEW_SYNONYMS[intent.viewType] ?? [];
  const identityWords = extractVehicleIdentityWords(
    intent.targetVehicleIdentity ?? '',
  );
  if (identityWords.length > 0) {
    for (const view of synonyms) {
      add([...identityWords, view].join(' '));
    }
  }
  return queries;
}

/**
 * Pre-filters and ranks discovered Commons candidates by file title before any
 * image download or paid vision call:
 *
 * - Drops candidates whose title clearly names a different view (e.g. "front"
 *   or "interior" when `exterior-rear` is required; exterior words when
 *   `interior-cockpit` is required; any interior word when an exterior view is
 *   required).
 * - Places candidates whose title names the required view ahead of neutral
 *   titles, preserving relative discovery order within each tier.
 */
export function prioritizeOddPieceDiscoveryCandidates<
  T extends Pick<MediaDiscoveryCandidate, 'title'>,
>(candidates: readonly T[], viewType: OddPieceMediaIntent['viewType']): T[] {
  const requiredWords = REQUIRED_VIEW_TITLE_WORDS[viewType];
  const conflictingWords = CONFLICTING_VIEW_TITLE_WORDS[viewType];
  if (!requiredWords || !conflictingWords) {
    return [...candidates];
  }

  const matched: T[] = [];
  const neutral: T[] = [];

  for (const candidate of candidates) {
    const tokens = titleTokens(candidate.title ?? '');
    const hasInterior = hasAnyToken(tokens, INTERIOR_TITLE_WORDS);
    const hasRequired = hasAnyToken(tokens, requiredWords);
    const hasConflicting = hasAnyToken(tokens, conflictingWords);

    if (viewType !== 'interior-cockpit' && hasInterior) {
      continue;
    }
    if (!hasRequired && hasConflicting) {
      continue;
    }

    if (hasRequired) {
      matched.push(candidate);
    } else {
      neutral.push(candidate);
    }
  }

  return [...matched, ...neutral];
}
