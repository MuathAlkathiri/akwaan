/**
 * Reading the "المرحلة" runtime projection, and the board it is played on.
 *
 * The server owns the race: the roll, the landing, the tile it resolves to, the
 * winner. This module owns the *presentation* of what the server already decided —
 * where each tile sits on a 3×7 serpentine, which tiles a band could reach, and in
 * what order a committed turn should be replayed for the room.
 *
 * Two rules keep that honest. Nothing here resolves gameplay: a boost's
 * destination is read from the committed turn, never chained or recomputed, and no
 * function here can produce a roll. And nothing here is a second source of truth
 * for state: positions, availability, the selected band, the prompt and the result
 * are read straight off the projection the server sent to *this* actor.
 */

import { authoredText, type AuthoredText } from "../authored-text";

export const MARHALA_MODE_KEY = "marhala";
export const MARHALA_CHALLENGE_NAME = "المرحلة";
export const MARHALA_START_POSITION = 1;
export const MARHALA_FINISH_POSITION = 21;
/** Three rows of seven, which is what makes the serpentine a serpentine. */
export const MARHALA_ROW_LENGTH = 7;
export const MARHALA_ROW_COUNT = 3;

export type MarhalaPhase =
  | "difficulty-choice"
  | "question-pending"
  | "question"
  | "rolling"
  | "completed";

export type MarhalaDifficulty = "easy" | "medium" | "hard";

export type MarhalaTileKind = "normal" | "boost" | "trap" | "finish";

/**
 * The batch-5 board (21 stations, no save points), as a presentation contract.
 *
 * The same table the runtime resolves with, mirrored here so the board can *show*
 * which tiles are rewards and which are hazards before anyone commits to a band.
 * It is deliberately never used to resolve a landing — a turn's `tile` and
 * `finalLanding` always come from the server — so a drift between the two can
 * mislabel a tile but can never change where a token actually goes.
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

/**
 * How the room's screen narrates a move. The server's twin
 * (`marhala-board.ts`) starts the next team's clock after the same beat.
 */
export const MARHALA_DICE_MS = 1100;
export const MARHALA_STEP_MS = 320;
export const MARHALA_LADDER_MS = 1200;
export const MARHALA_SLIDE_MS = 1300;
export const MARHALA_QUESTION_MS = 60_000;
export const MARHALA_DIFFICULTY_MS = 20_000;
export const MARHALA_ROLL_MS = 5_000;

/** The three bands a team may elect, with the movement each can buy. */
export const MARHALA_BANDS: ReadonlyArray<{
  difficulty: MarhalaDifficulty;
  label: string;
  min: number;
  max: number;
}> = [
  { difficulty: "easy", label: "سهل", min: 1, max: 2 },
  { difficulty: "medium", label: "متوسط", min: 2, max: 4 },
  { difficulty: "hard", label: "صعب", min: 4, max: 6 },
];

export const MARHALA_DIFFICULTY_LABEL: Readonly<
  Record<MarhalaDifficulty, string>
> = { easy: "سهل", medium: "متوسط", hard: "صعب" };

/**
 * A serpentine of any size. The Match always plays the default one; the solo
 * trial draws a shorter one with the same pieces.
 */
export interface MarhalaBoardSpec {
  length: number;
  rowLength: number;
  boosts: Readonly<Record<number, number>>;
  traps: Readonly<Record<number, number>>;
}

export const MARHALA_BOARD_SPEC: MarhalaBoardSpec = {
  length: MARHALA_FINISH_POSITION,
  rowLength: MARHALA_ROW_LENGTH,
  boosts: MARHALA_BOOSTS,
  traps: MARHALA_TRAPS,
};

export function marhalaTileKind(
  position: number,
  spec: MarhalaBoardSpec = MARHALA_BOARD_SPEC,
): MarhalaTileKind {
  if (position >= spec.length) return "finish";
  if (spec.boosts[position] !== undefined) return "boost";
  if (spec.traps[position] !== undefined) return "trap";
  return "normal";
}

/** Where a tile sends a team, which for most tiles is nowhere. */
export function marhalaTileDestination(
  position: number,
  spec: MarhalaBoardSpec = MARHALA_BOARD_SPEC,
): number {
  if (position >= spec.length) return spec.length;
  return spec.boosts[position] ?? spec.traps[position] ?? position;
}

