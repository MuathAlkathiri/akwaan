/**
 * «اقرأ خصمك»: every word a round says, on the TV and on the two phones.
 *
 * Pure functions, so the whole table can be tested on its own. A line about a
 * player ends in the name or calls it («يا فهد»); no singular verb ever follows
 * one, because the Match does not know who is a man and who is a woman.
 */
import {
  ryoDecisionRevealLabel,
  type RyoDecision,
} from "../match/ryo-decision.presentation";
import { forName } from "./bomb-view-model";

export type RyoSecret = "know" | "guess";

export const RYO_SECRETS: ReadonlyArray<{
  secret: RyoSecret;
  label: string;
  /** Under «مثّل على …!», once the answer is sent. */
  act: string;
}> = [
  {
    secret: "know",
    label: "أعرفها",
    act: "تعرفها، بس لا تبيّن",
  },
  {
    secret: "guess",
    label: "بهبد",
    act: "هبدة، بس لا تبيّن",
  },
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

/** What each clip was, sent with the result alone; none for most questions. */
export function ryoRevealNotes(json: unknown): string[] {
  if (typeof json !== "string") return [];
  try {
    const notes: unknown = JSON.parse(json);
    return Array.isArray(notes)
      ? notes.filter((note): note is string => typeof note === "string")
      : [];
  } catch {
    return [];
  }
}

/** The read matched the answer. Nobody was read when nobody answered. */
export const ryoReadWasRight = (outcome: RyoRoundOutcome): boolean =>
  outcome.answered &&
  outcome.read !== null &&
  (outcome.read === "steal") === outcome.correct;

/** The two sides of a question, by what each did. */
export interface RyoSides<T> {
  reader: T;
  answerer: T;
}

/** One point of a finished question: which side earned it, and for what. */
export interface RyoEarned {
  side: keyof RyoSides<number>;
  /** Said to the team, beside its name. */
  text: string;
  delta: number;
}

const POINT = " نقطة لكم";

/**
 * Whose point the question was, said to the team that took it: the reader's
 * when it read its rival right, the answerer's when it did not.
 *
 * Only points the server recorded. A question settled under the rule before
 * 2026-12-27 may have paid both teams, or nobody, and is told as it was.
 */
export function ryoEarned(
  outcome: RyoRoundOutcome,
  deltas: RyoSides<number>,
): RyoEarned[] {
  const { answered, correct } = outcome;
  const both = deltas.reader > 0 && deltas.answerer > 0;
  const earned: RyoEarned[] = [];
  if (deltas.reader > 0) {
    // A right answer that lost its point says so, or the room thinks it was
    // wrong.
    const why = !answered
      ? "ما جاوبوا!"
      : correct && !both
        ? "جوابهم صح وقريتوهم!"
        : "قريتوهم!";
    earned.push({ side: "reader", text: why + POINT, delta: deltas.reader });
  }
  if (deltas.answerer > 0) {
    earned.push({
      side: "answerer",
      text: (both ? "جوابكم صح!" : "ما قروكم!") + POINT,
      delta: deltas.answerer,
    });
  }
  return earned;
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
  return knew ? `غلط، وصدّقتها يا ${reader}!` : `صدّقت الهبدة يا ${reader}!`;
}

/**
 * What a phone says once the screen has told the whole story: the title names
 * this team's luck, and the line under it what the answer was or who has the
 * point. Everybody is spoken to as a team.
 */
export function ryoAfter(input: {
  side: "answering" | "opposing" | "none";
  outcome: RyoRoundOutcome;
  correctAnswer: string;
  /** Each side's points, as the server recorded them. */
  deltas: RyoSides<number>;
  teams: RyoSides<string>;
}): { title: string; line?: string } {
  const { side, outcome, correctAnswer, deltas, teams } = input;
  const { answered, correct, read } = outcome;
  const readerPaid = deltas.reader > 0;
  const answererPaid = deltas.answerer > 0;
  const say = (title: string, line?: string | false) =>
    line ? { title, line } : { title };
  const took = (team: string) => `${team} أخذوا النقطة`;

  if (side === "answering") {
    if (answererPaid && readerPaid) {
      return say(`جوابكم صح!${POINT}`, `${teams.reader} قروكم، ونقطة لهم`);
    }
    if (answererPaid) {
      return say(
        `ما قروكم!${POINT}`,
        correct ? "جوابكم صح" : `جوابكم غلط، الصح ${correctAnswer}`,
      );
    }
    const line = readerPaid && took(teams.reader);
    if (!answered) return say(`طار الوقت! الصح ${correctAnswer}`, line);
    if (correct) {
      return say(readerPaid ? "جوابكم صح، بس قروكم!" : "جوابكم صح!", line);
    }
    return say(`${readerPaid ? "قروكم!" : "غلط!"} الصح ${correctAnswer}`, line);
  }
  if (side === "opposing") {
    if (readerPaid) {
      return answered
        ? say(`قريتوهم!${POINT}`, correct ? "جوابهم صح" : "جوابهم غلط")
        : say(`ما جاوبوا!${POINT}`);
    }
    return say(
      read ? "ما قريتوهم!" : "ما توقعتوا!",
      answererPaid && took(teams.answerer),
    );
  }
  return say(
    `الجواب: ${correctAnswer}`,
    readerPaid !== answererPaid &&
      took(readerPaid ? teams.reader : teams.answerer),
  );
}

/**
 * The same phone when there is no TV: the line the room laughs at, whose point
 * it is, and the facts the screen would have shown. Said to one player, or to
 * a team.
 */
export function ryoAfterAlone(input: {
  team?: boolean;
  mine: keyof RyoSides<unknown>;
  outcome: RyoRoundOutcome;
  selectedAnswer: string | undefined;
  correctAnswer: string;
  deltas: RyoSides<number>;
  names: RyoSides<string>;
}): {
  title: string;
  line?: string;
  rows: Array<{ label: string; value: string; right?: boolean }>;
} {
  const { mine, outcome, selectedAnswer, correctAnswer, deltas, names } = input;
  const other = mine === "reader" ? "answerer" : "reader";
  const line =
    deltas[mine] > 0
      ? input.team
        ? "النقطة لكم"
        : "النقطة لك"
      : deltas[other] > 0
        ? `النقطة ${forName(names[other])}`
        : undefined;
  const answering = mine === "answerer";
  const own = (one: string, team: string) => (input.team ? team : one);
  return {
    title: ryoEnding(outcome, names.reader),
    ...(line ? { line } : {}),
    rows: [
      { label: "الجواب الصح", value: correctAnswer, right: true },
      {
        label: answering ? own("جوابك", "جوابكم") : `جواب ${names.answerer}`,
        value: selectedAnswer ?? "بدون جواب",
      },
      ...(outcome.answered
        ? [
            {
              label: answering ? own("سرك", "سركم") : `سر ${names.answerer}`,
              value: ryoSecretStamp(outcome.secret),
            },
          ]
        : []),
      ...(outcome.read
        ? [
            {
              label: answering ? `توقّع ${names.reader}` : own("توقّعك", "توقّعكم"),
              value: ryoDecisionRevealLabel(outcome.read),
            },
          ]
        : []),
    ],
  };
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
