"use client";

import { useEffect, useRef, useState } from "react";
import { parseBombBeat, type BombBeat } from "../components/bomb-view-model";

/**
 * How long a screen may keep the closed question after the beat for a next
 * picture that has not arrived. The clock is already running by then, so it is
 * short; after it the question opens and the picture follows.
 */
export const BOMB_PICTURE_GRACE_MS = 400;

interface Loading {
  /** Held so the browser keeps the decoded picture. */
  element: HTMLImageElement | HTMLAudioElement;
  settled: boolean;
}

/**
 * Fetches and decodes the pictures that are next, so a change of question
 * paints at once. `isReady` says whether `url` may be shown: decoded, or known
 * to have failed. `pictureOf` hands over the decoded picture itself. A clip is
 * only fetched; nothing waits for it.
 */
export function useBombMedia(
  media: ReadonlyArray<{ type: string; url: string }>,
): {
  isReady: (url: string) => boolean;
  pictureOf: (url: string) => HTMLImageElement | undefined;
} {
  const loaded = useRef(new Map<string, Loading>());
  const [, repaint] = useState(0);
  const key = media.map(({ type, url }) => `${type} ${url}`).join("\n");
  // For the whole life of the screen, not of one list: a picture asked for by
  // an earlier list must still repaint when it comes.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    const wanted = new Map(
      key
        .split("\n")
        .filter(Boolean)
        .map((entry) => {
          const space = entry.indexOf(" ");
          return [entry.slice(space + 1), entry.slice(0, space)] as const;
        }),
    );
    for (const url of loaded.current.keys()) {
      if (!wanted.has(url)) loaded.current.delete(url);
    }
    for (const [url, type] of wanted) {
      if (loaded.current.has(url)) continue;
      if (type === "audio") {
        const element = new Audio();
        element.preload = "auto";
        element.src = url;
        loaded.current.set(url, { element, settled: true });
        continue;
      }
      const element = new Image();
      element.decoding = "sync";
      const entry: Loading = { element, settled: false };
      loaded.current.set(url, entry);
      const settle = () => {
        if (entry.settled) return;
        entry.settled = true;
        if (mounted.current) repaint((count) => count + 1);
      };
      element.src = url;
      if (typeof element.decode === "function") {
        element.decode().then(settle, settle);
      } else {
        element.onload = settle;
        element.onerror = settle;
      }
    }
  }, [key]);
  return {
    isReady: (url) => loaded.current.get(url)?.settled ?? false,
    pictureOf: (url) => {
      const entry = loaded.current.get(url);
      return entry?.settled &&
        entry.element instanceof HTMLImageElement &&
        entry.element.naturalWidth > 0
        ? entry.element
        : undefined;
    },
  };
}

/**
 * The closed question this screen must still draw, or nothing.
 *
 * The server says when the next question appears (`beatJson.until`). This turns
 * that instant into one on this device's clock and waits for it exactly, not
 * for the session's quarter-second tick. A beat that has ended here never comes
 * back, whatever a later snapshot's timing suggests.
 */
export function useBombBeat(input: {
  beatJson: unknown;
  /** The last question's: the server alone ends it. */
  untilServerEnds: boolean;
  /** Add to `Date.now()` for the server's time. */
  serverOffsetMs: number | undefined;
  /** Whether the next question's picture can be painted at once. */
  nextReady: boolean;
}): BombBeat | undefined {
  const { beatJson, untilServerEnds, serverOffsetMs, nextReady } = input;
  const beat = parseBombBeat(beatJson);
  const until = beat?.until;
  const [, repaint] = useState(0);
  // A snapshot that took longer to arrive reads the server's clock as earlier
  // than it is, so the best reading for this beat is the largest.
  const best = useRef<{ until?: string; offsetMs: number; ended: boolean }>({
    offsetMs: 0,
    ended: false,
  });
  if (best.current.until !== until) {
    best.current = {
      ...(until ? { until } : {}),
      offsetMs: serverOffsetMs ?? Number.POSITIVE_INFINITY,
      ended: false,
    };
  } else if (serverOffsetMs !== undefined) {
    best.current.offsetMs = Math.max(best.current.offsetMs, serverOffsetMs);
  }
  const endsAtMs = until ? Date.parse(until) - best.current.offsetMs : 0;
  const leftMs =
    endsAtMs + (nextReady ? 0 : BOMB_PICTURE_GRACE_MS) - Date.now();
  if (!untilServerEnds && !(leftMs > 0)) best.current.ended = true;
  const showing = Boolean(beat) && (untilServerEnds || !best.current.ended);

  useEffect(() => {
    if (!showing || untilServerEnds) return;
    const timer = window.setTimeout(
      () => repaint((count) => count + 1),
      Math.max(0, leftMs),
    );
    return () => window.clearTimeout(timer);
    // `leftMs` is read once per beat and readiness: it only ever counts down.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showing, untilServerEnds, until, nextReady, endsAtMs]);

  return showing ? beat : undefined;
}

/**
 * Whether the server's clock has yet to reach `at`, to the millisecond on this
 * device's own timer. False when the server named no instant.
 */
export function useBeforeServerInstant(
  at: unknown,
  serverOffsetMs: number | undefined,
): boolean {
  const instant = typeof at === "string" ? Date.parse(at) : NaN;
  const leftMs =
    serverOffsetMs === undefined
      ? NaN
      : instant - serverOffsetMs - Date.now();
  const [, repaint] = useState(0);
  const waiting = leftMs > 0;
  const endsAtMs = waiting ? instant - serverOffsetMs! : 0;
  useEffect(() => {
    if (!endsAtMs) return;
    const timer = window.setTimeout(
      () => repaint((count) => count + 1),
      Math.max(0, endsAtMs - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [endsAtMs]);
  return waiting;
}
