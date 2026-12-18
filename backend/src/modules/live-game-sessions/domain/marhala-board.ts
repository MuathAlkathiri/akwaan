import {
  MarhalaDifficulty,
  MarhalaRuntimeMedia,
} from '../../world-content/domain/marhala-content.policy';

export type { MarhalaRuntimeMedia };

/**
 * "المرحلة" — the board, its tiles, and what a difficulty is worth.
 *
 * Kept as one declarative configuration rather than scattered through the state
 * machine, because none of it is settled: §17.5 marks the special tiles a
 * **playtest candidate**, and the movement ranges and the timer are balance, not
 * architecture. Rebalancing after playtests should mean editing this file and
 * nothing else.
 */

export const MARHALA_MODE_KEY = 'marhala';

/**
 * 21 stations in three rows of seven, serpentine: 1..7 along the bottom, 8..14
 * back along the middle, 15..21 along the top. 21 is the finish («النهاية»).
 * Approved redesign, batch 5 (2026-12-18).
 */
export const MARHALA_ROW_LENGTH = 7;
export const MARHALA_BOARD_SIZE = 21;
export const MARHALA_FINISH_POSITION = MARHALA_BOARD_SIZE;

/** Where both teams begin: station 1, «البداية». */
export const MARHALA_START_POSITION = 1;

