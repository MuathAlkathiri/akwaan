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
export const LOBBY_CHALLENGE_KEYS: readonly string[] = ["read-your-opponent"];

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
  const { snapshot } = useLiveSession();
  const wide = useMinWidth(LOBBY_MIN_WIDTH);
  const match = snapshot?.match;
  const preflight = match?.unified?.preflight;
  return (
    wide &&
    actor === "controller" &&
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
