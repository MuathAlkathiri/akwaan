"use client";

import { useCallback } from "react";
import type { LiveSessionConnectionState } from "../model";
import { useVoiceInput, type VoiceInputState } from "./use-voice-input";

/**
 * What speech *means* in القنبلة.
 *
 * Everything about listening — support, permission, states, transcripts, cleanup
 * — belongs to `useVoiceInput` and is shared. What stays here is the only part
 * that is Bomb's: a spoken "تخطي" is a command rather than an answer, and a
 * recognised answer submits immediately, because Bomb is played against a
 * 30-second clock and a confirmation tap would cost the team real time.
 *
 * That auto-submit policy is deliberately *not* in the shared hook. المرحلة uses
 * the same speech capability to fill a field the player then edits, which is the
 * right trade for a mechanic where a misheard word would waste a whole turn.
 */

/** Spoken words that mean "skip", not "this is my answer". */
const SKIP_WORDS = new Set(["تخطي", "تجاوز", "عدي"]);

function normalizeVoiceCommand(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .trim();
}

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
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .toLowerCase();
}

/** True when everything heard was hesitation: nothing for the server to judge. */
export function isOnlyHesitation(transcript: string): boolean {
  const words = transcript
    .split(/[^\p{L}\p{N}]+/u)
    .map(normalizeSpokenWord)
    .filter(Boolean);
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
}) {
  const onFinalTranscript = useCallback(
    (finalTranscript: string, alternatives: string[]) => {
      // Only the top reading can skip. A runner-up that happens to sound like
      // "تخطي" would throw the item away and cost the team five seconds, which
      // is a bad trade for a guess the engine itself ranked second.
      if (SKIP_WORDS.has(normalizeVoiceCommand(finalTranscript))) {
        onSkip();
        return;
      }
      // Cut off mid-thought: the mic is already listening again for the name.
      if (isOnlyHesitation(finalTranscript)) return;
      onAnswer(finalTranscript, alternatives);
    },
    [onAnswer, onSkip],
  );

  const onInterimTranscript = useCallback(
    (reading: string) => {
      // "تخطي" half-heard is a command on its way, not a guess at the name.
      if (SKIP_WORDS.has(normalizeVoiceCommand(reading))) return;
      if (isOnlyHesitation(reading)) return;
      onReading?.(reading);
    },
    [onReading],
  );

  return useVoiceInput({
    enabled,
    connection,
    lifecycleKey,
    onInterimTranscript,
    // Bomb listens for the whole turn. See `useVoiceInput`'s own note: the
    // phone that is not holding the bomb is never enabled, so the room cannot
    // answer for the player holding it.
    autoListen: true,
    onFinalTranscript,
  });
}