function secondsFromEnv(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

/**
 * One question clock, the same for every difficulty: the risk a team elects is
 * the movement range, never the time. Owner decision 2026-12-18: 60 seconds.
 */
export const MARHALA_QUESTION_SECONDS = secondsFromEnv(
  'MARHALA_QUESTION_SECONDS',
  60,
);

/** «وش تختارون؟» — after this the server picks «متوسط» for the team. */
export const MARHALA_DIFFICULTY_SECONDS = secondsFromEnv(
  'MARHALA_DIFFICULTY_SECONDS',
  20,
);

/** «ارموا النرد» — after this the dice roll by themselves. */
export const MARHALA_ROLL_SECONDS = secondsFromEnv('MARHALA_ROLL_SECONDS', 5);

/** The difficulty an unanswered choice falls back to. */
export const MARHALA_DEFAULT_DIFFICULTY = 'medium' as const;

/**
 * How long the room's screen narrates a move, so the next team's clock starts
 * when the token has stopped rather than under it. The frontend replay uses the
 * same numbers (`marhala.presentation.ts`).
 */
export const MARHALA_DICE_MS = 1100;
export const MARHALA_STEP_MS = 320;
export const MARHALA_LADDER_MS = 1200;
export const MARHALA_SLIDE_MS = 1300;
export const MARHALA_MOVE_SETTLE_MS = 1600;

// Difficulty is content metadata and is owned by World Content; the board only
// says what each one is worth in movement.
export { MARHALA_DIFFICULTIES } from '../../world-content/domain/marhala-content.policy';
export type { MarhalaDifficulty } from '../../world-content/domain/marhala-content.policy';

/**
 * What each difficulty can move, inclusive (§17.3).
 *
 * The ranges overlap on purpose. Hard is not simply better: a wide range near a
 * slide cluster is a liability, which is the whole strategic decision.
 */
export const MARHALA_MOVEMENT_RANGES: Readonly<
  Record<MarhalaDifficulty, { min: number; max: number }>
> = {
  easy: { min: 1, max: 2 },
  medium: { min: 2, max: 4 },
  hard: { min: 4, max: 6 },
};

export type MarhalaTileKind = 'normal' | 'boost' | 'trap' | 'finish';

/**
 * The board drawn in the batch-5 reference. Two ladders and four slides, every
 * one joining stations in neighbouring rows on a diagonal. There are no save
 * points: a slide ends where it is drawn, nothing more.
 *
 * A ladder or slide is a *source* whose destination is never itself a source,
 * so an effect can never chain into another. `validateMarhalaBoard` proves that
 * rather than trusting it.
 */
export const MARHALA_BOOSTS: Readonly<Record<number, number>> = {
  6: 11,
  10: 17,
};

export const MARHALA_TRAPS: Readonly<Record<number, number>> = {
  12: 5,
  13: 3,
  16: 11,
  18: 9,
};

/** Every tile has exactly one identity. */
export function marhalaTileKind(position: number): MarhalaTileKind {
  if (position >= MARHALA_FINISH_POSITION) return 'finish';
  if (position in MARHALA_BOOSTS) return 'boost';
  if (position in MARHALA_TRAPS) return 'trap';
  return 'normal';
}

/** Where a tile sends a team, or the same position when it sends them nowhere. */
export function marhalaTileDestination(position: number): number {
  if (position >= MARHALA_FINISH_POSITION) return MARHALA_FINISH_POSITION;
  return MARHALA_BOOSTS[position] ?? MARHALA_TRAPS[position] ?? position;
}

/**
 * Row (0 = bottom) and column (0 = the start side) of a station on the
 * serpentine. The middle row runs the other way, so its column is mirrored.
 */
export function marhalaStationCell(position: number): {
  row: number;
  column: number;
} {
  const index = position - 1;
  const row = Math.floor(index / MARHALA_ROW_LENGTH);
  const offset = index % MARHALA_ROW_LENGTH;
  return {
    row,
    column: row % 2 === 0 ? offset : MARHALA_ROW_LENGTH - 1 - offset,
  };
}

/** The base landings a difficulty could produce from here, before tile effects. */
export function marhalaPossibleLandings(
  from: number,
  difficulty: MarhalaDifficulty,
): number[] {
  const { min, max } = MARHALA_MOVEMENT_RANGES[difficulty];
  const landings: number[] = [];
  for (let step = min; step <= max; step += 1) {
    landings.push(Math.min(from + step, MARHALA_FINISH_POSITION));
  }
  return [...new Set(landings)];
}

export interface MarhalaBoardProblem {
  code: string;
  message: string;
}

/**
 * Prove the configuration obeys its own invariants.
 *
 * Run as a test rather than at boot: this is a design-time contract, and a
 * playtest edit that breaks it should fail the build, not a live match.
 */
export function validateMarhalaBoard(): MarhalaBoardProblem[] {
  const problems: MarhalaBoardProblem[] = [];
  const boosts = Object.keys(MARHALA_BOOSTS).map(Number);
  const traps = Object.keys(MARHALA_TRAPS).map(Number);
  const sources = [...boosts, ...traps];

  if (MARHALA_BOARD_SIZE % MARHALA_ROW_LENGTH !== 0) {
    problems.push({
      code: 'MARHALA_ROWS_UNEVEN',
      message: `${MARHALA_BOARD_SIZE} stations do not fill rows of ${MARHALA_ROW_LENGTH}`,
    });
  }

  for (const source of sources) {
    if (source <= MARHALA_START_POSITION || source >= MARHALA_FINISH_POSITION) {
      problems.push({
        code: 'MARHALA_TILE_OUT_OF_RANGE',
        message: `Tile ${source} must lie strictly between the start and the finish`,
      });
    }
  }

  // One identity per tile: nothing may be both a ladder and a slide.
  for (const shared of boosts.filter((source) => traps.includes(source))) {
    problems.push({
      code: 'MARHALA_TILE_AMBIGUOUS',
      message: `Tile ${shared} is both a ladder and a slide`,
    });
  }

  const links: Array<[number, number, 'boost' | 'trap']> = [
    ...Object.entries(MARHALA_BOOSTS).map(
      ([from, to]) =>
        [Number(from), Number(to), 'boost'] as [number, number, 'boost'],
    ),
    ...Object.entries(MARHALA_TRAPS).map(
      ([from, to]) =>
        [Number(from), Number(to), 'trap'] as [number, number, 'trap'],
    ),
  ];
  for (const [source, target, kind] of links) {
    // A destination that is itself a source would chain one effect into another.
    if (sources.includes(target)) {
      problems.push({
        code: 'MARHALA_TILE_CHAINS',
        message: `Tile ${source} sends a team to ${target}, which is itself a special tile`,
      });
    }
    if (target <= 0 || target >= MARHALA_FINISH_POSITION) {
      problems.push({
        code: 'MARHALA_DESTINATION_OUT_OF_RANGE',
        message: `Tile ${source} must send a team to a station on the board, not the finish`,
      });
    }
    if (kind === 'boost' ? target <= source : target >= source) {
      problems.push({
        code: 'MARHALA_LINK_WRONG_WAY',
        message: `Tile ${source} is a ${kind === 'boost' ? 'ladder' : 'slide'} but goes ${kind === 'boost' ? 'down' : 'up'}`,
      });
    }
    // Every link is drawn on a diagonal between neighbouring rows, so none
    // passes over a third station.
    const a = marhalaStationCell(source);
    const b = marhalaStationCell(target);
    if (Math.abs(a.row - b.row) !== 1 || a.column === b.column) {
      problems.push({
        code: 'MARHALA_LINK_NOT_DIAGONAL',
        message: `Tile ${source} → ${target} is not a diagonal between neighbouring rows`,
      });
    }
  }

  if (marhalaTileKind(MARHALA_FINISH_POSITION) !== 'finish') {
    problems.push({
      code: 'MARHALA_FINISH_MISCONFIGURED',
      message: `Position ${MARHALA_FINISH_POSITION} must be the finish`,
    });
  }
  if (marhalaTileKind(MARHALA_START_POSITION) !== 'normal') {
    problems.push({
      code: 'MARHALA_START_IS_SPECIAL',
      message: 'The start station must be a plain station',
    });
  }

  return problems;
}

/**
 * How long the room's screen spends on a move: the dice, one hop per station,
 * the ladder or slide, then a beat to read where the token stopped.
 */
export function marhalaMoveRevealMs(input: {
  movement: number;
  tile?: MarhalaTileKind;
}): number {
  const effect =
    input.tile === 'boost'
      ? MARHALA_LADDER_MS
      : input.tile === 'trap'
        ? MARHALA_SLIDE_MS
        : 0;
  return (
    MARHALA_DICE_MS +
    Math.max(0, input.movement) * MARHALA_STEP_MS +
    effect +
    MARHALA_MOVE_SETTLE_MS
  );
}

/**
 * The movement a correct answer buys, decided by the server.
 *
 * Deliberately **deterministic from a seed** rather than `Math.random()`, which is
 * the same choice `MatchContentSelector` already makes and for the same reason: a
 * duplicated or replayed command must produce the *same* roll, so a lost
 * acknowledgement cannot move a team twice or move it a different distance the
 * second time. Seeded by the runtime, the turn and the difficulty, so consecutive
 * turns are independent while any one turn is reproducible.
 *
 * A small FNV-1a hash restated here rather than imported: the mechanic domain keeps
 * no import edge into the Match module, exactly as Bomb's content bounds are
 * restated rather than reaching into the legacy question module.
 */
export function marhalaMovementRoll(
  seed: string,
  difficulty: MarhalaDifficulty,
): number {
  const { min, max } = MARHALA_MOVEMENT_RANGES[difficulty];
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  // One xorshift step, so short seeds that differ by a character do not produce
  // neighbouring rolls.
  state ^= state << 13;
  state >>>= 0;
  state ^= state >>> 17;
  state ^= state << 5;
  state >>>= 0;
  return min + (state % (max - min + 1));
}

/** The seed for one team's roll on one turn, stable across retries. */
export function marhalaRollSeed(input: {
  runtimeId: string;
  turnNumber: number;
  teamId: string;
  difficulty: MarhalaDifficulty;
}): string {
  return `${input.runtimeId}:${input.turnNumber}:${input.teamId}:${input.difficulty}`;
}
