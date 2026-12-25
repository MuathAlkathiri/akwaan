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
  /** On a right answer, and on the final boom: the item's answer. */
  correctAnswer?: string;
  resolvedAt: string;
}

/** The last ten seconds: the bomb grows and sends out a wave. */
export const BOMB_HURRY_SECONDS = 10;
/** How long the room watches the bomb fly after a right answer. */
export const BOMB_PASS_MS = 2_600;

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
  /** A right answer: the answer shows and the bomb flies to the other team. */
  | { kind: "pass"; fromTeamId: string; answer: string | undefined }
  /** A clock ran out: the bomb went off. */
  | {
      kind: "boom";
      loserTeamId: string | undefined;
      answer: string | undefined;
    };

/**
 * Which moment the room is in. The boom wins over everything once the round
 * ended on a spent clock; the pass shows for BOMB_PASS_MS after a right
 * answer by the server's clock, so a screen that loads later skips it.
 */
export function bombMomentOf(input: {
  counting: boolean;
  roundPhase: string;
  endedBy: string | undefined;
  /** The team whose clock ran out, when the session already knows. */
  loserTeamId: string | undefined;
  lastOutcome: BombLastOutcome | undefined;
  activeTeamId: string | undefined;
  serverNowMs: number | undefined;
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
  if (
    last?.outcome === "correct" &&
    last.teamId &&
    last.teamId !== input.activeTeamId &&
    input.serverNowMs !== undefined
  ) {
    const since = input.serverNowMs - Date.parse(last.resolvedAt);
    if (since >= 0 && since < BOMB_PASS_MS) {
      return {
        kind: "pass",
        fromTeamId: last.teamId,
        answer: last.correctAnswer,
      };
    }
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
  mic: "قلها بصوتك",
  placeholder: "الجواب هنا",
  answerLabel: "الجواب",
  skip: "تخطي السؤال، يروح منك 3 ثواني",
  waitLine: "لو جاوبوا صح تجيكم، تجهزوا",
  stoppedAt: "وقتكم واقف على",
  waiting: "ينتظرون",
  passTitle: "جاوبوا صح!",
  timeUp: "خلص وقتهم",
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

/** «القنبلة راحت للفريق الثاني». */
export function bombWentToLine(teamName: string): string {
  // One line beside the title: a long name leaves no room for the bomb's own.
  return `${teamName.length > 12 ? "" : "القنبلة "}راحت ${forName(teamName)}`;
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
