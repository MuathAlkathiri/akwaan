import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  useVoiceInput,
  voiceEngineKind,
} from "@/features/live-game-session/hooks/use-voice-input";

/**
 * The whole-turn listener as القنبلة needs it (2026-12-10 diagnosis).
 *
 * The old shape heard one sentence, waited for the engine to call it final,
 * stopped the engine and started a new one — deaf for 0.3–0.7 s after every
 * try, exactly when a player repeats the name. These pin the new shape: one
 * engine stays open across tries, a reading is reported while it grows, and
 * the three ways the old hook went deaf or sent a clipped reading stay fixed.
 */

type FakeResult = {
  transcript: string;
  isFinal?: boolean;
  confidence?: number;
  alternatives?: string[];
};

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  started = 0;
  stopped = 0;
  aborted = 0;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;

  constructor() {
    FakeRecognition.instances.push(this);
  }
  start() {
    this.started += 1;
  }
  stop() {
    this.stopped += 1;
  }
  abort() {
    this.aborted += 1;
  }
  /** The engine's whole result list, as it stands after this event. */
  results(list: FakeResult[], resultIndex = 0) {
    const results: Record<string | number, unknown> = { length: list.length };
    list.forEach((entry, index) => {
      const readings = [entry.transcript, ...(entry.alternatives ?? [])];
      const result: Record<string | number, unknown> = {
        isFinal: entry.isFinal ?? false,
        length: readings.length,
      };
      readings.forEach((transcript, rank) => {
        result[rank] = { transcript, confidence: entry.confidence };
      });
      results[index] = result;
    });
    this.onresult?.({ resultIndex, results });
  }
  fail(error: string) {
    this.onerror?.({ error });
  }
  static latest() {
    return FakeRecognition.instances[FakeRecognition.instances.length - 1];
  }
}

const RESTART = 250;
const DESKTOP =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1";

const useAgent = (value: string) =>
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(value);

const setup = (over: Record<string, unknown> = {}) => {
  const onFinalTranscript = vi.fn();
  const onInterimTranscript = vi.fn();
  const view = renderHook(
    (props: Record<string, unknown>) =>
      useVoiceInput({
        enabled: true,
        connection: "connected",
        lifecycleKey: "item-1",
        autoListen: true,
        onFinalTranscript,
        onInterimTranscript,
        ...props,
      } as never),
    { initialProps: over },
  );
  act(() => void vi.advanceTimersByTime(RESTART));
  return { ...view, onFinalTranscript, onInterimTranscript };
};

beforeEach(() => {
  vi.useFakeTimers();
  FakeRecognition.instances = [];
  (window as unknown as Record<string, unknown>).SpeechRecognition =
    FakeRecognition;
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  useAgent(DESKTOP);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
});

