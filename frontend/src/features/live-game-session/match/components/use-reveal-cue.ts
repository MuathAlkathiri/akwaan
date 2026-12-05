"use client";

import { useEffect, useRef } from "react";
import { useLiveSessionClock } from "../../hooks/live-session-clock-context";
import { useCountdownSurface } from "./countdown-presentation";
import { playCountdownCue } from "./countdown-sound";
import type { CountdownCue } from "./countdown-urgency";

/** How recently a moment must have resolved to be worth announcing. */
export const REVEAL_CUE_FRESH_MS = 1_500;

export type RevealVerdict = "correct" | "wrong" | "nobody";

const CUE: Record<RevealVerdict, CountdownCue> = {
  correct: "answer-celebrate",
  wrong: "answer-wrong",
  nobody: "answer-nobody",
};

/**
 * Announce one resolved question, once.
 *
 * The room's stage sounds it; a phone only vibrates, because a chime on five
 * phones at once says nothing the shared screen has not already said. A moment
 * is announced only while it is fresh by the session clock: a reconnect or a
 * late snapshot that shows an old resolution must not replay its sound. The key
 * is remembered, so re-renders and repeated snapshots of the same moment stay
 * silent. It shares the countdown's opt-in and unlocked audio context. A
 * cue-only moment sounds on the stage and leaves phones still.
 */
export function useRevealCue(
  moment:
    | {
        key: string;
        resolvedAt: string;
        verdict: RevealVerdict;
        cueOnly?: boolean;
      }
    | undefined,
) {
  const surface = useCountdownSurface();
  const nowMs = useLiveSessionClock();
  const sounded = useRef<string | undefined>(undefined);

  const key = moment?.key;
  const verdict = moment?.verdict;
  const cueOnly = moment?.cueOnly === true;
  const resolvedAtMs = moment ? Date.parse(moment.resolvedAt) : NaN;
  const fresh =
    Number.isFinite(resolvedAtMs) && nowMs - resolvedAtMs < REVEAL_CUE_FRESH_MS;

  useEffect(() => {
    if (key === undefined || verdict === undefined || !fresh) return;
    if (sounded.current === key) return;
    sounded.current = key;
    if (surface === "stage") {
      playCountdownCue(CUE[verdict]);
      return;
    }
    // A cue-only moment belongs to the room's screen alone.
    if (cueOnly) return;
    // Only phones that can vibrate do; everything else says nothing.
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(verdict === "wrong" ? [60, 80, 60] : 60);
    }
  }, [key, verdict, cueOnly, fresh, surface]);
}
