import { personPhrase } from "../match/person-phrases";

/**
 * «القنبلة»'s screens as plain data: which moment the room is in, and what
 * each side and each phone says about it. Pure, so the moments and their
 * copy are tested without a session.
 */

/** The latest resolved try, as the server projects it (`lastOutcomeJson`). */
export interface BombLastOutcome {
  itemIndex: number;
  teamId: string | null;
  outcome: "correct" | "wrong" | "skipped" | "timeout";
  /** Once the question is closed: right, skipped, or the final boom. */
  correctAnswer?: string;
  /**
   * The whole picture of a question asked with something taken off it. The
   * server sends it with the answer and never before.
   */
  revealUrl?: string;
  resolvedAt: string;
}

/** The round's phase while the last question's answer is on screen. */
export const BOMB_LAST_BEAT_PHASE = "last-beat";

/** The last ten seconds: the bomb grows and sends out a wave. */
export const BOMB_HURRY_SECONDS = 10;

/**
 * The question that has just closed, while the answer beat keeps it on screen
 * (`beatJson`). The runtime has already moved on to the next one.
 */
export interface BombBeat {
  /** When the next question appears and its clock starts, by the server. */
  until: string;
  itemIndex: number;
  /** The team that answered or skipped it. */
  teamId: string | undefined;
  prompt: string;
  mediaType: string;
  mediaUrl: string;
  altText: string;
}

export function parseBombBeat(raw: unknown): BombBeat | undefined {
  if (typeof raw !== "string" || !raw) return undefined;
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof BombBeat, unknown>>;
    if (
      typeof value.until !== "string" ||
      !Number.isFinite(Date.parse(value.until)) ||
      typeof value.itemIndex !== "number" ||
      typeof value.prompt !== "string"
    ) {
      return undefined;
    }
    const text = (entry: unknown) => (typeof entry === "string" ? entry : "");
    return {
      until: value.until,
      itemIndex: value.itemIndex,
      teamId: text(value.teamId) || undefined,
      prompt: value.prompt,
      mediaType: text(value.mediaType) || "none",
      mediaUrl: text(value.mediaUrl),
      altText: text(value.altText),
    };
  } catch {
    return undefined;
  }
}

export function parseBombLastOutcome(
  raw: unknown,
): BombLastOutcome | undefined {
  if (typeof raw !== "string" || !raw) return undefined;
  try {
    const value = JSON.parse(raw) as Partial<BombLastOutcome>;
    if (
      typeof value.outcome !== "string" ||
      typeof value.resolvedAt !== "string" ||
      typeof value.itemIndex !== "number"
    ) {
      return undefined;
    }
    return {
      itemIndex: value.itemIndex,
      teamId: typeof value.teamId === "string" ? value.teamId : null,
      outcome: value.outcome,
      ...(typeof value.correctAnswer === "string" && value.correctAnswer.trim()
        ? { correctAnswer: value.correctAnswer.trim() }
        : {}),
      ...(typeof value.revealUrl === "string" && value.revealUrl
        ? { revealUrl: value.revealUrl }
        : {}),
      resolvedAt: value.resolvedAt,
    };
  } catch {
    return undefined;
  }
}

export type BombMoment =
  /** «3، 2، 1، يلا!» before the first picture. */
  | { kind: "count" }
  /** A team holds the bomb; its clock runs. */
  | { kind: "play"; hurry: boolean }
  /**
   * The answer beat: the closed question with its answer, and no clock running.
   * After a right answer the bomb flies to the other team, if there is a
   * question left for them.
   */
  | {
      kind: "beat";
      right: boolean;
      teamId: string | undefined;
      answer: string | undefined;
      passes: boolean;
      /** Its clock stands in the last ten seconds. */
      hurry: boolean;
      /** The whole beat's length. */
      ms: number;
    }
  /** A clock ran out: the bomb went off. */
  | {
      kind: "boom";
      loserTeamId: string | undefined;
      answer: string | undefined;
    };

/**
 * Which moment the room is in. The boom wins over everything once the round
 * ended on a spent clock; then the count, then the answer beat.
 */
