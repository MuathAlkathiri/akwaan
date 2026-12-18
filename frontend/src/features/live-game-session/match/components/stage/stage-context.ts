"use client";

import { createContext, useContext, type ReactNode } from "react";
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
