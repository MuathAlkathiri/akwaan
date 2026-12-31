"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAudioLocked } from "../match/components/countdown-sound";
import { setPageMuted, usePageMuted } from "./page-sound";

/** The same tap that unlocks the page's sound also presses this button. */
const SAME_TAP_MS = 700;

/**
 * The sound of a copy of the TV. After a reload the browser keeps the page
 * silent until it is touched, so until then the button offers the sound.
 */
export function PageSoundButton() {
  const muted = usePageMuted();
  const locked = useAudioLocked();
  const silent = muted || locked;
  const unlockedAt = useRef(Number.NEGATIVE_INFINITY);
  const wasLocked = useRef(locked);
  useEffect(() => {
    if (wasLocked.current && !locked) unlockedAt.current = performance.now();
    wasLocked.current = locked;
  }, [locked]);
  return (
    <button
      type="button"
      data-testid="far-sound"
      data-silent={silent}
      onClick={() => {
        if (performance.now() - unlockedAt.current < SAME_TAP_MS && !muted) {
          return;
        }
        setPageMuted(!muted);
      }}
      className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--look-surface-3)] px-4 text-[17px] font-bold text-white transition-colors hover:bg-[var(--look-edge)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)]"
    >
      {silent ? (
        <VolumeX className="size-5" aria-hidden />
      ) : (
        <Volume2 className="size-5" aria-hidden />
      )}
      <span className="max-sm:sr-only">
        {silent ? "شغّل الصوت" : "اكتم الصوت"}
      </span>
    </button>
  );
}
