import { LAQATHA_MODE_KEY, readLaqathaView } from "../../laqatha.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";

type ReaderState = Parameters<typeof readLaqathaView>[0];

/**
 * لقطها: the answer, who caught it, and how early.
 *
 * The clue it was solved at is what the score means here — an earlier clue is
 * worth more — so it goes in `detail` beside the points.
 */
export const laqathaRevealAdapter: RevealAdapter = (state) => {
  const view = readLaqathaView(state as ReaderState);
  const reveal = view.reveal;
  if (
    !reveal ||
    typeof reveal.resolvedAt !== "string" ||
    typeof reveal.title !== "string"
  ) {
    return undefined;
  }
  const winner =
    typeof reveal.winnerTeamId === "string" ? reveal.winnerTeamId : null;
  const points = winner ? reveal.points?.[winner] : undefined;
  return {
    key: revealKey(LAQATHA_MODE_KEY, view.questionIndex, reveal.resolvedAt),
    resolvedAt: reveal.resolvedAt,
    verdict: winner ? "correct" : "nobody",
    correctAnswer: reveal.title,
    teamId: winner,
    ...(typeof points === "number" ? { points } : {}),
    ...(winner && typeof reveal.solvedAtClue === "number"
      ? { detail: `من الدليل ${reveal.solvedAtClue}` }
      : {}),
  };
};
