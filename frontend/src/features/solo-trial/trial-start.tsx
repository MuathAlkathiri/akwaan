"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { TapGuard } from "./challenges/shared";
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
      <Intro pack={packs[0]!} compact>
        <p className="m-0 text-[21px] font-bold leading-[34px]">
          وش تبي تلعب؟
        </p>
        <div className="grid w-full grid-cols-2 gap-4">
          {packs.map((pack) => (
            <WorldCard
              key={pack.id}
              pack={pack}
              onChoose={() => setChosen(pack)}
            />
          ))}
        </div>
      </Intro>
    </TapGuard>
  );
}

/** One trial to choose: its World's planet over its name, pressed as one. */
function WorldCard({
  pack,
  onChoose,
}: {
  pack: TrialPack;
  onChoose: () => void;
}) {
  const [missing, setMissing] = useState(false);
  return (
    <button
      type="button"
      onClick={onChoose}
      className="flex min-w-0 flex-col items-center overflow-hidden rounded-[22px] border-[3px] border-brand-navy bg-white p-0 font-play text-brand-navy shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))]"
    >
      {/* Keeps the planet's place, whether or not it comes. */}
      <span className="my-1 block aspect-[480/506] h-[clamp(118px,20dvh,176px)] flex-none">
        {pack.picture && !missing && (
          <Image
            src={pack.picture}
            alt=""
            width={480}
            height={506}
            priority
            unoptimized
            onError={() => setMissing(true)}
            className="h-full w-full"
          />
        )}
      </span>
      <span className="flex h-[clamp(42px,6.6dvh,54px)] w-full flex-none items-center justify-center border-t-[3px] border-brand-navy bg-brand-gold text-[24px] font-bold">
        {pack.title}
      </span>
    </button>
  );
}
