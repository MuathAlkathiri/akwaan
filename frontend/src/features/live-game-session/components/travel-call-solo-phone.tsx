"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import {
  travelCallPointsLabel,
  travelCallSoloLine,
  type TravelCallAnswer,
  type TravelCallTeamRound,
} from "../match/travel-call.presentation";
import { PHONE_SOFT, PHONE_TITLE } from "./phone-look";
import { TravelCallBubble } from "./travel-call-parts";
import styles from "./travel-call.module.css";

/**
 * «رسالة من المسافر» one against one, where there is no TV: the two moments a
 * phone has here and nowhere else. Everything is said to one player, about one
 * player.
 */

/** Both have written, and رائد is reading: this player's own words beside him. */
export function TravelCallReadingPhone({
  messages,
}: {
  messages: readonly string[];
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="travel-call-phone-reading"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(8px,2.4dvh,20px)] px-[18px] pb-[18px]"
      >
        <span className="flex-none motion-safe:animate-bounce [animation-duration:2.4s]">
          <PlayerAvatar avatarKey="astronaut" slot="1" size={132} />
        </span>
        <div role="status" className="flex-none text-center">
          <h1
            className={cn(
              PHONE_TITLE,
              "text-[clamp(25px,7.6vw,32px)] leading-[1.35]",
            )}
          >
            رائد يقرأ الوصف
          </h1>
          <p
            className={cn(
              PHONE_SOFT,
              "m-0 text-[18px] font-medium leading-[27px]",
            )}
          >
            ثواني ويحط الدبوس
          </p>
        </div>
        {messages.length > 0 && (
          <ul
            aria-label="وصفك"
            className="m-0 flex min-h-0 list-none flex-col gap-1.5 self-stretch overflow-y-auto p-0"
          >
            {messages.map((message, index) => (
              <TravelCallBubble
                key={index}
                className="px-3 py-1 text-[17px] leading-[25px]"
              >
                {message}
              </TravelCallBubble>
            ))}
          </ul>
        )}
      </main>
    </PhoneFrameBody>
  );
}

export interface TravelCallSoloSide {
  slot: TeamSlot;
  name: string;
  round: TravelCallTeamRound;
}

const CHIP: Record<TeamSlot, string> = {
  "1": "bg-team-1-fill text-team-1-fill-foreground",
  "2": "bg-team-2-fill text-team-2-fill-foreground",
};

/**
 * The place, both pins on the map, and each player's side of it: the points,
 * how near the pin came, and the words it came from. The two sides scroll, the
 * map and the way on never do.
 */
export function TravelCallSoloReveal({
  photo,
  placeName,
  under,
  answer,
  described,
  map,
  sides,
  foot,
}: {
  photo?: { src: string; alt: string };
  placeName: string;
  under?: string;
  answer: TravelCallAnswer;
  /** رائد placed the pins, from what the players wrote. */
  described: boolean;
  map: ReactNode;
  /** This phone's own player first. */
  sides: readonly TravelCallSoloSide[];
  foot: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="travel-call-phone-reveal"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-[clamp(6px,1.4dvh,12px)] px-[18px] pb-[clamp(8px,2dvh,18px)]",
          styles.reveal,
        )}
      >
        <div className="flex flex-none items-center gap-3">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- live media, any host
            <img
              src={photo.src}
              alt={photo.alt}
              className="box-border h-[clamp(58px,10dvh,88px)] w-[clamp(92px,28vw,128px)] flex-none rounded-2xl object-cover"
            />
          )}
          <div className="min-w-0">
            <h1
              className={cn(
                PHONE_TITLE,
                "line-clamp-2 text-[clamp(21px,6.6vw,29px)] leading-[1.3]",
              )}
            >
              <BidiText>{placeName}</BidiText>
            </h1>
            {under && (
              <p
                className={cn(
                  PHONE_SOFT,
                  "m-0 text-[16px] font-medium leading-[23px]",
                )}
              >
                <BidiText>{under}</BidiText>
              </p>
            )}
          </div>
        </div>
        <div
          className={cn(
            "box-border h-[34dvh] max-h-[320px] min-h-[150px] flex-none [@media(max-height:719px)]:h-[27dvh]",
            styles.picture,
          )}
        >
          {map}
        </div>
        <ul className="m-0 flex min-h-0 flex-1 list-none flex-col gap-[clamp(5px,1.1dvh,9px)] overflow-y-auto overscroll-contain p-0">
          {sides.map(({ slot, name, round }) => (
            <li
              key={round.teamId}
              data-testid={`travel-call-side-${slot}`}
              className="box-border flex-none rounded-[16px] bg-white px-3 py-2 [@media(max-height:719px)]:py-1 text-[color:var(--look-ink)]"
            >
              <div className="flex items-center justify-between gap-2">
                <bdi className="min-w-0 truncate text-[18px] font-bold leading-[27px]">
                  {name}
                </bdi>
                <strong
                  className={cn(
                    "flex-none rounded-full px-3 text-[17px] font-bold leading-[29px]",
                    CHIP[slot],
                  )}
                >
                  {travelCallPointsLabel(round.points)}
                </strong>
              </div>
              <p className="m-0 text-[16px] font-bold leading-[24px]">
                {travelCallSoloLine(round, answer, described)}
              </p>
              {described && (round.messages?.length ?? 0) > 0 && (
                <p className="m-0 text-[15px] font-medium leading-[22px] text-brand-slate [overflow-wrap:anywhere]">
                  <BidiText>{`«${round.messages!.join("، ")}»`}</BidiText>
                </p>
              )}
            </li>
          ))}
        </ul>
        {foot}
      </main>
    </PhoneFrameBody>
  );
}
