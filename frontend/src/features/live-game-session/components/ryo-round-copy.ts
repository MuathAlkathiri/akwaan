/**
 * «اقرأ خصمك»: every word a round says, on the TV and on the two phones.
 *
 * Pure functions, so the whole table can be tested on its own. A line about a
 * player ends in the name or calls it («يا فهد»); no singular verb ever follows
 * one, because the Match does not know who is a man and who is a woman.
 */
import type { RyoDecision } from "../match/ryo-decision.presentation";

export type RyoSecret = "know" | "guess";

export const RYO_SECRETS: ReadonlyArray<{
  secret: RyoSecret;
  label: string;
  /** Under «مثّل على …!», once the answer is sent. */
  act: string;
}> = [
  { secret: "know", label: "أعرفها", act: "تعرفها، بس لا تبيّن" },
  { secret: "guess", label: "بهبد", act: "هبدة، بس لا تبيّن" },
];

export const isRyoRead = (value: unknown): value is RyoDecision =>
  value === "steal" || value === "trust";

export const isRyoSecret = (value: unknown): value is RyoSecret =>
  value === "know" || value === "guess";

export const otherRyoRead = (read: RyoDecision): RyoDecision =>
  read === "steal" ? "trust" : "steal";

/** The reader's word as the screen calls it: «قدها» or «مالك فيها». */
export const ryoCall = (read: RyoDecision): string =>
  read === "steal" ? "قدها" : "مالك فيها";

/** The secret's stamp, or that there was none. */
export const ryoSecretStamp = (secret: unknown): string =>
  RYO_SECRETS.find((entry) => entry.secret === secret)?.label ?? "بدون اعتراف!";

/** What each player is doing, on the shared screen. */
export const RYO_STATUS = {
  answering: "لحظة أفكر...",
  answered: "خلاص، جاوبت!",
  reading: "عيني عليك...",
  read: "خلاص، حسمتها!",
} as const;

export interface RyoRoundOutcome {
  correct: boolean;
  /** An answer counted, sent or only picked. */
  answered: boolean;
  /** The reader's last word, or `null` when there was none. */
  read: RyoDecision | null;
  secret: RyoSecret | null;
}

/** The outcome's facts, read from what the server published. */
export function ryoRoundOutcome(
  payload: Record<string, unknown>,
): RyoRoundOutcome {
  return {
    correct: payload.correct === true,
    answered:
      payload.answerSubmitted !== false &&
      (payload.answerSubmitted === true ||
        (payload.selectedAnswer !== null &&
          payload.selectedAnswer !== undefined &&
          payload.selectedAnswer !== "")),
    read:
      payload.decisionSubmitted !== false && isRyoRead(payload.decision)
        ? payload.decision
        : null,
    secret: isRyoSecret(payload.secret) ? payload.secret : null,
  };
}

export const ryoReadWasRight = (outcome: RyoRoundOutcome): boolean =>
  outcome.read !== null && (outcome.read === "steal") === outcome.correct;

/** One point of a finished question: which side earned it, and for what. */
export interface RyoEarned {
  side: "reader" | "answerer";
  text: string;
  delta: number;
}

/**
 * Who earned a point, the reading team first: a right read pays even when the
 * answer was wrong, and a playtest showed nobody saw it. Only points the server
 * recorded, so a question played under the old rule claims nothing it did not
 * pay.
 */
export function ryoEarned(
  outcome: RyoRoundOutcome,
  deltas: { reader: number; answerer: number },
): RyoEarned[] {
  return [
    ...(ryoReadWasRight(outcome) && deltas.reader > 0
      ? [{ side: "reader" as const, text: "توقعوها!", delta: deltas.reader }]
      : []),
    ...(outcome.correct && deltas.answerer > 0
      ? [
          {
            side: "answerer" as const,
            text: "جاوبوا صح",
            delta: deltas.answerer,
          },
        ]
      : []),
  ];
}

