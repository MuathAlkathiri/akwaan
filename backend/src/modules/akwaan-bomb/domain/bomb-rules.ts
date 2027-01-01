export type BombResult = 'right' | 'wrong' | 'late';

export const BOMB_SECONDS = 7;
/** «تخطي»: this many other questions for every bomb in hand. */
export const BOMB_SKIPS = 2;
/** What a slow network may add before an answer is late. */
export const BOMB_GRACE_MS = 5_000;
/** Caught, and its seconds never started: a slow picture has this long. */
export const BOMB_START_MS = 30_000;
/** Shown and not caught: then it waits for anybody again. */
export const BOMB_SHOWN_MS = 60_000;
/** Survived and chose nothing: then it goes to strangers. */
export const BOMB_CHOOSE_MS = 5 * 60_000;
export const BOMB_LINK_MS = 24 * 60 * 60_000;
/** How many of the questions a phone saw are remembered. */
export const BOMB_SEEN_MAX = 1_000;

/** Who throws a bomb when nobody else has. */
export const MAQMAQ = 'مقمق';

/** What is counted, with nobody's name on it. */
export const BOMB_COUNTS = [
  'open',
  'link-open',
  'catch',
  'right',
  'wrong',
  'late',
  'skip',
  'throw-stranger',
  'throw-friend',
  'mini-press',
  'share',
] as const;
export type BombCount = (typeof BOMB_COUNTS)[number];

/** What only the page can see. The server counts the rest itself. */
export const BOMB_PAGE_COUNTS = [
  'open',
  'link-open',
  'mini-press',
  'share',
] as const;

/** A phone's first turns of a day are its region's: no phone decides a place. */
export const BOMB_TABLE_TURNS = 3;

/** From the start of its seconds to when an answer is late. */
export const BOMB_ANSWER_MS = BOMB_SECONDS * 1000 + BOMB_GRACE_MS;

/** The whole seconds left for a question given back after a reload. */
export function secondsLeft(deadline: Date, now: Date): number {
  const left = (deadline.getTime() - BOMB_GRACE_MS - now.getTime()) / 1000;
  return Math.min(BOMB_SECONDS, Math.max(0, Math.ceil(left)));
}
