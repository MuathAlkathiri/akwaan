import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  STOP_SAFETY_TIMEOUT_MS,
  useVoiceInput,
} from "@/features/live-game-session/hooks/use-voice-input";

/**
 * A player leaves the game window (another app, a locked phone, the other team's
 * window on the same phone) and comes back. iOS may suspend the page with an
 * engine open and never report its end, so the hook cannot wait for `onend`.
 */

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  /** Engines started and neither ended nor asked to let go. */
  static open = 0;
  static mostOpen = 0;
  aborted = 0;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  private live = false;

  constructor() {
    FakeRecognition.instances.push(this);
  }
  start() {
    this.live = true;
    FakeRecognition.open += 1;
    FakeRecognition.mostOpen = Math.max(
      FakeRecognition.mostOpen,
      FakeRecognition.open,
    );
  }
  stop() {}
  abort() {
    this.aborted += 1;
    this.release();
  }
  private release() {
    if (!this.live) return;
    this.live = false;
    FakeRecognition.open -= 1;
  }
  end() {
    this.release();
    this.onend?.();
  }
  fail(error: string) {
    this.onerror?.({ error });
  }
  hear(transcript: string) {
    this.onresult?.({
      resultIndex: 0,
      results: {
        length: 1,
        0: { isFinal: true, length: 1, 0: { transcript, confidence: 0.9 } },
      },
    });
  }
  static latest() {
    return FakeRecognition.instances[FakeRecognition.instances.length - 1];
  }
}

const engines = () => FakeRecognition.instances.length;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const setVisibility = (value: "hidden" | "visible") =>
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(value);
const go = (value: "hidden" | "visible") =>
  act(() => {
    setVisibility(value);
    document.dispatchEvent(new Event("visibilitychange"));
  });
/** Long enough for the safety timeout and the restart after it. */
const SETTLE = STOP_SAFETY_TIMEOUT_MS + 500;

const setup = (over: Record<string, unknown> = {}) => {
  const onFinalTranscript = vi.fn();
  const view = renderHook(
    (props: Record<string, unknown>) =>
      useVoiceInput({
        enabled: true,
        connection: "connected",
        lifecycleKey: "item-1",
        autoListen: true,
        onFinalTranscript,
        ...props,
      } as never),
    { initialProps: over },
  );
  wait(250);
  return { ...view, onFinalTranscript };
};

beforeEach(() => {
  vi.useFakeTimers();
  FakeRecognition.instances = [];
  FakeRecognition.open = 0;
  FakeRecognition.mostOpen = 0;
  (window as unknown as Record<string, unknown>).SpeechRecognition =
    FakeRecognition;
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(
    "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1",
  );
  setVisibility("visible");
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
});

describe("coming back during a whole-turn listen", () => {
  it("replaces an engine that died silently while the page was hidden", () => {
    const { result, onFinalTranscript } = setup();
    const dead = FakeRecognition.latest();

    go("hidden");
    wait(5_000);
    go("visible");
    wait(SETTLE);

    expect(engines()).toBe(2);
    expect(dead.aborted).toBe(1);
    expect(FakeRecognition.mostOpen).toBe(1);
    expect(result.current.state).toBe("listening");
    act(() => FakeRecognition.latest().hear("سيارة مطافي"));
    expect(onFinalTranscript).toHaveBeenCalledWith("سيارة مطافي", []);
  });

  it("replaces it even when only the return was reported", () => {
    setup();
    go("visible");
    wait(SETTLE);
    expect(engines()).toBe(2);
    expect(FakeRecognition.mostOpen).toBe(1);
  });

  it("waits for the old engine to let go when the return is quick", () => {
    setup();
    const old = FakeRecognition.latest();
    go("hidden");
    go("visible");
    wait(400);
    expect(engines()).toBe(1);
    act(() => old.end());
    expect(engines()).toBe(2);
    wait(SETTLE);
    expect(engines()).toBe(2);
  });

  it("ignores the old engine's late error and end once a fresh one is open", () => {
    const { result } = setup();
    const old = FakeRecognition.latest();
    go("hidden");
    go("visible");
    wait(SETTLE);
    expect(engines()).toBe(2);
    act(() => old.fail("not-allowed"));
    act(() => old.end());
    wait(SETTLE);
    expect(result.current.state).toBe("listening");
    expect(engines()).toBe(2);
  });

  it("recovers when the old engine reports its error and end just after the return", () => {
    const { result } = setup();
    const old = FakeRecognition.latest();
    go("hidden");
    go("visible");
    act(() => old.fail("aborted"));
    act(() => old.end());
    wait(SETTLE);
    expect(result.current.state).toBe("listening");
    expect(engines()).toBe(2);
  });

  it("comes back from the browser's page cache", () => {
    setup();
    act(() => void window.dispatchEvent(new Event("pagehide")));
    const shown = new Event("pageshow");
    Object.defineProperty(shown, "persisted", { value: true });
    act(() => void window.dispatchEvent(shown));
    wait(SETTLE);
    expect(engines()).toBe(2);
    expect(FakeRecognition.mostOpen).toBe(1);
  });

  it("leaves a muted mic muted", () => {
    const { result } = setup();
    act(() => result.current.toggleMute());
    act(() => FakeRecognition.latest().end());
    go("hidden");
    go("visible");
    wait(SETTLE);
    expect(result.current.muted).toBe(true);
    expect(engines()).toBe(1);
  });

  it("stays off when the turn passed while the player was away", () => {
    const { rerender } = setup();
    go("hidden");
    rerender({ enabled: false, lifecycleKey: "item-2" });
    go("visible");
    wait(SETTLE);
    expect(engines()).toBe(1);
  });
});

