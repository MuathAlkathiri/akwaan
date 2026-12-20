import type { Top5Card } from "./pack";
import type { ChallengeResult, Side } from "./rules";

/**
 * «أفضل 5» for one person: ten cards, one at a time, each side in turn keeps
 * its card or gives it away, and whoever owns more of the real five wins.
 *
 * One rule is the trial's own and not the Match's: each side has five places. A
 * kept card and a received one both take one, so a trap costs something, and
 * once a side is full the rest go to the other side by themselves.
 */

export type Top5Action = "keep" | "give";

/** How many cards one side can hold. */
export const PLACES = 5;

const MAX_POINTS = 30;

export interface DealtCard extends Top5Card {
  by: Side;
  action: Top5Action;
  owner: Side;
  /** The player let the time run out, and the card stayed theirs. */
  late: boolean;
  /** Nobody decided it: the other side was full. */
  auto: boolean;
}

/** The player opens, then the two sides take turns. */
export const isPlayerCard = (at: number) => at % 2 === 0;

export const other = (side: Side): Side =>
  side === "player" ? "opponent" : "player";

/** The real five, best first; level cards keep the order they are written in. */
export const topFive = (cards: readonly Top5Card[]): Top5Card[] =>
  [...cards].sort((a, b) => b.value - a.value).slice(0, 5);

export const heldBy = (dealt: readonly DealtCard[], side: Side): number =>
  dealt.filter((card) => card.owner === side).length;

/** The side that takes every card from here, once the other one is full. */
const onlyRoom = (dealt: readonly DealtCard[]): Side | null =>
  heldBy(dealt, "player") === PLACES
    ? "opponent"
    : heldBy(dealt, "opponent") === PLACES
      ? "player"
      : null;

/**
 * The cards settled so far. `choices` are the player's, one for each card they
 * were really asked about, `null` for time run out. After them come the
 * opponent's own moves and the automatic cards, up to the next card that waits
 * for the player.
 */
export function dealTop5(
  cards: readonly Top5Card[],
  choices: readonly (Top5Action | null)[],
): DealtCard[] {
  const dealt: DealtCard[] = [];
  let asked = 0;
  for (const [at, card] of cards.entries()) {
    const by: Side = isPlayerCard(at) ? "player" : "opponent";
    const room = onlyRoom(dealt);
    if (room) {
      const action = room === by ? "keep" : "give";
      dealt.push({ ...card, by, action, owner: room, late: false, auto: true });
      continue;
    }
    if (by === "player" && asked === choices.length) break;
    const choice = by === "player" ? choices[asked++]! : card.opponent;
    const action = choice ?? "keep";
    dealt.push({
      ...card,
      by,
      action,
      owner: action === "keep" ? by : other(by),
      late: choice === null,
      auto: false,
    });
  }
  return dealt;
}

const isReal = (cards: readonly Top5Card[]) => {
  const real = new Set(topFive(cards).map((card) => card.id));
  return (card: Top5Card) => real.has(card.id);
};

/** How many cards a player who knows every answer is asked about. */
function perfectTurns(cards: readonly Top5Card[]): number {
  const real = isReal(cards);
  const choices: Top5Action[] = [];
  for (;;) {
    const next = cards[dealTop5(cards, choices).length];
    if (!next) return choices.length;
    choices.push(real(next) ? "keep" : "give");
  }
}

export interface Top5Result extends ChallengeResult {
  owned: Record<Side, number>;
  /** The cards the player was asked about, and how many they decided right. */
  turns: number;
  right: number;
  /** Real names the player handed to the opponent by their own decision. */
  slipped: number;
}

/**
 * `points` is the share of the player's own decisions that were right, so all
 * thirty is a perfect game. Time run out decides nothing, and filling up early
 * is no way to be judged on fewer cards.
 */
export function top5Result(
  cards: readonly Top5Card[],
  choices: readonly (Top5Action | null)[],
): Top5Result {
  const real = isReal(cards);
  const dealt = dealTop5(cards, choices);
  const held = (side: Side) =>
    dealt.filter((card) => card.owner === side && real(card)).length;
  const owned = { player: held("player"), opponent: held("opponent") };
  const decided = dealt.filter(
    (card) => card.by === "player" && !card.auto && !card.late,
  );
  const right = decided.filter(
    (card) => (card.action === "keep") === real(card),
  ).length;
  const turns = choices.length;
  return {
    winner: owned.player > owned.opponent ? "player" : "opponent",
    points: Math.round(
      (MAX_POINTS * right) / Math.max(turns, perfectTurns(cards)),
    ),
    max: MAX_POINTS,
    owned,
    turns,
    right,
    slipped: decided.filter((card) => card.action === "give" && real(card))
      .length,
  };
}
