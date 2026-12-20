import { describe, expect, it } from "vitest";
import { ALL_TRIAL_PACKS } from "./packs";
import { football1 } from "./packs/football-1";
import { trialResult, type Side } from "./rules";
import { resultTaunt, roundTaunt, slippedTaunt } from "./taunts";

const after = (...winners: (Side | null)[]) =>
  resultTaunt(
    trialResult(winners.map((winner) => ({ winner, points: 0, max: 10 }))),
  );
const you = "player" as const;
const him = "opponent" as const;

describe("what the opponent says about the result", () => {
  it.each([
    [[him, him, him], "كنت ألعب بيد وحدة، ما حبيت أحرجك."],
    [[him, him, null], "كنت ألعب بيد وحدة، ما حبيت أحرجك."],
    [[him, him, you], "قربت! بس القريب ما ينحسب."],
    [[him, null, null], "قربت! بس القريب ما ينحسب."],
    [[him, you, null], "تعادل؟ أنا كنت أسخّن."],
    [[null, null, null], "تعادل؟ أنا كنت أسخّن."],
    [[you, you, him], "حظ. خل واحد من أصحابك يجرب ونشوف."],
    [[you, null, null], "حظ. خل واحد من أصحابك يجرب ونشوف."],
    [[you, you, null], "طيب، لا تنشرها. خلها بيننا."],
    [[you, you, you], "طيب، لا تنشرها. خلها بيننا."],
  ])("%j", (winners, line) => {
    expect(after(...winners)).toBe(line);
  });
});

describe("what the opponent says during play", () => {
  it("speaks after the first and the last round only", () => {
    for (const count of [3, 4])
      for (let at = 1; at < count - 1; at += 1)
        expect(roundTaunt(at, count, him, false)).toBeNull();
  });

  it.each([
    [0, him, false, "سهلة."],
    [0, you, false, "خليتها لك."],
    [0, him, true, "نمت؟"],
    [3, him, false, "أعطيك وقت زيادة؟"],
    [3, you, false, "لا تتعود."],
    [3, him, true, "أعطيك وقت زيادة؟"],
    [0, null, false, null],
    [3, null, false, null],
  ] as const)("round %i, %s, late %s", (at, winner, late, line) => {
    expect(roundTaunt(at, 4, winner, late)).toBe(line);
  });

  it("never repeats a line beside an answer within a pack", () => {
    for (const pack of ALL_TRIAL_PACKS) {
      const lines = pack.challenges.flatMap((challenge) =>
        challenge.kind === "ryo"
          ? challenge.turns.flatMap((turn) =>
              turn.by === "opponent" ? [turn.opponentLine] : [],
            )
          : [],
      );
      expect(new Set(lines).size).toBe(lines.length);
      if (pack === football1)
        expect(lines).toEqual(["شكلك متردد.", "صدّقني، أو لا تصدّقني."]);
    }
  });
});

describe("what the opponent says about real names slipped to him", () => {
  it.each([
    [him, 2, null],
    [him, 3, "دسّيت لي 3 صح! أنت معي ولا ضدي؟"],
    [him, 4, "دسّيت لي 4 صح! أنت معي ولا ضدي؟"],
    [him, 5, "دسّيت لي 5 صح! أنت معي ولا ضدي؟"],
    [you, 3, null],
  ] as const)("%s after %i", (winner, slipped, line) => {
    expect(slippedTaunt(winner, slipped)).toBe(line);
  });
});