describe("the microphone stays open across tries", () => {
  it("asks the engine to keep listening, and does not stop it after an answer", () => {
    const { onFinalTranscript } = setup();
    const engine = FakeRecognition.latest();
    expect(engine.continuous).toBe(true);

    act(() => engine.results([{ transcript: "جيرية", isFinal: true }]));

    expect(onFinalTranscript).toHaveBeenCalledWith("جيرية", []);
    expect(engine.stopped).toBe(0);
    expect(engine.aborted).toBe(0);
    act(() => void vi.advanceTimersByTime(2_000));
    expect(FakeRecognition.instances).toHaveLength(1);
  });

  it("hears the next try at once, on the same engine, while the last is still being judged", () => {
    const { onFinalTranscript, result } = setup();
    const engine = FakeRecognition.latest();

    act(() => engine.results([{ transcript: "جيرية", isFinal: true }]));
    // No verdict has come back and no time has passed: the repeat is heard.
    act(() =>
      engine.results(
        [
          { transcript: "جيرية", isFinal: true },
          { transcript: "جيرايا", isFinal: true },
        ],
        1,
      ),
    );

    expect(onFinalTranscript.mock.calls).toEqual([
      ["جيرية", []],
      ["جيرايا", ["جيرية جيرايا"]],
    ]);
    expect(result.current.state).toBe("listening");
    expect(FakeRecognition.instances).toHaveLength(1);
  });

  it("does not send the same sentence twice when the engine repeats its final", () => {
    const { onFinalTranscript } = setup();
    const engine = FakeRecognition.latest();

    act(() => engine.results([{ transcript: "طوكيو", isFinal: true }]));
    act(() => engine.results([{ transcript: "طوكيو", isFinal: true }]));

    expect(onFinalTranscript).toHaveBeenCalledTimes(1);
  });

  it("opens a new engine at once when this one ends by itself", () => {
    setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "ميسي", isFinal: true }]));

    act(() => engine.onend?.());
    act(() => void vi.advanceTimersByTime(50));

    expect(FakeRecognition.instances).toHaveLength(2);
  });

  it("keeps the same engine when only the picture changes, and drops the sentence in progress", () => {
    const { onFinalTranscript, rerender } = setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "هذا" }]));

    // A skip: same player, next picture.
    rerender({ lifecycleKey: "item-2" });
    act(() => void vi.advanceTimersByTime(RESTART));
    expect(FakeRecognition.instances).toHaveLength(1);
    expect(engine.aborted).toBe(0);

    // The sentence that began under the old picture is not an answer to this one…
    act(() => engine.results([{ transcript: "هذا ميسي", isFinal: true }]));
    expect(onFinalTranscript).not.toHaveBeenCalled();
    // …and the next one is.
    act(() =>
      engine.results(
        [
          { transcript: "هذا ميسي", isFinal: true },
          { transcript: "رونالدو", isFinal: true },
        ],
        1,
      ),
    );
    expect(onFinalTranscript).toHaveBeenCalledWith("رونالدو", []);
  });

  it("lets go of the microphone when the turn passes", () => {
    const { rerender } = setup();
    const engine = FakeRecognition.latest();

    rerender({ enabled: false, lifecycleKey: "item-2" });

    expect(engine.aborted).toBe(1);
  });
});

describe("a reading is reported while it grows", () => {
  it("joins the stable and the unstable half of an interim reading", () => {
    const { onInterimTranscript, result } = setup();
    const engine = FakeRecognition.latest();

    // Chrome reports what it is sure of and what it is still deciding as two
    // results in one event (measured 2026-12-10).
    act(() =>
      engine.results([
        { transcript: "ريال", confidence: 0.9 },
        { transcript: "مدريد", confidence: 0.01 },
      ]),
    );

    expect(result.current.transcript).toBe("ريال مدريد");
    expect(onInterimTranscript).toHaveBeenLastCalledWith("ريال مدريد");
  });

  it("reports a reading once however many times the engine repeats it", () => {
    const { onInterimTranscript } = setup();
    const engine = FakeRecognition.latest();

    act(() => engine.results([{ transcript: "جير" }]));
    act(() => engine.results([{ transcript: "جير" }]));
    act(() => engine.results([{ transcript: "جيرايا" }]));

    expect(onInterimTranscript.mock.calls).toEqual([["جير"], ["جيرايا"]]);
  });

  it("includes recent finals inside the 4 s rolling window, and drops older ones", () => {
    const { onInterimTranscript } = setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "ناروتو", isFinal: true }]));

    act(() =>
      engine.results(
        [{ transcript: "ناروتو", isFinal: true }, { transcript: "لا جيرايا" }],
        1,
      ),
    );
    expect(onInterimTranscript).toHaveBeenLastCalledWith("ناروتو لا جيرايا");

    // Once the 4 s window expires, only the new reading is offered.
    act(() => void vi.advanceTimersByTime(4_100));
    act(() =>
      engine.results(
        [{ transcript: "ناروتو", isFinal: true }, { transcript: "جيرايا" }],
        1,
      ),
    );
    expect(onInterimTranscript).toHaveBeenLastCalledWith("جيرايا");
  });
});

