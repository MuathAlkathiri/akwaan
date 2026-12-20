import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OFFERED_TRIAL_PACKS } from "./packs";
import { football1 } from "./packs/football-1";
import { games1 } from "./packs/games-1";
import { readTrialSave, saveProgress } from "./storage";
import { trackTrial } from "./track";
import { TrialStart } from "./trial-start";

vi.mock("./track", async (original) => ({
  ...(await original<typeof import("./track")>()),
  trackTrial: vi.fn(),
}));

let now = 0;
const tap = (name: string) => {
  now += 1_000;
  fireEvent.click(screen.getByRole("button", { name }));
};
async function open() {
  render(<TrialStart packs={OFFERED_TRIAL_PACKS} />);
  await act(async () => undefined);
}
const counted = () =>
  vi
    .mocked(trackTrial)
    .mock.calls.map(([pack, source, event]) => [pack.id, source, event]);

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  vi.spyOn(Date, "now").mockImplementation(() => now);
  window.localStorage.clear();
  window.history.replaceState(null, "", "/try?from=x");
  vi.mocked(trackTrial).mockClear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the start of /try", () => {
  it("asks which trial, and counts the visit before any choice", async () => {
    await open();
    expect(
      screen.getByRole("heading", { name: "تقدر على مقمق؟" }),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["الألعاب", "كرة القدم"]);
    expect(counted()).toEqual([["try", "x", "open"]]);
  });

  it("goes straight into the chosen trial", async () => {
    await open();
    tap("كرة القدم");
    expect(screen.getByText("التحدي 1 من 3")).toBeVisible();
    expect(screen.getByRole("heading")).toHaveTextContent("مين أقرب");
    expect(counted().slice(1)).toEqual([
      ["football-1", "x", "open"],
      ["football-1", "x", "start"],
    ]);
  });

  it("opens the games as they were", async () => {
    await open();
    tap("الألعاب");
    expect(screen.getByRole("heading")).toHaveTextContent("تذكّر اللون");
  });

  it("offers to go on with a trial left half way, and leaves the other alone", async () => {
    const done = { winner: "player" as const, points: 30, max: 40 };
    saveProgress(football1, [done]);
    await open();
    tap("كرة القدم");
    tap("كمّل");
    expect(screen.getByText("التحدي 2 من 3")).toBeVisible();
    expect(readTrialSave(football1).progress).toEqual([done]);
    expect(readTrialSave(games1).progress).toBeNull();
  });
});
