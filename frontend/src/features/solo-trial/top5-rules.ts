import type { Top5Card } from "./pack";
import type { ChallengeResult, Side } from "./rules";

/**
 * «أفضل 5» for one person, by the Match's own rules (`top5-keep-or-give`): ten
 * cards, one at a time, each side in turn keeps its card or gives it away, and
 * whoever owns more of the real five wins. A trap costs nothing.
 */

export type Top5Action = "keep" | "give";

const DECISION_POINTS = 6;

export interface DealtCard extends Top5Card {
  by: Side;
  action: Top5Action;
  owner: Side;
  /** The player let the time run out, and the card stayed theirs. */
  late: boolean;
}

/** The player opens, then the two sides take turns. */
export const isPlayerCard = (at: number) => at % 2 === 0;

export const other = (side: Side): Side =>
  side === "player" ? "opponent" : "player";

/** The real five, best first; level cards keep the order they are written in. */
export const topFive = (cards: readonly Top5Card[]): Top5Card[] =>
  [...cards].sort((a, b) => b.value - a.value).slice(0, 5);

/**
 * The cards decided so far. `choices` are the player's, `null` for time run
 * out; each is followed by the opponent's own move on the next card.
 */
export function dealTop5(
  cards: readonly Top5Card[],
  choices: readonly (Top5Action | null)[],
): DealtCard[] {
  return cards.slice(0, choices.length * 2).map((card, at) => {
    const by: Side = isPlayerCard(at) ? "player" : "opponent";
    const choice = by === "player" ? choices[at / 2]! : card.opponent;
    const action = choice ?? "keep";
    return {
      ...card,
      by,
      action,
      owner: action === "keep" ? by : other(by),
      late: choice === null,
    };
  });
}

/**
 * `winner` is the Match's rule. `points` is how many of the player's five
 * decisions were right, which is what a lucky gift or a blind «احتفظ» is not.
 */
export function top5Result(
  cards: readonly Top5Card[],
  choices: readonly (Top5Action | null)[],
): ChallengeResult & { owned: Record<Side, number> } {
  const real = new Set(topFive(cards).map((card) => card.id));
  const dealt = dealTop5(cards, choices);
  const held = (side: Side) =>
    dealt.filter((card) => card.owner === side && real.has(card.id)).length;
  const owned = { player: held("player"), opponent: held("opponent") };
  const right = dealt.filter(
    (card) =>
      card.by === "player" &&
      !card.late &&
      (card.action === "keep") === real.has(card.id),
  ).length;
  return {
    winner: owned.player > owned.opponent ? "player" : "opponent",
    points: right * DECISION_POINTS,
    max: (cards.length / 2) * DECISION_POINTS,
    owned,
  };
}
