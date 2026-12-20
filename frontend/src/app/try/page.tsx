import type { Metadata } from "next";
import { OFFERED_TRIAL_PACKS } from "@/features/solo-trial/packs";
import { trialMetadata } from "@/features/solo-trial/trial-metadata";
import { TrialStart } from "@/features/solo-trial/trial-start";

export const metadata: Metadata = trialMetadata(
  OFFERED_TRIAL_PACKS[0]!,
  "/try",
);

/** The link that is posted: the player picks which trial to play. */
export default function CurrentTrial() {
  return <TrialStart packs={OFFERED_TRIAL_PACKS} />;
}
