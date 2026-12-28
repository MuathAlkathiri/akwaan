"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getMediaUrl } from "@/lib/api/media-url";
import { RYO_CLIP_TAIL_MS } from "../components/ryo-view-model";

export interface RyoClip {
  /** The one player, moved between screens; null where no clip is ever played. */
  element: HTMLVideoElement | null;
  /** The clip will not load. The question opens on time all the same. */
  failed: boolean;
  /** The browser wants a press before it lets this clip sound. */
  blocked: boolean;
  /** Plays from where the room should be. Call it from a press. */
  play: () => void;
  /** Loads the clip again after a failure. */
  reload: () => void;
}

/**
 * اقرأ خصمك's video clip on the shared screen.
 *
 * One `<video>` for the whole challenge, created here rather than in a screen's
 * markup, because the screens around it change (loading, clip, question) and a
 * new element each time would buffer again and, in Safari, lose the permission
 * to sound that the last one was given. `RyoClipSlot` puts it on screen.
 *
 * When it plays comes from the server's clock alone. Nothing waits for it: a
 * clip that is blocked, broken or late costs the room the clip, never the match.
 */
export function useRyoClip(input: {
  url: string | undefined;
  /** Identifies the question, so each one's clip and replays are its own. */
  itemKey: string | undefined;
  /** When the clip's first run began, in server time. */
  startMs: number | undefined;
  serverNowMs: number;
  /** The clip has the screen now. */
  running: boolean;
  /** The question is up and answers are open: replays may play. */
  replayable: boolean;
  /** The server's replay counter for this question; undefined before any. */
  replaySignal: number | undefined;
}): RyoClip {
  const { itemKey, running, replayable } = input;
  const src = input.url ? getMediaUrl(input.url) : undefined;
  const elementRef = useRef<HTMLVideoElement | null>(null);
  if (src && !elementRef.current && typeof document !== "undefined") {
    const video = document.createElement("video");
    video.preload = "auto";
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.setAttribute("aria-label", "مقطع السؤال");
    elementRef.current = video;
  }
  const [failed, setFailed] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const video = elementRef.current;
    if (!video || !src) return;
    setFailed(false);
    setBlocked(false);
    const onError = () => setFailed(true);
    video.addEventListener("error", onError);
    video.src = src;
    video.load();
    return () => {
      video.removeEventListener("error", onError);
      video.pause();
      // Emptying the source is what makes a browser drop the buffer.
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  const start = useCallback((fromSeconds: number) => {
    const video = elementRef.current;
    if (!video) return;
    video.currentTime = fromSeconds;
    video.play()?.then(
      () => setBlocked(false),
      (error: { name?: string } | undefined) => {
        // A pause that overtakes a play is an AbortError: nothing is wrong.
        if (error?.name === "NotAllowedError") setBlocked(true);
      },
    );
  }, []);

  // Read when a play begins, not a reason for one to begin.
  const clock = useRef(input);
  clock.current = input;
  const startFromClock = useCallback(() => {
    const { startMs, serverNowMs } = clock.current;
    const late = startMs === undefined ? 0 : serverNowMs - startMs;
    // Within the tail there is room to play it whole; past that the screen came
    // in the middle, and joins where the clip has got to.
    start(late <= RYO_CLIP_TAIL_MS ? 0 : late / 1000);
  }, [start]);

  useEffect(() => {
    if (!running || !src) return;
    startFromClock();
    const video = elementRef.current;
    return () => video?.pause();
  }, [running, src, itemKey, startFromClock]);

  // A replay the room has not heard yet. What the counter says when this screen
  // first sees a question is the past, so a reload repeats nothing.
  const signal = input.replaySignal ?? 0;
  const heard = useRef<{ key: string | undefined; signal: number }>(undefined);
  useEffect(() => {
    const before = heard.current;
    heard.current = { key: itemKey, signal };
    if (!before || before.key !== itemKey || signal <= before.signal) return;
    if (replayable) start(0);
  }, [itemKey, signal, replayable, start]);

  useEffect(() => {
    if (!running && !replayable) elementRef.current?.pause();
  }, [running, replayable]);

  return {
    element: elementRef.current,
    failed,
    blocked,
    play: useCallback(() => {
      if (clock.current.running) startFromClock();
      else start(0);
    }, [start, startFromClock]),
    reload: useCallback(() => {
      setFailed(false);
      elementRef.current?.load();
    }, []),
  };
}
