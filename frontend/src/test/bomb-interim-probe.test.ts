import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BOMB_PROBE_INTERVAL_MS,
  BOMB_PROBE_MAX_WORDS,
  createBombInterimProbe,
} from "@/features/live-game-session/hooks/bomb-interim-probe";

/**
 * Which growing readings القنبلة asks the server about. The server judges;
 * this only decides what is worth sending and when.
 */
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("probing a reading while it is still being spoken", () => {
  it("sends the first reading at once", () => {
    const send = vi.fn();
    createBombInterimProbe(send).offer("جير");
    expect(send).toHaveBeenCalledWith("جير");
  });

  it("holds readings that come too fast, then sends only the newest", () => {
    const send = vi.fn();
    const probe = createBombInterimProbe(send);

    probe.offer("جير");
    probe.offer("جيرا");
    probe.offer("جيرايا");
    expect(send).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(BOMB_PROBE_INTERVAL_MS);
    expect(send.mock.calls).toEqual([["جير"], ["جيرايا"]]);
  });

  it("never asks about the same reading twice in a row", () => {
    const send = vi.fn();
    const probe = createBombInterimProbe(send);

    probe.offer("جيرايا");
    vi.advanceTimersByTime(BOMB_PROBE_INTERVAL_MS * 2);
    probe.offer("جيرايا");
    probe.offer("  جيرايا ");

    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends only the last words of a long, overlapping sentence", () => {
    const send = vi.fn();
    const words = Array.from({ length: 20 }, (_, index) => `كلمة${index}`);

    createBombInterimProbe(send).offer(words.join(" "));

    expect(send.mock.calls[0][0].split(" ")).toEqual(
      words.slice(-BOMB_PROBE_MAX_WORDS),
    );
  });

  it("drops what was waiting when the picture changes", () => {
    const send = vi.fn();
    const probe = createBombInterimProbe(send);
    probe.offer("هذا");
    probe.offer("هذا ميسي");

    probe.reset();
    vi.advanceTimersByTime(BOMB_PROBE_INTERVAL_MS * 4);

    expect(send).toHaveBeenCalledTimes(1);
    // And the same words said to the new picture are asked about again.
    probe.offer("هذا");
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("ignores an empty reading", () => {
    const send = vi.fn();
    createBombInterimProbe(send).offer("   ");
    expect(send).not.toHaveBeenCalled();
  });
});

describe("asking about a finished reading", () => {
  it("waits out the interval, then gives the server's verdict", async () => {
    const send = vi.fn().mockResolvedValue(true);
    const probe = createBombInterimProbe(send);
    probe.offer("باص");
    const verdict = probe.ask("باص");
    expect(send).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(BOMB_PROBE_INTERVAL_MS);

    expect(send).toHaveBeenCalledTimes(2);
    await expect(verdict).resolves.toBe(true);
  });

  it("reads no verdict as a miss", async () => {
    await expect(createBombInterimProbe(vi.fn()).ask("سكب")).resolves.toBe(false);
  });
});