export interface MarhalaTile {
  position: number;
  /** 1 at the bottom of the board, 3 at the top. */
  row: number;
  /** 1 on the start side (the right, in Arabic reading order), 7 on the far side. */
  column: number;
  kind: MarhalaTileKind;
  /** The tile this one sends a team to, or the tile itself when it sends none. */
  destination: number;
}

/**
 * Every tile, in path order, with its place on the grid.
 *
 * The single source of board geometry: rendering and animation both read this, so
 * a tile cannot sit in one place on screen and another in the movement path.
 *
 * The path snakes — row 1 left to right, row 2 right to left, and so on — which is
 * what keeps 1 → 21 one continuous line. Because each row reverses, the step
 * across a row end (7 → 8, 14 → 15) is a move straight up rather than a jump
 * across the board.
 */
export function marhalaBoardTiles(spec: MarhalaBoardSpec): MarhalaTile[] {
  return Array.from({ length: spec.length }, (_unused, index) => {
    const position = index + 1;
    const rowIndex = Math.floor(index / spec.rowLength);
    const offset = index % spec.rowLength;
    return {
      position,
      row: rowIndex + 1,
      column: rowIndex % 2 === 0 ? offset + 1 : spec.rowLength - offset,
      kind: marhalaTileKind(position, spec),
      destination: marhalaTileDestination(position, spec),
    };
  });
}

/** The Match's own board. */
export const MARHALA_BOARD: readonly MarhalaTile[] =
  marhalaBoardTiles(MARHALA_BOARD_SPEC);

/** The rows as they are drawn: the finish row first, the start row last. */
export function marhalaBoardRows(): MarhalaTile[][] {
  return [3, 2, 1].map((row) =>
    MARHALA_BOARD.filter((tile) => tile.row === row).sort(
      (left, right) => left.column - right.column,
    ),
  );
}

/** One special tile's connection, source to the destination it actually has. */
export interface MarhalaRoute {
  from: number;
  to: number;
  kind: "boost" | "trap";
}

/**
 * Every route the board should draw, read off the tiles themselves.
 *
 * Deliberately derived from the tiles passed in rather than from the module
 * tables, so the board renders whatever configuration it is handed and a test can
 * prove it by handing it a different one. A tile that sends a team nowhere
 * contributes no route.
 */
export function marhalaRoutes(
  tiles: readonly MarhalaTile[] = MARHALA_BOARD,
): MarhalaRoute[] {
  return tiles
    .filter(
      (tile) =>
        (tile.kind === "boost" || tile.kind === "trap") &&
        tile.destination !== tile.position,
    )
    .map((tile) => ({
      from: tile.position,
      to: tile.destination,
      kind: tile.kind as "boost" | "trap",
    }));
}

export function marhalaTileAt(position: number): MarhalaTile | undefined {
  return MARHALA_BOARD.find((tile) => tile.position === position);
}

/**
 * Every base landing a band could produce from here.
 *
 * Presentation only, and deliberately not a prediction: it is the whole *range*
 * the band can roll, so the room can weigh a boost two tiles ahead against a trap
 * three tiles ahead. Which value comes up is the server's, and is unknown until a
 * correct answer resolves.
 *
 * Anything at or beyond the finish is the finish — the board has no tile 22.
 */
export function marhalaPossibleLandings(
  from: number,
  range: { min: number; max: number },
  finish: number = MARHALA_FINISH_POSITION,
): number[] {
  const landings = new Set<number>();
  for (let movement = range.min; movement <= range.max; movement += 1) {
    landings.add(Math.min(from + movement, finish));
  }
  return [...landings].sort((left, right) => left - right);
}

