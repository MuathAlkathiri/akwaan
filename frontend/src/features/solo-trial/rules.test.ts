import { describe, expect, it } from "vitest";
import { TRIAL_LEVELS, type TrialChallengeOf } from "./pack";
import { games1 } from "./packs/games-1";
import {
  colourResult,
  opponentPath,
  raceMove,
  raceResult,
  ryoResult,
  scoreColourItem,
  scoreRyoTurn,
  trialResult,
  type ChallengeResult,
} from "./rules";

const colour = games1.challenges[0] as TrialChallengeOf<"colour">;
const ryo = games1.challenges[1] as TrialChallengeOf<"ryo">;
const race = games1.challenges[2] as TrialChallengeOf<"race">;
const [car] = colour.items as [(typeof colour.items)[0]];
const { turns } = ryo;
const { board } = race;

/** What a player who knows everything and reads everything would send. */
const PERFECT = turns.map((turn) =>
  turn.by === "player"
    ? turn.question.correctOptionId
    : turn.opponentOptionId === turn.question.correctOptionId
      ? "steal"
      : "trust",
);

describe("the colour challenge", () => {
  it("gives the nearer side the item and points by distance", () => {
    expect(scoreColourItem(car, 285)).toEqual({ winner: "player", points: 10 });
    expect(scoreColourItem(car, 250)).toEqual({
      winner: "opponent",
      points: 6,
    });
  });
  it("gives a tie to nobody", () => {
    expect(scoreColourItem(car, 305)).toEqual({ winner: null, points: 8 });
  });
  it("gives an unmoved pointer nothing", () => {
    expect(scoreColourItem(car, null)).toEqual({
      winner: "opponent",
      points: 0,
    });
  });
  it("never goes below zero and wraps round the wheel", () => {
    expect(scoreColourItem(car, 105).points).toBe(0);
    expect(
      scoreColourItem({ ...car, hue: 355, opponentHue: 300 }, 5).points,
    ).toBe(9);
  });
  it("is won by whoever took more items, out of 30", () => {
    expect(colourResult(colour.items, [285, 165, 225])).toEqual({
      winner: "player",
      points: 30,
      max: 30,
    });
    expect(colourResult(colour.items, [null, null, null])).toEqual({
      winner: "opponent",
      points: 0,
      max: 30,
    });
    expect(colourResult(colour.items, [285, null, null]).winner).toBe(
      "opponent",
    );
    // One each and one tie.
    expect(colourResult(colour.items, [305, 165, null]).winner).toBeNull();
  });
});

describe("the reading challenge", () => {
  const doubted = turns[0]!; // the player answers; the opponent doubts
  const trusted = turns[2]!; // the player answers; the opponent is sure
  const wrongOpponent = turns[1]!;
  const rightOpponent = turns[3]!;
  const right = (turn: typeof doubted) => turn.question.correctOptionId;
  const wrong = (turn: typeof doubted) =>
    turn.question.options.find((option) => option.id !== right(turn))!.id;

  it("pays a doubted right answer, and costs the doubter", () => {
    expect(scoreRyoTurn(doubted, right(doubted))).toEqual({
      player: 1,
      opponent: -1,
      right: true,
    });
  });
  it("pays the doubter when the answer is wrong", () => {
    expect(scoreRyoTurn(doubted, wrong(doubted))).toEqual({
      player: 0,
      opponent: 1,
      right: false,
    });
  });
  it("pays a confident read only when the answer is right", () => {
    expect(scoreRyoTurn(trusted, right(trusted))).toEqual({
      player: 0,
      opponent: 1,
      right: true,
    });
    expect(scoreRyoTurn(trusted, wrong(trusted))).toEqual({
      player: 0,
      opponent: -1,
      right: false,
    });
  });
  it("scores the player's reads the same way", () => {
    expect(scoreRyoTurn(wrongOpponent, "trust")).toEqual({
      player: 1,
      opponent: 0,
      right: true,
    });
    expect(scoreRyoTurn(wrongOpponent, "steal")).toEqual({
      player: -1,
      opponent: 0,
      right: false,
    });
    expect(scoreRyoTurn(rightOpponent, "steal")).toEqual({
      player: 1,
      opponent: 0,
      right: true,
    });
    expect(scoreRyoTurn(rightOpponent, "trust")).toEqual({
      player: -1,
      opponent: 1,
      right: false,
    });
  });
  it("counts a timeout as a wrong answer or a wrong read", () => {
    expect(scoreRyoTurn(doubted, null)).toEqual({
      player: 0,
      opponent: 1,
      right: false,
    });
    expect(scoreRyoTurn(wrongOpponent, null)).toEqual({
      player: -1,
      opponent: 0,
      right: false,
    });
    expect(scoreRyoTurn(rightOpponent, null)).toEqual({
      player: -1,
      opponent: 1,
      right: false,
    });
  });
  it("gives 10 a right choice, out of 40", () => {
    expect(ryoResult(turns, PERFECT)).toEqual({
      winner: "player",
      points: 40,
      max: 40,
    });
    expect(ryoResult(turns, [null, null, null, null])).toEqual({
      winner: "opponent",
      points: 0,
      max: 40,
    });
  });
});

