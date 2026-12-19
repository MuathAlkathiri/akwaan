"use client";

import { useEffect, useRef, useState } from "react";

const TICK_MS = 100;
/** The longest one tick may charge: past this the phone was asleep. */
const LONGEST_TICK_MS = 1_000;

/**
 * A countdown that only counts time the player could see. It stops when the
 * page is hidden (the phone locks, the player goes back to Twitter) and goes on
 * with what was left. A new question gets a new clock by its React `key`.
 */
export function useTrialClock({
  durationMs,
  running,
  onExpire,
}: {
  durationMs: number;
  running: boolean;
  onExpire: () => void;
}): { seconds: number; fraction: number } {
  const [remaining, setRemaining] = useState(durationMs);
  const left = useRef(durationMs);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });

  useEffect(() => {
    if (!running || left.current <= 0) return;
    let last = Date.now();
    let timer: number | undefined;

    const settle = () => {
      const now = Date.now();
      const spent = Math.min(Math.max(now - last, 0), LONGEST_TICK_MS);
      last = now;
      left.current = Math.max(0, left.current - spent);
      setRemaining(left.current);
      if (left.current > 0) return;
      stop();
      expire.current();
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    const go = () => {
      last = Date.now();
      timer ??= window.setInterval(settle, TICK_MS);
    };
    const onVisibility = () => {
      if (left.current <= 0) return;
      if (document.hidden) stop();
      else go();
    };

    if (!document.hidden) go();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [running]);

  return {
    seconds: Math.ceil(remaining / 1_000),
    fraction: remaining / durationMs,
  };
}