/** One resolved turn, exactly as the runtime recorded it. */
export interface MarhalaTurn {
  turnNumber: number;
  teamId: string;
  difficulty: MarhalaDifficulty;
  correct: boolean;
  resolvedBy: "answer" | "timeout";
  /** What the team sent. `null` when the clock ran out with nothing submitted. */
  submittedAnswer?: string | null;
  /** The canonical answer, present only because the turn already resolved. */
  correctAnswer?: string;
  /** The choice the team sent on a multiple-choice question; `null` on timeout. */
  submittedOptionId?: string | null;
  /** The right choice, present only because the turn already resolved. */
  correctOptionId?: string;
  movement?: number;
  /** Where the move started (recorded since batch 5). */
  fromPosition?: number;
  baseLanding?: number;
  tile?: MarhalaTileKind;
  finalLanding?: number;
  resolvedAt?: string;
}

/** The question a resolved turn answered, as its reveal shows it. */
export interface MarhalaRevealQuestion {
  prompt?: AuthoredText;
  options?: MarhalaOption[];
  media?: MarhalaMedia;
}

export interface MarhalaResult {
  winnerTeamId: string | null;
  endedBy: "finish" | "content-exhausted";
  positions: Record<string, number>;
  turnsPlayed: number;
}

/**
 * One step of replaying a committed turn.
 *
 * The backend resolves answer, roll, landing and tile effect atomically, and it
 * should stay that way — so the sequence the room sees is built here, from the
 * committed record, and is pure presentation. No frame can change a position the
 * server did not already commit.
 */
export type MarhalaFrame =
  /**
   * The answer truth, before anything moves.
   *
   * It leads every replay because a room cannot read a movement it has not been
   * told the reason for — and a wrong answer moves nothing at all, so without
   * this beat it would resolve invisibly.
   */
  | { kind: "answer"; turn: MarhalaTurn }
  /** "+4": the roll, before the token moves. */
  | { kind: "reveal"; movement: number; from: number }
  /** One tile of walking, so movement reads as travel rather than teleporting. */
  | { kind: "step"; position: number; index: number; total: number }
  /** The base landing, held briefly before any tile effect fires. */
  | { kind: "base"; position: number; tile: MarhalaTileKind }
  /** The boost or trap reacting, named before the token arrives. */
  | { kind: "effect"; tile: "boost" | "trap"; from: number; to: number }
  /** Where the team actually is now, which the projection already said. */
  | { kind: "settled"; position: number };

/**
 * The replay of one committed turn, from a known starting tile.
 *
 * `from` is required rather than derived: a turn that reaches the finish records
 * its base landing clamped to 21, so subtracting the roll would invent a starting
 * tile. The caller passes the position it was already displaying, and a caller
 * that has none — a fresh mount, a reconnect mid-turn — gets no frames and shows
 * the authoritative position instead.
 */
export function marhalaTurnFrames(
  turn: MarhalaTurn,
  from: number,
): MarhalaFrame[] {
  const answerFrame: MarhalaFrame = { kind: "answer", turn };
  // A wrong or timed-out turn still resolved: it earns the answer beat, and
  // then stops, because nothing moved.
  if (!turn.correct || turn.movement === undefined) return [answerFrame];
  const base = Math.min(
    turn.baseLanding ?? from + turn.movement,
    MARHALA_FINISH_POSITION,
  );
  const frames: MarhalaFrame[] = [
    answerFrame,
    { kind: "reveal", movement: turn.movement, from },
  ];
  // One frame per tile walked, capped at the finish: the board has no tile 22,
  // so an overshoot walks to 16 and stops there.
  const walked: number[] = [];
  for (let position = from + 1; position <= base; position += 1) {
    walked.push(position);
  }
  walked.forEach((position, index) =>
    frames.push({
      kind: "step",
      position,
      index: index + 1,
      total: walked.length,
    }),
  );
  const tile = turn.tile ?? "normal";
  frames.push({ kind: "base", position: base, tile });
  const final = Math.min(turn.finalLanding ?? base, MARHALA_FINISH_POSITION);
  // Exactly one effect, from the committed record. A destination that is itself
  // special is never chased: the server already settled where the team ended up.
  if ((tile === "boost" || tile === "trap") && final !== base) {
    frames.push({ kind: "effect", tile, from: base, to: final });
  }
  frames.push({ kind: "settled", position: final });
  return frames;
}

/** The token position each frame is showing, for a player of these frames. */
export function marhalaFramePosition(
  frame: MarhalaFrame,
  fallback: number,
): number {
  switch (frame.kind) {
    case "step":
      return frame.position;
    case "base":
      return frame.position;
    case "effect":
      // The effect is announced while the token still stands on the tile that
      // fired it — the room learns "boost" before the token leaves.
      return frame.from;
    case "settled":
      return frame.position;
    default:
      return fallback;
  }
}

