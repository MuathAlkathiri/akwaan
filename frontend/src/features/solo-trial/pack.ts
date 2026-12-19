/**
 * What a solo trial is made of: one file of questions, opponent moves and
 * scores' inputs, with a version. Nothing about a World, a game or the
 * opponent's name is written anywhere else, so a new trial is a new file.
 */

export type TrialLevel = "easy" | "medium" | "hard";
export const TRIAL_LEVELS: readonly TrialLevel[] = ["easy", "medium", "hard"];

export interface TrialQuestion {
  id: string;
  /** Shown above an opened question, never beside a choice of level. */
  game: string;
  prompt: string;
  /** Exactly four, in display order. */
  options: { id: string; label: string }[];
  correctOptionId: string;
  media?: { type: "image" | "audio"; url: string; alt: string };
  /** Text only: played when the media cannot be. Required with `media`. */
  alternate?: TrialQuestion;
}

export type TrialDrawingName = "car" | "boot" | "controller";

/** One colour to remember, on a picture or on one of our own drawings. */
export interface ColourItem {
  id: string;
  prompt: string;
  hue: number;
  opponentHue: number;
  drawing?: TrialDrawingName;
  /** Its words must not name the colour. */
  picture?: { url: string; alt: string };
  /** A drawing with its own colour: played when the picture cannot be. */
  alternate?: ColourItem;
}

/** `trust` is the doubting read and `steal` the confident one, as in the Match. */
export type RyoTurn =
  | {
      by: "player";
      question: TrialQuestion;
      opponentRead: "trust" | "steal";
    }
  | {
      by: "opponent";
      question: TrialQuestion;
      opponentLine: string;
      opponentOptionId: string;
    };

export interface RaceBoard {
  length: number;
  rowLength: number;
  boosts: Record<number, number>;
  traps: Record<number, number>;
}

export interface RaceTurn {
  questions: Record<TrialLevel, TrialQuestion>;
  dice: Record<TrialLevel, number>;
  opponent: { level: TrialLevel; correct: boolean };
}

export type TrialChallenge =
  | { kind: "colour"; world: string; items: ColourItem[] }
  | { kind: "ryo"; world: string; turns: RyoTurn[] }
  | {
      kind: "race";
      world: string;
      board: RaceBoard;
      bands: Record<TrialLevel, { min: number; max: number }>;
      turns: RaceTurn[];
    };

export type TrialChallengeOf<K extends TrialChallenge["kind"]> = Extract<
  TrialChallenge,
  { kind: K }
>;

export interface TrialPack {
  id: string;
  version: number;
  title: string;
  opponent: { name: string };
  /** Under the result: whose questions these are, and whose they are not. */
  disclaimer: string;
  challenges: TrialChallenge[];
}

function questionsOf(challenge: TrialChallenge): TrialQuestion[] {
  if (challenge.kind === "ryo")
    return challenge.turns.map((turn) => turn.question);
  if (challenge.kind === "race")
    return challenge.turns.flatMap((turn) => Object.values(turn.questions));
  return [];
}

/** Every picture and clip a challenge may show. */
export function trialFiles(
  challenge: TrialChallenge,
): NonNullable<TrialQuestion["media"]>[] {
  return challenge.kind === "colour"
    ? challenge.items.flatMap(({ picture }) =>
        picture ? [{ type: "image" as const, ...picture }] : [],
      )
    : questionsOf(challenge).flatMap(({ media }) => media ?? []);
}

function questionProblems(question: TrialQuestion): string[] {
  const problems: string[] = [];
  const ids = question.options.map((option) => option.id);
  if (ids.length !== 4)
    problems.push(`${question.id}: has ${ids.length} options, not 4`);
  if (new Set(ids).size !== ids.length)
    problems.push(`${question.id}: two options share an id`);
  if (!ids.includes(question.correctOptionId))
    problems.push(`${question.id}: the correct option is not an option`);
  if (question.media && !question.alternate)
    problems.push(`${question.id}: has media and no text alternate`);
  if (question.alternate) {
    if (question.alternate.media)
      problems.push(`${question.id}: its alternate needs media too`);
    problems.push(
      ...questionProblems({ ...question.alternate, media: undefined }),
    );
  }
  return problems;
}

const offWheel = (hue: number) => !(hue >= 0 && hue <= 359);

function colourProblems(item: ColourItem): string[] {
  const problems: string[] = [];
  if (offWheel(item.hue) || offWheel(item.opponentHue))
    problems.push(`${item.id}: a hue is outside 0–359`);
  if (!item.drawing === !item.picture)
    problems.push(`${item.id}: needs one drawing or one picture`);
  if (item.picture && !item.alternate)
    problems.push(`${item.id}: has a picture and no drawing to fall back on`);
  if (item.alternate?.picture)
    problems.push(`${item.id}: its alternate needs a picture too`);
  else if (item.alternate) problems.push(...colourProblems(item.alternate));
  return problems;
}

/** Everything wrong with a pack, one line each. Empty means it can be played. */
export function validateTrialPack(pack: TrialPack): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const claim = (id: string) => {
    if (seen.has(id)) problems.push(`${id}: used twice`);
    seen.add(id);
  };

  for (const challenge of pack.challenges) {
    for (const question of questionsOf(challenge)) {
      claim(question.id);
      if (question.alternate) claim(question.alternate.id);
      problems.push(...questionProblems(question));
    }
    if (challenge.kind === "colour") {
      for (const item of challenge.items) {
        claim(item.id);
        if (item.alternate) claim(item.alternate.id);
        problems.push(...colourProblems(item));
      }
    }
    if (challenge.kind === "ryo") {
      for (const turn of challenge.turns) {
        if (
          turn.by === "opponent" &&
          !turn.question.options.some(
            (option) => option.id === turn.opponentOptionId,
          )
        )
          problems.push(
            `${turn.question.id}: the opponent picks an option that is not there`,
          );
      }
    }
    if (challenge.kind === "race") problems.push(...raceProblems(challenge));
  }
  return problems;
}

function raceProblems(race: TrialChallengeOf<"race">): string[] {
  const problems: string[] = [];
  const onBoard = (station: number) =>
    Number.isInteger(station) && station >= 1 && station <= race.board.length;
  for (const [from, to] of [
    ...Object.entries(race.board.boosts),
    ...Object.entries(race.board.traps),
  ]) {
    if (!onBoard(Number(from)) || !onBoard(to))
      problems.push(`board: ${from} → ${to} leaves the board`);
  }
  race.turns.forEach((turn, index) => {
    for (const level of TRIAL_LEVELS) {
      const die = turn.dice[level];
      const band = race.bands[level];
      if (die < band.min || die > band.max)
        problems.push(
          `turn ${index + 1}: the ${level} die ${die} is outside its band`,
        );
    }
  });
  const places = questionsOf(race).map((question) =>
    question.options.findIndex(
      (option) => option.id === question.correctOptionId,
    ),
  );
  if (places.length > 1 && new Set(places).size === 1)
    problems.push("race: every right answer sits in the same place");
  return problems;
}