describe("the race", () => {
  it("climbs once, slides once and stops at the finish", () => {
    expect(raceMove(board, 1, 2)).toEqual({ landing: 3, final: 6 });
    expect(raceMove(board, 5, 4)).toEqual({ landing: 9, final: 4 });
    expect(raceMove(board, 8, 4)).toEqual({ landing: 10, final: 10 });
    expect(
      raceMove({ ...board, boosts: { 3: 9 }, traps: { 9: 4 } }, 1, 2).final,
    ).toBe(9);
  });
  it("moves the opponent as the pack says", () => {
    expect(opponentPath(race)).toEqual([1, 5, 7]);
  });
  it("scores how far the player got, out of 30", () => {
    expect(raceResult(board, 10, 7)).toEqual({
      winner: "player",
      points: 30,
      max: 30,
    });
    expect(raceResult(board, 7, 7)).toEqual({
      winner: null,
      points: 20,
      max: 30,
    });
    expect(raceResult(board, 1, 7)).toEqual({
      winner: "opponent",
      points: 0,
      max: 30,
    });
  });
  it("keeps the approved difficulty over all 216 paths", () => {
    const tally = [0, 1, 2, 3].map(() => ({ paths: 0, wins: 0 }));
    const opponent = opponentPath(race);
    for (let levels = 0; levels < 27; levels += 1) {
      for (let answers = 0; answers < 8; answers += 1) {
        let position = 1;
        let right = 0;
        race.turns.forEach((turn, index) => {
          const level =
            TRIAL_LEVELS[Math.floor(levels / 3 ** index) % 3] ?? "easy";
          if (!((answers >> index) & 1)) return;
          right += 1;
          if (position < board.length)
            position = raceMove(board, position, turn.dice[level]).final;
        });
        tally[right]!.paths += 1;
        if (raceResult(board, position, opponent[2]!).winner === "player")
          tally[right]!.wins += 1;
      }
    }
    expect(
      tally.map(({ paths, wins }) => Math.round((100 * wins) / paths)),
    ).toEqual([0, 0, 37, 85]);
  });
});

describe("the whole trial", () => {
  const p = (points: number, max = 30): ChallengeResult => ({
    winner: "player",
    points,
    max,
  });
  const o = (points: number, max = 30): ChallengeResult => ({
    winner: "opponent",
    points,
    max,
  });
  it("counts challenges won and adds the points up", () => {
    expect(trialResult([p(24), p(30, 40), o(20)])).toEqual({
      wins: { player: 2, opponent: 1 },
      winner: "player",
      score: 74,
      max: 100,
    });
  });
  it("can end level", () => {
    expect(
      trialResult([p(20), o(20, 40), { winner: null, points: 20, max: 30 }]),
    ).toMatchObject({ wins: { player: 1, opponent: 1 }, winner: null });
  });
});
