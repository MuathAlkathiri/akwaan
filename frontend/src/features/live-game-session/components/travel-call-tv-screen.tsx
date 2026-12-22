"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import type { TeamSlot } from "@/lib/team-identity";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  TRAVEL_CALL_CHALLENGE_NAME,
  TRAVEL_CALL_MESSAGE_NAMES,
  travelCallPointsAt,
  travelCallPointsLabel,
} from "../match/travel-call.presentation";
import { PLAYER_CHARACTERS } from "./player-characters";

const FRAME =
  "box-border rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))]";

/** The challenge on the room's screen: the top row over the two teams' field. */
export function TravelCallTvScreen({
  scope,
  round,
  title,
  subtitle,
  end,
  teams,
  center,
  rayColor,
  testId,
}: {
  scope?: string;
  round: { current: number; total: number };
  title: ReactNode;
  subtitle: ReactNode;
  end?: ReactNode;
  teams: readonly [FieldTeam, FieldTeam];
  center: ReactNode;
  rayColor: string;
  testId: string;
}) {
  return (
    <section
      dir="rtl"
      data-testid={testId}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={TRAVEL_CALL_CHALLENGE_NAME}
        progress={round}
        title={title}
        subtitle={subtitle}
        sideWidth={270}
        {...(end ? { end } : {})}
      />
      <PlayField columns teams={teams} rayColor={rayColor} center={center} />
    </section>
  );
}

/** A team looking at its map: its own character on the lit phone. */
export function SearchingPhone({
  slot,
  tilt,
}: {
  slot: TeamSlot;
  tilt: number;
}) {
  return (
    <span className="relative block">
      <DrawnPhone slot={slot} state="waiting" tilt={tilt} />
      <TeamMascot
        slot={slot}
        className="absolute left-1/2 top-[72px] w-24 -translate-x-1/2"
      />
    </span>
  );
}

function Traveller() {
  const { fill, body, face } = PLAYER_CHARACTERS.astronaut!;
  return (
    <svg
      viewBox="0 0 120 112"
      aria-hidden
      className="h-[clamp(70px,13vh,112px)] w-auto flex-none self-start"
    >
      <g
        fill={fill}
        stroke="hsl(var(--brand-navy))"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {body}
      </g>
      {face}
    </svg>
  );
}

/** رائد's messages with what each pays, beside the map with nothing on it. */
export function TravelCallTvMessages({
  sender,
  messages,
  total,
  map,
}: {
  sender: string;
  messages: readonly string[];
  total: number;
  map: ReactNode;
}) {
  // Three long messages fill a laptop's height: they are set smaller, and رائد
  // steps out so that none of them is cut.
  const long = messages.reduce((sum, message) => sum + message.length, 0) > 150;
  return (
    <div className="box-border flex h-full w-full items-center justify-center gap-[26px] py-5">
      <div className="flex min-w-0 max-w-[500px] flex-1 flex-col gap-3.5">
        {!long && <Traveller />}
        <ol
          aria-label={`رسائل ${sender}`}
          className="m-0 flex list-none flex-col gap-3.5 p-0"
        >
          {Array.from({ length: total }, (_unused, index) => {
            const message = messages[index];
            const newest = index === messages.length - 1;
            const points = travelCallPointsLabel(travelCallPointsAt(index));
            if (message === undefined) {
              return (
                <li
                  key={index}
                  className="flex items-center justify-between rounded-[20px_5px_20px_20px] border-[3px] border-dashed border-brand-slate bg-white/70 px-[18px] py-2 text-[21px] font-medium leading-[38px] text-brand-slate"
                >
                  <span>
                    {TRAVEL_CALL_MESSAGE_NAMES[index] ?? "رسالة ثانية"}
                  </span>
                  <span className="text-[19px]">{points}</span>
                </li>
              );
            }
            return (
              <li
                key={index}
                data-newest={newest}
                className={cn(
                  "flex items-center gap-3.5 rounded-[20px_5px_20px_20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-[18px] py-2.5",
                  newest && "shadow-[5px_6px_0_hsl(var(--brand-navy))]",
                )}
              >
                <span
                  className={cn(
                    "min-w-0 flex-1 font-question font-bold [text-wrap:balance]",
                    long || message.length > 70
                      ? "text-[21px] leading-[30px]"
                      : "text-[25px] leading-[36px]",
                  )}
                >
                  <BidiText>{message}</BidiText>
                </span>
                <span
                  className={cn(
                    "flex-none rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] px-2.5 text-[19px] font-bold leading-[31px]",
                    newest ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
                  )}
                >
                  {points}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className={cn(FRAME, "h-full max-h-[530px] w-[426px] flex-none")}>
        {map}
      </div>
    </div>
  );
}

/** The width the photo keeps clear of pins, at the map's left. */
export const TRAVEL_CALL_PHOTO_ROOM = 300;

export function TravelCallTvPlace({
  photo,
  placeName,
  map,
}: {
  photo?: string;
  placeName: string;
  map: ReactNode;
}) {
  return (
    <div className="box-border flex h-full w-full items-center justify-center px-1 py-5">
      <div className={cn(FRAME, "relative h-full max-h-[540px] w-full")}>
        {map}
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- live media, any host
          <img
            src={photo}
            alt={placeName}
            className="absolute bottom-[18px] left-[18px] box-border h-[178px] w-[280px] rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] object-cover shadow-[4px_5px_0_hsl(var(--brand-navy))]"
          />
        )}
      </div>
    </div>
  );
}
