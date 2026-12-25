"use client";

import { LookStage } from "@/components/look/look-stage";
import { cn } from "@/lib/utils";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { knownWorldColour, worldColour } from "@/lib/world-colour";
import { useLiveSession } from "../../hooks/live-session-context";

/**
 * The charcoal page behind the whole Match screen, header included, lit by the
 * colour of the World on screen. The Match shell draws it.
 *
 * It belongs to the viewport, not to the stage, so it fills the screen however
 * small `FitStage` zooms what stands on it.
 */
export function LookPageBackdrop({
  className,
  testId = "look-page-backdrop",
}: {
  className?: string;
  testId?: string;
}) {
  const { snapshot } = useLiveSession();
  const { worldId, worldName } = worldOnScreen(snapshot);
  // Only the room's screens draw it, and they have a user session.
  const worlds = usePlayableWorlds(true);
  const world = worlds.data?.find((entry) => entry.id === worldId);
  // The slug first; the name lights the page before the catalog arrives.
  const glow =
    knownWorldColour(world?.slug ?? "") ?? worldColour(worldName ?? "");

  return (
    <div
      aria-hidden
      data-testid={testId}
      data-glow={glow}
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden",
        className,
      )}
    >
      <LookStage glow={glow} className="absolute inset-0">
        {null}
      </LookStage>
    </div>
  );
}

/** The same page under the challenge lobby, while `useChallengeLobby` says so. */
export function ChallengeLobbyBackdrop() {
  return <LookPageBackdrop testId="challenge-lobby-backdrop" />;
}

/** The World of the challenge being gathered, played or just finished. */
function worldOnScreen(
  snapshot: ReturnType<typeof useLiveSession>["snapshot"],
): { worldId?: string; worldName?: string } {
  const match = snapshot?.match;
  if (!match) return {};
  const positions = match.unified?.board?.positions ?? [];
  if (match.stage.key === "preflight") return match.unified?.preflight ?? {};
  if (match.stage.key === "challenge_result") {
    const worldId = match.challengeResult?.worldId;
    return positions.find((entry) => entry.worldId === worldId) ?? { worldId };
  }
  const current = match.currentChallenge;
  return (
    positions.find(
      (entry) =>
        entry.occurrenceIndex === current?.occurrenceIndex &&
        entry.slotKey === current?.slotKey,
    ) ?? {}
  );
}
