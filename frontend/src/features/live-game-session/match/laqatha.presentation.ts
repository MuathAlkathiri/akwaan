export const LAQATHA_MODE_KEY = "laqatha";
export const LAQATHA_CHALLENGE_NAME = "القطها";
/** The claimant's answer window (LAQATHA_CLAIM_SECONDS on the server). */
export const LAQATHA_CLAIM_MS = 25_000;
/** One clue's window (LAQATHA_REVEAL_SECONDS on the server). */
export const LAQATHA_CLUE_MS = 10_000;
/** The command that moves past a resolved movie. */
export const LAQATHA_ADVANCE_COMMAND = "advance-laqatha";

export interface LaqathaClueView {
  order: number;
  value: number;
  modality: "text" | "image" | "audio";
  text?: { ar: string; en?: string };
  media?: { type: string; assets: Array<{ url: string; altText?: string }> };
}

export interface LaqathaView {
  phase: "preparing" | "revealing" | "claiming" | "resolved" | "completed";
  questionIndex: number;
  questionCount: number;
  revealedClueCount: number;
  currentReward: number;
  clues: LaqathaClueView[];
  claimOwnerTeamId?: string;
  /** The one player who grabbed and types the answer. */
  claimOwnerParticipantId?: string;
  failedTeamIds: string[];
  /** What a team that already missed this movie wrote, judged wrong. */
  failedAnswers: Record<string, string>;
  deadlineAt?: string;
  /** The first movie's clue 1 opens here, behind the 3-2-1 count. */
  visibleFrom?: string;
  canClaim: boolean;
  canSubmit: boolean;
  attemptUsed: boolean;
  /** The phone's own team, projected only to phones; absent on the shared screen. */
  actorTeamId?: string;
  reveal?: {
    answers?: Record<string, string | null>;
    resolvedAt?: string;
    title: string;
    winnerTeamId: string | null;
    solvedAtClue: number | null;
    points: Record<string, number>;
    failedTeamIds: string[];
    clues: LaqathaClueView[];
  };
  result?: {
    winnerTeamId: string | null;
    tie: boolean;
    points: Record<string, number>;
  };
}

const json = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export function readLaqathaView(
  state: Record<string, string | number | boolean | null>,
): LaqathaView {
  return {
    phase: String(state.phase ?? "preparing") as LaqathaView["phase"],
    questionIndex: Number(state.currentQuestionIndex ?? 0),
    questionCount: Number(state.questionCount ?? 3),
    revealedClueCount: Number(state.revealedClueCount ?? 1),
    currentReward: Number(state.currentReward ?? 5),
    clues: json<LaqathaClueView[]>(state.cluesJson, []),
    ...(typeof state.claimOwnerTeamId === "string"
      ? { claimOwnerTeamId: state.claimOwnerTeamId }
      : {}),
    ...(typeof state.claimOwnerParticipantId === "string"
      ? { claimOwnerParticipantId: state.claimOwnerParticipantId }
      : {}),
    failedTeamIds: json<string[]>(state.failedTeamIdsJson, []),
    failedAnswers: json<Record<string, string>>(state.failedAnswersJson, {}),
    ...(typeof state.deadlineAt === "string"
      ? { deadlineAt: state.deadlineAt }
      : {}),
    ...(typeof state.visibleFrom === "string"
      ? { visibleFrom: state.visibleFrom }
      : {}),
    canClaim: state.canClaim === true,
    canSubmit: state.canSubmit === true,
    attemptUsed: state.attemptUsed === true,
    ...(typeof state.actorTeamId === "string"
      ? { actorTeamId: state.actorTeamId }
      : {}),
    ...(state.revealJson
      ? { reveal: json<LaqathaView["reveal"]>(state.revealJson, undefined) }
      : {}),
    ...(state.resultJson
      ? { result: json<LaqathaView["result"]>(state.resultJson, undefined) }
      : {}),
  };
}
