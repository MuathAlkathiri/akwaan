"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { TrialPack } from "./pack";
import { trackTrial, trialSource } from "./track";
import { TrialFrame } from "./trial-frame";
import { Intro, TrialPage } from "./trial-page";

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
    <TrialFrame>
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
    </TrialFrame>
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
      className="flex min-w-0 flex-col items-center overflow-hidden rounded-[24px] border-0 bg-[var(--look-cream)] p-0 text-[color:var(--look-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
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
      <span className="flex h-[clamp(42px,6.6dvh,54px)] w-full flex-none items-center justify-center bg-[var(--look-gold)] text-[25px] font-normal [font-family:var(--look-title-font)]">
        {pack.title}
      </span>
    </button>
  );
}