describe("an engine that ends without a final result", () => {
  it("sends the whole reading, not its last chunk", () => {
    const { onFinalTranscript } = setup();
    const engine = FakeRecognition.latest();
    act(() =>
      engine.results([
        { transcript: "ريال", confidence: 0.9 },
        { transcript: "مدريد", confidence: 0.01 },
      ]),
    );

    act(() => engine.onend?.());

    expect(onFinalTranscript).toHaveBeenCalledWith("ريال مدريد", []);
    // And the mic is back at once, not after the silence delay.
    act(() => void vi.advanceTimersByTime(50));
    expect(FakeRecognition.instances).toHaveLength(2);
  });

  it("does not send a reading twice: once as final, once at the end", () => {
    const { onFinalTranscript } = setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "طوكيو" }]));
    act(() => engine.results([{ transcript: "طوكيو", isFinal: true }]));

    act(() => engine.onend?.());

    expect(onFinalTranscript).toHaveBeenCalledTimes(1);
  });

  it("backs off from an engine that keeps ending the moment it starts", () => {
    setup();
    for (let round = 0; round < 6; round += 1) {
      act(() => FakeRecognition.latest().onend?.());
      act(() => void vi.advanceTimersByTime(RESTART));
    }
    // Six instant ends in 1.5 s: a fixed 250 ms retry would be on its 7th engine.
    expect(FakeRecognition.instances.length).toBeLessThan(5);

    act(() => void vi.advanceTimersByTime(4_000));
    expect(FakeRecognition.instances.length).toBeGreaterThanOrEqual(4);
  });
});

describe("a refused microphone does not stay dead", () => {
  const hearThenRefuse = (times: number) => {
    for (let round = 0; round < times; round += 1) {
      act(() => FakeRecognition.latest().fail("not-allowed"));
      act(() => FakeRecognition.latest().onend?.());
      act(() => void vi.advanceTimersByTime(2_500));
    }
  };

  it("believes a refusal only after several in a row", () => {
    const { result } = setup();
    act(() =>
      FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: true }]),
    );
    act(() => FakeRecognition.latest().onend?.());
    act(() => void vi.advanceTimersByTime(50));

    hearThenRefuse(3);
    expect(result.current.state).not.toBe("permission-denied");
    hearThenRefuse(1);
    expect(result.current.state).toBe("permission-denied");
  });

  it("tries again on the next picture instead of dying at its first refusal", () => {
    const { result, rerender } = setup();
    act(() =>
      FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: true }]),
    );
    act(() => FakeRecognition.latest().onend?.());
    act(() => void vi.advanceTimersByTime(50));
    hearThenRefuse(4);
    expect(result.current.state).toBe("permission-denied");
    const before = FakeRecognition.instances.length;

    rerender({ lifecycleKey: "item-2" });
    act(() => void vi.advanceTimersByTime(RESTART));
    expect(FakeRecognition.instances.length).toBe(before + 1);
    // One refusal on the new picture is a retry, not a verdict.
    hearThenRefuse(1);
    expect(result.current.state).not.toBe("permission-denied");
  });

  it("comes back when the player taps the mic off and on", () => {
    const { result } = setup();
    act(() =>
      FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: true }]),
    );
    act(() => FakeRecognition.latest().onend?.());
    act(() => void vi.advanceTimersByTime(50));
    hearThenRefuse(4);
    const before = FakeRecognition.instances.length;

    act(() => result.current.toggleMute());
    act(() => result.current.toggleMute());
    act(() => void vi.advanceTimersByTime(RESTART));

    expect(FakeRecognition.instances.length).toBe(before + 1);
  });

  it("still does not hammer a microphone that was never allowed", () => {
    setup();
    act(() => FakeRecognition.latest().fail("not-allowed"));
    act(() => void vi.advanceTimersByTime(10_000));
    expect(FakeRecognition.instances).toHaveLength(1);
  });
});

