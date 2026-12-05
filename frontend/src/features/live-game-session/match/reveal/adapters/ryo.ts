import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { latestOf, parseJsonField } from "./json";

const RYO_MODE_KEY = "read-your-opponent";

/** One item's record in `resultsJson`: the outcome, plus its score event. */
interface RyoItemResult {
  itemIndex: number;
  selectedAnswer: string | null;
  /** The authored label of the right answer, already resolved by the server. */
  correctAnswer: string;
  correct: boolean;
  answeringTeamId: string;
  scoreEventJson?: string;
}

interface RyoScoreEvent {
  teamId: string;
  delta: number;
  createdAt: string;
}

/**
 * اقرأ خصمك: the answering team's answer, judged.
 *
 * The outcome record carries no instant of its own, so the score event minted
 * at the same server moment provides it. Only that one event is kept on the
 * record, and it is the deciding team's, so points appear only when that event
 * belongs to the team the card names; the read itself stays on the panel.
 */
export const ryoRevealAdapter: RevealAdapter = (state) => {
  const latest = latestOf<RyoItemResult>(state.resultsJson);
  const event = parseJsonField<RyoScoreEvent>(latest?.scoreEventJson);
  if (
    !latest ||
    !event ||
    typeof event.createdAt !== "string" ||
    typeof latest.correctAnswer !== "string"
  ) {
    return undefined;
  }
  const answered =
    typeof latest.selectedAnswer === "string" &&
    latest.selectedAnswer.trim() !== "";
  return {
    key: revealKey(RYO_MODE_KEY, latest.itemIndex, event.createdAt),
    resolvedAt: event.createdAt,
    verdict:
      latest.correct === true ? "correct" : answered ? "wrong" : "nobody",
    correctAnswer: latest.correctAnswer,
    teamId: latest.answeringTeamId,
    submittedAnswer: answered ? latest.selectedAnswer : null,
    ...(event.teamId === latest.answeringTeamId && event.delta > 0
      ? { points: event.delta }
      : {}),
  };
};
