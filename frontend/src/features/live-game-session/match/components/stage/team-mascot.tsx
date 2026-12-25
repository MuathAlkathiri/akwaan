"use client";

import { TeamCharacter, type LookPose } from "@/components/look/look-character";
import type { TeamSlot } from "@/lib/team-identity";

/**
 * A team's character on the play screens, whole: the blue robot for the first
 * team and the pink alien for the second.
 */
export function TeamMascot({
  slot,
  className,
  pose = "stand",
}: {
  slot: TeamSlot;
  className?: string;
  pose?: LookPose;
}) {
  return (
    <TeamCharacter
      slot={slot}
      pose={pose}
      {...(className ? { className } : {})}
    />
  );
}
