"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveSession } from "../hooks/live-session-context";
import {
  DrawingClient,
  type DrawingChange,
  type RivalState,
} from "./eraser-client";

export interface EraserDrawing {
  /** The round's connection; absent while no drawing is open. */
  client: DrawingClient | null;
  rival: RivalState | null;
  /** The block under the rival's eraser, on screens that may see it. */
  rubber: number | null;
  /** «صدّ!» just brought a swipe back. */
  guarded: boolean;
  /** Told after each frame that changed the picture. */
  watch: (listener: (change: DrawingChange) => void) => () => void;
  /** Something under this phone's own finger changed. */
  refresh: () => void;
}

const GUARDED_MS = 1_400;

/**
 * The live drawing of one round, for as long as `round` stays the same.
 *
 * It changes 25 times a second, so the picture never passes through React:
 * whoever draws it on a canvas listens with `watch`.
 */
export function useEraserDrawing({
  round,
  atOnce: now,
}: {
  /** The runtime, the round and the attempt, or nothing between drawings. */
  round: string | undefined;
  /** No catching up smoothly: the drawer's own phone, and the reveal. */
  atOnce: boolean;
}): EraserDrawing {
  const { drawing, connectionEpoch, snapshot } = useLiveSession();
  const sessionId = snapshot?.sessionId;
  const [client, setClient] = useState<DrawingClient | null>(null);
  const [rival, setRival] = useState<RivalState | null>(null);
  const [rubber, setRubber] = useState<number | null>(null);
  const [guarded, setGuarded] = useState(false);
  const listeners = useRef(new Set<(change: DrawingChange) => void>());
  const atOnce = useRef(now);
  atOnce.current = now;

  useEffect(() => {
    if (!drawing || !sessionId || !round) return;
    const next = new DrawingClient(drawing, sessionId, round);
    let calm: number | undefined;
    next.onChange = (change) => {
      setRival(next.rival);
      setRubber(next.rubber);
      if (change.applied.some(({ op }) => op[0] === "b")) {
        setGuarded(true);
        window.clearTimeout(calm);
        calm = window.setTimeout(() => setGuarded(false), GUARDED_MS);
      }
      listeners.current.forEach((listener) => listener(change));
    };
    next.start();
    setClient(next);
    let frame = 0;
    const tick = () => {
      next.frame(atOnce.current);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(calm);
      next.stop();
      setClient(null);
      setRival(null);
      setRubber(null);
      setGuarded(false);
    };
  }, [drawing, sessionId, round]);

  // The first connection is the one `start` spoke on.
  const epoch = useRef(connectionEpoch);
  useEffect(() => {
    if (epoch.current === connectionEpoch) return;
    epoch.current = connectionEpoch;
    client?.reconnected();
  }, [connectionEpoch, client]);

  const watch = useCallback((listener: (change: DrawingChange) => void) => {
    const all = listeners.current;
    all.add(listener);
    return () => {
      all.delete(listener);
    };
  }, []);
  const refresh = useCallback(
    () => listeners.current.forEach((listener) => listener({ applied: [] })),
    [],
  );
  return useMemo(
    () => ({ client, rival, rubber, guarded, watch, refresh }),
    [client, rival, rubber, guarded, watch, refresh],
  );
}
