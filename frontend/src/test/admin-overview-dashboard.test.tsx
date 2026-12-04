import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  durationLabel,
  overviewAttention,
  sarLabel,
  weekChange,
  type AdminOverview,
} from "@/features/dashboard/overview";

const day = (date: string, salesHalalas = 0, matchesStarted = 0) => ({
  date,
  salesHalalas,
  salesCount: salesHalalas ? 1 : 0,
  matchesStarted,
  newPlayers: 0,
});

function overview(patch: Partial<AdminOverview> = {}): AdminOverview {
  return {
    generatedAt: "2026-12-04T09:00:00Z",
    timezone: "Asia/Riyadh",
    excludesAdminAccounts: true,
    thresholds: { stuckMatchMinutes: 120, unfinishedPurchaseMinutes: 30 },
    sales: {
      today: { count: 3, halalas: 7500, discounted: 1 },
      last7: { count: 10, halalas: 30000, discounted: 2 },
      previous7: { count: 8, halalas: 25000, discounted: 0 },
      unfinished7: 4,
    },
    matches: {
      startedToday: 5,
      completedToday: 3,
      cancelledToday: 0,
      activeNow: 2,
      stuck: 1,
      oldestStuckMinutes: 190,
      refundedToday: 0,
    },
    players: { total: 120, newToday: 4, new7: 20, playedLast7: 33 },
    feedback: { defectsToday: 2, defects7: 5, questionsReported7: 3 },
    engine: {
      periodKey: "2026-12",
      capMicros: 25_000_000,
      spentMicros: 21_000_000,
      reservedMicros: 0,
      failedJobs7: 1,
      awaitingReviewJobs: 2,
    },
    trend: Array.from({ length: 14 }, (_, i) =>
      day(new Date(Date.UTC(2026, 10, 21 + i)).toISOString().slice(0, 10), i * 100, i),
    ),
    ...patch,
  };
}

const state = vi.hoisted(() => ({ overview: undefined as unknown, playersLeft: undefined as unknown }));

vi.mock("@/features/dashboard/overview", async (original) => ({
  ...(await original<typeof import("@/features/dashboard/overview")>()),
  useAdminOverview: () => state.overview,
}));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useWorlds: () => ({ isPending: false, isError: false, data: [], refetch: vi.fn() }),
}));
vi.mock("@/features/content-engine-review/api", () => ({ listCandidates: vi.fn() }));
vi.mock("@/features/dashboard/players-left", async (original) => ({
  ...(await original<typeof import("@/features/dashboard/players-left")>()),
  usePlayersLeft: () => ({ isPending: false, isError: false, data: state.playersLeft }),
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: () => ({ isPending: false, isError: false, data: 0, refetch: vi.fn() }),
}));

import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { playersLeftAttention, playersLeftLabel, type WorldPlayersLeft } from "@/features/dashboard/players-left";

const left = (patch: Partial<WorldPlayersLeft> = {}): WorldPlayersLeft => ({
  worldId: "w1",
  players: 10,
  runningLow: 0,
  outOfQuestions: 0,
  lowestRemaining: 40,
  totalReady: 200,
  ...patch,
});

describe("players running out of a World", () => {
  it("says who is close and who is out, and nothing when nobody is", () => {
    expect(playersLeftLabel(left({ runningLow: 3, outOfQuestions: 1 }))).toBe("3 لاعب قرب يخلّصه · 1 خلّصه");
    expect(playersLeftLabel(left())).toBeNull();
    expect(playersLeftLabel(undefined)).toBeNull();
  });

  it("raises one attention item naming the Worlds, worst first", () => {
    const names: Record<string, string> = { w1: "كرة القدم", w2: "الأنمي" };
    const items = playersLeftAttention(
      { threshold: 30, worlds: [left({ runningLow: 1 }), left({ worldId: "w2", runningLow: 2, outOfQuestions: 2 }), left({ worldId: "w3" })] },
      (id) => names[id],
    );
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("5 لاعب باقي لهم أقل من 30 سؤال جديد");
    expect(items[0].detail).toBe("الأنمي، كرة القدم");
    expect(playersLeftAttention({ threshold: 30, worlds: [left()] }, () => undefined)).toEqual([]);
  });
});

