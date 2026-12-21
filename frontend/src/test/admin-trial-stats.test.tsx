import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ default: api }));

import type { TrialStats, TrialTotals } from "@/features/trial-stats/api";
import {
  dayMonthLabel,
  funnelSteps,
  outcomeShares,
  packLabel,
  periodRange,
  shareOf,
} from "@/features/trial-stats/model";
import { TrialStatsScreen } from "@/features/trial-stats/trial-stats-screen";

const totals = (patch: Partial<TrialTotals> = {}): TrialTotals => ({
  open: 0,
  start: 0,
  "finish-1": 0,
  "finish-2": 0,
  "finish-3": 0,
  complete: 0,
  share: 0,
  "with-friends": 0,
  "player-won": 0,
  "opponent-won": 0,
  draw: 0,
  ...patch,
});

const SOURCES = [
  "x",
  "snap",
  "tiktok",
  "instagram",
  "whatsapp",
  "friends",
  "home",
  "other",
] as const;

const played = totals({
  open: 200,
  start: 100,
  "finish-1": 80,
  "finish-2": 60,
  "finish-3": 50,
  complete: 50,
  share: 12,
  "with-friends": 9,
  "player-won": 10,
  "opponent-won": 25,
  draw: 5,
});

const stats = (patch: Partial<TrialStats> = {}): TrialStats => ({
  packs: ["games-1", "music-9"],
  totals: played,
  bySource: SOURCES.map((source) => ({
    source,
    totals: source === "friends" ? played : totals(),
  })),
  byDay: [{ day: "2026-12-20", totals: played }],
  ...patch,
});

describe("trial stats numbers", () => {
  it("counts the period in Riyadh days, today included", () => {
    // 22:30 UTC is already the 20th in Riyadh.
    const now = new Date("2026-12-19T22:30:00Z");
    expect(periodRange("today", now)).toEqual({
      from: "2026-12-20",
      to: "2026-12-20",
    });
    expect(periodRange("7", now)).toEqual({
      from: "2026-12-14",
      to: "2026-12-20",
    });
    expect(periodRange("30", now).from).toBe("2026-11-21");
    expect(periodRange("all", now)).toEqual({});
  });

  it("gives no percentage of nothing", () => {
    expect(shareOf(1, 4)).toBe(25);
    expect(shareOf(0, 0)).toBeNull();
    expect(shareOf(3, 0)).toBeNull();
  });

  it("measures the challenges against those who started", () => {
    expect(
      funnelSteps(played).map((step) => [step.label, step.count, step.share]),
    ).toEqual([
      ["فتحوا الرابط", 200, null],
      ["بدأوا اللعب", 100, 50],
      ["خلّصوا التحدي الأول", 80, 80],
      ["خلّصوا التحدي الثاني", 60, 60],
      ["خلّصوا التحدي الثالث", 50, 50],
    ]);
  });

  it("keeps every bar inside its track when replays outnumber opens", () => {
    const widths = funnelSteps(totals({ open: 10, start: 20 })).map(
      (step) => step.width,
    );
    expect(widths).toEqual([50, 100, 0, 0, 0]);
    expect(funnelSteps(totals()).every((step) => step.width === 0)).toBe(true);
  });

  it("shares outcomes out of the games whose outcome was counted", () => {
    expect(outcomeShares(played)).toEqual({
      counted: 40,
      player: 25,
      opponent: 63,
      draw: 13,
    });
    expect(outcomeShares(totals({ complete: 50 })).player).toBeNull();
  });

  it("writes a day short, without moving it", () => {
    expect(dayMonthLabel("2026-12-20")).toBe("20 ديسمبر");
  });

  it("names the known packs and shows an unknown one by its id", () => {
    expect(packLabel("games-1")).toBe("الألعاب");
    expect(packLabel("football-1")).toBe("كرة القدم");
    expect(packLabel("ahli-nassr-1")).toBe("الأهلي والنصر");
    expect(packLabel("music-9")).toBe("music-9");
  });
});

describe("TrialStatsScreen", () => {
  const show = () =>
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <TrialStatsScreen />
      </QueryClientProvider>,
    );

  beforeEach(() => {
    api.get.mockReset();
    api.get.mockResolvedValue({ data: { data: stats() } });
  });

  it("shows the main numbers and says they are plays, not people", async () => {
    show();
    const main = await screen.findByTestId("trial-main");
    for (const number of ["200", "100", "50", "10", "25", "5"])
      expect(within(main).getAllByText(number).length).toBeGreaterThan(0);
    expect(screen.getByTestId("trial-note").textContent).toContain(
      "مو عدد أشخاص",
    );
    expect(
      within(screen.getByTestId("trial-sources")).getByText(
        "رابط نشره لاعب مع نتيجته",
      ),
    ).toBeTruthy();
  });

  it("asks the server again for another period and pack", async () => {
    show();
    await screen.findByTestId("trial-main");
    expect(Object.keys(api.get.mock.calls[0][1].params)).toEqual([
      "from",
      "to",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "الكل" }));
    fireEvent.change(screen.getByLabelText("الحزمة"), {
      target: { value: "football-1" },
    });
    await vi.waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith("/admin/trial-counters", {
        params: { packId: "football-1" },
      }),
    );
  });

  it("says so when nothing was counted, and still offers the links", async () => {
    api.get.mockResolvedValue({
      data: {
        data: stats({
          packs: [],
          totals: totals(),
          bySource: SOURCES.map((source) => ({ source, totals: totals() })),
          byDay: [],
        }),
      },
    });
    show();
    expect(
      await screen.findByText("ما فيه لعب بهالفترة لين الحين."),
    ).toBeTruthy();
    expect(screen.queryByTestId("trial-main")).toBeNull();
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
    expect(screen.getByTestId("trial-links")).toBeTruthy();
  });

  it("offers a retry when the numbers do not arrive", async () => {
    api.get.mockRejectedValue(new Error("down"));
    show();
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByTestId("trial-main")).toBeNull();
  });

  it("copies each platform's own link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    show();
    const links = screen.getByTestId("trial-links");
    for (const button of within(links).getAllByRole("button"))
      fireEvent.click(button);
    expect(writeText.mock.calls.map(([link]) => link)).toEqual(
      ["x", "snap", "tiktok", "instagram", "whatsapp"].map(
        (from) => `https://playakwaan.com/try?from=${from}`,
      ),
    );
  });
});
