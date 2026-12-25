"use client";

import { LookStage } from "@/components/look/look-stage";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { knownWorldColour, worldColour } from "@/lib/world-colour";
import { useLiveSession } from "../../hooks/live-session-context";

/**
 * The challenge lobby's background, behind the whole page: the charcoal page
 * lit by the World's colour. The Match shell draws it, under its header and
 * the stage, only while `useChallengeLobby` says the lobby is showing.
 *
 * It belongs to the viewport, not to the stage, so it fills the screen however
 * small `FitStage` zooms the lobby.
 */
export function ChallengeLobbyBackdrop() {
  const { snapshot } = useLiveSession();
  const preflight = snapshot?.match?.unified?.preflight;
  // Only the host's screen draws the lobby, and it has a user session.
  const worlds = usePlayableWorlds(true);
  const world = worlds.data?.find((entry) => entry.id === preflight?.worldId);
  // The slug first; the name lights the page before the catalog arrives.
  const glow =
    knownWorldColour(world?.slug ?? "") ??
    worldColour(preflight?.worldName ?? "");

  return (
    <div
      aria-hidden
      data-testid="challenge-lobby-backdrop"
      data-glow={glow}
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <LookStage glow={glow} className="absolute inset-0">
        {null}
      </LookStage>
    </div>
  );
}
