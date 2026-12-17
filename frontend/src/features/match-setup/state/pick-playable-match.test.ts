import { describe, expect, it, vi } from "vitest";
import type { ScopeCheckResult } from "../api/setup-content-check";
import { PICK_ATTEMPTS, pickPlayableMatch } from "./pick-playable-match";

const scopesOf = (worldId: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${worldId}-${index + 1}`);

const short = (scopeId: string): ScopeCheckResult => ({
  ok: false,
  shortfall: {
    slotKey: "slot_1",
    challengeTypeSlug: "xo",
    challengeName: "XO",
    scopeId,
    scopeName: scopeId,
    unseen: 0,
    message: "",
  },
});

const OK: ScopeCheckResult = { ok: true };
/** Leaves every list in its own order, so a test can say who is drawn first. */
const inOrder = () => 0.999999;

describe("pickPlayableMatch", () => {
  it("draws three different Worlds with four different Scopes each", async () => {
    const picked = await pickPlayableMatch({
      worldIds: ["a", "b", "c", "d"],
      openScopeIds: async (id) => scopesOf(id, 7),
      checkScopes: async () => OK,
    });
    expect(picked?.map((entry) => entry.occurrenceIndex)).toEqual([0, 1, 2]);
    expect(new Set(picked?.map((entry) => entry.worldId)).size).toBe(3);
    for (const entry of picked ?? []) {
      expect(new Set(entry.selectedScopeIds).size).toBe(4);
      for (const id of entry.selectedScopeIds) {
        expect(id.startsWith(`${entry.worldId}-`)).toBe(true);
      }
    }
  });

  it("passes over a World with fewer than four open Scopes", async () => {
    const checkScopes = vi.fn(async () => OK);
    const picked = await pickPlayableMatch({
      worldIds: ["a", "spent", "b", "c"],
      openScopeIds: async (id) => scopesOf(id, id === "spent" ? 3 : 4),
      checkScopes,
      random: inOrder,
    });
    expect(picked?.map((entry) => entry.worldId)).toEqual(["a", "b", "c"]);
    expect(checkScopes).not.toHaveBeenCalledWith("spent", expect.anything());
  });

  it("gives up without asking when three Worlds cannot be filled", async () => {
    const checkScopes = vi.fn(async () => OK);
    expect(
      await pickPlayableMatch({
        worldIds: ["a", "b", "c"],
        openScopeIds: async (id) => scopesOf(id, id === "c" ? 3 : 4),
        checkScopes,
      }),
    ).toBeUndefined();
    expect(checkScopes).not.toHaveBeenCalled();
  });

  it("draws a short World again without the Scope the server named", async () => {
    const checkScopes = vi.fn(async (_world: string, ids: string[]) =>
      ids.includes("b-2") ? short("b-2") : OK,
    );
    const picked = await pickPlayableMatch({
      worldIds: ["a", "b", "c", "d"],
      openScopeIds: async (id) => scopesOf(id, 5),
      checkScopes,
      random: inOrder,
    });
    expect(picked?.map((entry) => entry.worldId)).toEqual(["a", "b", "c"]);
    expect(picked?.[1].selectedScopeIds).toEqual(["b-1", "b-3", "b-4", "b-5"]);
    // The two that passed are not asked about twice.
    expect(checkScopes).toHaveBeenCalledTimes(4);
  });

  it("moves to another World when new Scopes did not help", async () => {
    const checkScopes = vi.fn(async (world: string, ids: string[]) =>
      world === "b" ? short(ids[0]) : OK,
    );
    const picked = await pickPlayableMatch({
      worldIds: ["a", "b", "c", "d"],
      openScopeIds: async (id) => scopesOf(id, 8),
      checkScopes,
      random: inOrder,
    });
    expect(picked?.map((entry) => entry.worldId)).toEqual(["a", "d", "c"]);
    expect(
      checkScopes.mock.calls.filter(([world]) => world === "b"),
    ).toHaveLength(2);
  });

  it("gives up after five attempts", async () => {
    const checkScopes = vi.fn(async (world: string, ids: string[]) =>
      world === "c" ? short(ids[0]) : OK,
    );
    expect(
      await pickPlayableMatch({
        worldIds: ["a", "b", "c"],
        openScopeIds: async (id) => scopesOf(id, 20),
        checkScopes,
        random: inOrder,
      }),
    ).toBeUndefined();
    expect(PICK_ATTEMPTS).toBe(5);
    expect(
      checkScopes.mock.calls.filter(([world]) => world === "c"),
    ).toHaveLength(5);
  });
});
