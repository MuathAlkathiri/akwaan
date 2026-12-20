import { existsSync } from "node:fs";
import { join } from "node:path";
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

  it("puts each trial's own World picture on its card, in space kept for it", async () => {
    render(<TrialStart packs={[...OFFERED_TRIAL_PACKS].reverse()} />);
    await act(async () => undefined);
    for (const [name, file] of [
      ["كرة القدم", "/try/worlds/football.webp"],
      ["الألعاب", "/try/worlds/games.webp"],
    ] as const) {
      const card = screen.getByRole("button", { name });
      const picture = card.querySelector("img")!;
      expect(new URL(picture.src).pathname).toBe(file);
      expect(picture).toHaveAttribute("alt", "");
      expect(picture.parentElement).toHaveClass("aspect-[480/506]");
      expect(existsSync(join(process.cwd(), "public", file))).toBe(true);
    }
  });

  it("still opens a trial whose picture is missing or never came", async () => {
    const { picture: _, ...plain } = football1;
    render(<TrialStart packs={[games1, plain]} />);
    await act(async () => undefined);
    const games = screen.getByRole("button", { name: "الألعاب" });
    fireEvent.error(games.querySelector("img")!);
    // No broken-picture sign: the empty place is all that is left.
    expect(games.querySelector("img")).toBeNull();
    expect(games).toBeEnabled();
    tap("كرة القدم");
    expect(screen.getByText("التحدي 1 من 3")).toBeVisible();
  });

  it("leads home until a trial is chosen", async () => {
    await open();
    expect(
      screen.getByRole("link", { name: "الصفحة الرئيسية" }),
    ).toHaveAttribute("href", "/");
    tap("كرة القدم");
    expect(screen.queryAllByRole("link")).toEqual([]);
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
