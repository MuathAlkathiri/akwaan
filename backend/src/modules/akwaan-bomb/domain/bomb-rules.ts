export type BombResult = 'right' | 'wrong' | 'late';

export const BOMB_SECONDS = 7;
/** What a slow network may add before an answer is late. */
export const BOMB_GRACE_MS = 5_000;
/** The page waits this long for the picture before the seconds start. */
export const BOMB_PICTURE_MS = 6_000;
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
  'catch',
  'right',
  'wrong',
  'late',
  'throw-stranger',
  'throw-friend',
  'friend-open',
  'mini',
] as const;
export type BombCount = (typeof BOMB_COUNTS)[number];

export const turnMs = (picture: boolean) =>
  BOMB_SECONDS * 1000 + BOMB_GRACE_MS + (picture ? BOMB_PICTURE_MS : 0);

/** The whole seconds left for a question given back after a reload. */
export function secondsLeft(deadline: Date, now: Date): number {
  const left = (deadline.getTime() - BOMB_GRACE_MS - now.getTime()) / 1000;
  return Math.min(BOMB_SECONDS, Math.max(1, Math.ceil(left)));
}
