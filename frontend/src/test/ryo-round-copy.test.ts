import { describe, expect, it } from "vitest";
import {
  ryoAfter,
  ryoBeatReached,
  ryoEarned,
  ryoEnding,
  ryoRoundOutcome,
  ryoSecretStamp,
  ryoTitleSize,
  type RyoRoundOutcome,
} from "@/features/live-game-session/components/ryo-round-copy";

const outcome = (over: Partial<RyoRoundOutcome> = {}): RyoRoundOutcome => ({
  correct: true,
  answered: true,
  read: "steal",
  secret: "know",
  ...over,
});

describe("the round's last line", () => {
  it.each([
    ["trust", true, "know", "انضحك عليك يا فهد!"],
    ["trust", true, "guess", "هبدة وطلعت صح!"],
    ["trust", false, "guess", "انصادت الهبدة!"],
    ["trust", false, "know", "كشفتها يا فهد!"],
    ["steal", true, "know", "إحساسك ما يخيب يا فهد!"],
    ["steal", true, "guess", "صدّقت الهبدة وطلعت صح!"],
    ["steal", false, "guess", "صدّقت الهبدة يا فهد!"],
    ["steal", false, "know", "غلط، وصدّقتها يا فهد!"],
  ] as const)("%s, right=%s, %s", (read, correct, secret, line) => {
    expect(ryoEnding(outcome({ read, correct, secret }), "فهد")).toBe(line);
  });

  it("says what is missing, the answer first", () => {
    expect(
      ryoEnding(
        outcome({ answered: false, correct: false, read: null, secret: null }),
        "فهد",
      ),
    ).toBe("طار الوقت!");
    expect(ryoEnding(outcome({ read: null }), "فهد")).toBe("جواب صح!");
    expect(ryoEnding(outcome({ read: null, correct: false }), "فهد")).toBe(
      "جواب غلط!",
    );
    expect(ryoEnding(outcome({ secret: null }), "فهد")).toBe("توقعتها يا فهد!");
    expect(ryoEnding(outcome({ secret: null, correct: false }), "فهد")).toBe(
      "راحت عليك يا فهد!",
    );
    expect(ryoSecretStamp(null)).toBe("بدون اعتراف!");
  });
});

/** Every way a question can end, and who the server pays. */
const CASES = {
  wrongCaught: [{ correct: false, read: "trust" }, "reader"],
  wrongFooled: [{ correct: false, read: "steal" }, "answerer"],
  rightRead: [{ correct: true, read: "steal" }, "reader"],
  rightDoubted: [{ correct: true, read: "trust" }, "answerer"],
  silentTrust: [{ correct: false, answered: false, read: "trust" }, "reader"],
  silentSteal: [{ correct: false, answered: false, read: "steal" }, "reader"],
  rightUnread: [{ correct: true, read: null }, "answerer"],
  wrongUnread: [{ correct: false, read: null }, "answerer"],
  nobody: [{ correct: false, answered: false, read: null }, null],
} as const;
type Case = keyof typeof CASES;
const paid = (side: "reader" | "answerer" | null) => ({
  reader: side === "reader" ? 1 : 0,
  answerer: side === "answerer" ? 1 : 0,
});

describe("the point of a question, on the TV", () => {
  it.each<[Case, string | null]>([
    ["wrongCaught", "قريتوهم! نقطة لكم"],
    ["wrongFooled", "ما قروكم! نقطة لكم"],
    ["rightRead", "جوابهم صح وقريتوهم! نقطة لكم"],
    ["rightDoubted", "ما قروكم! نقطة لكم"],
    ["silentTrust", "ما جاوبوا! نقطة لكم"],
    ["silentSteal", "ما جاوبوا! نقطة لكم"],
    ["rightUnread", "ما قروكم! نقطة لكم"],
    ["wrongUnread", "ما قروكم! نقطة لكم"],
    ["nobody", null],
  ])("%s has one winner at most", (name, text) => {
    const [over, side] = CASES[name];
    expect(ryoEarned(outcome(over), paid(side))).toEqual(
      side ? [{ side, text, delta: 1 }] : [],
    );
  });

  it("claims only what the server recorded, whatever the rule was", () => {
    const fooled = outcome(CASES.wrongFooled[0]);
    // Before 2026-12-27 this question paid nobody, and a right answer that was
    // read paid both teams.
    expect(ryoEarned(fooled, { reader: 0, answerer: 0 })).toEqual([]);
    expect(ryoEarned(outcome(), { reader: 1, answerer: 1 })).toEqual([
      { side: "reader", text: "قريتوهم! نقطة لكم", delta: 1 },
      { side: "answerer", text: "جوابكم صح! نقطة لكم", delta: 1 },
    ]);
    // The oldest rule took a point away.
    expect(ryoEarned(outcome(), { reader: -1, answerer: 0 })).toEqual([]);
  });
});

