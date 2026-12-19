import type { TrialPack } from "../pack";
import { games1 } from "./games-1";

/** Every pack ever published, so an old link keeps opening its own. */
export const ALL_TRIAL_PACKS: readonly TrialPack[] = [games1];

/** What `/try` opens. */
export const CURRENT_TRIAL_PACK: TrialPack = games1;

export function trialPackById(id: string): TrialPack | undefined {
  return ALL_TRIAL_PACKS.find((pack) => pack.id === id);
}
