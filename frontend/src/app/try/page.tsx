import type { Metadata } from "next";
import { CURRENT_TRIAL_PACK } from "@/features/solo-trial/packs";
import { trialMetadata } from "@/features/solo-trial/trial-metadata";
import { TrialPage } from "@/features/solo-trial/trial-page";

export const metadata: Metadata = trialMetadata(CURRENT_TRIAL_PACK);

/** The link that is posted: always the current pack. */
export default function CurrentTrial() {
  return <TrialPage pack={CURRENT_TRIAL_PACK} />;
}
