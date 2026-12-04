import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  filterTallies,
  groupDefects,
  sinceLabel,
  talliesSummary,
  type SignalTally,
} from "@/features/player-feedback/model";

const api = vi.hoisted(() => ({
  defects: {
    isPending: false,
    isError: false,
    refetch: vi.fn(),
    data: [
      { contentItemId: "q1", challengeTypeKey: "marhala", matchId: "m1", createdAt: "2026-12-04T08:00:00Z" },
      { contentItemId: "q1", challengeTypeKey: "marhala", matchId: "m2", createdAt: "2026-12-04T09:00:00Z" },
      { contentItemId: "gone", challengeTypeKey: "top-5", matchId: "m3", createdAt: "2026-12-03T09:00:00Z" },
    ],
  },
  tallies: {
    isPending: false,
    isError: false,
    refetch: vi.fn(),
    data: [
      { contentItemId: "q1", challengeTypeKey: "marhala", liked: 1, defect: 2 },
      { contentItemId: "q2", challengeTypeKey: "top-5", liked: 5, defect: 0 },
    ],
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useWorlds: () => ({ data: [{ id: "w1", name: "كرة القدم" }] }),
  useChallengeTypes: () => ({
    data: [
      { slug: "marhala", name: "المرحلة" },
      { slug: "top-5", name: "توب ٥" },
    ],
  }),
}));
vi.mock("@/features/player-feedback/api", () => ({
  DEFECT_LIMIT: 300,
  downloadTalliesCsv: vi.fn(),
  useDefectSignals: () => api.defects,
  useSignalTallies: () => api.tallies,
  useScopeName: () => ({ data: "الدوري السعودي" }),
  useReportedQuestion: (id: string) =>
    id === "gone"
      ? { isPending: false, isError: true, data: undefined }
      : {
          isPending: false,
          isError: false,
          data: { id, worldId: "w1", scopeId: "s1", prompt: { ar: id === "q1" ? "مين هداف الدوري؟" : "رتّب الأندية" } },
        },
}));

import { PlayerFeedbackScreen } from "@/features/player-feedback/player-feedback-screen";

describe("player feedback model", () => {
  it("groups defects per question, newest report first, counting distinct matches", () => {
    const groups = groupDefects(api.defects.data);
    expect(groups.map((g) => g.contentItemId)).toEqual(["q1", "gone"]);
    expect(groups[0]).toMatchObject({ reports: 2, matches: 2, lastReportedAt: "2026-12-04T09:00:00Z" });
  });

  it("filters and summarises tallies", () => {
    const rows: SignalTally[] = api.tallies.data;
    expect(filterTallies(rows, "defect").map((r) => r.contentItemId)).toEqual(["q1"]);
    expect(filterTallies(rows, "liked").map((r) => r.contentItemId)).toEqual(["q2", "q1"]);
    expect(talliesSummary(rows)).toEqual({ questions: 2, liked: 6, defect: 2, reported: 1 });
  });

  it("says when in relative Arabic, and a dash when it cannot", () => {
    const now = new Date("2026-12-04T12:00:00Z");
    expect(sinceLabel("2026-12-04T09:00:00Z", now)).toMatch(/٣|3/);
    expect(sinceLabel(null, now)).toBe("—");
    expect(sinceLabel("nonsense", now)).toBe("—");
  });
});

describe("PlayerFeedbackScreen", () => {
  it("shows the reported question in words with its World and Scope, never the raw id up front", () => {
    render(<PlayerFeedbackScreen />);
    const defects = screen.getByTestId("player-defects");
    expect(within(defects).getAllByText("مين هداف الدوري؟").length).toBeGreaterThan(0);
    expect(within(defects).getByText("كرة القدم · الدوري السعودي")).toBeTruthy();
    expect(within(defects).getByText("2 بلاغ من 2 مباريات")).toBeTruthy();
    expect(within(defects).getByText("المرحلة")).toBeTruthy();
  });

  it("names a question it cannot read instead of failing", () => {
    render(<PlayerFeedbackScreen />);
    expect(screen.getByTestId("reported-question-missing").textContent).toContain("سؤال محذوف");
  });

  it("lists every tally with its counts", () => {
    render(<PlayerFeedbackScreen />);
    const tallies = screen.getByTestId("player-tallies");
    expect(within(tallies).getByText("رتّب الأندية")).toBeTruthy();
    expect(within(tallies).getByText("5")).toBeTruthy();
    expect(screen.getByText(/2 سؤال عليه تقييم · 1 سؤال مبلّغ عنه/)).toBeTruthy();
  });
});
