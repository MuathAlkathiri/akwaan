import { describe, expect, it } from "vitest";
import {
  closestResult,
  scoreClosestRound,
  scoreNumberItem,
} from "./closest-rules";
import type { NumberItem, TrialChallengeOf } from "./pack";
import { football1 } from "./packs/football-1";
import { ryoResult, scoreRyoTurn } from "./rules";
import {
  dealTop5,
  isPlayerCard,
  topFive,
  top5Result,
  type Top5Action,
} from "./top5-rules";

const closest = football1.challenges[0] as TrialChallengeOf<"closest">;
const ryo = football1.challenges[1] as TrialChallengeOf<"ryo">;
const top5 = football1.challenges[2] as TrialChallengeOf<"top5">;
const numbers = closest.rounds.flatMap((round) =>
  round.form === "number" ? [round.item] : [],
);

describe("a number round", () => {
  const item: NumberItem = {
    id: "n",
    prompt: "كم؟",
    unit: "هدف",
    min: 0,
    max: 200,
    answer: 120,
    opponentAnswer: 110,
  };

  it("goes to whoever is nearer, from either side", () => {
    expect(scoreNumberItem(item, 120)).toEqual({ winner: "player", points: 10 });
    expect(scoreNumberItem(item, 129).winner).toBe("player");
    expect(scoreNumberItem(item, 131).winner).toBe("opponent");
    expect(scoreNumberItem(item, 130).winner).toBeNull();
  });
  it("loses its points over a quarter of the range, as a colour does", () => {
    expect(scoreNumberItem(item, 95).points).toBe(5);
    expect(scoreNumberItem(item, 70).points).toBe(0);
    expect(scoreNumberItem(item, 0).points).toBe(0);
  });
  it("gives nothing to a player who never chose", () => {
    expect(scoreNumberItem(item, null)).toEqual({
      winner: "opponent",
      points: 0,
    });
  });
});

describe("«مين أقرب» of football-1", () => {
  it("adds its colours and numbers up, 10 a round", () => {
    const perfect = closest.rounds.map((round) =>
      round.form === "colour" ? round.item.hue : round.item.answer,
    );
    expect(closestResult(closest.rounds, perfect)).toEqual({
      winner: "player",
      points: 40,
      max: 40,
    });
    expect(closestResult(closest.rounds, [])).toEqual({
      winner: "opponent",
      points: 0,
      max: 40,
    });
    expect(
      closestResult(closest.rounds, [perfect[0]!, null, perfect[2]!, null])
        .winner,
    ).toBeNull();
  });
  it("lets every round be won and lost", () => {
    for (const round of closest.rounds) {
      const last = round.form === "colour" ? 359 : round.item.max;
      const winners = new Set(
        Array.from(
          { length: last + 1 },
          (_, value) => scoreClosestRound(round, value).winner,
        ),
      );
      expect(winners).toContain("player");
      expect(winners).toContain("opponent");
    }
  });
  it("never rewards the middle of a range", () => {
    for (const item of numbers)
      expect(
        scoreNumberItem(item, Math.round((item.min + item.max) / 2)).winner,
      ).toBe("opponent");
  });
});

describe("«اقرأ خصمك» of football-1", () => {
  it("is won by knowing and reading everything", () => {
    const perfect = ryo.turns.map((turn) =>
      turn.by === "player"
        ? turn.question.correctOptionId
        : turn.opponentOptionId === turn.question.correctOptionId
          ? "steal"
          : "trust",
    );
    expect(perfect.every((choice, at) => scoreRyoTurn(ryo.turns[at]!, choice).right)).toBe(true);
    expect(ryoResult(ryo.turns, perfect)).toEqual({
      winner: "player",
      points: 40,
      max: 40,
    });
  });
});

/** All 32 ways a player can decide the five cards they are dealt. */
const EVERY_PLAY: Top5Action[][] = Array.from({ length: 32 }, (_, mask) =>
  Array.from({ length: 5 }, (_, at) => (mask & (1 << at) ? "give" : "keep")),
);
const five = new Set(topFive(top5.cards).map((card) => card.id));
const PERFECT: Top5Action[] = top5.cards
  .filter((_, at) => isPlayerCard(at))
  .map((card) => (five.has(card.id) ? "keep" : "give"));
const ALWAYS_KEEP: Top5Action[] = Array(5).fill("keep");

describe("«أفضل 5» of football-1", () => {
  it("hands every card to exactly one side, the player first", () => {
    const dealt = dealTop5(top5.cards, ALWAYS_KEEP);
    expect(dealt).toHaveLength(10);
    expect(dealt.map((card) => card.by)).toEqual(
      Array.from({ length: 10 }, (_, at) => (at % 2 ? "opponent" : "player")),
    );
    for (const card of dealt)
      expect(card.owner === card.by).toBe(card.action === "keep");
  });
  it("deals only as far as it has been played", () => {
    expect(dealTop5(top5.cards, [])).toHaveLength(0);
    // The player's card, then the opponent's answer to it.
    expect(dealTop5(top5.cards, ["give"])).toHaveLength(2);
  });
  it("keeps a card whose time ran out, as the Match does, for no points", () => {
    const late = dealTop5(top5.cards, [null]);
    expect(late[0]).toMatchObject({ owner: "player", action: "keep" });
    expect(top5Result(top5.cards, [null, null, null, null, null]).points).toBe(
      0,
    );
  });
  it("is won by a perfect player, narrowly", () => {
    const result = top5Result(top5.cards, PERFECT);
    expect(result).toEqual({
      winner: "player",
      points: 30,
      max: 30,
      owned: { player: 3, opponent: 2 },
    });
  });
  it("is lost by giving away either real card", () => {
    const won = EVERY_PLAY.filter(
      (play) => top5Result(top5.cards, play).winner === "player",
    );
    // A quarter: whoever decides by a coin loses three times in four.
    expect(won).toHaveLength(8);
    for (const play of won)
      PERFECT.forEach((action, at) => {
        if (action === "keep") expect(play[at]).toBe("keep");
      });
  });
  // In the Match a trap costs nothing, so no deck can beat a player who keeps
  // everything without also beating one who knows every answer. The score is
  // what tells them apart.
  it("scores always keeping far below knowing", () => {
    const keeper = top5Result(top5.cards, ALWAYS_KEEP);
    const best = Math.max(
      ...EVERY_PLAY.map((play) => top5Result(top5.cards, play).owned.player),
    );
    expect(keeper.owned.player).toBe(best);
    expect(keeper.points).toBe(12);
  });
});