/** Under the other phones' title: the point the reading team took. */
export function ryoAfterLine(input: {
  side: "answering" | "opposing" | "none";
  outcome: RyoRoundOutcome;
  /** The reading team's points, as the server recorded them. */
  readerDelta: number;
  readerTeam: string;
}): string | undefined {
  return input.side !== "opposing" &&
    ryoReadWasRight(input.outcome) &&
    input.readerDelta > 0
    ? `${input.readerTeam} توقعوها، ونقطة لهم`
    : undefined;
}

/** The round's last line, and the one the room laughs at. */
export function ryoEnding(outcome: RyoRoundOutcome, reader: string): string {
  const { correct, answered, read, secret } = outcome;
  if (!answered) return "طار الوقت!";
  if (!read) return correct ? "جواب صح!" : "جواب غلط!";
  if (!secret) {
    return ryoReadWasRight(outcome)
      ? `توقعتها يا ${reader}!`
      : `راحت عليك يا ${reader}!`;
  }
  const knew = secret === "know";
  if (read === "trust") {
    if (correct) return knew ? `انضحك عليك يا ${reader}!` : "هبدة وطلعت صح!";
    return knew ? `كشفتها يا ${reader}!` : "انصادت الهبدة!";
  }
  if (correct) {
    return knew ? `إحساسك ما يخيب يا ${reader}!` : "صدّقت الهبدة وطلعت صح!";
  }
  return knew ? "كل هالثقة وغلط؟!" : `صدّقت الهبدة يا ${reader}!`;
}

/**
 * What a phone says once the screen has told the whole story. The player who
 * acted is spoken to alone; the teammates, together.
 */
export function ryoAfterTitle(input: {
  side: "answering" | "opposing" | "none";
  /** This phone's player answered or read. */
  mine: boolean;
  outcome: RyoRoundOutcome;
  correctAnswer: string;
  /** This team's points, as the server recorded them. */
  delta: number;
}): string {
  const { side, mine, outcome, correctAnswer, delta } = input;
  const point = delta > 0 ? " نقطة" : "";
  if (side === "answering") {
    if (outcome.correct) return `${mine ? "جوابك" : "جوابكم"} صح!${point}`;
    return `${outcome.answered ? "غلط!" : "طار الوقت!"} الصح ${correctAnswer}`;
  }
  if (side === "opposing") {
    if (!outcome.read) return outcome.correct ? "جواب صح!" : "جواب غلط!";
    if (ryoReadWasRight(outcome)) {
      return `${mine ? "توقعتها!" : "توقعتوها!"}${point && `${point} لفريقكم`}`;
    }
    return mine ? "راحت عليك هالمرة" : "راحت عليكم هالمرة";
  }
  return `الجواب: ${correctAnswer}`;
}

/**
 * The reveal's beats, counted from the instant the server settled the
 * question, so a screen that reloads joins where the room is.
 */
export const RYO_REVEAL_BEATS_MS = {
  call: 800,
  answer: 2_200,
  secret: 4_000,
  ending: 4_800,
  /** The phones wait for the screen to finish. */
  phones: 5_500,
} as const;

export type RyoRevealBeat = keyof typeof RYO_REVEAL_BEATS_MS;

/** Whether a beat has been reached. A record with no instant shows it all. */
export function ryoBeatReached(
  beat: RyoRevealBeat,
  resolvedAt: unknown,
  serverNowMs: number,
): boolean {
  const at = typeof resolvedAt === "string" ? Date.parse(resolvedAt) : NaN;
  return !Number.isFinite(at) || serverNowMs - at >= RYO_REVEAL_BEATS_MS[beat];
}

/**
 * The size a big Lalezar line can take without leaving its room: a long name
 * makes the line smaller, never shorter.
 */
export function ryoTitleSize(
  text: string,
  room: number,
  largest: number,
  smallest = 26,
): number {
  const fits = Math.floor(room / (Math.max(1, text.length) * 0.5));
  return Math.max(smallest, Math.min(largest, fits));
}
