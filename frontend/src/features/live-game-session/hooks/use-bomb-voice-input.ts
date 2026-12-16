"use client";

import { useCallback, useEffect, useRef } from "react";
import type { LiveSessionConnectionState } from "../model";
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
 * «سكيب». Common room chatter («عدي», «باس», «غيره») is deliberately excluded.
 */
export const VOICE_SKIP_WORDS = new Set([
  "تخطي",
  "تجاوز",
  "سكيب",
  "سكب",
  "skip",
  "pass",
]);

/** Two-word ways to say "skip", matched only as the whole utterance. */
const SKIP_PHRASES = new Set(["اللي بعده", "الي بعده"]);

/**
 * What a player says around «سكيب» when they mean only «سكيب»: «ياخي سكيب»,
 * «يلا تخطي». Nothing here can be the name the bomb is asking for.
 */
const SKIP_LEAD_INS = new Set([
  "يا",
  "ياخي",
  "يخي",
  "اخي",
  "يلا",
  "يالله",
  "يله",
  "خلاص",
  "طيب",
  "اوكي",
  "ok",
  "okay",
  "لا",
]);

/** How long after a spoken skip another one is ignored. */
export const VOICE_SKIP_COOLDOWN_MS = 1_500;
/** Minimum time a picture must be on screen before voice skip is accepted. */
export const VOICE_SKIP_MIN_ITEM_AGE_MS = 1_500;
/**
 * How long a reading that is only «تخطي» must stand unchanged before the phone
 * asks its engine to finish the sentence. An iPhone in a talking room keeps a
 * sentence open far longer than the player waits, so the final this skip needs
 * never came and they reached for the button. The engine still decides: what
 * skips is its own last word, under the same rules as any other final.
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
 * True when the whole utterance is a request to skip: «سكيب», «تخطى», «سكيب
 * سكيب», «ياخي سكيب», «اللي بعده».
 *
 * Short on purpose. In a loud majlis the engine also hears the room, and a
 * skip costs the team three seconds and the item: «سكيب» inside someone else's
 * long sentence, or beside a word that could be the answer («عدي الدوسري»), is
 * never a skip. One or two words where every word is a skip word or a lead-in,
 * at least one of them a skip word; a skip word said three times over is the
 * same request.
 */
export function isSpokenSkip(transcript: string): boolean {
  const words = spokenWords(transcript);
  if (words.length === 0 || words.length > 2) return false;
  if (SKIP_PHRASES.has(words.join(" "))) return true;
  const skips = words.filter((word) => VOICE_SKIP_WORDS.has(word)).length;
  if (skips === 0) return false;
  if (skips === words.length) return true;
  return words.every(
    (word) => VOICE_SKIP_WORDS.has(word) || SKIP_LEAD_INS.has(word),
  );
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
  onAnswer,
  onSkip,
  onReading,
  voiceSkipEnabled = VOICE_SKIP_ENABLED,
}: {
  enabled: boolean;
  connection: LiveSessionConnectionState;
  lifecycleKey: string;
  onAnswer: (answer: string, alternatives: string[]) => void;
  onSkip: () => void;
  /**
   * The sentence in progress, each time its reading changes. The caller asks
   * the server whether the answer is in it yet; a reading that is only a
   * command or a hesitation is never offered.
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
  const finishRef = useRef<() => void>(() => {});
  const clearSettle = useCallback(() => {
    if (settleTimerRef.current === undefined) return;
    window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = undefined;
  }, []);
  // A sentence said to the old picture is not finished for the new one.
  useEffect(() => clearSettle, [clearSettle, lifecycleKey]);

  const onFinalTranscript = useCallback(
    (finalTranscript: string, alternatives: string[]) => {
      clearSettle();
      // Only the top reading of a final can skip. A runner-up that happens to
      // sound like "تخطي" would throw the item away and cost the team three
      // seconds, which is a bad trade for a guess the engine itself ranked
      // second; and an interim reading is never a skip, only a final.
      if (voiceSkipEnabled && isSpokenSkip(finalTranscript)) {
        const now = Date.now();
        if (now - itemAppearedAtRef.current < VOICE_SKIP_MIN_ITEM_AGE_MS) {
          return;
        }
        // Inside the cooldown it is the same request again: not a skip, and
        // not an answer either.
        if (now - lastSkipAtRef.current < VOICE_SKIP_COOLDOWN_MS) return;
        lastSkipAtRef.current = now;
        onSkip();
        return;
      }
      // Cut off mid-thought: the mic is already listening again for the name.
      if (isOnlyHesitation(finalTranscript)) return;
      onAnswer(finalTranscript, alternatives);
    },
    [clearSettle, onAnswer, onSkip, voiceSkipEnabled],
  );

  const sentenceIsSkipRef = useRef(false);
  const onSentenceProgress = useCallback(
    (sentence: string) => {
      clearSettle();
      sentenceIsSkipRef.current = voiceSkipEnabled && isSpokenSkip(sentence);
      if (!sentenceIsSkipRef.current) return;
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = undefined;
        finishRef.current();
      }, VOICE_SKIP_SETTLE_MS);
    },
    [clearSettle, voiceSkipEnabled],
  );

  const onInterimTranscript = useCallback(
    (reading: string) => {
      // "تخطي" half-heard is a command on its way, not a guess at the name. It
      // never skips from here: only a final reading does.
      if (sentenceIsSkipRef.current) return;
      if (isOnlyHesitation(reading)) return;
      onReading?.(reading);
    },
    [onReading],
  );

  const voice = useVoiceInput({
    enabled,
    connection,
    lifecycleKey,
    onSentenceProgress,
    onInterimTranscript,
    // Bomb listens for the whole turn. See `useVoiceInput`'s own note: the
    // phone that is not holding the bomb is never enabled, so the room cannot
    // answer for the player holding it.
    autoListen: true,
    onFinalTranscript,
  });
  finishRef.current = voice.finishSentence;
  return voice;
}
