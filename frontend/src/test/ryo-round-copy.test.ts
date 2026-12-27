import { describe, expect, it } from "vitest";
import {
  ryoAfterLine,
  ryoAfterTitle,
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
    ["steal", false, "know", "كل هالثقة وغلط؟!"],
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

describe("the phone after the reveal", () => {
  const base = { mine: true, correctAnswer: "64", delta: 1 };
  it("speaks to the player who acted", () => {
    expect(
      ryoAfterTitle({ ...base, side: "answering", outcome: outcome() }),
    ).toBe("جوابك صح! نقطة");
    expect(
      ryoAfterTitle({
        ...base,
        delta: 0,
        side: "answering",
        outcome: outcome({ correct: false }),
      }),
    ).toBe("غلط! الصح 64");
    expect(
      ryoAfterTitle({ ...base, side: "opposing", outcome: outcome() }),
    ).toBe("توقعتها! نقطة لفريقكم");
    expect(
      ryoAfterTitle({
        ...base,
        delta: 0,
        side: "opposing",
        outcome: outcome({ correct: false }),
      }),
    ).toBe("راحت عليك هالمرة");
  });

  it("speaks to a teammate as the team, and says when nobody read", () => {
    expect(
      ryoAfterTitle({
        ...base,
        mine: false,
        side: "answering",
        outcome: outcome(),
      }),
    ).toBe("جوابكم صح! نقطة");
    expect(
      ryoAfterTitle({
        ...base,
        delta: 0,
        side: "opposing",
        outcome: outcome({ read: null }),
      }),
    ).toBe("جواب صح!");
  });
});

describe("who earned a point, and for what", () => {
  const names = { reader: "الصقور", answerer: "النمور" };
  it("names the reading team when the answer was wrong and they called it", () => {
    expect(
      ryoEarned(outcome({ read: "trust", correct: false }), {
        reader: 1,
        answerer: 0,
      }),
    ).toEqual([{ side: "reader", text: "توقعوها!", delta: 1 }]);
    expect(
      ryoAfterLine({
        side: "answering",
        outcome: outcome({ read: "trust", correct: false }),
        readerDelta: 1,
        readerTeam: names.reader,
      }),
    ).toBe("الصقور توقعوها، ونقطة لهم");
  });

  it("names both teams when the answer was right and they called it", () => {
    expect(ryoEarned(outcome(), { reader: 1, answerer: 1 })).toEqual([
      { side: "reader", text: "توقعوها!", delta: 1 },
      { side: "answerer", text: "جاوبوا صح", delta: 1 },
    ]);
  });

  it("claims no point that was not paid", () => {
    const wrongRead = outcome({ read: "steal", correct: false });
    expect(ryoEarned(wrongRead, { reader: 0, answerer: 0 })).toEqual([]);
    // The old rule charged a wrong read and paid only a doubted answer.
    expect(ryoEarned(outcome(), { reader: -1, answerer: 0 })).toEqual([]);
    expect(
      ryoAfterLine({
        side: "answering",
        outcome: wrongRead,
        readerDelta: 0,
        readerTeam: names.reader,
      }),
    ).toBeUndefined();
    // Their own phone says it in its title already.
    expect(
      ryoAfterLine({
        side: "opposing",
        outcome: outcome(),
        readerDelta: 1,
        readerTeam: names.reader,
      }),
    ).toBeUndefined();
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
