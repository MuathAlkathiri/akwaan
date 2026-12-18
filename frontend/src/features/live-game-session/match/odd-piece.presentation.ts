export const ODD_PIECE_MODE_KEY = "odd-piece";
export const ODD_PIECE_CHALLENGE_NAME = "القطعة الدخيلة";
/** Moves past a revealed picture: the host, the navigator's phone, the timer. */
export const ODD_PIECE_ADVANCE_COMMAND = "advance-odd-piece-hotspot";
/**
 * The picture's windows, as the server runs them by default (60 s to search,
 * 5 s for the team that pressed «لقيناها!», 10 s for the other team after a
 * miss). Only the timer ring's arc reads them; the seconds come from the
 * server's deadline.
 */
export const ODD_PIECE_SEARCH_MS = 60_000;
export const ODD_PIECE_CLAIM_MS = 5_000;
export const ODD_PIECE_STEAL_MS = 10_000;

/** One team's tap, as the reveal draws it: where (0..1) and how it went. */
export interface OddPieceAttemptView {
  teamId: string;
  correct: boolean;
  outcome?: "correct" | "wrong" | "timeout";
  /** Absent on a lapsed window and on runtimes older than the pins. */
  x?: number;
  y?: number;
}

export interface OddPieceHotspotImage {
  width: number;
  height: number;
  orientation: "landscape" | "portrait" | "square";
  media: { type: "image"; assets: Array<{ url: string }> };
}

export interface OddPieceHotspotView {
  phase: "preparing" | "open" | "answering" | "revealed" | "completed";
  puzzleIndex: number;
  puzzleCount: number;
  prompt: string;
  modifiedImage?: OddPieceHotspotImage;
  answerOwnerTeamId?: string;
  actorTeamId?: string;
  canClaim: boolean;
  canAnswer: boolean;
  attemptUsed: boolean;
  /**
   * Whether this phone holds its team's decision: the captain if the team
   * chose one, otherwise the rotation. True when the server says nothing, as
   * an older Run does: there the whole team may act.
   */
  isAssignedActor: boolean;
  /** Whose phone holds it, for a teammate's read-only screen. */
  assignedParticipantId?: string;
  /** When a teammate may act instead of a holder who has gone quiet. */
  standInAt?: string;
  deadlineAt?: string;
  /** When the first picture shows, after the 3-2-1 count. */
  visibleFrom?: string;
  /** Every tap, with where — published only at the reveal. */
  attempts: OddPieceAttemptView[];
  /** Which teams have spent their tap on this picture, and how; never where. */
  spentAttempts: Array<{
    teamId: string;
    outcome: "correct" | "wrong" | "timeout";
  }>;
  /** Whose phone taps for each team while the picture is live. */
  holders: Record<string, string>;
  reveal?: {
    originalImage: OddPieceHotspotImage;
    targetVehicleLabel: string;
    intruderVehicleLabel: string;
    intruderPartLabel: string;
    hotspot: {
      polygon: Array<{ x: number; y: number }>;
      /** The other instance of a paired part; a tap on either is correct. */
      secondaryPolygon?: Array<{ x: number; y: number }>;
      tolerance: number;
    };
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

export function readOddPieceHotspotView(
  state: Record<string, string | number | boolean | null>,
): OddPieceHotspotView {
  return {
    phase: String(state.phase ?? "preparing") as OddPieceHotspotView["phase"],
    puzzleIndex: Number(state.currentPuzzleIndex ?? 0),
    puzzleCount: Number(state.puzzleCount ?? 3),
    prompt: String(state.prompt ?? "وين القطعة الدخيلة؟"),
    ...(state.modifiedImageJson
      ? {
          modifiedImage: json<OddPieceHotspotImage | undefined>(
            state.modifiedImageJson,
            undefined,
          ),
        }
      : {}),
    ...(typeof state.answerOwnerTeamId === "string"
      ? { answerOwnerTeamId: state.answerOwnerTeamId }
      : {}),
    ...(typeof state.actorTeamId === "string"
      ? { actorTeamId: state.actorTeamId }
      : {}),
    canClaim: state.canClaim === true,
    canAnswer: state.canSelect === true,
    attemptUsed: state.attemptUsed === true,
    isAssignedActor: state.isAssignedActor !== false,
    ...(typeof state.assignedParticipantId === "string"
      ? { assignedParticipantId: state.assignedParticipantId }
      : {}),
    ...(typeof state.standInAt === "string"
      ? { standInAt: state.standInAt }
      : {}),
    attempts: json<OddPieceHotspotView["attempts"]>(state.attemptsJson, []),
    spentAttempts: json<OddPieceHotspotView["spentAttempts"]>(
      state.spentAttemptsJson,
      [],
    ),
    holders: json<Record<string, string>>(state.holdersJson, {}),
    ...(typeof state.visibleFrom === "string"
      ? { visibleFrom: state.visibleFrom }
      : {}),
    ...(typeof state.deadlineAt === "string"
      ? { deadlineAt: state.deadlineAt }
      : {}),
    ...(state.revealJson
      ? {
          reveal: json<OddPieceHotspotView["reveal"]>(
            state.revealJson,
            undefined,
          ),
        }
      : {}),
    ...(state.resultJson
      ? {
          result: json<OddPieceHotspotView["result"]>(
            state.resultJson,
            undefined,
          ),
        }
      : {}),
  };
}

/** A point on the picture, 0..1 across and down. */
export interface OddPiecePoint {
  x: number;
  y: number;
}

/**
 * The piece's box on the picture, from its polygon: the centre and the
 * half-extents, all 0..1. The reveal rings it and crops both pictures to it.
 */
export function pieceBounds(polygon: readonly OddPiecePoint[] | undefined):
  | { cx: number; cy: number; rx: number; ry: number }
  | undefined {
  if (!polygon || polygon.length < 3) return undefined;
  const xs = polygon.map((point) => point.x);
  const ys = polygon.map((point) => point.y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  if (![left, right, top, bottom].every(Number.isFinite)) return undefined;
  return {
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
    rx: (right - left) / 2,
    ry: (bottom - top) / 2,
  };
}

/**
 * How to draw the piece's crop in a round window `size` px wide: the whole
 * picture scaled so the piece's box (plus a margin) fills the window, and
 * shifted so its centre sits in the middle. Pure geometry, so the «الدخيلة»
 * and «الأصلية» crops line up exactly.
 */
export function pieceCrop(input: {
  polygon: readonly OddPiecePoint[] | undefined;
  width: number;
  height: number;
  size: number;
}):
  | { width: number; height: number; left: number; top: number }
  | undefined {
  const box = pieceBounds(input.polygon);
  if (!box || input.width <= 0 || input.height <= 0 || input.size <= 0)
    return undefined;
  const side = Math.max(
    box.rx * 2 * input.width,
    box.ry * 2 * input.height,
    // A sliver of a piece still gets a readable crop.
    0.12 * Math.max(input.width, input.height),
  );
  const scale = input.size / (side * 1.18);
  return {
    width: input.width * scale,
    height: input.height * scale,
    left: input.size / 2 - box.cx * input.width * scale,
    top: input.size / 2 - box.cy * input.height * scale,
  };
}

/** «للفريق الثاني», «لـمعذه»: «ل» joined to a name the way Arabic writes it. */
export function forTeam(name: string): string {
  return name.startsWith("ال") ? `ل${name.slice(1)}` : `لـ${name}`;
}
