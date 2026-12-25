"use client";

import type { ComponentProps, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";
import type { TeamSlot } from "@/lib/team-identity";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import { PlayTopRow, TeamDot } from "../match/components/stage/play-field";
import { useStageGlow } from "../match/components/stage/stage-context";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  TRAVEL_CALL_CHALLENGE_NAME,
  TRAVEL_CALL_MAX_MESSAGES,
  TRAVEL_CALL_MESSAGE_NAMES,
  travelCallPointsAt,
  travelCallPointsLabel,
} from "../match/travel-call.presentation";
import { PLAYER_CHARACTERS } from "./player-characters";
import {
  TravelCallBubble,
  TravelCallEnvelope,
  TravelCallStruck,
} from "./travel-call-parts";

/** The challenge on the room's screen: the top row over the two teams' field. */
export function TravelCallTvScreen({
  scope,
  round,
  title,
  subtitle,
  end,
  children,
  testId,
  rayColor,
}: {
  scope?: string;
  round: { current: number; total: number };
  title: ReactNode;
  subtitle?: ReactNode;
  end?: ReactNode;
  /** The two teams' field. */
  children: ReactNode;
  testId: string;
  rayColor: string;
}) {
  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={TRAVEL_CALL_CHALLENGE_NAME}
        progress={round}
        title={title}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={270}
        {...(end ? { end } : {})}
      />
      {children}
    </LookStage>
  );
}

/** A team's drawn phone with its character standing on it. */
export function StandingPhone({
  slot,
  pose = "stand",
  children,
}: {
  slot: TeamSlot;
  pose?: ComponentProps<typeof TeamMascot>["pose"];
  children: ReactNode;
}) {
  return (
    <>
      <TeamMascot
        slot={slot}
        pose={pose}
        className="mx-auto -mb-1 size-[84px]"
      />
      <div style={{ zoom: 0.8 }}>{children}</div>
    </>
  );
}

/** A team looking at its map: a pin on the lit phone. */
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
      <svg
        viewBox="0 0 60 80"
        aria-hidden
        className="absolute left-1/2 top-[76px] w-[72px] -translate-x-1/2"
        style={{ rotate: `${tilt}deg` }}
      >
        <path
          d="M30 76C22 60 5 48 5 29a25 25 0 0150 0c0 19-17 31-25 47z"
          fill={`hsl(var(--team-${slot}-base))`}
        />
        <circle cx="30" cy="29" r="11" fill="white" />
      </svg>
    </span>
  );
}

/**
 * A team whose traveller is writing: how many of the five have gone out, on the
 * lit phone. What they say is nobody's business here.
 */
export function WritingPhone({
  slot,
  tilt,
  sent,
}: {
  slot: TeamSlot;
  tilt: number;
  sent: number;
}) {
  return (
    <span
      role="img"
      aria-label={`${sent} من ${TRAVEL_CALL_MAX_MESSAGES} رسائل`}
      className="relative block"
    >
      <DrawnPhone slot={slot} state="waiting" tilt={tilt} />
      <span
        className="absolute inset-x-0 top-10 flex flex-col items-center gap-[5px]"
        style={{
          transform: `rotate(${tilt}deg)`,
          transformOrigin: "50% 110px",
        }}
      >
        {Array.from({ length: TRAVEL_CALL_MAX_MESSAGES }, (_unused, index) => (
          <TravelCallEnvelope
            key={index}
            slot={slot}
            sent={index < sent}
            width={46}
          />
        ))}
      </span>
    </span>
  );
}

/** The region, filling the middle of the room's screen. */
export function TravelCallTvMap({ map }: { map: ReactNode }) {
  return (
    <div className="box-border flex h-full w-full items-center justify-center px-1 py-5">
      <div className="h-full max-h-[540px] w-full">{map}</div>
    </div>
  );
}

/** What one team did in a traveller round, once the place is out. */
export interface TravelCallStory {
  id: string;
  name: string;
  slot: TeamSlot;
  points: number;
  line: string;
  /** «رسائل سارة». */
  author: string;
  messages: readonly string[];
  blocked?: string;
}

/** Both teams' messages at the sides, and the place between them. */
export function TravelCallTvStories({
  stories,
  center,
}: {
  stories: readonly TravelCallStory[];
  center: ReactNode;
}) {
  const [first, second] = stories.map((story) => (
    <StoryColumn key={story.id} story={story} />
  ));
  return (
    <section
      aria-label="الفريقين"
      className="relative isolate min-h-0 flex-1 overflow-hidden"
    >
      <div className="absolute inset-0 mx-auto box-border flex max-w-[1420px] gap-3.5 px-[22px]">
        {first}
        <div className="flex min-w-0 flex-1 items-center justify-center self-stretch">
          {center}
        </div>
        {second}
      </div>
    </section>
  );
}

