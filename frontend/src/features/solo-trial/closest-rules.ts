import type { ClosestRound, NumberItem } from "./pack";
import { scoreColourItem, type ChallengeResult, type Side } from "./rules";

/** «مين أقرب» with colours and numbers in one challenge: nearer takes it. */

const ROUND_POINTS = 10;

interface RoundScore {
  winner: Side | null;
  points: number;
}

/**
 * The nearer number takes the round. The points run out a quarter of the range
 * away, as a colour's do a quarter of the wheel away.
 */
export function scoreNumberItem(
  item: NumberItem,
  value: number | null,
): RoundScore {
  if (value === null) return { winner: "opponent", points: 0 };
  const distance = Math.abs(item.answer - value);
  const opponent = Math.abs(item.answer - item.opponentAnswer);
  const worthless = (item.max - item.min) / 4;
  return {
    winner:
      distance === opponent
        ? null
        : distance < opponent
          ? "player"
          : "opponent",
    points: Math.max(0, Math.round(ROUND_POINTS * (1 - distance / worthless))),
  };
}

/** `value` is a hue or a number; `null` is never having chosen. */
export const scoreClosestRound = (
  round: ClosestRound,
  value: number | null,
): RoundScore =>
  round.form === "colour"
    ? scoreColourItem(round.item, value)
    : scoreNumberItem(round.item, value);

export function closestResult(
  rounds: readonly ClosestRound[],
  values: readonly (number | null)[],
): ChallengeResult {
  const scores = rounds.map((round, at) =>
    scoreClosestRound(round, values[at] ?? null),
  );
  const won = (side: Side) =>
    scores.filter((score) => score.winner === side).length;
  const lead = won("player") - won("opponent");
  return {
    winner: lead === 0 ? null : lead > 0 ? "player" : "opponent",
    points: scores.reduce((sum, score) => sum + score.points, 0),
    max: rounds.length * ROUND_POINTS,
  };
}
