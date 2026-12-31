"use client";

import { useEffect, useRef } from "react";

/**
 * Play the first `seconds` of one canonical Master asset, and not a frame more.
 *
 * من أول نغمة auctions how few seconds a team needs, so the boundary *is* the
 * mechanic: at a winning bid of 1 second, the difference between stopping at
 * 1.00s and 1.25s is a quarter of everything the team bought. `timeupdate`
 * alone fires roughly four times a second, which is too coarse to settle that,
 * so the stop is watched three ways and whichever notices first wins:
 *
 *   - a `requestAnimationFrame` loop, the precise one (~16ms) while playing
 *   - `timeupdate`, which still fires when frames are throttled (hidden tab)
 *   - a defensive timer, in case both of the above stop arriving
 *
 * The asset is never cut. One Master is loaded once and the element simply
 * stops at the authorised offset, so no runtime clipping happens anywhere.
 *
 * **Replay restarts.** The shared screen keeps its native controls. Pressing
 * play on a clip that already reached its boundary starts it again from 0;
 * seeking anywhere below the boundary and pressing play plays from there.
 *
 * **One start per authorisation.** Auto-start is keyed on `src` + `seconds`, so
 * a re-render, a duplicate socket update or a reconnect that re-delivers the
 * same authoritative state does not restart the clip. A genuinely new
 * authorisation — the next song, or a different winning bid — is a new key.
 */
/** How close to the boundary still counts as «finished». */
const END_TOLERANCE_SECONDS = 0.01;

export function useBoundedAudio({
  src,
  seconds,
  enabled = true,
  autoStart = true,
}: {
  /** The canonical Master URL, unchanged between bids and steals. */
  src?: string;
  /** The authorised prefix, which only ever comes from authoritative state. */
  seconds?: number;
  enabled?: boolean;
  autoStart?: boolean;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  // What the element is currently authorised to play. A change here, and only a
  // change here, starts playback.
  const startedFor = useRef<string | null>(null);

  const active =
    enabled && Boolean(src) && typeof seconds === "number" && seconds > 0;
  const key = active ? `${src}|${seconds}` : null;

  useEffect(() => {
    const element = ref.current;
    if (!element || !key || typeof seconds !== "number") {
      startedFor.current = null;
      return;
    }

    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const clearWatchers = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (timer) clearTimeout(timer);
      timer = undefined;
    };

    /** Land exactly on the boundary and stay there. */
    const stopAtBoundary = () => {
      if (stopped) return;
      stopped = true;
      clearWatchers();
      element.pause();
      // Clamp rather than rewind: the reader sees the clip ended where it was
      // bought, and pressing play again cannot walk past it.
      if (element.currentTime > seconds) element.currentTime = seconds;
    };

    const check = () => {
      if (element.currentTime >= seconds) stopAtBoundary();
    };

    const watch = () => {
      if (stopped) return;
      check();
      if (!stopped) frame = requestAnimationFrame(watch);
    };

    const armTimer = () => {
      if (timer) clearTimeout(timer);
      const remaining = Math.max(0, seconds - element.currentTime);
      timer = setTimeout(stopAtBoundary, remaining * 1000 + 120);
    };

    const onTimeUpdate = () => check();
    const onPlay = () => {
      // Any play — ours or the viewer's, via the shared screen's controls —
      // re-arms the boundary rather than being blocked.
      stopped = false;
      clearWatchers();
      // Play on a clip that already ran to its boundary means «play it again»,
      // not «play the zero seconds that are left»: it starts over from the top,
      // without anyone dragging the bar back (playtest, 2026-12-04).
      if (element.currentTime >= seconds - END_TOLERANCE_SECONDS) {
        element.currentTime = 0;
      }
      armTimer();
      frame = requestAnimationFrame(watch);
    };
    // Waiting for the file is not hearing it: on a slow connection the timer
    // would spend the bought seconds on silence.
    const onWaiting = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const onPlaying = () => {
      if (!stopped) armTimer();
    };

    element.addEventListener("timeupdate", onTimeUpdate);
    element.addEventListener("play", onPlay);
    element.addEventListener("waiting", onWaiting);
    element.addEventListener("playing", onPlaying);

    if (autoStart && startedFor.current !== key) {
      startedFor.current = key;
      element.currentTime = 0;
      // jsdom and autoplay-blocking browsers both reject here; neither is an
      // error worth surfacing — the viewer can still press play.
      try {
        void element.play()?.catch(() => {});
      } catch {
        /* playback unavailable in this environment */
      }
    }

    return () => {
      element.removeEventListener("timeupdate", onTimeUpdate);
      element.removeEventListener("play", onPlay);
      element.removeEventListener("waiting", onWaiting);
      element.removeEventListener("playing", onPlaying);
      clearWatchers();
      // Leaving the answer window, the stage, or the challenge must never leave
      // audio running underneath the next screen.
      element.pause();
    };
  }, [autoStart, key, seconds]);

  return ref;
}