/**
 * The whole projection, read once.
 *
 * A field the server did not send to this actor stays absent rather than becoming
 * a default. In particular there is no helper here that could produce an accepted
 * answer: the projection carries a prompt and never carries answers, so a phone
 * has nothing to leak even if a component asked.
 */
export interface MarhalaMedia {
  type: "none" | "image" | "audio";
  url?: string;
  altText?: string;
}

export interface MarhalaOption {
  id: string;
  label: string;
}

export interface MarhalaView {
  phase: MarhalaPhase;
  activeTeamId: string;
  teamIds: string[];
  positions: Record<string, number>;
  turnNumber: number;
  availableDifficulties: MarhalaDifficulty[];
  movementRanges: Record<MarhalaDifficulty, { min: number; max: number }>;
  selectedDifficulty?: MarhalaDifficulty;
  possibleLandings: number[];
  deadlineAt?: string;
  lastTurn?: MarhalaTurn;
  /** A right answer waiting for «ارموا النرد»: the answer, never the roll. */
  pendingTurn?: MarhalaTurn;
  /** When the one-time «3، 2، 1، يلا!» before the first choice ends. */
  visibleFrom?: string;
  /** The question the last turn answered, for its reveal. */
  revealQuestion?: MarhalaRevealQuestion;
  result?: MarhalaResult;
  prompt?: AuthoredText;
  /**
   * The four choices of a multiple-choice question, already shuffled by the
   * server. Absent on a question drawn before the switch, which keeps its text
   * field. Never carries which choice is right: that arrives on the resolved turn.
   */
  questionOptions?: MarhalaOption[];
  media?: MarhalaMedia;
  actorTeamId?: string | null;
  /** The server's word on whether this actor's team is the one playing. */
  isActiveTeam: boolean;
  /**
   * Which teammate's phone carries the turn: the lobby captain, or whoever the
   * rotation reached. Absent on a race started before turns were assigned.
   */
  assignedParticipantId?: string;
  /**
   * The server's word on whether *this* phone holds the turn. Only the holder
   * elects and answers; the rest of the team coaches. Falls back to the team
   * rule when the server says nothing, as an older race does.
   */
  isAssignedActor: boolean;
  /** Echoed with the holder's commands so a handed-over turn refuses a stale phone. */
  ownAssignmentSequence?: number;
}

const PHASES: readonly MarhalaPhase[] = [
  "difficulty-choice",
  "question-pending",
  "question",
  "rolling",
  "completed",
];

const DIFFICULTIES: readonly MarhalaDifficulty[] = ["easy", "medium", "hard"];

const DEFAULT_RANGES: Record<MarhalaDifficulty, { min: number; max: number }> =
  {
    easy: { min: 1, max: 2 },
    medium: { min: 2, max: 4 },
    hard: { min: 4, max: 6 },
  };

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || !value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

function difficultyOf(value: unknown): MarhalaDifficulty | undefined {
  return DIFFICULTIES.includes(value as MarhalaDifficulty)
    ? (value as MarhalaDifficulty)
    : undefined;
}

