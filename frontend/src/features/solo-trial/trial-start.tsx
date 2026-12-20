"use client";

import { useEffect, useState } from "react";
import { TapGuard, TrialButton } from "./challenges/shared";
import type { TrialPack } from "./pack";
import { trackTrial, trialSource } from "./track";
import { Intro, TRIAL_FRAME, TrialPage } from "./trial-page";

/**
 * The link's own visits, under a name of their own: who came is known before
 * any pack is chosen, and each pack goes on counting its own steps.
 */
const START = { id: "try", version: 1 };

/** `/try`: the dare, then which trial to take it on in. */
export function TrialStart({ packs }: { packs: readonly TrialPack[] }) {
  const [chosen, setChosen] = useState<TrialPack>();
  useEffect(
    () => trackTrial(START, trialSource(window.location.search), "open"),
    [],
  );

  if (chosen) return <TrialPage pack={chosen} startAtOnce />;
  return (
    <TapGuard className={TRIAL_FRAME}>
      <Intro pack={packs[0]!}>
        <p className="m-0 text-[21px] font-bold leading-[34px]">
          وش تبي تلعب؟
        </p>
        <div className="grid w-full grid-cols-2 gap-4">
          {packs.map((pack) => (
            <TrialButton key={pack.id} onClick={() => setChosen(pack)}>
              {pack.title}
            </TrialButton>
          ))}
        </div>
      </Intro>
    </TapGuard>
  );
}
