"use client";

import { createContext, useContext, type ReactNode } from "react";
import { knownWorldColour, worldColour } from "@/lib/world-colour";
import type { TeamSlot } from "@/lib/team-identity";
import { worldRayColor } from "../../lobby-world-rays";

/**
 * The shared screen's way back to the board, lent to the challenge so it sits
 * in the challenge's own top row instead of under its stage. Null on a phone
 * and on any screen that may not abort.
 */
export const ChallengeAbortSlotContext = createContext<ReactNode>(null);

/**
 * The World's ray colour for the challenge on screen, lent by the stage that
 * knows the World (`UnifiedChallengeStage`). Anywhere else — the explainer, a
 * test — the default lavender.
 */
export const ChallengeRayColorContext = createContext<string | undefined>(
  undefined,
);

/** The rays of the challenge on screen, or the default lavender. */
export function useStageRayColor(): string {
  return useContext(ChallengeRayColorContext) ?? worldRayColor(undefined);
}

/**
 * The name of the World on screen («عالم الألغاز»), lent by the stage that
 * reads the board. The count shows it from its first instant.
 */
export const ChallengeWorldNameContext = createContext<string | undefined>(
  undefined,
);

/** The team this phone plays for, lent by the phone's shell. */
export const ChallengeTeamSlotContext = createContext<TeamSlot | undefined>(
  undefined,
);

/**
 * The page's glow (`LookStage`) for the challenge on screen: its World's
 * colour by name, else by the ray colour the screen was given.
 */
export function useStageGlow(rayColor?: string): string {
  const name = useContext(ChallengeWorldNameContext);
  const ray = useStageRayColor();
  return (name && knownWorldColour(name)) || worldColour(rayColor ?? ray);
}
