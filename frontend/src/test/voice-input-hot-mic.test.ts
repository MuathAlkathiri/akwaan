import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ENABLED_GRACE_MS,
  STOP_SAFETY_TIMEOUT_MS,
  useVoiceInput,
  voiceEngineKind,
} from "@/features/live-game-session/hooks/use-voice-input";
import { micIsOpen } from "@/features/live-game-session/match/components/stage/phone-sound";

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
  fail(error: string, message?: string) {
    this.onerror?.({ error, message });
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

  it("asks again, from the tap itself, when the player taps a refused mic", () => {
    const { result } = setup();
    act(() =>
      FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: true }]),
    );
    act(() => FakeRecognition.latest().onend?.());
    act(() => void vi.advanceTimersByTime(50));
    hearThenRefuse(4);
    const before = FakeRecognition.instances.length;

    // One tap, no timer: a phone may allow the mic only in answer to a touch.
    act(() => result.current.toggleMute());

    expect(FakeRecognition.instances.length).toBe(before + 1);
    expect(result.current.muted).toBe(false);
  });

  it("starts on one tap when the phone refused the very first, untouched start", () => {
    const { result } = setup();
    act(() => FakeRecognition.latest().fail("not-allowed"));
    act(() => FakeRecognition.latest().onend?.());
    expect(result.current.state).toBe("permission-denied");

    act(() => result.current.toggleMute());

    expect(FakeRecognition.instances).toHaveLength(2);
    expect(result.current.muted).toBe(false);
    expect(result.current.state).toBe("listening");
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

  it("starts counting again once an answer gets through", () => {
    const { result } = setup();
    for (let round = 0; round < 4; round += 1) {
      failOnce("network");
      act(() => void vi.advanceTimersByTime(2_000));
    }
    act(() =>
      FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: true }]),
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

/**
 * The 2026-12-25 playtest: on some iPhones the mic went on and off without end.
 * Safari reports every failure of Apple's speech service as «aborted», and one
 * sound from a loud room was enough to start the count of failures again.
 */
describe("an iPhone whose speech service keeps failing", () => {
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const engines = () => FakeRecognition.instances.length;
  const failOnce = (message?: string) => {
    act(() => FakeRecognition.latest().fail("aborted", message));
    act(() => FakeRecognition.latest().onend?.());
  };
  const audioOpens = () =>
    act(() => FakeRecognition.latest().onaudiostart?.());
  const hearThenFail = () => {
    audioOpens();
    act(() => FakeRecognition.latest().results([{ transcript: "يا" }]));
    failOnce();
  };
  const giveUp = () => {
    for (let round = 0; round < 5; round += 1) {
      failOnce();
      wait(2_000);
    }
  };

  beforeEach(() => void useAgent(IPHONE));

  it("gives up although every engine hears a bit of the room first", () => {
    const { result } = setup();
    for (let round = 0; round < 20; round += 1) {
      hearThenFail();
      wait(2_000);
    }
    expect(engines()).toBe(5);
    expect(result.current.stalled).toBe(true);
    expect(result.current.listening).toBe(false);
  });

  it("believes a service that keeps refusing after the mic has opened", () => {
    const { result } = setup();
    act(() =>
      FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: true }]),
    );
    act(() => FakeRecognition.latest().onend?.());
    wait(50);
    for (let round = 0; round < 10; round += 1) {
      audioOpens();
      act(() => FakeRecognition.latest().fail("service-not-allowed"));
      act(() => FakeRecognition.latest().onend?.());
      wait(2_000);
    }
    expect(result.current.state).toBe("permission-denied");
    expect(result.current.listening).toBe(false);
    expect(engines()).toBe(5);
  });

  it("shows one calm listening state until it gives up, then never claims it", () => {
    const { result } = setup();
    for (let round = 0; round < 4; round += 1) {
      failOnce();
      expect(result.current.listening).toBe(true);
      wait(2_000);
      expect(result.current.listening).toBe(true);
    }
    failOnce();
    expect(result.current.listening).toBe(false);
    wait(30_000);
    expect(result.current.listening).toBe(false);
    expect(engines()).toBe(5);
  });

  it("tries a new picture once, still saying the mic is off", () => {
    const { result, rerender } = setup();
    giveUp();
    rerender({ lifecycleKey: "item-2" });
    wait(RESTART);
    expect(engines()).toBe(6);
    expect(result.current.stalled).toBe(true);
    failOnce();
    wait(30_000);
    expect(engines()).toBe(6);
  });

  it("says it listens again once an engine stays open", () => {
    const { result, rerender } = setup();
    giveUp();
    rerender({ lifecycleKey: "item-2" });
    wait(RESTART);
    audioOpens();
    wait(2_000);
    expect(result.current.stalled).toBe(false);
    expect(result.current.listening).toBe(true);
  });

  it("opens again from the tap, and does not mute, during that one try", () => {
    const { result, rerender } = setup();
    giveUp();
    rerender({ lifecycleKey: "item-2" });
    wait(RESTART);
    act(() => result.current.toggleMute());
    act(() => FakeRecognition.latest().onend?.());
    expect(engines()).toBe(7);
    expect(result.current.muted).toBe(false);
    expect(result.current.listening).toBe(true);
  });

  it("never gives up on engines that stay open a while and then end", () => {
    const { result } = setup();
    for (let round = 0; round < 12; round += 1) {
      audioOpens();
      wait(2_000);
      failOnce();
      wait(RESTART);
    }
    expect(engines()).toBe(13);
    expect(result.current.listening).toBe(true);
  });

  it("does not count Apple's «No speech detected» as a failure", () => {
    const { result } = setup();
    for (let round = 0; round < 12; round += 1) {
      wait(1_500);
      failOnce("No speech detected");
      wait(RESTART);
    }
    expect(result.current.listening).toBe(true);
  });

  it("gives up on engines that end at once without an error", () => {
    const { result } = setup();
    for (let round = 0; round < 40; round += 1) {
      act(() => FakeRecognition.latest().onend?.());
      wait(500);
    }
    expect(engines()).toBe(5);
    expect(result.current.stalled).toBe(true);
  });

  it("stays calm across ordinary sentences, one engine each", () => {
    const { result } = setup();
    for (let round = 0; round < 4; round += 1) {
      act(() =>
        FakeRecognition.latest().results([{ transcript: "ميسي", isFinal: true }]),
      );
      act(() => FakeRecognition.latest().onend?.());
      expect(result.current.listening).toBe(true);
      wait(50);
      expect(result.current.listening).toBe(true);
    }
    expect(engines()).toBe(5);
  });

  it("claims nothing while muted, off, offline or refused", () => {
    const { result, rerender } = setup();
    act(() => result.current.toggleMute());
    expect(result.current.listening).toBe(false);
    act(() => result.current.toggleMute());
    expect(result.current.listening).toBe(true);
    rerender({ connection: "reconnecting" });
    expect(result.current.listening).toBe(false);
    rerender({ enabled: false });
    expect(result.current.listening).toBe(false);
  });

  it("records why an engine failed, how long it lived, and that it gave up", () => {
    const { result } = setup();
    wait(300);
    failOnce("Siri and Dictation are disabled");
    expect(result.current.micStatus().errors).toEqual([
      "aborted 300ms Siri and Dictation are disabled",
    ]);
    wait(RESTART);
    giveUp();
    expect(result.current.micStatus().state).toBe("gave-up");
    expect(
      result.current.micStatus().errors.every((entry) => entry.length <= 48),
    ).toBe(true);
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

describe("explicit engine lifecycle (Phase 3)", () => {
  it("never calls start() while a previous engine has not ended (abort → late onend)", () => {
    const { result } = setup();
    const first = FakeRecognition.latest();
    expect(FakeRecognition.instances).toHaveLength(1);
    expect(first.started).toBe(1);

    // Stop the running engine, then immediately request a restart before `onend`.
    act(() => result.current.stop("idle"));
    expect(first.aborted).toBe(1);

    // Even after the restart timer fires, no second engine may start until `onend`.
    act(() => void vi.advanceTimersByTime(500));
    expect(FakeRecognition.instances).toHaveLength(1);

    // Now the browser fires late `onend` on the first engine.
    act(() => first.onend?.());
    expect(FakeRecognition.instances).toHaveLength(2);
    expect(FakeRecognition.latest().started).toBe(1);
  });

  it("releases a stuck engine after the 1500 ms safety timeout when onend never comes", () => {
    const { result } = setup();
    const first = FakeRecognition.latest();

    act(() => result.current.stop("idle"));
    expect(first.aborted).toBe(1);

    // Restart effect requests start at 250 ms, which stays pending while stopping.
    act(() => void vi.advanceTimersByTime(STOP_SAFETY_TIMEOUT_MS - 1));
    expect(FakeRecognition.instances).toHaveLength(1);

    // At 1500 ms safety timeout fires and launches the pending start.
    act(() => void vi.advanceTimersByTime(1));
    expect(FakeRecognition.instances).toHaveLength(2);
    expect(FakeRecognition.latest().started).toBe(1);
  });

  it("rides out an enabled flicker shorter than 600 ms without stopping, and drops results during the flicker", () => {
    const { onFinalTranscript, onInterimTranscript, rerender } = setup();
    const engine = FakeRecognition.latest();

    rerender({ enabled: false });
    act(() => void vi.advanceTimersByTime(ENABLED_GRACE_MS - 100));
    expect(engine.aborted).toBe(0);
    expect(FakeRecognition.instances).toHaveLength(1);

    // Speech during the flicker is dropped.
    act(() => engine.results([{ transcript: "كلام وقت التوقف", isFinal: false }]));
    act(() => engine.results([{ transcript: "كلام وقت التوقف", isFinal: true }]));
    expect(onInterimTranscript).not.toHaveBeenCalled();
    expect(onFinalTranscript).not.toHaveBeenCalled();

    // `enabled` returns before 600 ms: same engine continues, no restart.
    rerender({ enabled: true });
    act(() => void vi.advanceTimersByTime(1_000));
    expect(engine.aborted).toBe(0);
    expect(FakeRecognition.instances).toHaveLength(1);

    // New speech after recovery is delivered normally.
    act(() =>
      engine.results(
        [
          { transcript: "كلام وقت التوقف", isFinal: true },
          { transcript: "طوكيو", isFinal: true },
        ],
        1,
      ),
    );
    expect(onFinalTranscript).toHaveBeenCalledWith("طوكيو", []);
  });

  it("stops after an enabled flicker longer than 600 ms and starts again only after onend", () => {
    const { rerender } = setup();
    const first = FakeRecognition.latest();

    rerender({ enabled: false });
    act(() => void vi.advanceTimersByTime(ENABLED_GRACE_MS - 1));
    expect(first.aborted).toBe(0);

    act(() => void vi.advanceTimersByTime(1));
    expect(first.aborted).toBe(1);

    // Enabled returns while `first` is still stopping (no `onend` yet).
    rerender({ enabled: true });
    act(() => void vi.advanceTimersByTime(500));
    expect(FakeRecognition.instances).toHaveLength(1);

    // Once `first` fires `onend`, the second engine starts.
    act(() => first.onend?.());
    expect(FakeRecognition.instances).toHaveLength(2);
  });

  it("stops immediately on a connection drop with no grace", () => {
    const { rerender } = setup();
    const engine = FakeRecognition.latest();

    rerender({ connection: "reconnecting" });
    expect(engine.aborted).toBe(1);
  });

  it("on iOS, starts the next engine only after onend, never before", () => {
    useAgent(IPHONE);
    const { onFinalTranscript } = setup();
    const first = FakeRecognition.latest();
    expect(first.continuous).toBe(false);

    act(() => first.results([{ transcript: "النسر", isFinal: true }]));
    expect(onFinalTranscript).toHaveBeenCalledWith("النسر", []);

    // Even if time passes before `onend`, no second engine starts yet.
    act(() => void vi.advanceTimersByTime(500));
    expect(FakeRecognition.instances).toHaveLength(1);

    // After `onend`, the next engine starts within 30 ms.
    act(() => first.onend?.());
    act(() => void vi.advanceTimersByTime(30));
    expect(FakeRecognition.instances).toHaveLength(2);
  });
});

describe("the answer beat: the mic stays on and nothing heard counts", () => {
  it("drops what is said while the old question is still up, on the same engine", () => {
    const { rerender, onFinalTranscript, onInterimTranscript } = setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "تخطي" }]));
    onInterimTranscript.mockClear();

    rerender({ holding: true });
    act(() =>
      engine.results([
        { transcript: "تخطي", isFinal: true },
        { transcript: "أنفيلد", isFinal: true },
      ]),
    );
    rerender({ holding: false, lifecycleKey: "item-2" });
    // The engine keeps its whole list: only what comes after is new.
    act(() =>
      engine.results([
        { transcript: "تخطي", isFinal: true },
        { transcript: "أنفيلد", isFinal: true },
        { transcript: "ميسي", isFinal: true },
      ]),
    );

    expect(onInterimTranscript).not.toHaveBeenCalled();
    expect(onFinalTranscript.mock.calls).toEqual([["ميسي", []]]);
    expect(FakeRecognition.instances).toHaveLength(1);
    expect(engine.stopped + engine.aborted).toBe(0);
  });

  it("on iOS ends the one-sentence engine once, when the new question appears", () => {
    useAgent(IPHONE);
    const { rerender, onFinalTranscript } = setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "تخطي" }]));
    rerender({ holding: true });
    act(() => engine.results([{ transcript: "تخطي يا شباب" }]));
    expect(engine.stopped).toBe(0);
    rerender({ holding: false, lifecycleKey: "item-2" });
    expect(engine.stopped).toBe(1);
    act(() => engine.onend?.());
    expect(onFinalTranscript).not.toHaveBeenCalled();
  });

  it("delivers nothing when the engine ends by itself in the beat, and listens again", () => {
    useAgent(IPHONE);
    const { rerender, onFinalTranscript } = setup();
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "أنفيلد" }]));
    rerender({ holding: true });
    act(() => engine.onend?.());
    expect(onFinalTranscript).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(RESTART));
    expect(FakeRecognition.instances).toHaveLength(2);
  });

  it("opens the receiver's mic during the beat, so it hears from the first instant", () => {
    const { rerender, onFinalTranscript } = setup({ enabled: false });
    expect(FakeRecognition.instances).toHaveLength(0);
    rerender({ enabled: true, holding: true });
    act(() => void vi.advanceTimersByTime(RESTART));
    const engine = FakeRecognition.latest();
    act(() => engine.results([{ transcript: "كلام الغرفة", isFinal: true }]));
    rerender({ enabled: true, holding: false, lifecycleKey: "item-2" });
    act(() =>
      engine.results([
        { transcript: "كلام الغرفة", isFinal: true },
        { transcript: "ميسي", isFinal: true },
      ]),
    );
    expect(FakeRecognition.instances).toHaveLength(1);
    expect(onFinalTranscript.mock.calls).toEqual([["ميسي", []]]);
  });
});

