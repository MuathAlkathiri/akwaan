import { LiveSessionDomainError } from './live-session.errors';

/**
 * The one-time count before a challenge's first question, shared by every
 * challenge that opens with it («اقرأ خصمك» today; others to follow).
 *
 * At activation the first item opens with `visibleFrom = now +
 * CHALLENGE_COUNT_LEAD_MS + CHALLENGE_COUNT_MS`:
 *  - the lead is a quiet beat (the gold disc, empty) that absorbs the time to
 *    save, broadcast and draw the state, so no screen reaches the count late
 *    and loses its «3»;
 *  - then «3، 2، 1» at 650 ms each and «يلا!» at 700 ms.
 * The answer window starts at `visibleFrom`. The frontend keeps the same two
 * numbers under the same names (`stage/challenge-count.tsx`).
 */
export const CHALLENGE_COUNT_MS = 2650;
export const CHALLENGE_COUNT_LEAD_MS = 1200;

/**
 * When the question behind a count opens: activation + the quiet lead + the
 * count itself. One function, so every counting challenge agrees.
 */
export function challengeCountVisibleFrom(activatedAt: Date): Date {
  return new Date(
    activatedAt.getTime() + CHALLENGE_COUNT_LEAD_MS + CHALLENGE_COUNT_MS,
  );
}

/**
 * Refuses an answer, an estimate or a skip sent before the question is on
 * screen. During the count the challenge is already live server-side, but no
 * screen has shown the question yet, so a submission in that window could only
 * come from a client that skipped the count.
 *
 * `code` lets اقرأ خصمك keep its own `RYO_ITEM_NOT_STARTED`; every other
 * challenge answers with the shared `CHALLENGE_ITEM_NOT_STARTED`.
 */
export function assertChallengeItemVisible(
  visibleFrom: Date | string | null | undefined,
  now: Date,
  code = 'CHALLENGE_ITEM_NOT_STARTED',
): void {
  if (visibleFrom === null || visibleFrom === undefined || visibleFrom === '')
    return;
  const at =
    visibleFrom instanceof Date
      ? visibleFrom.getTime()
      : Date.parse(visibleFrom);
  if (Number.isFinite(at) && now.getTime() < at) {
    throw new LiveSessionDomainError(code, 'The question has not started yet');
  }
}
