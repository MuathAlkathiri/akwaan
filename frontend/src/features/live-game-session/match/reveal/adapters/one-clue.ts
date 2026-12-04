import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { parseJsonField } from "./json";

const ONE_CLUE_MODE_KEY = "one-clue";

type OneClueStatus = "correct" | "wrong" | "no-answer";

/** The item record the server publishes once it is revealed. */
interface OneClueRevealedResult {
  itemIndex: number;
  correctAnswer: string;
  statuses: Record<string, OneClueStatus>;
  points: Record<string, number>;
  winnerTeamIds: string[];
  resolvedAt: string;
}

const OTHER_TEAM_DETAIL: Record<Exclude<OneClueStatus, "no-answer">, string> = {
  correct: "الفريق الآخر جاوب صح أيضاً",
  wrong: "الفريق الآخر جاوب غلط",
};

/**
 * One Clue: both teams answer the same clue, so the card names one of them.
 *
 * The headline is the first team the server lists as a winner. When the other
 * team answered too, its status goes in `detail`, so a room where both got it
 * does not read as a one-team win, and a room where the other missed sees why
 * it scored nothing.
 */
export const oneClueRevealAdapter: RevealAdapter = (state) => {
  const result = parseJsonField<OneClueRevealedResult>(
    state.revealedResultJson,
  );
  if (
    !result ||
    typeof result.resolvedAt !== "string" ||
    typeof result.correctAnswer !== "string"
  ) {
    return undefined;
  }
  const key = revealKey(ONE_CLUE_MODE_KEY, result.itemIndex, result.resolvedAt);
  const winner = Array.isArray(result.winnerTeamIds)
    ? result.winnerTeamIds[0]
    : undefined;
  if (!winner) {
    return {
      key,
      resolvedAt: result.resolvedAt,
      verdict: "nobody",
      correctAnswer: result.correctAnswer,
      teamId: null,
    };
  }
  const statuses = result.statuses ?? {};
  const other = Object.keys(statuses).find((teamId) => teamId !== winner);
  const otherStatus = other ? statuses[other] : undefined;
  const points = result.points?.[winner];
  return {
    key,
    resolvedAt: result.resolvedAt,
    verdict: "correct",
    correctAnswer: result.correctAnswer,
    teamId: winner,
    ...(typeof points === "number" ? { points } : {}),
    ...(otherStatus === "correct" || otherStatus === "wrong"
      ? { detail: OTHER_TEAM_DETAIL[otherStatus] }
      : {}),
  };
};
