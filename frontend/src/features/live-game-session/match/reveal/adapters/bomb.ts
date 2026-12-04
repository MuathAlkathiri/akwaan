import type { RevealAdapter } from "../read-reveal-moment";
import type { RevealMoment } from "../reveal-moment";
import { revealKey } from "../reveal-moment";
import { parseJsonField } from "./json";

const BOMB_MODE_KEY = "bomb";

type BombOutcome = "correct" | "wrong" | "skipped" | "timeout";

/** The latest outcome the bomb plugin publishes as `lastOutcomeJson`. */
interface BombLastOutcome {
  itemIndex: number;
  teamId: string | null;
  outcome: BombOutcome;
  correctAnswer?: string;
  resolvedAt: string;
}

const VERDICT: Record<BombOutcome, RevealMoment["verdict"]> = {
  correct: "correct",
  wrong: "wrong",
  skipped: "nobody",
  timeout: "nobody",
};

const DETAIL: Partial<Record<BombOutcome, string>> = {
  skipped: "تخطّي",
  timeout: "انتهى الوقت",
};

/**
 * القنبلة: the latest outcome, for a flash over a clock that never stops.
 *
 * Only a correct answer names the answer: the team has just said it aloud.
 * Bomb questions come back, so a skip or a timeout must not show it, and a
 * wrong attempt has none to show because the question is still live. The
 * answer is read only for `correct`, so a stray one on any other outcome never
 * reaches the room. Several misses on one item differ by their instant.
 * A miss is cue-only (spec §6b): the mic re-listens, so misses are frequent,
 * and the acting phone already shows its own message.
 */
export const bombRevealAdapter: RevealAdapter = (state) => {
  const last = parseJsonField<BombLastOutcome>(state.lastOutcomeJson);
  if (
    !last ||
    typeof last.resolvedAt !== "string" ||
    typeof last.itemIndex !== "number" ||
    !Object.prototype.hasOwnProperty.call(VERDICT, last.outcome)
  ) {
    return undefined;
  }
  const detail = DETAIL[last.outcome];
  return {
    key: revealKey(BOMB_MODE_KEY, last.itemIndex, last.resolvedAt),
    resolvedAt: last.resolvedAt,
    verdict: VERDICT[last.outcome],
    correctAnswer:
      last.outcome === "correct" && typeof last.correctAnswer === "string"
        ? last.correctAnswer
        : "",
    ...(typeof last.teamId === "string" ? { teamId: last.teamId } : {}),
    ...(detail ? { detail } : {}),
    ...(last.outcome === "wrong" ? { cueOnly: true as const } : {}),
  };
};
