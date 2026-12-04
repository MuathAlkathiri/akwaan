import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { parseJsonField } from "./json";

const RAKKIBHA_MODE_KEY = "rakkibha";

/** A team's latest lock, as both rakkibha projections publish it. */
interface RakkibhaLastTeamResult {
  teamId: string;
  correct: boolean;
  resolvedAt: string;
}

/**
 * ركّبها: a per-team flash over a race that never pauses.
 *
 * The two teams meet the puzzles in different orders, so no answer is ever
 * shown: the other team may still face that puzzle. The verdict reaches the
 * locking team's own phones and the room's stage, which names the team through
 * `teamId`. The other team's phones see nothing, so a rival's lock never
 * interrupts their own puzzle. A phone knows its own team; the stage has none.
 * A team's locks on one puzzle differ by their instant.
 */
export const rakkibhaRevealAdapter: RevealAdapter = (state, ctx) => {
  const last = parseJsonField<RakkibhaLastTeamResult>(state.lastTeamResultJson);
  if (
    !last ||
    typeof last.teamId !== "string" ||
    typeof last.correct !== "boolean" ||
    typeof last.resolvedAt !== "string"
  ) {
    return undefined;
  }
  if (ctx.ownTeamId !== undefined && ctx.ownTeamId !== last.teamId) {
    return undefined;
  }
  return {
    key: revealKey(RAKKIBHA_MODE_KEY, last.teamId, last.resolvedAt),
    resolvedAt: last.resolvedAt,
    verdict: last.correct ? "correct" : "wrong",
    correctAnswer: "",
    teamId: last.teamId,
  };
};
