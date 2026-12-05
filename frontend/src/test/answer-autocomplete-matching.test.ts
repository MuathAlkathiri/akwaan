import { describe, expect, it } from "vitest";

import {
  type AnswerChoice,
  matchAnswerChoices,
  normalizeForMatch,
  readAnswerChoices,
  skeletonOf,
} from "@/features/answer-autocomplete/match-answer-choices";

const choice = (
  key: string,
  label: string,
  ...forms: string[]
): AnswerChoice => ({
  key,
  label,
  forms: [label, ...forms],
});

const pool: AnswerChoice[] = [
  choice("ايتاتشي", "إيتاتشي", "Itachi", "إيتاشي"),
  choice("ساسكي", "ساسكي", "Sasuke"),
  choice("ناروتو", "ناروتو", "Naruto"),
  choice("كاكاشي", "كاكاشي", "Kakashi"),
  choice("مادارا", "مادارا", "Madara"),
  choice("ساكورا", "ساكورا", "Sakura"),
  choice("ساي", "ساي", "Sai"),
  choice("جيرايا", "جيرايا", "Jiraiya"),
  choice("ايتاشي-كلون", "إيتاتشي الآخر", "Itachi Clone"),
];
const keys = (typed: string, choices = pool) =>
  matchAnswerChoices(typed, choices).map((entry) => entry.key);

describe("normalizeForMatch", () => {
  it("folds hamza, alef forms, taa marbuta, alef maqsura, harakat and tatweel", () => {
    expect(normalizeForMatch("أإآٱ")).toBe("اااا");
    expect(normalizeForMatch("مدرسة")).toBe("مدرسه");
    expect(normalizeForMatch("مصطفى")).toBe("مصطفي");
    expect(normalizeForMatch("مؤمن")).toBe("مومن");
    expect(normalizeForMatch("هيئة")).toBe("هييه");
    expect(normalizeForMatch("إِيتَاتْشِي")).toBe("ايتاتشي");
    expect(normalizeForMatch("كــاكــاشي")).toBe("كاكاشي");
  });

  it("trims, lowercases Latin and strips Latin accents", () => {
    expect(normalizeForMatch("  ITÁCHI ")).toBe("itachi");
    expect(normalizeForMatch("Pokémon")).toBe("pokemon");
  });

  it("builds the skeleton without ا و ي", () => {
    expect(skeletonOf("ايتاتشي")).toBe("تتش");
    expect(skeletonOf("اتا")).toBe("ت");
  });
});

describe("matchAnswerChoices", () => {
  it("matches «اتا» to «ايتاتشي» through the skeleton", () => {
    expect(keys("اتا")).toContain("ايتاتشي");
  });

  it("matches «ايتا» and «إيتا» directly", () => {
    expect(keys("ايتا")[0]).toBe("ايتاتشي");
    expect(keys("إيتا")[0]).toBe("ايتاتشي");
  });

  it("matches a Latin prefix «ita» to «Itachi»", () => {
    expect(keys("ita")).toContain("ايتاتشي");
    expect(keys("ITA")).toContain("ايتاتشي");
  });

  it("needs at least two characters after normalization", () => {
    expect(keys("")).toEqual([]);
    expect(keys("س")).toEqual([]);
    expect(keys(" ـسـ ")).toEqual([]);
    expect(keys("سا").length).toBeGreaterThan(0);
  });

  it("returns at most five", () => {
    const many = Array.from({ length: 9 }, (_, index) =>
      choice(`k${index}`, `سامي ${index}`),
    );
    expect(matchAnswerChoices("سا", many)).toHaveLength(5);
  });

  it("ranks direct prefixes before skeleton-only matches, then shorter labels", () => {
    const ranked = keys("سا");
    // ساي, ساسكي, ساكورا all start with «سا»; the shortest label leads.
    expect(ranked.slice(0, 3)).toEqual(["ساي", "ساسكي", "ساكورا"]);
    const mixed = keys("اتا");
    // «اتا» is no direct prefix of anything here, so all are skeleton matches,
    // and the shorter label wins.
    expect(mixed[0]).toBe("ايتاتشي");
    expect(mixed).toContain("ايتاشي-كلون");
  });

  it("keeps the pool's order between equal ranks and lengths", () => {
    const tied = [choice("b", "بسام"), choice("a", "بسمة")];
    expect(keys("بس", tied)).toEqual(["b", "a"]);
  });

  it("finds a name through any of its forms", () => {
    expect(keys("naru")).toEqual(["ناروتو"]);
  });

  it("does not match text that is neither a prefix nor a skeleton prefix", () => {
    expect(keys("شي")).toEqual([]);
    expect(keys("zz")).toEqual([]);
  });
});

describe("readAnswerChoices", () => {
  it("reads the pool only in autocomplete mode", () => {
    const state = {
      answerInput: "autocomplete",
      answerChoicesJson: JSON.stringify(pool.slice(0, 2)),
    };
    expect(readAnswerChoices(state)).toEqual(pool.slice(0, 2));
    expect(readAnswerChoices({})).toBeUndefined();
    expect(
      readAnswerChoices({ answerInput: "text", answerChoicesJson: "[]" }),
    ).toBeUndefined();
    expect(
      readAnswerChoices({
        answerInput: "autocomplete",
        answerChoicesJson: "{",
      }),
    ).toBeUndefined();
  });
});
