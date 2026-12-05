import { CLOSEST_COLOUR_MODE, hueColour } from "../../../closest-colour";
import { formatClosestValue, type ClosestSlider } from "../../../closest-value";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";
import { parseJsonField } from "./json";

const CLOSEST_MODE_KEY = "closest";

/** The item record the server publishes once it is revealed. */
interface ClosestRevealedResult {
  itemIndex: number;
  correctValue: number;
  sliderMode?: typeof CLOSEST_COLOUR_MODE;
  distances: Record<string, number | null>;
  winnerTeamId: string | null;
  resolvedAt: string;
}

/**
 * مين أقرب: the closer estimate wins the item.
 *
 * The winner is the server's `winnerTeamId`, not recomputed here: it already
 * applies the smallest distance and, on an equal distance, the team that locked
 * in first. A tie the server left undecided is still `correct` — both teams
 * were right to the same degree — with no single team named. Only when neither
 * team sent an estimate is it `nobody`.
 *
 * The value is written the way the panel writes it, from the item's authored
 * slider on the same state: a unit, grouping, or a bare calendar year. A colour
 * question's value is a hue, which means nothing read aloud, so the card shows
 * the colour itself and names it with the phone's words; a between-anchors
 * position is not a number a player ever saw, so it gets the panel's wording.
 */
export const closestRevealAdapter: RevealAdapter = (state) => {
  const result = parseJsonField<ClosestRevealedResult>(
    state.revealedResultJson,
  );
  if (
    !result ||
    typeof result.resolvedAt !== "string" ||
    typeof result.correctValue !== "number"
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
  const correctAnswer = colour
    ? "اللون الصحيح"
    : slider?.mode === "between-anchors"
      ? "على المقياس"
      : formatClosestValue(result.correctValue, slider);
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
    teamId: winner,
  };
};
