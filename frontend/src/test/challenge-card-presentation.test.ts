import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { challengeCardCopy } from "../features/live-game-session/match/challenge-card.presentation";

const KEYS = [
  "read-your-opponent",
  "bomb",
  "closest",
  "top-5",
  "rakkibha",
  "moving-xo",
  "combo",
  "one-clue",
  "laqatha",
  "first-note",
  "ekshifni",
  "la-tahriqha",
  "marhala",
  "odd-piece",
];

describe("challenge card copy", () => {
  it("has a card for every shipped challenge", () => {
    for (const key of KEYS) {
      const card = challengeCardCopy(key);
      expect(card, key).toBeDefined();
      expect(card!.line.length, key).toBeGreaterThan(0);
      expect(card!.chips).toHaveLength(3);
      for (const chip of card!.chips) expect(chip.length, key).toBeGreaterThan(0);
    }
  });

  it("uses the approved copy", () => {
    expect(challengeCardCopy("read-your-opponent")).toEqual({
      line: "فريق يجاوب، والثاني يخمّن: يعرفون الجواب ولا لا؟",
      chips: ["قراءة صح = نقطة", "القرار من الجوال", "3 أسئلة"],
    });
    expect(challengeCardCopy("combo")!.chips[2]).toBe("الخصم يقدر يورّطكم");
    expect(challengeCardCopy("first-note")!.chips[0]).toBe("كل فريق يسمع ثوانيه");
  });

  it("returns undefined for an unknown key", () => {
    expect(challengeCardCopy("nope")).toBeUndefined();
  });
});

describe("challenge card layout", () => {
  it("lets the chips wrap on a narrow screen", () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        "src/features/live-game-session/match/components/challenge-card.tsx",
      ),
      "utf8",
    );
    expect(source).toContain("flex-wrap");
  });
});
