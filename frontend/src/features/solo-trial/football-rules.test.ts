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

type Play = (Top5Action | null)[];
const real = new Set(topFive(top5.cards).map((card) => card.id));
/** Plays to the end: `decide` is asked for each card that is the player's. */
const playOut = (
  decide: (card: (typeof top5.cards)[number], turn: number) => Play[number],
): Play => {
  const choices: Play = [];
  for (;;) {
    const at = dealTop5(top5.cards, choices).length;
    if (at === top5.cards.length) return choices;
    choices.push(decide(top5.cards[at]!, choices.length));
  }
};
const right = (id: string): Top5Action => (real.has(id) ? "keep" : "give");
const PERFECT = playOut((card) => right(card.id));
const KEEP_ALL = playOut(() => "keep");
const GIVE_ALL = playOut(() => "give");
const NEVER_TAPS = playOut(() => null);
/** Every different way a game can go: an automatic card branches nothing. */
const EVERY_PLAY: Play[] = [
  ...new Map(
    Array.from({ length: 32 }, (_, mask) =>
      playOut((_card, turn) => (mask & (1 << turn) ? "give" : "keep")),
    ).map((play) => [play.join(), play]),
  ).values(),
];
const resultOf = (play: Play) => top5Result(top5.cards, play);

describe("«أفضل 5» of football-1", () => {
  it("gives each side five places, whatever is played", () => {
    for (const play of [...EVERY_PLAY, NEVER_TAPS]) {
      const dealt = dealTop5(top5.cards, play);
      expect(dealt.map((card) => card.id)).toEqual(
        top5.cards.map((card) => card.id),
      );
      for (const side of ["player", "opponent"])
        expect(dealt.filter((card) => card.owner === side)).toHaveLength(5);
    }
  });
  it("hands the rest over by itself once a side is full, and only then", () => {
    for (const play of EVERY_PLAY) {
      const dealt = dealTop5(top5.cards, play);
      dealt.forEach((card, at) => {
        const held = (side: string) =>
          dealt.slice(0, at).filter((entry) => entry.owner === side).length;
        const full = held("player") === 5 || held("opponent") === 5;
        expect(card.auto).toBe(full);
        if (full) expect(held(card.owner)).toBeLessThan(5);
        else expect(card.owner === card.by).toBe(card.action === "keep");
      });
    }
  });
  it("deals only as far as it has been played", () => {
    expect(dealTop5(top5.cards, [])).toHaveLength(0);
    // The player's card, then the opponent's answer to it.
    expect(dealTop5(top5.cards, ["give"])).toHaveLength(2);
  });
  it("keeps a card whose time ran out, as the Match does", () => {
    expect(dealTop5(top5.cards, [null])[0]).toMatchObject({
      owner: "player",
      action: "keep",
      late: true,
    });
  });
  it("puts at least three of the five on the player's own turns", () => {
    const own = top5.cards.filter((_, at) => isPlayerCard(at));
    expect(own.filter((card) => real.has(card.id)).length).toBeGreaterThan(2);
  });
  it("is won by a perfect player, narrowly, for every point", () => {
    expect(resultOf(PERFECT)).toMatchObject({
      winner: "player",
      points: 30,
      max: 30,
      owned: { player: 3, opponent: 2 },
    });
  });
  it.each([
    ["keeping everything", KEEP_ALL, 15],
    ["giving everything", GIVE_ALL, 8],
    ["never tapping", NEVER_TAPS, 0],
  ])("is lost by %s", (_name, play, points) => {
    expect(resultOf(play)).toMatchObject({ winner: "opponent", points });
  });
  it("is won by about one way of playing in five", () => {
    const won = EVERY_PLAY.filter((play) => resultOf(play).winner === "player");
    expect([won.length, EVERY_PLAY.length]).toEqual([4, 21]);
  });
  it("gives all thirty to nobody but a perfect player", () => {
    const full = EVERY_PLAY.filter((play) => resultOf(play).points === 30);
    expect(full).toEqual([PERFECT]);
  });
  it("pays nothing for a lucky timeout", () => {
    // One right tap, then the clock: three kept cards are not decisions.
    const once = playOut((card, turn) => (turn === 0 ? right(card.id) : null));
    expect(resultOf(once)).toMatchObject({ right: 1, points: 8 });
  });
  it("counts the real names the player gave by hand, not the automatic ones", () => {
    const slip = playOut((_card, turn) => (turn === 0 ? "keep" : "give"));
    expect(resultOf(slip)).toMatchObject({ winner: "opponent", slipped: 3 });
    expect(resultOf(GIVE_ALL).slipped).toBe(3);
    // Full of kept cards: real ones still go over, but by themselves.
    expect(resultOf(KEEP_ALL).slipped).toBe(0);
    expect(resultOf(NEVER_TAPS).slipped).toBe(0);
  });
});
