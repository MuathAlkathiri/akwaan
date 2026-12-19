"use client";

import type { ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PlayerCharacterIcon } from "../../../components/player-characters";

const RING: Record<TeamSlot, string> = {
  "1": "border-team-1-base bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]",
  "2": "border-team-2-base bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
};

/**
 * A player's character in a circle of their team's colour: drawn beside the
 * player's name wherever a line names them («الدور على …», «الانتقال عند …»,
 * «اختيار التحدي الجاي عند …»). A player without a character gets the empty
 * circle, so the line keeps its shape.
 */
export function PlayerAvatar({
  avatarKey,
  slot,
  size = 36,
  ring = 3,
  className,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  /** The circle's outer size in px. */
  size?: number;
  /** The ring's width in px. */
  ring?: number;
  className?: string;
}) {
  const inner = Math.max(8, size - ring * 2 - 4);
  return (
    <span
      aria-hidden
      data-testid="player-avatar"
      data-team-slot={slot}
      style={{ width: size, height: size, borderWidth: ring }}
      className={cn(
        "box-border flex flex-none items-center justify-center rounded-full border-solid",
        RING[slot],
        className,
      )}
    >
      <PlayerCharacterIcon characterKey={avatarKey} size={inner} />
    </span>
  );
}

/** «الدور على سارة» with Sarah's character before it. */
export function PlayerLine({
  avatarKey,
  slot,
  children,
  className,
  size = 36,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  children: ReactNode;
  className?: string;
  size?: number;
}) {
  return (
    <span
      data-testid="player-line"
      className={cn(
        "inline-flex min-w-0 items-center justify-center gap-1.5",
        className,
      )}
    >
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={size} />
      <span className="min-w-0">{children}</span>
    </span>
  );
}
