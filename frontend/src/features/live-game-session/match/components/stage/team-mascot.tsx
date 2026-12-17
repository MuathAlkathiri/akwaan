"use client";

import type { TeamSlot } from "@/lib/team-identity";
import { LobbyMonster, LobbyRobot } from "../lobby-team-characters";

/**
 * A team's character on the play screens: the lobby's robot for the first team
 * and its monster for the second, the same drawings the challenge lobby uses.
 */
export function TeamMascot({
  slot,
  className,
}: {
  slot: TeamSlot;
  className?: string;
}) {
  return slot === "1" ? (
    <LobbyRobot className={className} />
  ) : (
    <LobbyMonster className={className} />
  );
}
