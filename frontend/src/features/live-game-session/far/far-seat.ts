"use client";

import { useMemo, useSyncExternalStore } from "react";

/** How a far friend plays: the TV's copy on another screen, or all on the phone. */
export type FarWay = "screen" | "phone";

/**
 * What this phone remembers of the link it came in by, so a reload keeps the
 * way its player chose. The seat in the room is the ordinary player's one; this
 * says only what the phone shows, and gives it no right in the Match.
 */
export interface FarSeat {
  sessionId: string;
  token: string;
  way: FarWay;
  /** Kept: a room that is full no longer gives its code, and the seat is here. */
  joinCode?: string;
}

const KEY = "akwaan:far-seat";
const listeners = new Set<() => void>();
/** This page's choice, for a browser that keeps nothing. */
let memory: string | null = null;

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function parse(raw: string | null): FarSeat | undefined {
  if (!raw) return undefined;
  try {
    const seat = JSON.parse(raw) as Partial<FarSeat>;
    return typeof seat.sessionId === "string" &&
      typeof seat.token === "string" &&
      (seat.way === "screen" || seat.way === "phone")
      ? (seat as FarSeat)
      : undefined;
  } catch {
    return undefined;
  }
}

export function rememberFarSeat(seat: FarSeat) {
  memory = JSON.stringify(seat);
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // This page's own memory still holds it.
  }
  listeners.forEach((notify) => notify());
}

/** The link this phone came to `sessionId` by; none for a player in the room. */
export function useFarSeat(sessionId: string | undefined): FarSeat | undefined {
  const raw = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    read,
    () => null,
  );
  return useMemo(() => {
    const seat = parse(raw);
    return seat && seat.sessionId === sessionId ? seat : undefined;
  }, [raw, sessionId]);
}

/** Test seam. */
export function forgetFarSeatForTests() {
  memory = null;
  window.localStorage.removeItem(KEY);
}
