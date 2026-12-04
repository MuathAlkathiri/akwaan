import {
  EKSHIFNI_MODE_KEY,
  readEkshifniView,
} from "../../ekshifni.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { soleTeam } from "./json";

type ReaderState = Parameters<typeof readEkshifniView>[0];

/**
 * اكشفني: who was in the picture, and which team named them first.
 *
 * With no winner, any attempt makes it `wrong`, so a room whose guesses all
 * missed is not told that nobody answered.
 */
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
  const missed = Array.isArray(reveal.attempts)
    ? reveal.attempts.map((attempt) => attempt.teamId)
    : [];
  return {
    key: revealKey(EKSHIFNI_MODE_KEY, reveal.imageIndex, reveal.resolvedAt),
    resolvedAt: reveal.resolvedAt,
    verdict: winner ? "correct" : missed.length > 0 ? "wrong" : "nobody",
    correctAnswer: reveal.identity,
    teamId: winner ?? soleTeam(missed),
    ...(typeof points === "number" ? { points } : {}),
  };
};
