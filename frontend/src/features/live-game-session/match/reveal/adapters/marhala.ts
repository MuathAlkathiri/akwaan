import { MARHALA_MODE_KEY, readMarhalaView } from "../../marhala.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";

/**
 * المرحلة: the turn that just resolved.
 *
 * The race pays in tiles, not points, so the movement goes in `detail` and the
 * card shows no points at all. A wrong or timed-out turn moves nothing, so it
 * says nothing about movement.
 */
export const marhalaRevealAdapter: RevealAdapter = (state) => {
  const turn = readMarhalaView(state).lastTurn;
  if (!turn || typeof turn.resolvedAt !== "string") return undefined;
  return {
    key: revealKey(MARHALA_MODE_KEY, turn.turnNumber, turn.resolvedAt),
    resolvedAt: turn.resolvedAt,
    verdict: turn.correct
      ? "correct"
      : turn.resolvedBy === "timeout"
        ? "nobody"
        : "wrong",
    correctAnswer: turn.correctAnswer ?? "",
    teamId: turn.teamId,
    submittedAnswer: turn.submittedAnswer ?? null,
    ...(turn.correct && typeof turn.movement === "number"
      ? { detail: `تقدّم ${turn.movement} خانات` }
      : {}),
  };
};
