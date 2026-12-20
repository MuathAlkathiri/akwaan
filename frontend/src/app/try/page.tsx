import type { Metadata } from "next";
import {
  OFFERED_TRIAL_PACKS,
  offeredTrialPacks,
} from "@/features/solo-trial/packs";
import { trialMetadata } from "@/features/solo-trial/trial-metadata";
import { TrialStart } from "@/features/solo-trial/trial-start";

export const metadata: Metadata = trialMetadata(
  OFFERED_TRIAL_PACKS[0]!,
  "/try",
);

// Chosen on the server at each visit, never from a page built earlier: on the
// Super Cup final the football card is another trial.
export const dynamic = "force-dynamic";

/** The link that is posted: the player picks which trial to play. */
export default function CurrentTrial() {
  return <TrialStart packs={offeredTrialPacks(new Date())} />;
}
