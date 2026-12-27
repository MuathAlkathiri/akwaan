import type { GameplayRuntimeSnapshot } from "../model";

/** «رسمسح» as the screens read it. The server's own key and command names. */
export const ERASER_MODE_KEY = "eraser";
export const ERASER_CHALLENGE_NAME = "رسمسح";
export const ERASER_PICK_COMMAND = "pick-eraser-word";
export const ERASER_GUESS_COMMAND = "guess-eraser-word";
export const ERASER_ADVANCE_COMMAND = "advance-eraser";

/** What the rival may take in a round. */
export const ERASER_BLOCKS_PER_ROUND = 20;
/** The longest guess the server reads. */
export const ERASER_GUESS_LENGTH = 40;

export type EraserRole = "drawer" | "eraser" | "guesser" | "watcher";

export interface EraserRound {
  roundIndex: number;
  form: "player" | "character";
  drawTeamId: string;
  eraseTeamId: string;
  drawerId: string | null;
  eraserId: string | null;
  word: string | null;
  guessedBy: string | null;
  elapsedMs: number | null;
  points: Record<string, number>;
  noPoints?: "interrupted" | "no-drawing";
}

export interface EraserView {
  phase:
    | "preparing"
    | "gathering"
    | "choosing"
    | "drawing"
    | "revealed"
    | "completed";
  form: "player" | "character";
  roundIndex: number;
  roundCount: number;
  attempt: number;
  restarted: boolean;
  teamIds: string[];
  drawTeamId?: string;
  eraseTeamId?: string;
  drawerId?: string;
  eraserId?: string;
  visibleFrom?: string;
  choosingUntil?: string;
  endsAt?: string;
  roundSeconds: number;
  /** One place for each letter, only the first filled. None at all until the last seconds. */
  letters: (string | null)[];
  guesses: { by: string; text: string }[];
  actorTeamId?: string;
  role?: EraserRole;
  holdsGuard: boolean;
  /** The drawer's two words, while choosing. */
  offer: string[];
  /** Only the drawer's phone and the rival eraser's are ever sent it. */
  word?: string;
  accepted: string[];
  reveal?: EraserRound;
}

function json<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return (JSON.parse(value) as T) ?? fallback;
  } catch {
    return fallback;
  }
}
const text = (value: unknown): string | undefined =>
  typeof value === "string" && value ? value : undefined;

export function readEraserView(
  state: GameplayRuntimeSnapshot["modeState"],
): EraserView {
  return {
    phase: (text(state.phase) ?? "preparing") as EraserView["phase"],
    form: state.form === "character" ? "character" : "player",
    roundIndex: Number(state.roundIndex ?? 0),
    roundCount: Number(state.roundCount ?? 4),
    attempt: Number(state.attempt ?? 0),
    restarted: state.restarted === true,
    teamIds: json<string[]>(state.teamIdsJson, []),
    drawTeamId: text(state.drawTeamId),
    eraseTeamId: text(state.eraseTeamId),
    drawerId: text(state.drawerId),
    eraserId: text(state.eraserId),
    visibleFrom: text(state.visibleFrom),
    choosingUntil: text(state.choosingUntil),
    endsAt: text(state.endsAt),
    roundSeconds: Number(state.roundSeconds ?? 60),
    letters: json<(string | null)[]>(state.lettersJson, []),
    guesses: json<EraserView["guesses"]>(state.guessesJson, []),
    actorTeamId: text(state.actorTeamId),
    role: text(state.role) as EraserRole | undefined,
    holdsGuard: state.holdsGuard === true,
    offer: json<string[]>(state.offerJson, []),
    word: text(state.word),
    accepted: json<string[]>(state.acceptedJson, []),
    reveal: json<EraserRound | undefined>(state.revealJson, undefined),
  };
}

/** «نقطة»، «نقطتين»، «3 نقاط». */
export function eraserPointsLabel(points: number): string {
  if (points === 0) return "بدون نقاط";
  if (points === 1) return "نقطة";
  return points === 2 ? "نقطتين" : `${points} نقاط`;
}

/** What a right guess pays this many milliseconds into the drawing. */
export function eraserWorthLine(elapsedMs: number): string {
  if (elapsedMs <= 25_000) return "الحين بـ3 نقاط";
  return elapsedMs <= 45_000 ? "الحين بنقطتين" : "الحين بنقطة";
}

function secondsLabel(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1000));
  if (seconds === 1) return "ثانية";
  if (seconds === 2) return "ثانيتين";
  return `${seconds} ${seconds <= 10 ? "ثواني" : "ثانية"}`;
}

/** What happened to the word, said to the whole room. */
export function eraserRoundLine(
  round: EraserRound,
  names: { drawTeam: string; eraseTeam: string },
): string {
  if (round.noPoints === "interrupted")
    return "انقطع الاتصال، والجولة بدون نقاط";
  if (round.noPoints === "no-drawing") return "ما انرسم شي، والجولة بدون نقاط";
  return round.guessedBy && round.elapsedMs !== null
    ? `${names.drawTeam} عرفوها في ${secondsLabel(round.elapsedMs)}`
    : `ما عرفوها، والنقطة عند ${names.eraseTeam}`;
}
