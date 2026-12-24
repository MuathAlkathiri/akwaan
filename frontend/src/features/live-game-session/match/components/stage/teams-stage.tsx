"use client";

import type { ReactNode } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { TeamMascot } from "./team-mascot";

export interface StageTeam {
  id: string;
  name: string;
  slot: TeamSlot;
  /** The line under the name: «يختارون...», or a point chip. */
  status: ReactNode;
  /** The team's drawn phone, already in its state. */
  phone: ReactNode;
}

/** A team name the stage can hold on one line at its full size. */
const SHORT_NAME = 12;

/**
 * The two teams at the bottom of a play screen: each one's name, a line about
 * what it is doing, its character, and the phone it is playing on — the
 * shared screen showing, without a word about it, that the game is played on
 * the phones. The first team stands on the right, the second on the left, and
 * whatever the challenge needs between them (a timer, the way on) sits in the
 * middle. The World's light is behind them.
 *
 * Built for every challenge that is played on phones, not for one: the
 * challenge decides the phones' states and the centre, the stage only places
 * them.
 */
export function TeamsStage({
  teams,
  center,
  rayColor,
  className,
}: {
  teams: readonly [StageTeam, StageTeam];
  center?: ReactNode;
  rayColor: string;
  className?: string;
}) {
  const [first, second] = teams;
  return (
    <section
      aria-label="الفريقين"
      data-testid="teams-stage"
      className={cn(
        "relative isolate box-border h-[304px] flex-none overflow-hidden rounded-t-[28px]",
        className,
      )}
    >
      <WorldRays color={rayColor} centerY="40%" className="-z-10" />
      <div className="mx-auto box-border flex h-full max-w-[1180px] gap-5 px-8 pt-[22px]">
        <div className="flex min-w-0 flex-1 basis-0 items-start justify-start gap-[18px]">
          <TeamPlate team={first} />
          {first.phone}
        </div>
        {center !== undefined && (
          <div className="flex flex-none items-center self-center">{center}</div>
        )}
        <div className="flex min-w-0 flex-1 basis-0 items-start justify-end gap-[18px]">
          {second.phone}
          <TeamPlate team={second} />
        </div>
      </div>
    </section>
  );
}

function TeamPlate({ team }: { team: StageTeam }) {
  const long = team.name.length > SHORT_NAME;
  return (
    <div
      data-testid={`teams-stage-team-${team.slot}`}
      data-team-id={team.id}
      className="flex w-[190px] flex-none flex-col items-center self-end"
    >
      <strong
        className={cn(
          "flex max-w-full items-center justify-center gap-[9px] text-center font-normal text-[color:var(--look-on)] [font-family:var(--look-title-font)]",
          long ? "text-[20px] leading-[26px]" : "text-[25px] leading-[34px]",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "box-border size-[17px] flex-none rounded-full border-2 border-[color:var(--look-line)]",
            team.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
          )}
        />
        <bdi className="line-clamp-2 min-w-0 break-words">{team.name}</bdi>
      </strong>
      <span className="mb-2 mt-1 whitespace-nowrap font-play text-[19px] font-medium leading-[28px] text-[color:var(--look-on-soft)]">
        {team.status}
      </span>
      {/* Whole, feet included: the phones bleed off the stage's foot, the
          characters do not. */}
      <span className="mb-1 block size-[118px]">
        <TeamMascot slot={team.slot} className="size-full" />
      </span>
    </div>
  );
}

/** A point on the stage: +1 in green, −1 in red, nothing moved in cream. */
export function PointChip({
  delta,
  size = "md",
}: {
  delta: number;
  size?: "md" | "lg";
}) {
  return (
    <strong
      data-testid="point-chip"
      data-delta={delta}
      className={cn(
        "inline-block rounded-[10px] px-3.5 font-extrabold [font-family:var(--look-number-font)]",
        size === "lg" ? "text-[21px] leading-[30px]" : "text-[19px] leading-[26px]",
        delta > 0
          ? "bg-[var(--look-right)] text-white"
          : delta < 0
            ? "bg-[var(--look-wrong)] text-white"
            : "bg-[var(--look-cream)] text-[color:var(--look-ink)]",
      )}
    >
      <bdi dir="ltr">{signedPoint(delta)}</bdi>
    </strong>
  );
}

/** «+1», «−1» with the true minus sign, «0». */
export function signedPoint(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `−${Math.abs(delta)}`;
  return "0";
}
