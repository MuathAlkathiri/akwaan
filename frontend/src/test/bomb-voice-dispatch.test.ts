import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isSpokenSkip,
  useBombVoiceInput,
  VOICE_SKIP_COOLDOWN_MS,
  VOICE_SKIP_ENABLED,
  VOICE_SKIP_MIN_ITEM_AGE_MS,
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
