import {
  EKSHIFNI_MODE_KEY,
  readEkshifniView,
} from "../../ekshifni.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";

type ReaderState = Parameters<typeof readEkshifniView>[0];

/** اكشفني: who was in the picture, and which team named them first. */
export const ekshifniRevealAdapter: RevealAdapter = (state) => {
  const reveal = readEkshifniView(state as ReaderState).reveal;
  if (
    !reveal ||
    typeof reveal.resolvedAt !== "string" ||
    typeof reveal.identity !== "string"
  ) {
    return undefined;
  }
  const winner =
    typeof reveal.winnerTeamId === "string" ? reveal.winnerTeamId : null;
  const points = winner ? reveal.points?.[winner] : undefined;
  return {
    key: revealKey(EKSHIFNI_MODE_KEY, reveal.imageIndex, reveal.resolvedAt),
    resolvedAt: reveal.resolvedAt,
    verdict: winner ? "correct" : "nobody",
    correctAnswer: reveal.identity,
    teamId: winner,
    ...(typeof points === "number" ? { points } : {}),
  };
};
