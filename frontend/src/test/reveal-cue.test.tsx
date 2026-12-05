import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CountdownSurfaceProvider } from "@/features/live-game-session/match/components/countdown-presentation";
import { playCountdownCue } from "@/features/live-game-session/match/components/countdown-sound";
import {
  useRevealCue,
  type RevealVerdict,
} from "@/features/live-game-session/match/components/use-reveal-cue";

/**
 * The reveal's one cue: a fresh moment sounds once on the stage, a stale one
 * (a reconnect, a late snapshot) stays silent, and a phone only vibrates.
 */
const CLOCK = Date.parse("2026-01-01T00:00:10.000Z");

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => Date.parse("2026-01-01T00:00:10.000Z") }),
);
vi.mock(
  "@/features/live-game-session/match/components/countdown-sound",
  () => ({
    playCountdownCue: vi.fn(),
  }),
);

type Moment = {
  key: string;
  resolvedAt: string;
  verdict: RevealVerdict;
  cueOnly?: boolean;
};

const fresh = (over: Partial<Moment> = {}): Moment => ({
  key: "item-1",
  resolvedAt: new Date(CLOCK - 300).toISOString(),
  verdict: "correct",
  ...over,
});

function mount(surface: "stage" | "compact", initial: Moment | undefined) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CountdownSurfaceProvider surface={surface}>
      {children}
    </CountdownSurfaceProvider>
  );
  return renderHook(({ moment }) => useRevealCue(moment), {
    wrapper,
    initialProps: { moment: initial },
  });
}

describe("useRevealCue", () => {
  const vibrate = vi.fn();
  beforeEach(() => {
    vi.mocked(playCountdownCue).mockClear();
    vibrate.mockClear();
    Object.defineProperty(navigator, "vibrate", {
      value: vibrate,
      configurable: true,
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("sounds celebrate once per key on the stage", () => {
    const moment = fresh();
    const { rerender } = mount("stage", moment);
    rerender({ moment });
    rerender({ moment: { ...moment } });
    expect(playCountdownCue).toHaveBeenCalledTimes(1);
    expect(playCountdownCue).toHaveBeenCalledWith("answer-celebrate");
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("stays silent for a stale moment", () => {
    mount(
      "stage",
      fresh({ resolvedAt: new Date(CLOCK - 2_000).toISOString() }),
    );
    expect(playCountdownCue).not.toHaveBeenCalled();
  });

  it("vibrates on a phone and never sounds", () => {
    mount("compact", fresh());
    expect(vibrate).toHaveBeenCalledWith(60);
    mount("compact", fresh({ key: "item-2", verdict: "wrong" }));
    expect(vibrate).toHaveBeenLastCalledWith([60, 80, 60]);
    expect(playCountdownCue).not.toHaveBeenCalled();
  });

  it("a cue-only moment sounds on the stage and never vibrates a phone", () => {
    mount("compact", fresh({ key: "miss-1", verdict: "wrong", cueOnly: true }));
    expect(vibrate).not.toHaveBeenCalled();
    mount("stage", fresh({ key: "miss-2", verdict: "wrong", cueOnly: true }));
    expect(playCountdownCue).toHaveBeenCalledTimes(1);
    expect(playCountdownCue).toHaveBeenCalledWith("answer-wrong");
  });

  it("wrong and nobody map to answer-wrong and answer-nobody", () => {
    mount("stage", fresh({ key: "a", verdict: "wrong" }));
    expect(playCountdownCue).toHaveBeenLastCalledWith("answer-wrong");
    mount("stage", fresh({ key: "b", verdict: "nobody" }));
    expect(playCountdownCue).toHaveBeenLastCalledWith("answer-nobody");
  });
});
