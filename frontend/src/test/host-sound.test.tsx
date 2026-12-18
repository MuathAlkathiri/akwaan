import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetCountdownSoundForTests,
  useAudioLocked,
  useCountdownSoundEnabled,
} from "@/features/live-game-session/match/components/countdown-sound";
import { useHostSoundUnlock } from "@/features/live-game-session/match/components/host-sound";
import {
  PlaySound,
  resetPlaySoundForTests,
} from "@/features/live-game-session/match/components/stage/play-sound";

/**
 * Owner decision 2026-12-18: the room's sound plays by itself, with no switch.
 * The host screen unlocks both sound engines from any tap or key, from the
 * waiting room to the end of the Match, and at once on a page the browser
 * already counts as touched.
 */
class FakeAudioContext {
  state = "running";
  currentTime = 0;
  destination = {};
  resume() {
    return Promise.resolve();
  }
  createGain() {
    return {
      gain: { value: 1, setTargetAtTime() {} },
      connect: (node: unknown) => node,
    };
  }
  createDynamicsCompressor() {
    return {
      threshold: { value: 0 },
      ratio: { value: 0 },
      connect: (node: unknown) => node,
    };
  }
  createWaveShaper() {
    return { curve: null, connect: (node: unknown) => node };
  }
}

function setActivation(hasBeenActive: boolean | undefined) {
  Object.defineProperty(navigator, "userActivation", {
    configurable: true,
    value: hasBeenActive === undefined ? undefined : { hasBeenActive },
  });
}

beforeEach(() => {
  resetCountdownSoundForTests();
  resetPlaySoundForTests();
  window.localStorage.clear();
  (window as unknown as { AudioContext: unknown }).AudioContext =
    FakeAudioContext;
  setActivation(false);
});
afterEach(() => {
  vi.restoreAllMocks();
  delete (window as unknown as { AudioContext?: unknown }).AudioContext;
  setActivation(undefined);
});

function mountHostScreen() {
  const host = renderHook(() => useHostSoundUnlock());
  const locked = renderHook(() => useAudioLocked());
  const enabled = renderHook(() => useCountdownSoundEnabled());
  return { host, locked, enabled };
}

describe("the host screen unlocks the room's sound by itself", () => {
  it("stays locked on a fresh page nobody touched (a refresh mid-Match)", () => {
    const { locked, enabled } = mountHostScreen();
    expect(locked.result.current).toBe(true);
    expect(enabled.result.current).toBe(false);
  });

  it("unlocks both engines on the first tap anywhere", () => {
    const stage = vi.spyOn(PlaySound, "on");
    const { locked, enabled } = mountHostScreen();
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(locked.result.current).toBe(false);
    expect(enabled.result.current).toBe(true);
    expect(stage).toHaveBeenCalled();
  });

  it("unlocks on a key press too", () => {
    const { enabled } = mountHostScreen();
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    });
    expect(enabled.result.current).toBe(true);
  });

  it("unlocks at once when the page was already touched (the waiting room's taps)", () => {
    setActivation(true);
    const stage = vi.spyOn(PlaySound, "on");
    const { locked, enabled } = mountHostScreen();
    expect(locked.result.current).toBe(false);
    expect(enabled.result.current).toBe(true);
    expect(stage).toHaveBeenCalled();
  });

  it("ignores a device's old stored off", () => {
    window.localStorage.setItem("akwaan.countdownSound", "off");
    setActivation(true);
    const { enabled } = mountHostScreen();
    expect(enabled.result.current).toBe(true);
  });

  it("keeps listening after the first tap, for the whole Match", () => {
    const stage = vi.spyOn(PlaySound, "on");
    mountHostScreen();
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    const afterFirst = stage.mock.calls.length;
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(stage.mock.calls.length).toBeGreaterThan(afterFirst);
  });

  it("stops listening when the host screen goes away", () => {
    const stage = vi.spyOn(PlaySound, "on");
    const { host } = mountHostScreen();
    host.unmount();
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(stage).not.toHaveBeenCalled();
  });
});
