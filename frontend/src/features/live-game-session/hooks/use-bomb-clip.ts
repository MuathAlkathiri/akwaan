"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** A clip is never heard for longer than this, whatever the file holds. */
export const BOMB_CLIP_MAX_MS = 3_000;
/**
 * How long this screen tries before it says the clip will not play. Shorter
 * than the server's own wait (`BOMB_CLIP_WAIT_MS`), so the screen that knows
 * why it is slow is the one that reports it.
 */
export const BOMB_CLIP_GIVE_UP_MS = 4_500;
/** The same for a tap nobody made; the server waits `BOMB_CLIP_TAP_WAIT_MS`. */
export const BOMB_CLIP_TAP_GIVE_UP_MS = 12_000;

export type BombClipReport = "ready" | "blocked" | "failed";
export type BombClipState = "loading" | BombClipReport;

interface Current {
  url: string;
  itemIndex: number;
  state: BombClipState;
}

/** Can this browser play it aloud? `volume = 0`, since muted is always allowed. */
async function probe(player: HTMLAudioElement): Promise<BombClipReport> {
  try {
    player.volume = 0;
    await player.play();
    player.pause();
    player.currentTime = 0;
    return "ready";
  } catch (error) {
    // `NotAllowedError` is the browser asking for a tap first; anything else
    // is the clip.
    return (error as { name?: string } | null)?.name === "NotAllowedError"
      ? "blocked"
      : "failed";
  }
}

/**
 * القنبلة's three-second clip on the room's screen.
 *
 * It is made ready while the last answer is still up, and the server is told:
 * the clock does not start before the clip can be heard. Then it plays once,
 * by itself, the moment its question is on screen. One player serves the whole
 * round, because Safari lets a page sound per element once it was tapped.
 */
export function useBombClip(input: {
  /** The sound question the server is on; undefined on a phone or a picture. */
  clip: { url: string; itemIndex: number } | undefined;
  /** Its question is on screen and being asked. */
  open: boolean;
  /** Sends a report; false when it could not leave and must be tried again. */
  report: (itemIndex: number, state: BombClipReport) => boolean;
  /** Changes when a report that could not leave may be tried again. */
  reportKey: string;
}): { state: BombClipState | undefined; playing: boolean; unlock: () => void } {
  const { open, reportKey } = input;
  const url = input.clip?.url;
  const itemIndex = input.clip?.itemIndex ?? -1;
  const player = useRef<HTMLAudioElement>();
  const [current, setCurrent] = useState<Current>();
  const [playing, setPlaying] = useState(false);
  const stopTimer = useRef<number>();
  const report = useRef(input.report);
  report.current = input.report;

  const stop = useCallback(() => {
    window.clearTimeout(stopTimer.current);
    stopTimer.current = undefined;
    player.current?.pause();
    setPlaying(false);
  }, []);
  useEffect(() => stop, [stop]);

  /** Settles one question's clip; a later question's is left alone. */
  const settle = useCallback(
    (from: { url: string; itemIndex: number }, state: BombClipState) =>
      setCurrent((now) =>
        now?.url === from.url && now.itemIndex === from.itemIndex
          ? { ...from, state }
          : now,
      ),
    [],
  );

  useEffect(() => {
    if (!url) {
      setCurrent(undefined);
      return;
    }
    const mine = { url, itemIndex };
    let gone = false;
    setCurrent({ ...mine, state: "loading" });
    const audio = (player.current ??= new Audio());
    audio.preload = "auto";
    audio.src = url;
    const timer = window.setTimeout(() => {
      gone = true;
      settle(mine, "failed");
    }, BOMB_CLIP_GIVE_UP_MS);
    void probe(audio).then((state) => {
      if (gone) return;
      window.clearTimeout(timer);
      settle(mine, state);
    });
    return () => {
      gone = true;
      window.clearTimeout(timer);
      stop();
    };
  }, [url, itemIndex, settle, stop]);

  // Each verdict is told once, and again only if it never left.
  const told = useRef<Current>();
  useEffect(() => {
    if (!current || current.state === "loading" || told.current === current) {
      return;
    }
    if (report.current(current.itemIndex, current.state)) {
      told.current = current;
    }
  }, [current, reportKey]);

  const state =
    current && current.url === url && current.itemIndex === itemIndex
      ? current.state
      : url
        ? "loading"
        : undefined;

  // Once per question: a screen that joins it late hears it from the start.
  const played = useRef<number>();
  useEffect(() => {
    if (!url) played.current = undefined;
    if (!url || state !== "ready" || !open || played.current === itemIndex) {
      return;
    }
    played.current = itemIndex;
    const audio = player.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.volume = 1;
    setPlaying(true);
    stopTimer.current = window.setTimeout(stop, BOMB_CLIP_MAX_MS);
    audio.play().catch((error: { name?: string } | null) => {
      stop();
      if (error?.name !== "NotAllowedError") return;
      played.current = undefined;
      settle({ url, itemIndex }, "blocked");
    });
  }, [url, itemIndex, state, open, settle, stop]);
  // The question closed while its clip was still playing. Never while the next
  // one is only being tried: a pause would read as a clip that failed.
  useEffect(() => {
    if (!open && stopTimer.current !== undefined) stop();
  }, [open, stop]);

  // One press reaches the page as several events; only the first one tries.
  const unlocking = useRef(false);
  const unlock = useCallback(() => {
    const audio = player.current;
    if (!audio || !url || unlocking.current) return;
    unlocking.current = true;
    void probe(audio).then((verdict) => {
      unlocking.current = false;
      if (verdict !== "blocked") settle({ url, itemIndex }, verdict);
    });
  }, [url, itemIndex, settle]);

  // Any tap or key on the page will do; the button only says so.
  useEffect(() => {
    if (state !== "blocked" || !url) return;
    window.addEventListener("pointerup", unlock);
    window.addEventListener("keydown", unlock);
    const timer = window.setTimeout(
      () => settle({ url, itemIndex }, "failed"),
      BOMB_CLIP_TAP_GIVE_UP_MS,
    );
    return () => {
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("keydown", unlock);
      window.clearTimeout(timer);
    };
  }, [state, url, itemIndex, unlock, settle]);

  return { state, playing, unlock };
}