export function bombMomentOf(input: {
  counting: boolean;
  roundPhase: string;
  endedBy: string | undefined;
  /** The team whose clock ran out, when the session already knows. */
  loserTeamId: string | undefined;
  lastOutcome: BombLastOutcome | undefined;
  /** The closed question still on screen; see `useBombBeat`. */
  beat: BombBeat | undefined;
  activeTeamId: string | undefined;
  seconds: number;
}): BombMoment {
  const last = input.lastOutcome;
  if (
    // The server's final-boom hold (contract v5): the round sits in phase
    // `boom` until `boomUntil`, then the Match moves to the result.
    input.roundPhase === "boom" ||
    input.endedBy === "clock-expired" ||
    input.loserTeamId !== undefined ||
    (input.roundPhase === "completed" && last?.outcome === "timeout")
  ) {
    return {
      kind: "boom",
      loserTeamId:
        input.loserTeamId ??
        (last?.outcome === "timeout"
          ? (last.teamId ?? undefined)
          : undefined) ??
        input.activeTeamId,
      answer: last?.outcome === "timeout" ? last.correctAnswer : undefined,
    };
  }
  if (input.counting) return { kind: "count" };
  if (input.beat) {
    const closed = last?.itemIndex === input.beat.itemIndex ? last : undefined;
    const right = closed?.outcome === "correct";
    return {
      kind: "beat",
      right,
      teamId: input.beat.teamId,
      answer: closed?.correctAnswer,
      passes: right && input.roundPhase !== BOMB_LAST_BEAT_PHASE,
      hurry: input.seconds <= BOMB_HURRY_SECONDS,
      ms: closed
        ? Math.max(
            0,
            Date.parse(input.beat.until) - Date.parse(closed.resolvedAt),
          )
        : 0,
    };
  }
  return { kind: "play", hurry: input.seconds <= BOMB_HURRY_SECONDS };
}

/** The bomb's ring: the share of its team's budget still left, 0..1. */
export function bombRingShare(
  remainingMs: number,
  allocatedMs: number,
): number {
  if (!(allocatedMs > 0)) return 0;
  return Math.max(0, Math.min(1, remainingMs / allocatedMs));
}

/** What one phone is, in the bomb's turn. */
export type BombPhoneRole =
  /** Holds the bomb and answers. */
  | "holder"
  /** Same team as the holder, watching them answer. */
  | "teammate"
  /** The other team, whose clock is stopped. */
  | "waiting";

export function bombPhoneRoleOf(input: {
  isActor: boolean;
  ownTeamId: string | undefined;
  activeTeamId: string | undefined;
}): BombPhoneRole {
  if (input.isActor) return "holder";
  if (input.ownTeamId && input.ownTeamId === input.activeTeamId)
    return "teammate";
  return "waiting";
}

/** The fixed lines of the bomb's phones and screen, verbatim. */
export const BOMB_COPY = {
  rule: "القنبلة تنفجر عند اللي يخلص وقته",
  holder: "القنبلة عندك!",
  hurry: "بسرعة!",
  throw: "ارمها عليهم!",
  /** The voice button: what it is for, and what it is doing. */
  mic: "قلها بصوتك",
  micListening: "أسمعك، تكلّم",
  micProcessing: "لحظة",
  micUnsupported: "ما فيه مايك",
  placeholder: "الجواب هنا",
  answerLabel: "الجواب",
  skip: "تخطي",
  rightAnswer: "الجواب الصح",
  waitLine: "لو جاوبوا صح تجيكم، تجهزوا",
  stoppedAt: "وقتكم واقف على",
  waiting: "ينتظرون",
  timeUp: "خلص وقتهم",
} as const;

/**
 * The same phones when there is no TV and a side is one player: said to that
 * player alone, and about the other by name.
 */
export const BOMB_ALONE = {
  throwAt: (name: string) => `ارمها على ${name}!`,
  otherLeft: (name: string, seconds: number) => `الباقي عند ${name}: ${seconds}`,
  waitLine: (name: string) => `لو جواب ${name} صح تجيك، تجهز`,
  stoppedAt: "وقتك واقف على",
  timeUp: "خلص الوقت!",
  won: "التحدي لك!",
} as const;

/** «القنبلة» in a game on phones, where the answer is typed. */
export const BOMB_TYPED = {
  /** The field before the keyboard is open. */
  tapToType: "اضغط واكتب الجواب",
  micBlocked: "المايك مقفول",
  wrong: "غلط",
} as const;

/** «القنبلة عند معذه». */
export function bombAtLine(name: string): string {
  return personPhrase("bomb", name);
}

/** «الفريق الثاني باقي له 38». */
export function bombOtherLeftLine(teamName: string, seconds: number): string {
  return `${teamName} باقي له ${seconds}`;
}

/**
 * «لـ» before a name: «للفريق الثاني» for a name that opens with «ال» (whose
 * alif drops), «لـمعذه» otherwise.
 */
export function forName(name: string): string {
  return name.startsWith("ال") ? `لل${name.slice(2)}` : `لـ${name}`;
}

/** «ساعتهم وقفت على 21». */
export function bombStoppedLine(seconds: number): string {
  return `ساعتهم وقفت على ${seconds}`;
}

/** «انفجرت عند معذه!». */
export function bombBoomTitle(teamName: string): string {
  return `انفجرت عند ${teamName}!`;
}

/** «التحدي للفريق الثاني». */
export function bombWinnerLine(teamName: string): string {
  return `التحدي ${forName(teamName)}`;
}

/** «نجوا وباقي لهم 38». */
export function bombSurvivedLine(seconds: number): string {
  return `نجوا وباقي لهم ${seconds}`;
}