export function readMarhalaView(state: Record<string, unknown>): MarhalaView {
  const phase = PHASES.includes(state.phase as MarhalaPhase)
    ? (state.phase as MarhalaPhase)
    : "difficulty-choice";
  const selectedDifficulty = difficultyOf(state.selectedDifficulty);
  return {
    phase,
    activeTeamId: text(state.activeTeamId) ?? "",
    teamIds: parseJson<string[]>(state.teamIdsJson, []),
    positions: parseJson<Record<string, number>>(state.positionsJson, {}),
    turnNumber:
      typeof state.turnNumber === "number" && state.turnNumber > 0
        ? state.turnNumber
        : 1,
    // Availability is the server's alone: a band missing from this list has no
    // unseen content behind it, and no amount of local counting may add it back.
    availableDifficulties: parseJson<string[]>(
      state.availableDifficultiesJson,
      [],
    ).filter((value): value is MarhalaDifficulty =>
      DIFFICULTIES.includes(value as MarhalaDifficulty),
    ),
    movementRanges: {
      ...DEFAULT_RANGES,
      ...parseJson<Partial<typeof DEFAULT_RANGES>>(
        state.movementRangesJson,
        {},
      ),
    },
    ...(selectedDifficulty ? { selectedDifficulty } : {}),
    possibleLandings: parseJson<number[]>(state.possibleLandingsJson, []),
    ...(text(state.deadlineAt) ? { deadlineAt: text(state.deadlineAt) } : {}),
    ...(text(state.visibleFrom) ? { visibleFrom: text(state.visibleFrom) } : {}),
    ...(text(state.revealQuestionJson)
      ? { revealQuestion: parseRevealQuestion(state.revealQuestionJson) }
      : {}),
    ...(text(state.pendingTurnJson)
      ? {
          pendingTurn: parseJson<MarhalaTurn>(
            state.pendingTurnJson,
            undefined as never,
          ),
        }
      : {}),
    ...(text(state.lastTurnJson)
      ? {
          lastTurn: parseJson<MarhalaTurn>(
            state.lastTurnJson,
            undefined as never,
          ),
        }
      : {}),
    ...(text(state.resultJson)
      ? {
          result: parseJson<MarhalaResult>(
            state.resultJson,
            undefined as never,
          ),
        }
      : {}),
    ...(text(state.questionPrompt)
      ? {
          prompt: parseJson<AuthoredText>(
            state.questionPrompt,
            undefined as never,
          ),
        }
      : {}),
    ...(parseMarhalaOptions(state.questionOptionsJson)
      ? { questionOptions: parseMarhalaOptions(state.questionOptionsJson) }
      : {}),
    ...(parseMarhalaMedia(state.questionMediaJson)
      ? { media: parseMarhalaMedia(state.questionMediaJson) }
      : {}),
    actorTeamId: text(state.actorTeamId) ?? null,
    isActiveTeam: state.isActiveTeam === true,
    ...(text(state.assignedParticipantId)
      ? { assignedParticipantId: text(state.assignedParticipantId) }
      : {}),
    isAssignedActor:
      typeof state.isAssignedActor === "boolean"
        ? state.isAssignedActor
        : state.isActiveTeam === true,
    ...(typeof state.ownAssignmentSequence === "number"
      ? { ownAssignmentSequence: state.ownAssignmentSequence }
      : {}),
  };
}

/**
 * `[{ id, label: { ar } }]` flattened to `{ id, label }`. Anything malformed —
 * bad JSON, an empty list, one entry without a string id or Arabic label —
 * reads as no options at all, so the phone falls back to the text field rather
 * than drawing a half-broken grid.
 */
function parseRevealQuestion(value: unknown): MarhalaRevealQuestion {
  const raw = parseJson<Record<string, unknown>>(value, {});
  const options = parseMarhalaOptions(
    Array.isArray(raw.options) ? JSON.stringify(raw.options) : undefined,
  );
  const media = parseMarhalaMedia(
    raw.media ? JSON.stringify(raw.media) : undefined,
  );
  return {
    ...(raw.prompt ? { prompt: raw.prompt as AuthoredText } : {}),
    ...(options ? { options } : {}),
    ...(media ? { media } : {}),
  };
}

function parseMarhalaOptions(value: unknown): MarhalaOption[] | undefined {
  const raw = parseJson<unknown>(value, undefined);
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const options: MarhalaOption[] = [];
  for (const entry of raw) {
    const id = (entry as { id?: unknown } | null)?.id;
    const label = (entry as { label?: { ar?: unknown } } | null)?.label?.ar;
    if (typeof id !== "string" || !id || typeof label !== "string" || !label) {
      return undefined;
    }
    options.push({ id, label });
  }
  return options;
}

function parseMarhalaMedia(value: unknown): MarhalaMedia | undefined {
  const raw = parseJson<Partial<MarhalaMedia> | undefined>(value, undefined);
  if (
    raw &&
    (raw.type === "image" || raw.type === "audio") &&
    typeof raw.url === "string" &&
    raw.url.trim().length > 0
  ) {
    return {
      type: raw.type,
      url: raw.url.trim(),
      ...(typeof raw.altText === "string" && raw.altText.trim().length > 0
        ? { altText: raw.altText.trim() }
        : {}),
    };
  }
  return undefined;
}

