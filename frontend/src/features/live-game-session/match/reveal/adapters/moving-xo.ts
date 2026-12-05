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
 * unique. A question that timed out is published with an empty submitted
 * answer, which reads as `nobody`: time ran out and no team answered.
 */
export const movingXoRevealAdapter: RevealAdapter = (state) => {
  const last = parseJsonField<MovingXoLastAnswer>(state.lastAnswerRevealJson);
  if (
    !last ||
    typeof last.teamId !== "string" ||
    typeof last.resolvedAt !== "string" ||
    typeof last.correctAnswer !== "string" ||
    typeof last.correct !== "boolean"
  ) {
    return undefined;
  }
  return {
    key: revealKey(MOVING_XO_MODE_KEY, last.teamId, last.resolvedAt),
    resolvedAt: last.resolvedAt,
    verdict: last.correct
      ? "correct"
      : last.submittedAnswer === ""
        ? "nobody"
        : "wrong",
    correctAnswer: last.correctAnswer,
    teamId: last.teamId,
    ...(typeof last.submittedAnswer === "string"
      ? { submittedAnswer: last.submittedAnswer }
      : {}),
  };
};
