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
