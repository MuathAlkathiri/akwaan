"use client";

import { useCallback, useEffect, useRef } from "react";
import type { LiveSessionConnectionState } from "../model";
import { noteMicAnswer, useMicPermission } from "../mic-permission";
import { useVoiceInput, type VoiceInputState } from "./use-voice-input";

/**
 * What speech *means* in القنبلة.
 *
 * Everything about listening — support, permission, states, transcripts, cleanup
 * — belongs to `useVoiceInput` and is shared. What stays here is the only part
 * that is Bomb's: a spoken "تخطي" is a command rather than an answer, and a
 * recognised answer submits immediately, because Bomb is played against a
 * 45-second clock and a confirmation tap would cost the team real time.
 *
 * That auto-submit policy is deliberately *not* in the shared hook. المرحلة uses
 * the same speech capability to fill a field the player then edits, which is the
 * right trade for a mechanic where a misheard word would waste a whole turn.
 */

/**
 * Owner switch: setting this to `false` turns voice skip off completely,
 * leaving the skip button only.
 */
export const VOICE_SKIP_ENABLED = true;

/**
 * Spoken words that mean "skip", not "this is my answer", in their normalised
 * spelling (see `normalizeSpokenWord`): «تخطى» arrives as «تخطي», «سكيپ» as
 * «سكيب». The one list; the server is never told what a skip sounds like.
 *
 * Any natural word for it counts (owner, 2026-12-25), with the spellings a
 * recogniser really writes («باص» for «باس», «سكايب» for «سكيب»). Some of them
 * are also names and things, so the caller asks the server whether what was
 * heard is the answer before it skips. «بس» stays out although «باس» can
 * arrive as it: it is the most common word in the room.
 */
export const VOICE_SKIP_WORDS = new Set([
  "تخطي",
  "تخطيه",
  "تخطيها",
  "تخطاه",
  "تخطاها",
  "اتخطي",
  "اتخطاه",
  "اتخطاها",
  "نتخطي",
  "نتخطاه",
  "نتخطاها",
  "خطي",
  "خطيه",
  "خطيها",
  "تجاوز",
  "تجاوزه",
  "تجاوزها",
  "سكيب",
  "سكب",
  "اسكب",
  "اسكيب",
  "سكايب",
  "سكيبه",
  "سكيبها",
  "باس",
  "باص",
  "عدي",
  "عديه",
  "عديها",
  "نعدي",
  "نعديها",
  "مرر",
  "مرره",
  "مررها",
  "التالي",
  "غيره",
  "غيرها",
  "skip",
  "pass",
  "next",
]);

/** Ways to say "skip" that take two words; neither is one alone. */
const SKIP_PHRASES = new Set([
  "اللي بعده",
  "الي بعده",
  "اللي بعدها",
  "الي بعدها",
  "اللي بعدو",
  "غير السوال",
  "غير الصوره",
]);

/**
 * What a player says around «سكيب» when they mean only «سكيب»: «ياخي سكيب»,
 * «خلاص يلا سكب», «ما اعرفه تخطي», «تخطي السؤال». Nothing here can be the name
 * the bomb is asking for.
 */
const SKIP_FILLERS = new Set([
  "يا",
  "ياخي",
  "يخي",
  "اخي",
  "يلا",
  "يالله",
  "يله",
  "خلاص",
  "خلص",
  "طيب",
  "اوكي",
  "اوك",
  "ok",
  "okay",
  "لا",
  "ما",
  "مدري",
  "ادري",
  "اعرف",
  "اعرفه",
  "اعرفها",
  "السوال",
  "الصوره",
  "it",
]);

/** How long after a spoken skip another one is ignored. */
export const VOICE_SKIP_COOLDOWN_MS = 1_500;
/**
 * How long a picture is on screen before a voice skip leaves the phone. One
 * said sooner waits for this moment; it is never thrown away.
 */
export const VOICE_SKIP_MIN_ITEM_AGE_MS = 1_500;
/**
 * How long a reading that asks to skip must stand unchanged before it is
 * obeyed. The engine's own "final" is not waited for: in a talking room an
 * iPhone gives it late, and Chrome, on Android and on a laptop, never does.
 *
 * It is also the pause that ends one thing said and begins the next. «ميسي»,
 * a pause, then «سكب» reaches the phone as one growing sentence, «ميسي سكب»:
 * the player tried a name and then asked to skip.
 */
export const VOICE_SKIP_SETTLE_MS = 700;