/** The active question's media, if any. */
export function marhalaMedia(view: MarhalaView): MarhalaMedia | undefined {
  return view.media;
}

/** The prompt, ready to render, or the line shown while the server draws one. */
export function marhalaPromptText(view: MarhalaView): string {
  return authoredText(view.prompt, "جارٍ تجهيز السؤال…");
}

/** Where a team's token stands, defaulting to the start rather than to nothing. */
export function marhalaPositionOf(view: MarhalaView, teamId: string): number {
  const position = view.positions[teamId];
  return typeof position === "number" ? position : MARHALA_START_POSITION;
}

/** Whether a band may be elected right now, per the server's availability. */
export function marhalaBandAvailable(
  view: MarhalaView,
  difficulty: MarhalaDifficulty,
): boolean {
  return view.availableDifficulties.includes(difficulty);
}

/**
 * The three bands with what each could reach from the active team's tile.
 *
 * Every band is listed whether or not it is available, because a band the catalog
 * has run out of is information the room needs — hiding it would look like the
 * mechanic only ever had two.
 */
/**
 * How bold a band is, relative to the other two.
 *
 * Ranked from the movement ranges the server actually sent rather than hardcoded
 * per difficulty, so a rebalance in `MARHALA_MOVEMENT_RANGES` re-ranks the room's
 * reading of the choice instead of leaving a stale caption behind. Ordering is by
 * how far the band can reach, which is what the risk is made of.
 */
/**
 * Every movement value a band can actually produce, in order.
 *
 * The one source the roll presentation is allowed to reel through. It is derived
 * from the same range the difficulty panel shows — which is the server's
 * `movementRanges`, defaulted from `MARHALA_MOVEMENT_RANGES` — so the animation
 * can never offer the room a number the mechanic cannot produce, and a rebalance
 * changes the reel without anyone editing it.
 *
 * Deliberately not a probability: the reel shows *which* values are possible, and
 * says nothing about how likely any of them is. The runtime publishes no
 * distribution and this must not imply one.
 */
export function marhalaBandValues(range: {
  min: number;
  max: number;
}): number[] {
  const values: number[] = [];
  for (let value = range.min; value <= range.max; value += 1) {
    values.push(value);
  }
  return values;
}

export type MarhalaBandRisk = "steady" | "balanced" | "bold";

export function marhalaBandRisk(
  difficulty: MarhalaDifficulty,
  ranges: Record<MarhalaDifficulty, { min: number; max: number }>,
): MarhalaBandRisk {
  const ordered = [...DIFFICULTIES].sort(
    (left, right) => ranges[left].max - ranges[right].max,
  );
  if (difficulty === ordered[0]) return "steady";
  if (difficulty === ordered[ordered.length - 1]) return "bold";
  return "balanced";
}

/**
 * The three bands a team may elect.
 *
 * Deliberately carries the movement range and nothing about where that movement
 * would land. Which tiles a band could reach is a *prediction*, and showing it
 * before the question settles the room's argument for them — the uncertainty is
 * the mechanic. The range is the risk being elected, so it stays.
 *
 * Every band is listed whether or not it is available, because a band the catalog
 * has run out of is information the room needs — hiding it would look like the
 * mechanic only ever had two.
 */
export function marhalaBandPreviews(view: MarhalaView): Array<{
  difficulty: MarhalaDifficulty;
  label: string;
  range: { min: number; max: number };
  risk: MarhalaBandRisk;
  available: boolean;
}> {
  return MARHALA_BANDS.map((band) => {
    const range = view.movementRanges[band.difficulty] ?? {
      min: band.min,
      max: band.max,
    };
    return {
      difficulty: band.difficulty,
      label: band.label,
      range,
      risk: marhalaBandRisk(band.difficulty, view.movementRanges),
      available: marhalaBandAvailable(view, band.difficulty),
    };
  });
}

