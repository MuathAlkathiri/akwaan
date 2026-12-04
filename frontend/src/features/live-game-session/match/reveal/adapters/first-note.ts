import {
  FIRST_NOTE_MODE_KEY,
  readFirstNoteView,
} from "../../first-note.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";

type ReaderState = Parameters<typeof readFirstNoteView>[0];

/**
 * من أول نغمة: the song, and who named it.
 *
 * A steal is the moment of the mechanic, so it is said in `detail` rather than
 * left for the room to infer from whose name is on the card.
 */
export const firstNoteRevealAdapter: RevealAdapter = (state) => {
  const view = readFirstNoteView(state as ReaderState);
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
    key: revealKey(FIRST_NOTE_MODE_KEY, view.songIndex, reveal.resolvedAt),
    resolvedAt: reveal.resolvedAt,
    verdict: winner ? "correct" : "nobody",
    correctAnswer: reveal.title,
    teamId: winner,
    ...(typeof points === "number" ? { points } : {}),
    ...(winner && reveal.stolen === true ? { detail: "سُرقت!" } : {}),
  };
};
