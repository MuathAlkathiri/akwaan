"use client";

import { useContext } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { ChallengeCount, type CountStep } from "./challenge-count";
import { DrawnPhone } from "./drawn-phone";
import { PhoneFrameBody } from "./phone-frame";
import { ChallengeAbortSlotContext } from "./stage-context";
import styles from "./stage.module.css";

/**
 * The count's screen on the room's TV, for every challenge that opens with
 * one: the challenge's name, the gold disc, and the two teams' phones rising
 * into the bottom. During the lead before «3» the disc is empty
 * (`ChallengeCount` draws it so), and no sound plays until a face appears.
 */
export function ChallengeTvCount({
  title,
  teams,
  startAt,
  rayColor,
  onStep,
  testId = "challenge-tv-count",
}: {
  /** The challenge's own name: «اقرأ خصمك», «القنبلة», «مين أقرب». */
  title: string;
  teams: ReadonlyArray<{ id: string; slot: TeamSlot }>;
  startAt: number;
  rayColor: string;
  onStep?: (step: CountStep) => void;
  testId?: string;
}) {
  const abort = useContext(ChallengeAbortSlotContext);
  return (
    <div
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col items-center overflow-hidden rounded-[28px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white"
    >
      <WorldRays color={rayColor} centerY="44%" className="-z-10" />
      <div className="absolute end-4 top-4 flex items-center gap-3">
        {abort}
      </div>
      <h1 className="mt-[26px] font-play text-[34px] font-bold leading-[46px] text-[hsl(var(--brand-navy))]">
        {title}
      </h1>
      <div className="absolute left-1/2 top-[116px] -translate-x-1/2">
        <ChallengeCount
          startAt={startAt}
          size="tv"
          {...(onStep ? { onStep } : {})}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex h-[300px] max-w-[1060px] justify-between">
        {teams.slice(0, 2).map((team, index) => (
          <div
            key={team.id}
            className={cn("-mb-[110px] self-end", styles.countRise)}
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <DrawnPhone
              slot={team.slot}
              state="waiting"
              tilt={index === 0 ? 6 : -6}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The same count on a phone, under the challenge's name and «جهزوا نفسكم». */
export function ChallengePhoneCount({
  title,
  startAt,
  testId = "challenge-phone-count",
}: {
  title: string;
  startAt: number;
  testId?: string;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid={testId}
        className="flex flex-1 flex-col items-center justify-center gap-[clamp(20px,5dvh,44px)] overflow-hidden bg-[repeating-conic-gradient(from_0deg_at_50%_46%,hsl(var(--brand-lavender))_0deg_15deg,hsl(var(--lobby-panel))_15deg_30deg)]"
      >
        <h1 className="m-0 font-play text-[28px] font-bold leading-10">
          {title}
        </h1>
        <ChallengeCount startAt={startAt} size="phone" />
        <span className="font-play text-[20px] font-medium leading-[30px] text-brand-slate">
          جهزوا نفسكم
        </span>
      </main>
    </PhoneFrameBody>
  );
}
