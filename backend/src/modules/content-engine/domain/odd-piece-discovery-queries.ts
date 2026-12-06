import type { OddPieceMediaIntent } from './media-acquisition.ports';

/**
 * Words the generator adds to a search that describe the photo rather than
 * the car. Commons search matches every word, so each one can only remove
 * results: on staging (2026-12-06) "Jeep Grand Cherokee WK2 side profile
 * photograph" found nothing while "Jeep Grand Cherokee WK2" found 493.
 */
const PHOTO_WORDS =
  /(?:^|\s)(?:photograph|photo|image|picture|view|profile|close-up|closeup|shot|three-quarter)(?=\s|$)/gi;

/**
 * The angle a question needs. It is kept in every fallback: a cockpit part
 * cannot be edited into a side photo, so a wrong-angle hit is worse than none.
 */
const VIEW_WORD: Record<OddPieceMediaIntent['viewType'], string> = {
  'exterior-front': 'front',
  'exterior-rear': 'rear',
  'exterior-side': 'side',
  'interior-cockpit': 'interior',
};

const YEAR = /^(?:19|20)\d\d$/;

const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();

/**
 * The searches to try for the target car's photo, most specific first, with
 * duplicates dropped:
 *
 * 1. the generator's query as written;
 * 2. the same query without the photo words;
 * 3. the car's identity without its year, plus the angle
 *    (`ford-mustang-s550-2015`, interior → "ford mustang s550 interior").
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

  const view = VIEW_WORD[intent.viewType];
  const identityWords = (intent.targetVehicleIdentity ?? '')
    .split('-')
    .map((word) => word.trim())
    .filter((word) => word && !YEAR.test(word));
  if (view && identityWords.length > 0) {
    add([...identityWords, view].join(' '));
  }
  return queries;
}