/**
 * Sounds a player makes while finding the name, and nothing else. A reading
 * made only of these is the engine cutting the player off mid-thought
 * («اممم…» then a pause), not an answer: sending it would be marked wrong.
 *
 * Deliberately short. The server decides what an answer means, and it also
 * looks past these and past lead-ins («هذا», «اعتقد انه») inside a sentence;
 * this list only stops a reading that holds no attempt at all from leaving.
 */
const HESITATION_WORDS = new Set([
  "ام",
  "امم",
  "اممم",
  "امممم",
  "مم",
  "ممم",
  "مممم",
  "اه",
  "ااه",
  "اااه",
  "اوه",
  "اووه",
  "هم",
  "همم",
  "هممم",
  "يي",
  "ييي",
  "هذا",
  "هذي",
  "هذه",
  "um",
  "umm",
  "uh",
  "uhm",
  "hmm",
  "oh",
  "ah",
]);

function normalizeSpokenWord(value: string): string {
  return value
    .replace(/\p{Cf}/gu, "")
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/پ/g, "ب")
    .toLowerCase();
}

/** Normalised first: a diacritic is not a letter, and would split the word. */
function spokenWords(transcript: string): string[] {
  return normalizeSpokenWord(transcript)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/**
 * True when the whole utterance is a request to skip: «سكيب», «سكيب سكيب»,
 * «خلاص يلا سكب», «اللي بعده».
 *
 * Every word must be a skip word or a filler. A skip word beside anything that
 * could be a name («عدي الدوسري»), or inside the room's own talk, is not one.
 */
export function isSpokenSkip(transcript: string): boolean {
  return wordsAreSkip(spokenWords(transcript));
}

function wordsAreSkip(words: string[]): boolean {
  let asked = false;
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index]!;
    if (SKIP_PHRASES.has(`${word} ${words[index + 1] ?? ""}`)) {
      asked = true;
      index += 1;
    } else if (VOICE_SKIP_WORDS.has(word)) {
      asked = true;
    } else if (!SKIP_FILLERS.has(word) && !HESITATION_WORDS.has(word)) {
      return false;
    }
  }
  return asked;
}

/** True when everything heard was hesitation: nothing for the server to judge. */
export function isOnlyHesitation(transcript: string): boolean {
  const words = spokenWords(transcript);
  return words.length > 0 && words.every((word) => HESITATION_WORDS.has(word));
}

/** Kept as Bomb's own name so its callers and tests read unchanged. */
export type BombVoiceState = VoiceInputState;

