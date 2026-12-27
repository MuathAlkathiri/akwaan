import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHALLENGE_CARD_CAPTIONS,
  CHALLENGE_CARD_TILES,
  challengeCardCopy,
} from "../features/live-game-session/match/challenge-card.presentation";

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
  "travel-call",
  "eraser",
  "marhala",
  "odd-piece",
  "qassa-athar",
];

describe("challenge card copy", () => {
  it("answers the same three questions for every shipped challenge", () => {
    for (const key of KEYS) {
      const card = challengeCardCopy(key);
      expect(card, key).toBeDefined();
      for (const tile of CHALLENGE_CARD_TILES)
        expect(card![tile.key].length, `${key}.${tile.key}`).toBeGreaterThan(0);
    }
  });

  it("never writes a line as a formula", () => {
    for (const key of KEYS) {
      const card = challengeCardCopy(key)!;
      for (const text of [card.play, card.answer, card.win, card.heads ?? ""])
        expect(text, key).not.toContain("=");
    }
  });

  it("uses the approved copy", () => {
    expect(challengeCardCopy("read-your-opponent")).toEqual({
      play: "واحد يجاوب، والخصم يقرا وجهه: يعرفها ولا هبدة؟",
      answer: "من الجوال: جوابه بيطلع صح؟ «إيه» أو «لا»، وبعدها 8 ثواني للي يبي يغيّر",
      win: "قريتوا خصمكم صح؟ النقطة لكم. ما قريتوهم؟ النقطة لهم",
      heads: "السر «أعرفها» أو «بهبد» ينكشف في النهاية، وما يحرّك أي نقطة.",
    });
    expect(challengeCardCopy("combo")!.heads).toContain("كسر الكومبو");
    expect(challengeCardCopy("odd-piece")!.win).toBe(
      "لقيتوها؟ النقطة لكم. غلطتوا؟ الفرصة تروح لهم",
    );
  });

  it("keeps picture captions to a few words, never a formula", () => {
    for (const [key, captions] of Object.entries(CHALLENGE_CARD_CAPTIONS)) {
      expect(challengeCardCopy(key), key).toBeDefined();
      for (const tile of CHALLENGE_CARD_TILES) {
        const text = captions[tile.key];
        expect(text.split(/\s+/).length, `${key}.${tile.key}`).toBeLessThanOrEqual(5);
        expect(text, key).not.toContain("=");
      }
    }
  });

  it("returns undefined for an unknown key", () => {
    expect(challengeCardCopy("nope")).toBeUndefined();
  });
});

describe("challenge card layout", () => {
  it("stacks the tiles on a narrow screen", () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        "src/features/live-game-session/match/components/challenge-card.tsx",
      ),
      "utf8",
    );
    expect(source).toContain("grid-cols-1");
    expect(source).toContain("sm:grid-cols-3");
  });
});
