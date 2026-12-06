import {
  ODD_PIECE_MODE_KEY,
  readOddPieceHotspotView,
} from "../../odd-piece.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { latestOf, soleTeam } from "./json";

type ReaderState = Parameters<typeof readOddPieceHotspotView>[0];

/** One puzzle's record in `resultsJson`. */
interface OddPieceItemResult {
  puzzleIndex: number;
  winnerTeamId: string | null;
  attempts?: Array<{
    teamId: string;
    outcome?: "correct" | "wrong" | "timeout";
  }>;
  /**
   * The instant the puzzle resolved. A record written before the server kept
   * it has none, and the beat cannot be timed without it, so such a record
   * reads nothing rather than an invented time.
   */
  resolvedAt?: string;
}

/**
 * القطعة الدخيلة: the intruder part, and who found it.
 *
 * The answer is the part's label; the original image stays where the panel
 * already shows it, so the card carries no picture. With no winner, a team that
 * placed a point and missed makes it `wrong`; a timeout is not an answer.
 */
export const oddPieceRevealAdapter: RevealAdapter = (state) => {
  const reveal = readOddPieceHotspotView(state as ReaderState).reveal;
  const latest = latestOf<OddPieceItemResult>(state.resultsJson);
  if (
    !reveal ||
    !latest ||
    typeof latest.resolvedAt !== "string" ||
    typeof reveal.intruderPartLabel !== "string"
  ) {
    return undefined;
  }
  const winner =
    typeof latest.winnerTeamId === "string" ? latest.winnerTeamId : null;
  const missed = (Array.isArray(latest.attempts) ? latest.attempts : [])
    .filter((attempt) => attempt.outcome === "wrong")
    .map((attempt) => attempt.teamId);
  return {
    key: revealKey(ODD_PIECE_MODE_KEY, latest.puzzleIndex, latest.resolvedAt),
    resolvedAt: latest.resolvedAt,
    verdict: winner ? "correct" : missed.length > 0 ? "wrong" : "nobody",
    correctAnswer: reveal.intruderPartLabel,
    teamId: winner ?? soleTeam(missed),
  };
};