describe("an engine error mid-turn", () => {
  const failOnce = (error: string) => {
    act(() => FakeRecognition.latest().fail(error));
    act(() => FakeRecognition.latest().onend?.());
  };

  it.each(["network", "audio-capture", "aborted"])(
    "recovers by itself after «%s»",
    (error) => {
      const { result } = setup();
      failOnce(error);
      act(() => void vi.advanceTimersByTime(RESTART));
      expect(FakeRecognition.instances).toHaveLength(2);
      expect(result.current.state).toBe("listening");
    },
  );

  it("asks again a little later each time, then stops asking for this picture", () => {
    const { result } = setup();
    // A microphone another app holds fails on every start.
    for (let round = 0; round < 10; round += 1) {
      failOnce("audio-capture");
      act(() => void vi.advanceTimersByTime(2_000));
    }
    // 250 → 500 → 1000 → 2000 ms, then it gives up: five engines in twenty
    // seconds, not eighty.
    expect(FakeRecognition.instances).toHaveLength(5);
    expect(result.current.state).toBe("error");
    act(() => void vi.advanceTimersByTime(30_000));
    expect(FakeRecognition.instances).toHaveLength(5);
  });

  it("starts counting again once it hears the player", () => {
    const { result } = setup();
    for (let round = 0; round < 4; round += 1) {
      failOnce("network");
      act(() => void vi.advanceTimersByTime(2_000));
    }
    act(() =>
      FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: false }]),
    );
    for (let round = 0; round < 4; round += 1) {
      failOnce("network");
      act(() => void vi.advanceTimersByTime(2_000));
    }
    expect(result.current.state).not.toBe("error");
  });

  it("tries again on the next picture, and on a tap that does not mute", () => {
    const { result, rerender } = setup();
    for (let round = 0; round < 5; round += 1) {
      failOnce("network");
      act(() => void vi.advanceTimersByTime(2_000));
    }
    expect(result.current.state).toBe("error");

    rerender({ lifecycleKey: "item-2" });
    act(() => void vi.advanceTimersByTime(RESTART));
    expect(FakeRecognition.instances).toHaveLength(6);

    for (let round = 0; round < 5; round += 1) {
      failOnce("network");
      act(() => void vi.advanceTimersByTime(2_000));
    }
    expect(result.current.state).toBe("error");
    const before = FakeRecognition.instances.length;
    // One tap, and the mic is back: it was not listening, so nothing to mute.
    act(() => result.current.toggleMute());
    expect(result.current.muted).toBe(false);
    act(() => void vi.advanceTimersByTime(RESTART));
    expect(FakeRecognition.instances).toHaveLength(before + 1);
  });

  it("never retries a microphone that was never allowed", () => {
    const { result } = setup();
    failOnce("not-allowed");
    act(() => void vi.advanceTimersByTime(10_000));
    expect(result.current.state).toBe("permission-denied");
    expect(FakeRecognition.instances).toHaveLength(1);
  });
});

describe("what differs by device", () => {
  it("tells the three engines apart", () => {
    expect(voiceEngineKind(DESKTOP, 0)).toBe("desktop");
    expect(voiceEngineKind(ANDROID, 5)).toBe("android");
    expect(voiceEngineKind(IPHONE, 5)).toBe("ios");
    // iPadOS reports itself as a Mac; the touch screen gives it away.
    expect(voiceEngineKind(DESKTOP, 5)).toBe("ios");
  });

  it("does not ask iOS to keep listening: Safari's continuous mode is unreliable", () => {
    useAgent(IPHONE);
    setup();
    expect(FakeRecognition.latest().continuous).toBe(false);
  });

  it("treats Android's zero-confidence 'final' as a reading still growing", () => {
    useAgent(ANDROID);
    const { onFinalTranscript, onInterimTranscript } = setup();
    const engine = FakeRecognition.latest();

    act(() =>
      engine.results([{ transcript: "جير", isFinal: true, confidence: 0 }]),
    );
    expect(onFinalTranscript).not.toHaveBeenCalled();
    expect(onInterimTranscript).toHaveBeenLastCalledWith("جير");

    act(() =>
      engine.results([
        { transcript: "جيرايا", isFinal: true, confidence: 0.8 },
      ]),
    );
    expect(onFinalTranscript).toHaveBeenCalledWith("جيرايا", []);
  });

  it("takes a zero-confidence final at its word everywhere else", () => {
    const { onFinalTranscript } = setup();
    act(() =>
      FakeRecognition.latest().results([
        { transcript: "جيرايا", isFinal: true, confidence: 0 },
      ]),
    );
    expect(onFinalTranscript).toHaveBeenCalledWith("جيرايا", []);
  });
});