describe("overview helpers", () => {
  it("formats riyals in Western digits", () => {
    expect(sarLabel(250050)).toBe("2,500.5 ر.س");
  });

  it("compares with the week before, without a percentage from zero", () => {
    expect(weekChange(120, 100)).toBe("\u2066+20%\u2069 عن الأسبوع اللي قبل");
    expect(weekChange(80, 100)).toBe("\u2066−20%\u2069 عن الأسبوع اللي قبل");
    expect(weekChange(5, 0)).toBe("الأسبوع اللي قبل كان صفر");
    expect(weekChange(100, 100)).toBe("نفس الأسبوع اللي قبل");
  });

  it("says durations by the hour", () => {
    expect(durationLabel(45)).toBe("45 دقيقة");
    expect(durationLabel(130)).toBe("ساعتين");
    expect(durationLabel(60 * 50)).toBe("يومين");
  });

  it("lists what needs the owner, stuck Matches first, and never the unfinished checkouts", () => {
    const items = overviewAttention(overview());
    expect(items.map((item) => item.key)).toEqual(["stuck", "engine-failed", "engine-budget", "defects"]);
    expect(items[0].detail).toContain("3 ساعات");
    expect(items[0].href).toBe("/admin/matches?filter=stuck");
    expect(items.find((i) => i.key === "defects")?.href).toBe("/admin/player-feedback");
  });

  it("is quiet when nothing is wrong, and when the engine has not answered", () => {
    const calm = overview({
      matches: { ...overview().matches, stuck: 0 },
      feedback: { defectsToday: 0, defects7: 0, questionsReported7: 0 },
      engine: null,
    });
    expect(overviewAttention(calm)).toEqual([]);
  });
});

describe("AdminDashboard", () => {
  beforeEach(() => {
    state.overview = { isPending: false, isError: false, data: overview(), refetch: vi.fn() };
    state.playersLeft = undefined;
  });

  it("leads with today's sales, Matches, players and engine spend", () => {
    render(<AdminDashboard />);
    const today = screen.getByTestId("overview-today");
    expect(within(today).getByText("75 ر.س")).toBeTruthy();
    expect(within(today).getByText("3 طلب · 1 بكود خصم")).toBeTruthy();
    expect(within(today).getByText(/\+20%\u2069 عن الأسبوع اللي قبل/)).toBeTruthy();
    expect(within(today).getByText("خلصت 3 · شغّالة الحين 2")).toBeTruthy();
    expect(within(today).getByText("21 ر.س")).toBeTruthy();
    expect(within(today).getByText("من 25 ر.س · \u206684%\u2069")).toBeTruthy();
  });

  it("puts the day's problems in «يحتاج انتباهك»", () => {
    render(<AdminDashboard />);
    const attention = screen.getByTestId("overview-attention");
    expect(within(attention).getByText("1 مباراة شغّالة وما تحركت")).toBeTruthy();
    expect(within(attention).getByText("2 بلاغ «فيه غلط» اليوم")).toBeTruthy();
  });

  it("draws both 14-day trends with a table view", () => {
    render(<AdminDashboard />);
    expect(screen.getByTestId("trend-sales").querySelectorAll("[data-value]")).toHaveLength(14);
    expect(screen.getByTestId("trend-matches").querySelector("table")).toBeTruthy();
  });

  it("says the engine figure has not arrived rather than showing zero", () => {
    state.overview = { isPending: false, isError: false, data: overview({ engine: null }), refetch: vi.fn() };
    render(<AdminDashboard />);
    expect(screen.getByText("الرقم ما وصل من المحرك بعد")).toBeTruthy();
  });
});
