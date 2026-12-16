import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isSpokenSkip,
  useBombVoiceInput,
  VOICE_SKIP_COOLDOWN_MS,
  VOICE_SKIP_ENABLED,
  VOICE_SKIP_MIN_ITEM_AGE_MS,
  VOICE_SKIP_SETTLE_MS,
  VOICE_SKIP_WORDS,
} from "@/features/live-game-session/hooks/use-bomb-voice-input";

/**
 * What القنبلة does with a recognised sentence.
 *
 * The shared hook stops at "here is the text". This is the only logic that
 * stayed behind with Bomb, so it is exercised through the real wrapper against a
 * fake engine rather than through a mocked hook — otherwise the one piece that
 * is genuinely Bomb-specific would be the one piece nothing tested.
 */

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() {
    FakeRecognition.instances.push(this);
  }
  start() {}
  stop() {}
  abort() {}
  said: Array<{ isFinal: boolean; length: 1; 0: { transcript: string } }> = [];
  /** A new sentence on the same open engine, after the ones already heard. */
  say(transcript: string) {
    this.said.push({ isFinal: true, length: 1, 0: { transcript } });
    this.onresult?.({
      resultIndex: this.said.length - 1,
      results: { ...this.said, length: this.said.length },
    });
  }
  emit(transcript: string, isFinal: boolean) {
    this.onresult?.({
      resultIndex: 0,
      results: { length: 1, 0: { isFinal, length: 1, 0: { transcript } } },
    });
  }
  static latest() {
    return FakeRecognition.instances[FakeRecognition.instances.length - 1];
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  FakeRecognition.instances = [];
  (window as unknown as Record<string, unknown>).SpeechRecognition =
    FakeRecognition;
});
afterEach(() => {
  vi.useRealTimers();
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
});

const speak = (text: string) => {
  act(() => FakeRecognition.latest().emit(text, true));
  act(() => void vi.advanceTimersByTime(200));
};

const setup = (
  over: { lifecycleKey?: string; voiceSkipEnabled?: boolean; mature?: boolean } = {},
) => {
  const onAnswer = vi.fn();
  const onSkip = vi.fn();
  const onReading = vi.fn();
  const view = renderHook(
    (props: { lifecycleKey: string; voiceSkipEnabled?: boolean }) =>
      useBombVoiceInput({
        enabled: true,
        connection: "connected",
        lifecycleKey: props.lifecycleKey,
        onAnswer,
        onSkip,
        onReading,
        ...(props.voiceSkipEnabled !== undefined
          ? { voiceSkipEnabled: props.voiceSkipEnabled }
          : {}),
      }),
    {
      initialProps: {
        lifecycleKey: over.lifecycleKey ?? "item-1",
        ...(over.voiceSkipEnabled !== undefined
          ? { voiceSkipEnabled: over.voiceSkipEnabled }
          : {}),
      },
    },
  );
  act(() => view.result.current.start());
  if (over.mature !== false) {
    act(() => void vi.advanceTimersByTime(VOICE_SKIP_MIN_ITEM_AGE_MS));
  }
  return { ...view, onAnswer, onSkip, onReading };
};

