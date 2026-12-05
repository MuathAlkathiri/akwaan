import { describe, expect, it } from "vitest";

import type { EngineAcceptance, EngineAcceptanceStats } from "@/features/content-engine-review/api";
import { acceptanceLine, expectedApproved, lossLine } from "@/features/content-engine-review/acceptance";

const stats = (patch: Partial<EngineAcceptanceStats> = {}): EngineAcceptanceStats => ({
  jobs: 6,
  generated: 120,
  generationFailed: 4,
  screenedOut: 30,
  reachedReview: 86,
  approved: 50,
  rejected: 24,
  pending: 12,
  spentMicros: 9_000_000,
  acceptanceRate: 50 / 74,
  approvedPer20: 9.5,
  microsPerApproved: 180_000,
  ...patch,
});

const target = (scopeKey: string) => ({ worldKey: "football", scopeKey, mechanicKey: "ryo" });

describe("acceptance in words", () => {
  it("says the rate, what 20 turn into and what an approved question costs, in Western digits", () => {
    expect(acceptanceLine(stats())).toBe("تقبل ⁦68%⁩ · من كل 20 تطلع 9.5 · السؤال المعتمد 0.18 ر.س");
    expect(acceptanceLine(stats({ approvedPer20: 11 }))).toContain("من كل 20 تطلع 11 ·");
  });

  it("does not guess from a handful of decisions, and stays quiet where nothing was made", () => {
    expect(acceptanceLine(stats({ acceptanceRate: null }))).toBe("قليل عشان نحكم على نسبة القبول");
    expect(acceptanceLine(stats({ approvedPer20: null, microsPerApproved: null }))).toBe("تقبل ⁦68%⁩");
    expect(acceptanceLine(stats({ generated: 0 }))).toBeNull();
    expect(acceptanceLine(undefined)).toBeNull();
  });

  it("says where the rest went, leaving out what is zero", () => {
    expect(lossLine(stats())).toBe(
      "من 120 تولّد: 50 اعتمدته · 24 رفضته · 30 طاح في الفحص · 4 ما تولّد · 12 ينتظر قرارك",
    );
    expect(lossLine(stats({ generationFailed: 0, pending: 0 }))).toBe(
      "من 120 تولّد: 50 اعتمدته · 24 رفضته · 30 طاح في الفحص",
    );
  });
});

describe("what a fill is likely to end with", () => {
  const acceptance = (cells: EngineAcceptance["cells"], worldPer20: number | null): EngineAcceptance => ({
    days: 90,
    since: "2026-09-05T00:00:00Z",
    minDecisions: 10,
    overall: stats(),
    worlds: [{ worldKey: "football", ...stats({ approvedPer20: worldPer20 }) }],
    cells,
  });

  it("uses each cell's own rate, and its World's where the cell has too little", () => {
    const data = acceptance([{ ...target("a"), ...stats({ approvedPer20: 15 }) }, { ...target("b"), ...stats({ approvedPer20: null }) }], 8);
    expect(expectedApproved([{ target: target("a"), count: 20 }, { target: target("b"), count: 20 }, { target: target("c"), count: 10 }], data)).toBe(
      15 + 8 + 4,
    );
  });

  it("shows no guess when neither the cell nor its World can say", () => {
    expect(expectedApproved([{ target: target("a"), count: 20 }], acceptance([], null))).toBeNull();
    expect(expectedApproved([{ target: target("a"), count: 20 }], undefined)).toBeNull();
  });
});
