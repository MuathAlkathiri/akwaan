import { CLOSEST_COLOUR_MODE, hueColour } from "../../../closest-colour";
import {
  CLOSEST_VOICE_MIMIC_MODE,
  formatClosestValue,
  type ClosestSlider,
} from "../../../closest-value";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { parseJsonField } from "./json";

const CLOSEST_MODE_KEY = "closest";

/** The item record the server publishes once it is revealed. */
interface ClosestRevealedResult {
  itemIndex: number;
  correctValue: number;
  sliderMode?: typeof CLOSEST_COLOUR_MODE | typeof CLOSEST_VOICE_MIMIC_MODE;
  answers?: Record<string, number | null>;
  distances: Record<string, number | null>;
  winnerTeamId: string | null;
  noScoreReason?: "voice-unjudged";
  resolvedAt: string;
  voiceComments?: Record<string, string | null>;
}

/**
 * مين أقرب: the closer estimate wins the item.
 *
 * The winner is the server's `winnerTeamId`, not recomputed here: it already
 * applies the smallest distance and, on an equal distance, the team that locked
 * in first. A tie the server left undecided is still `correct` — both teams
 * were right to the same degree — with no single team named. Only when neither
 * team sent an estimate is it `nobody`. A voice take the judge could not score
 * has no verdict at all, so it makes no moment.
 *
 * The value is written the way the panel writes it, from the item's authored
 * slider on the same state: a unit, grouping, or a bare calendar year. A colour
 * question's value is a hue, which means nothing read aloud, so the card shows
 * the colour itself and names it with the phone's words; a between-anchors
 * position is not a number a player ever saw, so it gets the panel's wording.
 * A voice-mimic question formats scores and target as percentages (`84%`, `100%`).
 */
export const closestRevealAdapter: RevealAdapter = (state) => {
  const result = parseJsonField<ClosestRevealedResult>(
    state.revealedResultJson,
  );
  if (
    !result ||
    typeof result.resolvedAt !== "string" ||
    typeof result.correctValue !== "number" ||
    result.noScoreReason
  ) {
    return undefined;
  }
  const answered = Object.values(result.distances ?? {}).some(
    (distance) => typeof distance === "number",
  );
  const winner =
    typeof result.winnerTeamId === "string" ? result.winnerTeamId : null;
  const slider = parseJsonField<{ slider?: ClosestSlider }>(
    state.currentItemJson,
  )?.slider;
  const colour =
    result.sliderMode === CLOSEST_COLOUR_MODE ||
    slider?.mode === CLOSEST_COLOUR_MODE;
  const voiceMimic =
    result.sliderMode === CLOSEST_VOICE_MIMIC_MODE ||
    slider?.mode === CLOSEST_VOICE_MIMIC_MODE;
  const voiceSlider: ClosestSlider = {
    mode: CLOSEST_VOICE_MIMIC_MODE,
    min: 0,
    max: 100,
  };
  const correctAnswer = colour
    ? "اللون الصحيح"
    : voiceMimic
      ? formatClosestValue(result.correctValue, voiceSlider)
      : slider?.mode === "between-anchors"
        ? "على المقياس"
        : formatClosestValue(result.correctValue, slider);
  const winnerScore =
    voiceMimic && winner && typeof result.answers?.[winner] === "number"
      ? formatClosestValue(result.answers[winner]!, voiceSlider)
      : undefined;
  const winnerComment =
    voiceMimic &&
    winner &&
    typeof result.voiceComments?.[winner] === "string" &&
    result.voiceComments[winner]!.trim().length > 0
      ? result.voiceComments[winner]!.trim()
      : undefined;
  return {
    key: revealKey(CLOSEST_MODE_KEY, result.itemIndex, result.resolvedAt),
    resolvedAt: result.resolvedAt,
    verdict: winner || answered ? "correct" : "nobody",
    correctAnswer,
    ...(colour
      ? {
          correctMedia: {
            kind: "colour" as const,
            value: hueColour(result.correctValue),
          },
        }
      : {}),
    ...(winnerScore !== undefined ? { submittedAnswer: winnerScore } : {}),
    ...(winnerComment !== undefined ? { detail: winnerComment } : {}),
    teamId: winner,
  };
};
