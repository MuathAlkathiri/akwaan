import { afterEach, describe, expect, it, vi } from "vitest";
import { games1 } from "./packs/games-1";
import { trackTrial, trialSource } from "./track";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("trialSource", () => {
  it("reads a known ?from= and files the rest under other", () => {
    expect(trialSource("?from=snap")).toBe("snap");
    expect(trialSource("?x=1&from=friends")).toBe("friends");
    expect(trialSource("?from=home")).toBe("home");
    expect(trialSource("?from=somewhere")).toBe("other");
    expect(trialSource("")).toBe("other");
  });
});

describe("trackTrial", () => {
  it("posts one small count that outlives the page", () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetcher);
    trackTrial(games1, "x", "open");
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toMatch(/\/trial-counters$/);
    expect(init).toMatchObject({
      method: "POST",
      keepalive: true,
      credentials: "omit",
    });
    expect(JSON.parse(init.body)).toEqual({
      packId: "games-1",
      version: 2,
      source: "x",
      event: "open",
    });
  });

  it("says nothing when the count is lost", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(() => trackTrial(games1, "x", "open")).not.toThrow();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 429 }),
    );
    expect(() => trackTrial(games1, "x", "open")).not.toThrow();
    vi.stubGlobal("fetch", undefined);
    expect(() => trackTrial(games1, "x", "open")).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off("unhandledRejection", unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