function StoryColumn({ story }: { story: TravelCallStory }) {
  const { name, slot, points, line, author, messages, blocked } = story;
  // Five full messages and a blocked one still fit a laptop, set smaller.
  const room =
    messages.reduce((sum, message) => sum + message.length + 14, 0) +
    (blocked ? blocked.length + 24 : 0);
  const long = room > 150;
  const size =
    room > 370
      ? "px-3 py-px text-[15px] leading-5"
      : long
        ? "px-3 py-[3px] text-[16px] leading-[22px]"
        : "px-3.5 py-[5px] text-[20px] leading-[29px]";
  return (
    <div
      data-testid={`travel-call-story-${slot}`}
      className={cn(
        "flex w-[308px] flex-none flex-col pt-4",
        long ? "gap-1.5" : "gap-2",
      )}
    >
      <div className="flex items-center justify-between gap-2.5">
        <strong
          className={cn(
            "flex min-w-0 items-center gap-[9px] font-normal [font-family:var(--look-title-font)]",
            name.length > 12
              ? "text-[19px] leading-[25px]"
              : "text-[26px] leading-[37px]",
          )}
        >
          <TeamDot slot={slot} size={18} />
          <bdi className="line-clamp-2 min-w-0 break-words">{name}</bdi>
        </strong>
        <span
          className={cn(
            "flex-none rounded-full px-[18px] text-[24px] font-normal leading-[40px] [font-family:var(--look-title-font)]",
            points > 0
              ? "bg-[var(--look-right)] text-white"
              : "bg-[color-mix(in_srgb,var(--look-on)_14%,transparent)] text-[color:var(--look-on-soft)]",
          )}
        >
          {travelCallPointsLabel(points)}
        </span>
      </div>
      <p className="m-0 text-[18px] font-bold leading-[27px]">{line}</p>
      {/* The team's own phone, opened wide enough to be read. */}
      <div
        className={cn(
          look.light,
          "flex min-h-0 flex-1 flex-col rounded-t-[28px] bg-[var(--look-device)] px-2 pt-2",
        )}
      >
        <div
          className={cn(
            "relative flex min-h-0 flex-1 flex-col rounded-t-[20px] px-2.5 pb-2 text-[color:var(--look-on)]",
            room > 370
              ? "gap-1 pt-1"
              : long
                ? "gap-1.5 pt-1.5"
                : "gap-2 pt-2.5",
            slot === "1"
              ? "bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]"
              : "bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
          )}
        >
          <p className="m-0 text-[17px] font-bold leading-6 text-[color:var(--look-on-soft)]">
            <bdi>{messages.length > 0 ? author : "ما وصلت ولا رسالة"}</bdi>
          </p>
          <ul
            aria-label={author}
            className={cn(
              "m-0 flex list-none flex-col p-0",
              room > 370 ? "gap-1" : long ? "gap-1.5" : "gap-2",
            )}
          >
            {messages.map((message, index) => (
              <TravelCallBubble key={index} className={cn(size, "bg-white")}>
                {message}
              </TravelCallBubble>
            ))}
          </ul>
          {blocked && (
            <TravelCallStruck size={long ? 22 : 26} className={size}>
              {blocked}
            </TravelCallStruck>
          )}
        </div>
      </div>
    </div>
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
        stroke="var(--look-ink)"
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
                  className="flex items-center justify-between rounded-[20px_5px_20px_20px] bg-[color-mix(in_srgb,var(--look-on)_14%,transparent)] px-[18px] py-2 text-[21px] font-medium leading-[38px] text-[color:var(--look-on-soft)]"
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
                  "flex items-center gap-3.5 rounded-[20px_5px_20px_20px] bg-[var(--look-cream)] px-[18px] py-2.5 text-[color:var(--look-ink)]",
                  newest && "ring-4 ring-[color:var(--look-gold)]",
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
                    "flex-none rounded-full px-3 text-[19px] font-bold leading-[33px]",
                    newest
                      ? "bg-[var(--look-gold)]"
                      : "bg-[var(--look-lavender-soft)]",
                  )}
                >
                  {points}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="h-full max-h-[530px] w-[426px] flex-none">{map}</div>
    </div>
  );
}
