/** The side of an «اقرأ خصمك» question its one point belongs to. */
export type RyoPointSide = 'reader' | 'answerer';

/**
 * Whose point is this question?
 *
 * "If you read your rival right, the point is yours; if you did not, it is
 * theirs" (owner, 2026-12-27). A wrong answer that fooled the reader therefore
 * pays the team that gave it, and a right answer that was read pays the reader
 * alone. When time ran out with one side missing, the side that acted has the
 * point; when neither acted, nobody does.
 *
 * Both the payoff and anything shown to a player must answer it the same way,
 * so it is defined once, here, and never re-derived. A screen that works it out
 * for itself starts lying the day the rule moves.
 *
 * `STEAL` is "إيه" (the answer will be right), `TRUST` is "لا" (it will not).
 */
export function ryoPointSide(input: {
  /** `null` when nobody read before the window closed. */
  decision: 'STEAL' | 'TRUST' | null;
  /** Whether an answer counted, sent or only picked. */
  answerSubmitted: boolean;
  correct: boolean;
}): RyoPointSide | null {
  if (!input.answerSubmitted) return input.decision ? 'reader' : null;
  if (!input.decision) return 'answerer';
  return (input.decision === 'STEAL') === input.correct ? 'reader' : 'answerer';
}
