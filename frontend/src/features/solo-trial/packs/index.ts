import type { TrialPack } from "../pack";
import { ahliNassr1 } from "./ahli-nassr-1";
import { football1 } from "./football-1";
import { games1 } from "./games-1";
import { isSuperCupDay } from "./super-cup-2026";

/** Every pack ever published, so an old link keeps opening its own. */
export const ALL_TRIAL_PACKS: readonly TrialPack[] = [
  games1,
  football1,
  ahliNassr1,
];

/** What `/try` offers, in the order it offers them. */
export const OFFERED_TRIAL_PACKS: readonly TrialPack[] = [games1, football1];

/** What `/try` offers at `now`: on the Super Cup final, Ahli and Nassr in football's place. */
export function offeredTrialPacks(now: Date): readonly TrialPack[] {
  return isSuperCupDay(now) ? [games1, ahliNassr1] : OFFERED_TRIAL_PACKS;
}

export function trialPackById(id: string): TrialPack | undefined {
  return ALL_TRIAL_PACKS.find((pack) => pack.id === id);
}