describe("the phone's own sounds beside the microphone", () => {
  it("are held from the engine's start until the browser lets the mic go", () => {
    expect(micIsOpen()).toBe(false);
    const { rerender, unmount } = setup();
    expect(micIsOpen()).toBe(true);
    // One engine ends and the next is on its way: still this player's turn.
    act(() => FakeRecognition.latest()!.onend?.());
    expect(micIsOpen()).toBe(true);
    act(() => void vi.advanceTimersByTime(1_000));
    rerender({ enabled: false });
    act(() => void vi.advanceTimersByTime(ENABLED_GRACE_MS));
    // Asked to stop, not stopped yet.
    expect(micIsOpen()).toBe(true);
    act(() => FakeRecognition.latest()!.onend?.());
    expect(micIsOpen()).toBe(false);
    unmount();
  });

  it("come back even if the browser never says the engine ended", () => {
    const { rerender } = setup();
    rerender({ enabled: false });
    act(
      () =>
        void vi.advanceTimersByTime(ENABLED_GRACE_MS + STOP_SAFETY_TIMEOUT_MS),
    );
    expect(micIsOpen()).toBe(false);
  });

  it("come back when the screen with the microphone goes away", () => {
    const { unmount } = setup();
    expect(micIsOpen()).toBe(true);
    unmount();
    expect(micIsOpen()).toBe(false);
  });
});