export function useBombVoiceInput({
  enabled,
  connection,
  lifecycleKey,
  holding = false,
  listenOnTapFor,
  onAnswer,
  onSkip,
  onReading,
  voiceSkipEnabled = VOICE_SKIP_ENABLED,
}: {
  enabled: boolean;
  connection: LiveSessionConnectionState;
  lifecycleKey: string;
  /** The old question's answer is on screen: see `useVoiceInput`. */
  holding?: boolean;
  /** The mic waits for a tap in each turn: see `useVoiceInput`. */
  listenOnTapFor?: string;
  onAnswer: (answer: string, alternatives: string[]) => void;
  /**
   * The player asked to skip. `heard` is the whole reading: the caller asks the
   * server whether it is the answer before it skips («باص» can be a bus).
   */
  onSkip: (heard: string) => void;
  /**
   * The sentence in progress, each time its reading changes. The caller asks
   * the server whether the answer is in it yet; a reading that is only a
   * hesitation is never offered.
   */
  onReading?: (reading: string) => void;
  /** Defaults to `VOICE_SKIP_ENABLED`; injectable for tests. */
  voiceSkipEnabled?: boolean;
}) {
  // When the last spoken skip went out. Engines repeat a final, and a player
  // says «سكيب سكيب» as two sentences: without this, one request would throw
  // away two items and six seconds.
  const lastSkipAtRef = useRef(Number.NEGATIVE_INFINITY);
  // When the current picture appeared. A stray skip word in the first 1.5s
  // (e.g. room chatter or leftover speech) must never skip the new picture.
  const itemAppearedAtRef = useRef(Date.now());
  const prevLifecycleKeyRef = useRef(lifecycleKey);
  if (prevLifecycleKeyRef.current !== lifecycleKey) {
    prevLifecycleKeyRef.current = lifecycleKey;
    itemAppearedAtRef.current = Date.now();
  }
  useEffect(() => {
    itemAppearedAtRef.current = Date.now();
  }, [lifecycleKey]);

  const settleTimerRef = useRef<number>();
  const clearSettle = useCallback(() => {
    window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = undefined;
  }, []);
  // A skip that has been asked for and is waiting for the picture's first
  // moment to pass. Nothing said after it takes it back.
  const heldTimerRef = useRef<number>();
  // The sentence in progress, and how many of its words were said before the
  // last pause in it.
  const sentenceRef = useRef({ reading: "", at: 0, said: 0 });
  const forgetSentence = useCallback(() => {
    clearSettle();
    sentenceRef.current = { reading: "", at: 0, said: 0 };
  }, [clearSettle]);
  // What was said to the old picture is not a request about the new one.
  useEffect(
    () => () => {
      forgetSentence();
      window.clearTimeout(heldTimerRef.current);
      heldTimerRef.current = undefined;
    },
    [forgetSentence, holding, lifecycleKey],
  );

  /** Takes in a new reading of the sentence: does it ask to skip? */
  const asksToSkip = useCallback(
    (reading: string): boolean => {
      const sentence = sentenceRef.current;
      const now = Date.now();
      const words = spokenWords(reading);
      if (reading !== sentence.reading) {
        const before = spokenWords(sentence.reading).length;
        if (before > 0 && now - sentence.at >= VOICE_SKIP_SETTLE_MS) {
          sentence.said = before;
        }
        sentence.reading = reading;
        sentence.at = now;
      }
      if (!voiceSkipEnabled) return false;
      return wordsAreSkip(words) || wordsAreSkip(words.slice(sentence.said));
    },
    [voiceSkipEnabled],
  );

  const onSkipRef = useRef(onSkip);
  onSkipRef.current = onSkip;
  const requestSkip = useCallback((heard: string) => {
    const now = Date.now();
    // Inside the cooldown, or with one already waiting, it is the same request
    // again: not a skip, and not an answer either.
    if (now - lastSkipAtRef.current < VOICE_SKIP_COOLDOWN_MS) return;
    if (heldTimerRef.current !== undefined) return;
    const send = () => {
      heldTimerRef.current = undefined;
      lastSkipAtRef.current = Date.now();
      onSkipRef.current(heard);
    };
    const early = itemAppearedAtRef.current + VOICE_SKIP_MIN_ITEM_AGE_MS - now;
    if (early <= 0) send();
    else heldTimerRef.current = window.setTimeout(send, early);
  }, []);

  const onFinalTranscript = useCallback(
    (finalTranscript: string, alternatives: string[]) => {
      // Only the top reading can skip. A runner-up that happens to sound like
      // "تخطي" would throw the item away and cost the team three seconds,
      // which is a bad trade for a guess the engine itself ranked second.
      const skip = asksToSkip(finalTranscript);
      forgetSentence();
      if (skip) {
        requestSkip(finalTranscript);
        return;
      }
      // Cut off mid-thought: the mic is already listening again for the name.
      if (isOnlyHesitation(finalTranscript)) return;
      onAnswer(finalTranscript, alternatives);
    },
    [asksToSkip, forgetSentence, onAnswer, requestSkip],
  );

  const onSentenceProgress = useCallback(
    (sentence: string) => {
      clearSettle();
      if (!asksToSkip(sentence)) return;
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = undefined;
        requestSkip(sentence);
      }, VOICE_SKIP_SETTLE_MS);
    },
    [asksToSkip, clearSettle, requestSkip],
  );

  const onInterimTranscript = useCallback(
    (reading: string) => {
      if (isOnlyHesitation(reading)) return;
      onReading?.(reading);
    },
    [onReading],
  );

  // A player who joined straight into the bomb may still have the browser's
  // question open; a second engine beside it would be refused.
  const asking = useMicPermission() === "asking";

  const voice = useVoiceInput({
    enabled: enabled && !asking,
    connection,
    lifecycleKey,
    holding,
    onSentenceProgress,
    onInterimTranscript,
    // Bomb listens for the whole turn. See `useVoiceInput`'s own note: the
    // phone that is not holding the bomb is never enabled, so the room cannot
    // answer for the player holding it.
    autoListen: true,
    ...(listenOnTapFor !== undefined ? { listenOnTapFor } : {}),
    onFinalTranscript,
  });
  const refused = voice.state === "permission-denied";
  const heard = Boolean(voice.transcript);
  useEffect(() => {
    if (refused) noteMicAnswer("blocked");
    else if (heard) noteMicAnswer("allowed");
  }, [heard, refused]);
  return voice;
}
