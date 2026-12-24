"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TravelCallBubble } from "./travel-call-parts";

const BUTTON =
  "box-border flex min-h-[clamp(52px,7.4dvh,62px)] w-full flex-none items-center justify-center rounded-[18px] border-[3px] px-3 text-center font-play text-[clamp(20px,5.8vw,23px)] font-bold leading-8";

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
      className={cn(
        BUTTON,
        "border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] disabled:border-brand-dash disabled:bg-white disabled:text-brand-slate disabled:shadow-none",
      )}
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
        BUTTON,
        "m-0 gap-2.5 border-dashed border-brand-slate !text-[19px] text-brand-slate",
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
        className="flex min-h-0 flex-1 flex-col gap-[clamp(5px,1.4dvh,12px)] px-[18px] pb-[clamp(8px,1.8dvh,16px)] [@media(max-height:719px)]:gap-[5px]"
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
            <h1 className="m-0 text-[clamp(21px,6.4vw,25px)] font-bold leading-[1.35]">
              {title}
            </h1>
            <p className="m-0 text-[clamp(15px,4.3vw,17px)] font-medium leading-[1.4] text-brand-slate">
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
            <li className="my-auto self-center text-[17px] font-medium text-brand-slate">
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
          className="relative -mx-[3px] box-border flex-none rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))]"
          style={{ height: "min(calc((100vw - 36px) * 1.107 + 6px), 57dvh)" }}
        >
          {map}
          {hint && hintFirst && (
            <p
              aria-hidden
              className="pointer-events-none absolute inset-x-2 bottom-2 m-0 hidden rounded-xl bg-white/90 text-center text-[15px] font-medium leading-[26px] [@media(max-height:719px)]:block"
            >
              {hint}
            </p>
          )}
        </div>
        <div className="flex flex-none flex-col gap-1.5">
          {foot}
          {hint && (
            <p className="m-0 text-center text-[15px] font-medium leading-[22px] text-brand-slate [@media(max-height:719px)]:sr-only">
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
        className="flex min-h-0 flex-1 flex-col gap-3 px-[18px] pb-[18px]"
      >
        <div className="flex flex-none items-center gap-3.5">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- live media, any host
            <img
              src={photo.src}
              alt={photo.alt}
              className="box-border h-[clamp(76px,11dvh,92px)] w-[clamp(112px,35vw,136px)] flex-none rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] object-cover"
            />
          )}
          <div className="min-w-0">
            <h1 className="m-0 line-clamp-2 break-words text-[clamp(21px,6.6vw,27px)] font-bold leading-[1.35]">
              <BidiText>{placeName}</BidiText>
            </h1>
            {under && (
              <p className="m-0 text-[17px] font-medium leading-[25px] text-brand-slate">
                <BidiText>{under}</BidiText>
              </p>
            )}
          </div>
        </div>
        <div className="-mx-[3px] box-border max-h-[340px] min-h-[180px] flex-1 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))]">
          {map}
        </div>
        <div className="my-auto flex flex-none flex-col items-center gap-2.5 text-center">
          {points && (
            <strong
              data-testid="travel-call-phone-points"
              className={cn(
                "rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] px-7 text-[clamp(28px,9vw,38px)] font-bold leading-[1.5] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                scored ? "bg-brand-mint" : "bg-white",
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
