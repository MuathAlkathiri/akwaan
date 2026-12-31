import { useCallback, useSyncExternalStore } from "react";
import { useLiveSession } from "../hooks/live-session-context";
import type { MatchActor } from "./types";

/**
 * The challenges whose host preflight is the challenge lobby
 * (`components/challenge-lobby.tsx`) rather than the old preflight.
 *
 * The lobby is an experiment, so this list is its only switch: add a
 * challenge's key to move it to the lobby, remove it to send it back.
 */
export const LOBBY_CHALLENGE_KEYS: readonly string[] = [
  "read-your-opponent",
  "bomb",
  "closest",
  "top-5",
  "moving-xo",
  "combo",
  "first-note",
  "ekshifni",
  "la-tahriqha",
  "travel-call",
  "eraser",
  "marhala",
  "odd-piece",
  "qassa-athar",
  "laqatha",
];

/**
 * PAUSED BY THE OWNER — 2026-12-17. Do not change, redesign or move these
 * challenges to the lobby until the owner decides.
 *
 * - `rakkibha` (ركّبها): paused by the owner's decision.
 * - `one-clue` (بدليل واحد): its design is not approved.
 *
 * Both keep the old preflight and are told in sentences, not pictures. This
 * list is a marker only: it changes neither challenge's behaviour,
 * availability or data. A test keeps it apart from `LOBBY_CHALLENGE_KEYS`.
 * See GAME_NEW_SYSTEM_ROADMAP.md: §16.2 (بدليل واحد), §32 (ركّبها), §19 #55.
 */
export const PAUSED_CHALLENGE_KEYS: readonly string[] = [
  "rakkibha",
  "one-clue",
];

export function usesChallengeLobby(challengeKey: string): boolean {
  return LOBBY_CHALLENGE_KEYS.includes(challengeKey);
}

/** The challenge lobby is laid out for a laptop or a television, not a tablet. */
export const LOBBY_MIN_WIDTH = 1024;

/**
 * Whether this screen is showing the challenge lobby right now: the host's
 * controller screen, at the preflight of a challenge in the list, on a
 * viewport at least `LOBBY_MIN_WIDTH` wide.
 *
 * The one place the condition lives. The preflight stage uses it to pick the
 * lobby, and the Match shell uses it to paint the whole page navy and clear
 * its header, so the two can never disagree.
 */
export function useChallengeLobby(actor: MatchActor | undefined): boolean {
  const { snapshot, watchOnly } = useLiveSession();
  const wide = useMinWidth(LOBBY_MIN_WIDTH);
  const match = snapshot?.match;
  const preflight = match?.unified?.preflight;
  return (
    wide &&
    (actor === "controller" ||
      // A copy of the TV shows the TV's own screen.
      (watchOnly === true && actor === "shared-screen")) &&
    match?.stage?.key === "preflight" &&
    Boolean(preflight) &&
    usesChallengeLobby(preflight!.challengeKey)
  );
}

/** Whether the viewport is at least `width` px wide, kept live as it resizes. */
function useMinWidth(width: number) {
  const query = `(min-width: ${width}px)`;
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (
        typeof window === "undefined" ||
        typeof window.matchMedia !== "function"
      ) {
        return () => undefined;
      }
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia(query).matches,
    () => false,
  );
}
