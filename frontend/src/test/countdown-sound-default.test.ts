import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  primeCountdownSoundOnFirstGesture,
  resetCountdownSoundForTests,
  useAudioLocked,
  useCountdownSoundPreference,
} from "@/features/live-game-session/match/components/countdown-sound";

/**
 * Sound is on by default (2026-12-04): a device that never chose reads as on,
 * and the first gesture on the page unlocks audio for it. An explicit "off"
 * stays off, and is never overridden by that gesture.
 */
class FakeAudioContext {
  state = "running";
  resume() {
    return Promise.resolve();
  }
}

describe("countdown sound default", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetCountdownSoundForTests();
    vi.stubGlobal("AudioContext", FakeAudioContext);
    Object.defineProperty(window, "AudioContext", {
      value: FakeAudioContext,
      configurable: true,
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it("no stored choice reads as on once unlocked", () => {
    const locked = renderHook(() => useAudioLocked());
    expect(locked.result.current).toBe(true);
    const pref = renderHook(() => useCountdownSoundPreference());
    expect(pref.result.current[0]).toBe(false);
    const cleanup = primeCountdownSoundOnFirstGesture();
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(pref.result.current[0]).toBe(true);
    expect(locked.result.current).toBe(false);
    cleanup();
  });

  it("a stored off stays off", () => {
    window.localStorage.setItem("akwaan.countdownSound", "off");
    const pref = renderHook(() => useCountdownSoundPreference());
    const locked = renderHook(() => useAudioLocked());
    const cleanup = primeCountdownSoundOnFirstGesture();
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(pref.result.current[0]).toBe(false);
    expect(locked.result.current).toBe(false);
    cleanup();
  });

  it("the first gesture primes audio unless off", () => {
    const pref = renderHook(() => useCountdownSoundPreference());
    const cleanup = primeCountdownSoundOnFirstGesture();
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    });
    expect(pref.result.current[0]).toBe(true);
    cleanup();
  });
});
