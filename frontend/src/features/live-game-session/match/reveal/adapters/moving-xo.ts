import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { parseJsonField } from "./json";

const MOVING_XO_MODE_KEY = "moving-xo";

/** What the server publishes once an answer resolves. */
interface MovingXoLastAnswer {
  teamId: string;
  submittedAnswer: string;
  correct: boolean;
  correctAnswer: string;
  resolvedAt: string;
}

/**
 * Moving XO: the last answer a team gave, right or wrong.
 *
 * A turn is one question, so the resolved instant is what makes each moment
 * unique. There is no timeout verdict here: an expired question writes no
 * answer, so the card appears only when a team actually answered.
 */
export const movingXoRevealAdapter: RevealAdapter = (state) => {
  const last = parseJsonField<MovingXoLastAnswer>(state.lastAnswerRevealJson);
  if (
    !last ||
    typeof last.resolvedAt !== "string" ||
    typeof last.correctAnswer !== "string" ||
    typeof last.correct !== "boolean"
  ) {
    return undefined;
  }
  return {
    key: revealKey(MOVING_XO_MODE_KEY, last.teamId, last.resolvedAt),
    resolvedAt: last.resolvedAt,
    verdict: last.correct ? "correct" : "wrong",
    correctAnswer: last.correctAnswer,
    teamId: last.teamId,
    ...(typeof last.submittedAnswer === "string"
      ? { submittedAnswer: last.submittedAnswer }
      : {}),
  };
};