describe("Bomb decides what a sentence means", () => {
  it.each(["تخطي", "تجاوز"])(
    "treats %s as the canonical skip, not an answer",
    (word) => {
      const { onAnswer, onSkip } = setup();
      speak(word);
      expect(onSkip).toHaveBeenCalledTimes(1);
      expect(onAnswer).not.toHaveBeenCalled();
    },
  );

  it("still hears a skip word carrying diacritics", () => {
    const { onAnswer, onSkip } = setup();
    speak("تَخَطّي");
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it.each(["اممم", "امم…", "اوه هذا", "hmm"])(
    "sends nothing when all it heard was hesitation (%s)",
    (text) => {
      const { onAnswer, onSkip } = setup();
      speak(text);
      expect(onAnswer).not.toHaveBeenCalled();
      expect(onSkip).not.toHaveBeenCalled();
    },
  );

  it("still sends a name said after a hesitation", () => {
    const { onAnswer } = setup();
    speak("اممم الهلال");
    expect(onAnswer).toHaveBeenCalledWith("اممم الهلال", []);
  });

  it("sends anything else as an answer, verbatim", () => {
    const { onAnswer, onSkip } = setup();
    speak("طوكيو");
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith("طوكيو", []);
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("auto-submits: reaching the callback is the submission", () => {
    // القنبلة is `auto-submit` by policy — no confirmation step exists here.
    const { onAnswer } = setup();
    speak("طوكيو");
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it("acts once per utterance, however many finals the engine emits", () => {
    const { onAnswer, onSkip } = setup();
    act(() => {
      FakeRecognition.latest().emit("طوكيو", true);
      FakeRecognition.latest().emit("طوكيو", true);
    });
    act(() => void vi.advanceTimersByTime(200));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });
});

/**
 * Playtest 2026-12-04: the phone showed the right answer in «…» and then said
 * «ما سمعت شي», and nothing was sent. Some engines (notably Safari on iPhone)
 * end the session without ever marking a result final. What the player saw is
 * what they said, so the session's end delivers it.
 */
describe("an engine that ends without a final result", () => {
  it("sends the last reading the player saw", () => {
    const { onAnswer } = setup();
    act(() => FakeRecognition.latest().emit("طوكيو", false));
    act(() => FakeRecognition.latest().onend?.());
    act(() => void vi.advanceTimersByTime(200));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith("طوكيو", []);
  });

  it("still reports silence when nothing was heard at all", () => {
    const { result, onAnswer } = setup();
    act(() => FakeRecognition.latest().onend?.());
    act(() => void vi.advanceTimersByTime(200));
    expect(onAnswer).not.toHaveBeenCalled();
    expect(result.current.state).toBe("no-speech");
  });

  it("sends once when a final and the end both arrive", () => {
    const { onAnswer } = setup();
    act(() => FakeRecognition.latest().emit("طوكيو", true));
    act(() => FakeRecognition.latest().onend?.());
    act(() => void vi.advanceTimersByTime(200));
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });
});

describe("a reading still being spoken", () => {
  it("is offered for judging before the engine calls it final", () => {
    const { onReading, onAnswer } = setup();
    act(() => FakeRecognition.latest().emit("هذا جيرايا", false));
    expect(onReading).toHaveBeenCalledWith("هذا جيرايا");
    // Offered, not answered: only a finished sentence is an attempt.
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("is not offered when it is only a skip word or a hesitation", () => {
    const { onReading, onSkip } = setup();
    act(() => FakeRecognition.latest().emit("تخطي", false));
    act(() => FakeRecognition.latest().emit("اممم", false));
    act(() => FakeRecognition.latest().emit("اممم هذا", false));
    expect(onReading).not.toHaveBeenCalled();
    // A half-heard "تخطي" does not skip either: only the finished word does.
    expect(onSkip).not.toHaveBeenCalled();
  });
});

describe("a spoken skip", () => {
  it("exports VOICE_SKIP_WORDS and VOICE_SKIP_ENABLED", () => {
    expect(VOICE_SKIP_ENABLED).toBe(true);
    expect(VOICE_SKIP_WORDS.has("تخطي")).toBe(true);
    expect(VOICE_SKIP_WORDS.has("عدي")).toBe(false);
    expect(VOICE_SKIP_WORDS.has("باس")).toBe(false);
    expect(VOICE_SKIP_WORDS.has("غيره")).toBe(false);
  });

  it.each([
    "تخطي",
    "تخطى",
    "تجاوز",
    "سكيب",
    "سكيپ",
    "سكب",
    "skip",
    "Skip",
    "PASS",
    "اللي بعده",
    "الي بعده",
    "سكيب سكيب",
    "ياخي سكيب",
    "يلا تخطى",
    "سكيب!",
  ])("skips on «%s»", (text) => {
    expect(isSpokenSkip(text)).toBe(true);
    const { onAnswer, onSkip } = setup();
    speak(text);
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it.each([
    // Removed room-chatter words no longer skip.
    "عدي",
    "عدى",
    "باس",
    "غيره",
    // More than 2 words no longer skips.
    "سكيب سكيب سكيب",
    // Beside something that could be the answer.
    "عدي الدوسري",
    "ميسي سكيب",
    // Buried in the room's own talk.
    "قال لي سكيب بس انا عارفها",
    "لا تسوي سكيب يا رجال",
    "ياخي ياخي سكيب",
    // A phrase is the whole utterance, or nothing.
    "اللي بعده ميسي",
    "بعده",
  ])("treats «%s» as an answer, not a skip", (text) => {
    expect(isSpokenSkip(text)).toBe(false);
    const { onAnswer, onSkip } = setup();
    speak(text);
    expect(onSkip).not.toHaveBeenCalled();
    expect(onAnswer).toHaveBeenCalledWith(text, []);
  });

  it("ignores a voice skip inside the first 1500 ms of a picture", () => {
    const { onAnswer, onSkip, rerender } = setup({ mature: false });
    act(() => FakeRecognition.latest().say("تخطي"));
    expect(onSkip).not.toHaveBeenCalled();
    expect(onAnswer).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(VOICE_SKIP_MIN_ITEM_AGE_MS));
    act(() => FakeRecognition.latest().say("تخطي"));
    expect(onSkip).toHaveBeenCalledTimes(1);

    // Changing lifecycleKey resets the 1500 ms minimum age window.
    act(() => void vi.advanceTimersByTime(VOICE_SKIP_COOLDOWN_MS));
    rerender({ lifecycleKey: "item-2" });
    act(() => FakeRecognition.latest().say("تخطي"));
    expect(onSkip).toHaveBeenCalledTimes(1);
    act(() => void vi.advanceTimersByTime(VOICE_SKIP_MIN_ITEM_AGE_MS));
    act(() => FakeRecognition.latest().say("تخطي"));
    expect(onSkip).toHaveBeenCalledTimes(2);
  });

  it("turns voice skip off completely when voiceSkipEnabled is false", () => {
    const { onAnswer, onSkip } = setup({ voiceSkipEnabled: false });
    speak("تخطي");
    expect(onSkip).not.toHaveBeenCalled();
    expect(onAnswer).toHaveBeenCalledWith("تخطي", []);
  });

  it("does not skip twice for one request, however it is repeated", () => {
    const { onAnswer, onSkip } = setup();
    act(() => FakeRecognition.latest().say("سكيب"));
    act(() => FakeRecognition.latest().say("سكيب"));
    act(() => void vi.advanceTimersByTime(VOICE_SKIP_COOLDOWN_MS - 100));
    act(() => FakeRecognition.latest().say("تخطي"));
    expect(onSkip).toHaveBeenCalledTimes(1);
    // A repeat inside the cooldown is not an answer either.
    expect(onAnswer).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(200));
    act(() => FakeRecognition.latest().say("سكيب"));
    expect(onSkip).toHaveBeenCalledTimes(2);
  });

  it("never skips from a reading still being spoken, and never offers it", () => {
    const { onReading, onSkip } = setup();
    act(() => FakeRecognition.latest().emit("سكيب", false));
    act(() => FakeRecognition.latest().emit("ياخي سكيب", false));
    expect(onSkip).not.toHaveBeenCalled();
    expect(onReading).not.toHaveBeenCalled();
  });

  it("still recognises skip and hesitation words carrying invisible format marks", () => {
    expect(isSpokenSkip("\u200Fتخطي")).toBe(true);
    const { onAnswer, onSkip } = setup();
    act(() => FakeRecognition.latest().say("\u200Fامم"));
    expect(onAnswer).not.toHaveBeenCalled();
    expect(onSkip).not.toHaveBeenCalled();
    act(() => FakeRecognition.latest().say("\u200Fتخطي"));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });
});

/**
 * Staging, 2026-12-15, iPhone: every skip of the night was the button, and the
 * mic went quiet after «تخطي». Safari opens one engine per sentence and reports
 * the whole of it as one growing result.
 */
describe("«تخطي» on an iPhone", () => {
  const IPHONE =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1";
  const stopSpy = () => vi.spyOn(FakeRecognition.prototype, "stop");

  beforeEach(() => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(IPHONE);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    "تخطي",
    "تخطى",
    "تخطّي",
    "تخطي.",
    "تخطي؟",
    "\u200Fتخطي",
    "\u200Fتخطي.\u200F",
    "تخطي تخطي",
    "تخطي، تخطي",
    "سكيب",
    "Skip",
    "Skip.",
  ])("reads %j as a skip", (heard) => {
    expect(isSpokenSkip(heard)).toBe(true);
  });

  it("hears the next answer after a voice skip even when onend never comes", () => {
    const { onSkip, onAnswer, rerender } = setup();
    const first = FakeRecognition.latest();
    act(() => first.emit("تخطي", true));
    expect(onSkip).toHaveBeenCalledTimes(1);
    rerender({ lifecycleKey: "item-2" });

    act(() => void vi.advanceTimersByTime(1_500));
    act(() => void vi.advanceTimersByTime(100));
    const second = FakeRecognition.latest();
    expect(second).not.toBe(first);
    act(() => second.emit("طوكيو", true));
    expect(onAnswer).toHaveBeenCalledWith("طوكيو", []);
  });

  it("opens the next engine as soon as the skipped sentence's engine ends", () => {
    const { rerender } = setup();
    const first = FakeRecognition.latest();
    const stop = stopSpy();
    act(() => first.emit("تخطي", true));
    expect(stop).toHaveBeenCalledTimes(1);
    rerender({ lifecycleKey: "item-2" });
    act(() => first.onend?.());
    act(() => void vi.advanceTimersByTime(30));
    expect(FakeRecognition.latest()).not.toBe(first);
  });

  it("keeps the mic coming back when the picture changes while the engine is still stopping", () => {
    // The skip button stops the engine itself; the next start was waiting for
    // it, and the new picture threw that start away for good.
    const { result, rerender } = setup();
    const first = FakeRecognition.latest();
    act(() => result.current.stop("idle"));
    act(() => void vi.advanceTimersByTime(300));
    rerender({ lifecycleKey: "item-2" });
    act(() => first.onend?.());
    act(() => void vi.advanceTimersByTime(2_000));
    expect(FakeRecognition.latest()).not.toBe(first);
    expect(result.current.state).toBe("listening");
  });

  it("asks the engine to finish a sentence that is only «تخطي», and skips on its final", () => {
    const { onSkip } = setup();
    const engine = FakeRecognition.latest();
    const stop = stopSpy();
    act(() => engine.emit("تخطي", false));
    act(() => void vi.advanceTimersByTime(VOICE_SKIP_SETTLE_MS - 50));
    expect(stop).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(50));
    expect(stop).toHaveBeenCalledTimes(1);
    // Still only the engine's own last word skips.
    expect(onSkip).not.toHaveBeenCalled();
    act(() => engine.emit("تخطي", true));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it("does not cut a sentence that goes on after «تخطي»", () => {
    const { onSkip } = setup();
    const engine = FakeRecognition.latest();
    const stop = stopSpy();
    act(() => engine.emit("تخطي", false));
    act(() => void vi.advanceTimersByTime(400));
    act(() => engine.emit("تخطي هذا صعب", false));
    act(() => void vi.advanceTimersByTime(VOICE_SKIP_SETTLE_MS * 2));
    expect(stop).not.toHaveBeenCalled();
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("leaves the first 1.5 s of a picture closed to a finished «تخطي» too", () => {
    const { onSkip } = setup({ mature: false });
    const engine = FakeRecognition.latest();
    act(() => engine.emit("تخطي", false));
    act(() => void vi.advanceTimersByTime(VOICE_SKIP_SETTLE_MS));
    act(() => engine.emit("تخطي", true));
    expect(onSkip).not.toHaveBeenCalled();
  });
});

it("never stops an engine that stays open (Android, desktop) for a half-heard «تخطي»", () => {
  const stop = vi.spyOn(FakeRecognition.prototype, "stop");
  setup();
  act(() => FakeRecognition.latest().emit("تخطي", false));
  act(() => void vi.advanceTimersByTime(VOICE_SKIP_SETTLE_MS * 2));
  expect(stop).not.toHaveBeenCalled();
  stop.mockRestore();
});
