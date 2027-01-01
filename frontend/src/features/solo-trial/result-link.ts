import { closestResult } from "./closest-rules";
import type { TrialChallenge, TrialPack } from "./pack";
import {
  colourResult,
  raceResult,
  ryoResult,
  type TrialResult,
} from "./rules";
import { top5Result } from "./top5-rules";

/**
 * A result with an address of its own, so the post that carries it shows a
 * picture of it: `/try/games-1/r/2-1-78`, the challenges the player took, those
 * the opponent took, and the score. Three small numbers are all a link can
 * say. Anything else in their place reads as no result.
 */

function challengeMax(challenge: TrialChallenge): number {
  switch (challenge.kind) {
    case "colour":
      return colourResult(challenge.items, []).max;
    case "closest":
      return closestResult(challenge.rounds, []).max;
    case "ryo":
      return ryoResult(challenge.turns, []).max;
    case "race":
      return raceResult(challenge.board, 1, 1).max;
    case "top5":
      return top5Result(challenge.cards, []).max;
  }
}

type Played = Pick<TrialPack, "challenges">;

/** The best score a pack can end with; packs differ. */
export const packMax = ({ challenges }: Played) =>
  challenges.reduce((sum, challenge) => sum + challengeMax(challenge), 0);

const CODE = /^(\d)-(\d)-(0|[1-9]\d{0,2})$/;

export const resultCode = ({ wins, score }: TrialResult) =>
  `${wins.player}-${wins.opponent}-${score}`;

/** The result a link's code names, or `null` when no run could end that way. */
export function readResultCode(
  pack: Played,
  code: string,
): TrialResult | null {
  const match = CODE.exec(code);
  if (!match) return null;
  const [player, opponent, score] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const max = packMax(pack);
  if (player + opponent > pack.challenges.length || score > max) return null;
  return {
    wins: { player, opponent },
    winner:
      player === opponent ? null : player > opponent ? "player" : "opponent",
    score,
    max,
  };
}

export const resultPath = (packId: string, result: TrialResult) =>
  `/try/${packId}/r/${resultCode(result)}`;
