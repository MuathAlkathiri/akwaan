import {
  ODD_PIECE_MODE_KEY,
  readOddPieceHotspotView,
} from "../../odd-piece.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { latestOf } from "./json";

type ReaderState = Parameters<typeof readOddPieceHotspotView>[0];

/** One puzzle's record in `resultsJson`. */
interface OddPieceItemResult {
  puzzleIndex: number;
  winnerTeamId: string | null;
  /**
   * The instant the puzzle resolved. The plugin does not write it yet, and the
   * beat cannot be timed without it, so until it does this adapter reads
   * nothing rather than invent a time.
   */
  resolvedAt?: string;
}

/**
 * القطعة الدخيلة: the intruder part, and who found it.
 *
 * The answer is the part's label; the original image stays where the panel
 * already shows it, so the card carries no picture.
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
  return {
    key: revealKey(ODD_PIECE_MODE_KEY, latest.puzzleIndex, latest.resolvedAt),
    resolvedAt: latest.resolvedAt,
    verdict: winner ? "correct" : "nobody",
    correctAnswer: reveal.intruderPartLabel,
    teamId: winner,
  };
};
