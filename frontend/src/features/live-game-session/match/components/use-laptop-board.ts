"use client";

import { useSyncExternalStore } from "react";

/**
 * The board's laptop range (owner, 2026-12-17): at least 1024px wide, and
 * short of a television in one direction — under 1536px wide or under 850px
 * tall. Phones and the room's big screen keep their own board.
 *
 * A media query answers for the real viewport. The host zoom
 * (`components/layout/host-scale.ts`) sits on `body`, so it changes what the
 * page's px are worth but never which side of this line a screen falls on.
 */
export const LAPTOP_BOARD_QUERY =
  "(min-width: 1024px) and (max-width: 1535.98px), (min-width: 1024px) and (max-height: 849.98px)";

const query = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(LAPTOP_BOARD_QUERY)
    : undefined;

function subscribe(onChange: () => void) {
  const media = query();
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}

export function useLaptopBoard(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => query()?.matches ?? false,
    () => false,
  );
}