describe("what the phone measures about an attempt", () => {
  it("describes the last reading it handed over", () => {
    const { result } = setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "جير" }]));
    act(() => void vi.advanceTimersByTime(400));
    act(() => engine.results([{ transcript: "جيرايا", isFinal: true }]));

    expect(result.current.meta()).toMatchObject({
      src: "final",
      eng: "desktop",
      cont: true,
      interims: 1,
      engines: 1,
    });
    expect(result.current.meta()?.hearMs).toBeGreaterThanOrEqual(400);
  });

  it("carries the ranked runners-up with the sentence they belong to", () => {
    const { onFinalTranscript } = setup();
    act(() =>
      FakeRecognition.latest().results([
        {
          transcript: "جيرية",
          isFinal: true,
          alternatives: ["جيراية", "جيرايا", "جيرايا", "جيرة", "جيري", "جيرو"],
        },
      ]),
    );
    // The best reading and the five ranked under it, each guess once.
    expect(onFinalTranscript).toHaveBeenCalledWith("جيرية", [
      "جيراية",
      "جيرايا",
      "جيرة",
      "جيري",
    ]);
  });
});

describe("rolling window of recent speech in hot mode", () => {
  it("joins recent finals with an interim reading and adds the joined window as an alternative on final", () => {
    const { onFinalTranscript, onInterimTranscript } = setup();
    const engine = FakeRecognition.latest();

    // First word arrives as its own final.
    act(() => engine.results([{ transcript: "نجم", isFinal: true }]));
    expect(onFinalTranscript).toHaveBeenLastCalledWith("نجم", []);

    // Second word starts as an interim: probe is offered «نجم البحر».
    act(() =>
      engine.results([
        { transcript: "نجم", isFinal: true },
        { transcript: "البحر", isFinal: false },
      ]),
    );
    expect(onInterimTranscript).toHaveBeenLastCalledWith("نجم البحر");

    // Second word finalises: delivered with «نجم البحر» in alternatives.
    act(() =>
      engine.results([
        { transcript: "نجم", isFinal: true },
        { transcript: "البحر", isFinal: true },
      ]),
    );
    expect(onFinalTranscript).toHaveBeenLastCalledWith("البحر", ["نجم البحر"]);
  });

  it("resets the rolling window when lifecycleKey changes", () => {
    const { onFinalTranscript, onInterimTranscript, rerender } = setup();
    const engine = FakeRecognition.latest();

    act(() => engine.results([{ transcript: "نجم", isFinal: true }]));

    // Picture changes: rolling window must be cleared.
    rerender({ lifecycleKey: "item-2" });

    act(() =>
      engine.results([
        { transcript: "نجم", isFinal: true },
        { transcript: "الأسد", isFinal: false },
      ]),
    );
    expect(onInterimTranscript).toHaveBeenLastCalledWith("الأسد");

    act(() =>
      engine.results([
        { transcript: "نجم", isFinal: true },
        { transcript: "الأسد", isFinal: true },
      ]),
    );
    expect(onFinalTranscript).toHaveBeenLastCalledWith("الأسد", []);
  });
});
