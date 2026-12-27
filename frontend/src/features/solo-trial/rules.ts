import { hueDistance } from "@/features/live-game-session/closest-colour";
import type { ColourItem, RaceBoard, RyoTurn, TrialChallengeOf } from "./pack";

/**
 * How the trial is scored. Pure functions over the pack: no clock, no screen.
 *
 * Two numbers come out of each challenge. `winner` is the Match's own rule and
 * decides the «2-1»; `points` is how well the player did, whatever the opponent
 * did, and adds up to the score friends compare.
 */

export type Side = "player" | "opponent";

export interface ChallengeResult {
  winner: Side | null;
  points: number;
  max: number;
}

/** How long a colour is shown before it is taken away. */
export const COLOUR_LOOK_SECONDS = 3;

const COLOUR_POINTS = 10;
const RYO_POINTS = 10;
const RACE_POINTS = 30;

/** Whoever has more; nobody when level. */
function ahead(player: number, opponent: number): Side | null {
  if (player === opponent) return null;
  return player > opponent ? "player" : "opponent";
}

export function scoreColourItem(
  item: ColourItem,
  playerHue: number | null,
): { winner: Side | null; points: number } {
  if (playerHue === null) return { winner: "opponent", points: 0 };
  const distance = hueDistance(item.hue, playerHue);
  return {
    winner: ahead(-distance, -hueDistance(item.hue, item.opponentHue)),
    points: Math.max(0, Math.round(COLOUR_POINTS * (1 - distance / 90))),
  };
}

export function colourResult(
  items: ColourItem[],
  hues: (number | null)[],
): ChallengeResult {
  const scores = items.map((item, index) =>
    scoreColourItem(item, hues[index] ?? null),
  );
  const won = (side: Side) =>
    scores.filter((score) => score.winner === side).length;
  return {
    winner: ahead(won("player"), won("opponent")),
    points: scores.reduce((sum, score) => sum + score.points, 0),
    max: items.length * COLOUR_POINTS,
  };
}

/**
 * One question. `choice` is an option id when the player answers, `trust`
 * («لا») or `steal` («إيه») when the player reads, `null` on a timeout.
 *
 * One point a question, as in the real game: a right read takes it, and any
 * other leaves it to whoever answered. With no answer it is the reader's.
 * `right` is the player's own choice, whoever took the point.
 */
export function scoreRyoTurn(
  turn: RyoTurn,
  choice: string | null,
): { player: number; opponent: number; right: boolean } {
  const answeredRight =
    (turn.by === "player" ? choice : turn.opponentOptionId) ===
    turn.question.correctOptionId;
  const read = turn.by === "player" ? turn.opponentRead : choice;
  const readRight = read === (answeredRight ? "steal" : "trust");
  const unanswered = turn.by === "player" && choice === null;
  const reader = readRight || unanswered ? 1 : 0;
  const answerer = 1 - reader;
  return turn.by === "player"
    ? { player: answerer, opponent: reader, right: answeredRight }
    : { player: reader, opponent: answerer, right: readRight };
}

export function ryoResult(
  turns: RyoTurn[],
  choices: (string | null)[],
): ChallengeResult {
  const scores = turns.map((turn, index) =>
    scoreRyoTurn(turn, choices[index] ?? null),
  );
  const total = (side: Side) =>
    scores.reduce((sum, score) => sum + score[side], 0);
  return {
    winner: ahead(total("player"), total("opponent")),
    points: scores.filter((score) => score.right).length * RYO_POINTS,
    max: turns.length * RYO_POINTS,
  };
}

/** A ladder or slide is taken once and never chained into another. */
export function raceMove(
  board: RaceBoard,
  from: number,
  die: number,
): { landing: number; final: number } {
  const landing = Math.min(from + die, board.length);
  return {
    landing,
    final: board.boosts[landing] ?? board.traps[landing] ?? landing,
  };
}

/** Where the opponent stands after each turn. */
export function opponentPath(race: TrialChallengeOf<"race">): number[] {
  let position = 1;
  return race.turns.map((turn) => {
    const { level, correct } = turn.opponent;
    if (correct)
      position = raceMove(race.board, position, turn.dice[level]).final;
    return position;
  });
}

export function raceResult(
  board: RaceBoard,
  player: number,
  opponent: number,
): ChallengeResult {
  return {
    winner: ahead(player, opponent),
    points: Math.round((RACE_POINTS * (player - 1)) / (board.length - 1)),
    max: RACE_POINTS,
  };
}

export interface TrialResult {
  wins: Record<Side, number>;
  winner: Side | null;
  score: number;
  max: number;
}

export function trialResult(results: ChallengeResult[]): TrialResult {
  const won = (side: Side) =>
    results.filter((result) => result.winner === side).length;
  const wins = { player: won("player"), opponent: won("opponent") };
  return {
    wins,
    winner: ahead(wins.player, wins.opponent),
    score: results.reduce((sum, result) => sum + result.points, 0),
    max: results.reduce((sum, result) => sum + result.max, 0),
  };
}
