import { isRetiredMechanic } from "@/features/live-game-session/match/challenge-identity";
import type { PlayableBoardSlot, PlayableScope } from "../types";

/**
 * The board positions a Scope can actually supply a challenge to.
 *
 * A retired mechanic is never one of them: the backend already refuses a board
 * that holds one, and this keeps a stale catalogue from counting it.
 */
export function playableSlots(scope: PlayableScope): PlayableBoardSlot[] {
  return scope.usableSlots.filter(
    (slot) => !isRetiredMechanic(slot.challengeTypeSlug),
  );
}

/**
 * Whether a Scope has anything a board could be built from.
 *
 * A board question, not a stock question: a Scope with usable board positions can
 * supply a challenge. The ready-item count is shown to the player, but it never
 * decides on its own — and which mechanics are actually launchable is the Match's
 * answer to give, never this module's.
 */
export function isSelectableScope(scope: PlayableScope): boolean {
  return playableSlots(scope).length > 0;
}