describe("while the page is hidden", () => {
  it("starts nothing for a turn that begins, then listens on return", () => {
    const { rerender } = setup({ enabled: false });
    go("hidden");
    rerender({ enabled: true, lifecycleKey: "item-2" });
    wait(5_000);
    expect(engines()).toBe(0);
    go("visible");
    wait(SETTLE);
    expect(engines()).toBe(1);
  });

  it("does not believe a refusal the hidden page caused", () => {
    const { result } = setup();
    go("hidden");
    act(() => FakeRecognition.latest().fail("not-allowed"));
    act(() => FakeRecognition.latest().end());
    wait(3_000);
    go("visible");
    wait(SETTLE);
    expect(result.current.state).toBe("listening");
  });

  it("does not give up over a run of errors from the hidden page", () => {
    const { result } = setup();
    go("hidden");
    for (let round = 0; round < 8; round += 1) {
      act(() => FakeRecognition.latest().fail("audio-capture"));
      act(() => FakeRecognition.latest().end());
      wait(2_500);
    }
    go("visible");
    wait(SETTLE);
    expect(result.current.state).toBe("listening");
  });
});

describe("the return and the socket, in either order", () => {
  it("listens once when the page returns before the socket does", () => {
    const { rerender, result } = setup();
    go("hidden");
    rerender({ connection: "reconnecting" });
    go("visible");
    wait(SETTLE);
    expect(engines()).toBe(1);
    expect(result.current.state).toBe("reconnecting");
    rerender({ connection: "connected" });
    wait(SETTLE);
    expect(engines()).toBe(2);
    expect(FakeRecognition.mostOpen).toBe(1);
  });

  it("listens once when the socket returns before the page does", () => {
    const { rerender } = setup();
    go("hidden");
    rerender({ connection: "reconnecting" });
    rerender({ connection: "connected" });
    wait(SETTLE);
    expect(engines()).toBe(1);
    go("visible");
    wait(SETTLE);
    expect(engines()).toBe(2);
    expect(FakeRecognition.mostOpen).toBe(1);
  });

  it("recovers when the dead socket is only noticed after the return", () => {
    const { rerender, result } = setup();
    go("hidden");
    go("visible");
    wait(SETTLE);
    rerender({ connection: "reconnecting" });
    wait(SETTLE);
    rerender({ connection: "connected" });
    wait(SETTLE);
    expect(result.current.state).toBe("listening");
    expect(FakeRecognition.mostOpen).toBe(1);
  });
});

describe("a mic that listens only on a tap (المرحلة)", () => {
  const tapToListen = () => {
    const view = setup({ autoListen: false });
    act(() => view.result.current.start());
    return view;
  };

  it("does not start by itself on return, and the next tap works", () => {
    const { result } = tapToListen();
    go("hidden");
    go("visible");
    wait(SETTLE);
    expect(result.current.state).toBe("idle");
    expect(engines()).toBe(1);
    act(() => result.current.start());
    expect(engines()).toBe(2);
  });

  it("still delivers a sentence that was already finished", () => {
    const { onFinalTranscript } = tapToListen();
    act(() => FakeRecognition.latest().hear("طوكيو"));
    go("hidden");
    go("visible");
    wait(SETTLE);
    expect(onFinalTranscript).toHaveBeenCalledWith("طوكيو", []);
  });
});

describe("cleanup and measurements", () => {
  it("describes the mic as it stands, with its recent errors", () => {
    const { result } = setup();
    expect(result.current.micStatus()).toEqual({
      state: "listening",
      eng: "ios",
      engines: 1,
      errors: [],
    });
    act(() => FakeRecognition.latest().fail("audio-capture"));
    act(() => FakeRecognition.latest().end());
    wait(SETTLE);
    expect(result.current.micStatus()).toEqual({
      state: "listening",
      eng: "ios",
      engines: 2,
      errors: [expect.stringMatching(/^audio-capture \d+ms$/)],
    });
    act(() => result.current.toggleMute());
    expect(result.current.micStatus().state).toBe("muted");
  });

  it("does nothing after unmount", () => {
    const { unmount } = setup();
    go("hidden");
    unmount();
    go("visible");
    wait(SETTLE);
    expect(engines()).toBe(1);
  });
});
