"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { PHONE_GOLD, PHONE_SOFT, PHONE_TITLE } from "./phone-look";
import { TravelCallBubble } from "./travel-call-parts";
import styles from "./travel-call.module.css";

const FOOT = "min-h-[clamp(52px,7.4dvh,62px)] px-3 text-center leading-8";

/** The gold button at the foot of the phone. */
export function TravelCallButton({
  children,
  onClick,
  disabled,
  testId,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  testId: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={cn(PHONE_GOLD, FOOT, "text-[clamp(22px,6.4vw,26px)]")}
    >
      {children}
    </button>
  );
}

/** Where the button would stand, when there is nothing to press. */
export function TravelCallStill({
  children,
  person,
}: {
  children: ReactNode;
  person?: { avatarKey?: string; slot: TeamSlot };
}) {
  return (
    <p
      role="status"
      className={cn(
        FOOT,
        "m-0 box-border flex w-full flex-none items-center justify-center gap-2.5 rounded-[20px] bg-[var(--look-lavender-soft)] font-play text-[19px] font-bold text-[color:var(--look-ink)]",
      )}
    >
      {person && (
        <PlayerAvatar
          avatarKey={person.avatarKey}
          slot={person.slot}
          size={34}
        />
      )}
      <bdi>{children}</bdi>
    </p>
  );
}

/**
 * A round on a phone: the clock and what to do, the messages so far, the map,
 * and the button. The map keeps its size on a short phone — it is what a finger
 * has to be exact on — and the messages scroll above it, the newest in view.
 * There the line under the button gives way too: the room's screen says the
 * same thing all through the round.
 */
export function TravelCallPhonePlay({
  timer,
  title,
  line,
  sender,
  messages,
  empty,
  map,
  foot,
  hint,
  hintFirst,
}: {
  timer?: { seconds: number; fraction: number };
  title: string;
  line: string;
  sender: string;
  messages: readonly string[];
  /** What stands in the messages' place before the first one. */
  empty?: string;
  map: ReactNode;
  foot: ReactNode;
  hint?: string;
  /** The hint tells how to begin, so a short phone lays it over the map. */
  hintFirst?: boolean;
}) {
  const list = useRef<HTMLUListElement>(null);
  const count = messages.length;
  useEffect(() => {
    const element = list.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [count]);
  return (
    <PhoneFrameBody>
      <main
        data-testid="travel-call-phone-play"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-[clamp(5px,1.4dvh,12px)] px-[18px] pb-[clamp(8px,1.8dvh,16px)] [@media(max-height:719px)]:gap-[5px]",
          styles.play,
        )}
      >
        <div className="flex flex-none items-center gap-3.5">
          {timer && (
            <span className="flex-none [@media(max-height:719px)]:[zoom:0.72]">
              <RingTimer
                seconds={timer.seconds}
                fraction={timer.fraction}
                size="phone-sm"
              />
            </span>
          )}
          <div className="min-w-0">
            <h1
              className={cn(
                PHONE_TITLE,
                "text-[clamp(23px,6.9vw,28px)] leading-[1.3]",
              )}
            >
              {title}
            </h1>
            <p
              className={cn(
                PHONE_SOFT,
                "m-0 text-[clamp(15px,4.3vw,17px)] font-medium leading-[1.4]",
              )}
            >
              {line}
            </p>
          </div>
        </div>
        <ul
          ref={list}
          aria-label={`رسائل ${sender}`}
          className="m-0 flex min-h-0 flex-1 list-none flex-col gap-[clamp(4px,0.8dvh,7px)] overflow-y-auto p-0"
        >
          {messages.length === 0 && empty && (
            <li className="my-auto self-center text-[17px] font-medium text-[color:var(--look-on-soft)]">
              {empty}
            </li>
          )}
          {messages.map((message, index) => (
            <TravelCallBubble
              key={index}
              className={cn(
                "px-3 py-[clamp(1px,0.5dvh,5px)] text-[clamp(15px,4.3vw,17px)] leading-[1.45]",
                index === 0 && "mt-auto",
                index === messages.length - 1 && "mb-auto",
              )}
            >
              {message}
            </TravelCallBubble>
          ))}
        </ul>
        <div
          className={cn(
            "relative box-border flex-none",
            styles.finger,
            styles.picture,
          )}
        >
          {map}
          {hint && hintFirst && (
            <p
              aria-hidden
              className="pointer-events-none absolute inset-x-2 bottom-2 m-0 hidden rounded-xl bg-[var(--look-cream)] text-center text-[15px] font-bold leading-[26px] [@media(max-height:719px)]:block"
            >
              {hint}
            </p>
          )}
        </div>
        <div className={cn("flex flex-none flex-col gap-1.5", styles.foot)}>
          {foot}
          {hint && (
            <p className="m-0 text-center text-[15px] font-medium leading-[22px] text-[color:var(--look-on-soft)] [@media(max-height:719px)]:sr-only">
              {hint}
            </p>
          )}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/** The place, the zoomed map with both pins, and what this team took from it. */
export function TravelCallPhoneReveal({
  photo,
  placeName,
  under,
  map,
  points,
  scored,
  line,
  foot,
}: {
  photo?: { src: string; alt: string };
  placeName: string;
  /** A landmark's country, or what the photo of a country shows. */
  under?: string;
  map: ReactNode;
  points?: string;
  scored: boolean;
  line: string;
  foot: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="travel-call-phone-reveal"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-3 px-[18px] pb-[18px]",
          styles.reveal,
        )}
      >
        <div className="flex flex-none items-center gap-3.5">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- live media, any host
            <img
              src={photo.src}
              alt={photo.alt}
              className="box-border h-[clamp(76px,11dvh,92px)] w-[clamp(112px,35vw,136px)] flex-none rounded-2xl object-cover"
            />
          )}
          <div className="min-w-0">
            <h1
              className={cn(
                PHONE_TITLE,
                "line-clamp-2 text-[clamp(23px,7.2vw,30px)] leading-[1.35]",
              )}
            >
              <BidiText>{placeName}</BidiText>
            </h1>
            {under && (
              <p
                className={cn(
                  PHONE_SOFT,
                  "m-0 text-[17px] font-medium leading-[25px]",
                )}
              >
                <BidiText>{under}</BidiText>
              </p>
            )}
          </div>
        </div>
        <div
          className={cn(
            "box-border max-h-[340px] min-h-[180px] flex-1",
            styles.picture,
          )}
        >
          {map}
        </div>
        <div className="my-auto flex flex-none flex-col items-center gap-2.5 text-center">
          {points && (
            <strong
              data-testid="travel-call-phone-points"
              className={cn(
                "rounded-full px-7 text-[clamp(26px,8.4vw,36px)] font-normal leading-[1.5] [font-family:var(--look-title-font)]",
                scored
                  ? "bg-[var(--look-right)] text-white"
                  : "bg-white text-[color:var(--look-ink)]",
              )}
            >
              {points}
            </strong>
          )}
          <span className="text-[clamp(18px,5.4vw,21px)] font-bold leading-[1.5]">
            {line}
          </span>
        </div>
        {foot}
      </main>
    </PhoneFrameBody>
  );
}