describe("the phones after the reveal", () => {
  const after = (
    side: "answering" | "opposing" | "none",
    name: Case,
    deltas = paid(CASES[name][1]),
  ) =>
    ryoAfter({
      side,
      outcome: outcome(CASES[name][0]),
      correctAnswer: "64",
      deltas,
      teams: { reader: "الصقور", answerer: "النمور" },
    });

  it.each<[Case, string, string | undefined, string, string | undefined]>([
    // [case, the answering phones, their line, the reading phones, their line]
    ["wrongCaught", "قروكم! الصح 64", "الصقور أخذوا النقطة", "قريتوهم! نقطة لكم", "جوابهم غلط"],
    ["wrongFooled", "ما قروكم! نقطة لكم", "جوابكم غلط، الصح 64", "ما قريتوهم!", "النمور أخذوا النقطة"],
    ["rightRead", "جوابكم صح، بس قروكم!", "الصقور أخذوا النقطة", "قريتوهم! نقطة لكم", "جوابهم صح"],
    ["rightDoubted", "ما قروكم! نقطة لكم", "جوابكم صح", "ما قريتوهم!", "النمور أخذوا النقطة"],
    ["silentTrust", "طار الوقت! الصح 64", "الصقور أخذوا النقطة", "ما جاوبوا! نقطة لكم", undefined],
    ["silentSteal", "طار الوقت! الصح 64", "الصقور أخذوا النقطة", "ما جاوبوا! نقطة لكم", undefined],
    ["rightUnread", "ما قروكم! نقطة لكم", "جوابكم صح", "ما توقعتوا!", "النمور أخذوا النقطة"],
    ["wrongUnread", "ما قروكم! نقطة لكم", "جوابكم غلط، الصح 64", "ما توقعتوا!", "النمور أخذوا النقطة"],
    ["nobody", "طار الوقت! الصح 64", undefined, "ما توقعتوا!", undefined],
  ])("%s", (name, answering, answeringLine, reading, readingLine) => {
    expect(after("answering", name)).toEqual({
      title: answering,
      ...(answeringLine ? { line: answeringLine } : {}),
    });
    expect(after("opposing", name)).toEqual({
      title: reading,
      ...(readingLine ? { line: readingLine } : {}),
    });
  });

  it("tells a phone with no team the answer and who has the point", () => {
    expect(after("none", "rightRead")).toEqual({
      title: "الجواب: 64",
      line: "الصقور أخذوا النقطة",
    });
    expect(after("none", "nobody")).toEqual({ title: "الجواب: 64" });
  });

  it("gives no point the server did not record", () => {
    const none = { reader: 0, answerer: 0 };
    expect(after("answering", "wrongFooled", none)).toEqual({
      title: "غلط! الصح 64",
    });
    expect(after("opposing", "wrongFooled", none)).toEqual({
      title: "ما قريتوهم!",
    });
    // Both were paid, under the rule before this one.
    const both = { reader: 1, answerer: 1 };
    expect(after("answering", "rightRead", both)).toEqual({
      title: "جوابكم صح! نقطة لكم",
      line: "الصقور قروكم، ونقطة لهم",
    });
  });
});

describe("what the server published", () => {
  it("reads an outcome, and an old one that has no secret", () => {
    expect(
      ryoRoundOutcome({
        correct: true,
        selectedAnswer: "64",
        decision: "trust",
        secret: "guess",
      }),
    ).toEqual({
      correct: true,
      answered: true,
      read: "trust",
      secret: "guess",
    });
    expect(
      ryoRoundOutcome({
        correct: false,
        selectedAnswer: null,
        answerSubmitted: false,
        decision: "trust",
        decisionSubmitted: false,
      }),
    ).toEqual({ correct: false, answered: false, read: null, secret: null });
  });

  it("times the beats from the server's own instant", () => {
    const at = "2026-12-22T10:00:00.000Z";
    const t = Date.parse(at);
    expect(ryoBeatReached("answer", at, t + 2_199)).toBe(false);
    expect(ryoBeatReached("answer", at, t + 2_200)).toBe(true);
    expect(ryoBeatReached("ending", undefined, t)).toBe(true);
  });
});

it("a long name makes the title smaller, never past its room", () => {
  expect(ryoTitleSize("يا فهد!", 440, 84)).toBe(84);
  const long = ryoTitleSize("يا عبدالرحمن بن عبدالعزيز!", 440, 84);
  expect(long).toBeLessThan(40);
  expect(long).toBeGreaterThanOrEqual(26);
});
