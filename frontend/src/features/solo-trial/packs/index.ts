import type { TrialPack } from "../pack";
import { football1 } from "./football-1";
import { games1 } from "./games-1";

/** Every pack ever published, so an old link keeps opening its own. */
export const ALL_TRIAL_PACKS: readonly TrialPack[] = [games1, football1];

/** What `/try` offers, in the order it offers them. */
export const OFFERED_TRIAL_PACKS: readonly TrialPack[] = [games1, football1];

export function trialPackById(id: string): TrialPack | undefined {
  return ALL_TRIAL_PACKS.find((pack) => pack.id === id);
}
