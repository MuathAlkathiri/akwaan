/**
 * Did the deciding team read its opponent correctly?
 *
 * The reading team's point turns on this one question, and both the payoff and
 * anything shown to a player must answer it the same way — so it is defined
 * once, here, and never re-derived. A screen that works it out for itself
 * starts lying the day the rule moves.
 *
 * `STEAL` is "إيه" (the answer will be right), `TRUST` is "لا" (it will not),
 * so a read matches when what it expected is what happened.
 */
export function ryoReadMatchedOutcome(
  decision: 'STEAL' | 'TRUST',
  correct: boolean,
): boolean {
  return (decision === 'STEAL') === correct;
}
