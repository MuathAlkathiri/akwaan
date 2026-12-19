import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrialPack } from "./pack";
import { games1 } from "./packs/games-1";
import { trialResult, type ChallengeResult } from "./rules";
import { readTrialSave, saveFirstResult, saveProgress } from "./storage";

const EMPTY = { progress: null, first: null };
const KEY = "akwaan:trial:games-1:v2";
const won: ChallengeResult = { winner: "player", points: 24, max: 30 };
const lost: ChallengeResult = { winner: "opponent", points: 10, max: 30 };

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the saved trial", () => {
  it("keeps progress, and forgets it", () => {
    expect(readTrialSave(games1)).toEqual(EMPTY);
    saveProgress(games1, [won]);
    expect(readTrialSave(games1)).toEqual({ progress: [won], first: null });
    saveProgress(games1, null);
    expect(readTrialSave(games1)).toEqual(EMPTY);
  });

  it("keeps the first result through a better replay", () => {
    const first = trialResult([lost, lost, won]);
    const better = trialResult([won, won, won]);
    expect(saveFirstResult(games1, first)).toEqual(first);
    expect(saveFirstResult(games1, better)).toEqual(first);
    saveProgress(games1, [won]);
    expect(readTrialSave(games1)).toEqual({ progress: [won], first });
  });

  it("starts fresh on another version of the pack", () => {
    saveProgress(games1, [won]);
    const next: TrialPack = { ...games1, version: games1.version + 1 };
    expect(readTrialSave(next)).toEqual(EMPTY);
  });

  it.each([
    ["corrupt JSON", "{nope"],
    ["not an object", "null"],
    ["too many results", JSON.stringify({ progress: [won, won, won] })],
    ["no results", JSON.stringify({ progress: [] })],
    ["a result of another shape", JSON.stringify({ progress: [{ a: 1 }] })],
    ["a first result of another shape", JSON.stringify({ first: { wins: 2 } })],
  ])("starts fresh on %s", (_name, stored) => {
    localStorage.setItem(KEY, stored);
    expect(readTrialSave(games1)).toEqual(EMPTY);
  });

  it("plays on when the browser blocks storage", () => {
    const blocked = () => {
      throw new DOMException("denied", "SecurityError");
    };
    vi.spyOn(window, "localStorage", "get").mockImplementation(blocked);
    const result = trialResult([won, won, won]);
    expect(readTrialSave(games1)).toEqual(EMPTY);
    expect(() => saveProgress(games1, [won])).not.toThrow();
    expect(saveFirstResult(games1, result)).toEqual(result);
  });
});