/**
 * Where the room's screen is in narrating a resolved turn, from the time
 * since it resolved — a pure function of the server's clock, so every screen
 * that looks at the same turn is on the same beat, and a screen that loads
 * mid-move picks it up where it is.
 *
 * A miss holds its reveal for `RESOLUTION_REVEAL_MS`. A move runs: the dice,
 * one hop per station, the ladder or slide, a beat to read where the token
 * stopped. `undefined` once it is over.
 */
export type MarhalaBeat =
  | { kind: "miss"; turn: MarhalaTurn }
  | { kind: "dice"; turn: MarhalaTurn; from: number; base: number }
  | {
      kind: "hop";
      turn: MarhalaTurn;
      from: number;
      base: number;
      /** 1-based: the station this hop reaches is `from + step`. */
      step: number;
    }
  | {
      kind: "effect";
      turn: MarhalaTurn;
      from: number;
      base: number;
      tile: "boost" | "trap";
      to: number;
    }
  | {
      kind: "settled";
      turn: MarhalaTurn;
      from: number;
      base: number;
      to: number;
    };

const MISS_REVEAL_MS = 3_000;
const SETTLE_MS = 1_600;

export function marhalaMoveFrom(turn: MarhalaTurn): number {
  if (typeof turn.fromPosition === "number") return turn.fromPosition;
  const base = turn.baseLanding ?? MARHALA_START_POSITION;
  return Math.max(MARHALA_START_POSITION, base - (turn.movement ?? 0));
}

/** How long a resolved turn is narrated, in milliseconds. */
export function marhalaTurnBeatMs(turn: MarhalaTurn): number {
  if (!turn.correct || turn.movement === undefined) return MISS_REVEAL_MS;
  const effect =
    turn.tile === "boost"
      ? MARHALA_LADDER_MS
      : turn.tile === "trap"
        ? MARHALA_SLIDE_MS
        : 0;
  return MARHALA_DICE_MS + turn.movement * MARHALA_STEP_MS + effect + SETTLE_MS;
}

export function marhalaBeatAt(
  turn: MarhalaTurn | undefined,
  elapsedMs: number | undefined,
): MarhalaBeat | undefined {
  if (!turn || elapsedMs === undefined || !Number.isFinite(elapsedMs))
    return undefined;
  if (elapsedMs < 0 || elapsedMs >= marhalaTurnBeatMs(turn)) return undefined;
  if (!turn.correct || turn.movement === undefined) {
    return { kind: "miss", turn };
  }
  const from = marhalaMoveFrom(turn);
  const base = Math.min(
    turn.baseLanding ?? from + turn.movement,
    MARHALA_FINISH_POSITION,
  );
  const walked = Math.max(0, base - from);
  const to = Math.min(turn.finalLanding ?? base, MARHALA_FINISH_POSITION);
  if (elapsedMs < MARHALA_DICE_MS) return { kind: "dice", turn, from, base };
  const hopping = elapsedMs - MARHALA_DICE_MS;
  if (hopping < walked * MARHALA_STEP_MS) {
    return {
      kind: "hop",
      turn,
      from,
      base,
      step: Math.floor(hopping / MARHALA_STEP_MS) + 1,
    };
  }
  const tile = turn.tile;
  const effectMs =
    tile === "boost" ? MARHALA_LADDER_MS : tile === "trap" ? MARHALA_SLIDE_MS : 0;
  if (
    (tile === "boost" || tile === "trap") &&
    to !== base &&
    hopping < walked * MARHALA_STEP_MS + effectMs
  ) {
    return { kind: "effect", turn, from, base, tile, to };
  }
  return { kind: "settled", turn, from, base, to };
}

/** Where a team's token stands at a beat. */
export function marhalaBeatPosition(beat: MarhalaBeat): number | undefined {
  switch (beat.kind) {
    case "dice":
      return beat.from;
    case "hop":
      return Math.min(beat.from + beat.step, beat.base);
    case "effect":
    case "settled":
      return beat.to;
    default:
      return undefined;
  }
}

/** «خطوة»، «خطوتين»، «3 خطوات»، «12 خطوة». */
export function marhalaSteps(count: number): string {
  if (count === 1) return "خطوة";
  if (count === 2) return "خطوتين";
  if (count >= 3 && count <= 10) return `${count} خطوات`;
  return `${count} خطوة`;
}

