"use client";

import {
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionHeaderProvider,
  QuestionLine,
  QuestionMedia,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionStamp,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
  useOwnSlot,
  useQuestionHeader,
} from "../match/components/stage/question-frame";
import { BUTTON_LINES, useButtonLines } from "./button-lines";
import { PHONE_GOLD } from "./phone-look";
import { TravelCallBubble } from "./travel-call-parts";
import styles from "./travel-call.module.css";

const FOOT = "min-h-[clamp(52px,7.4dvh,62px)] px-3 text-center leading-8";

/**
 * «رسمسح»'s gold button, and the line in its place: both stay as they are until
 * its phone moves to the question frame too.
 */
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

export interface TravelCallTimer {
  seconds: number;
  fraction: number;
}

/**
 * The shared question frame. Beside a TV its names row says no more than this
 * phone always did there: its own team and the score, not the rival's name.
 */
export function TravelCallFrame(props: ComponentProps<typeof QuestionFrame>) {
  const header = useQuestionHeader();
  const alone = useButtonLines() === BUTTON_LINES.one;
  let shown = header;
  if (header && !alone) {
    const { other: _rival, ...rest } = header;
    shown = rest;
  }
  return (
    <QuestionHeaderProvider value={shown}>
      <QuestionFrame {...props} />
    </QuestionHeaderProvider>
  );
}

/** Messages in order, the newest in view. */
export function TravelCallMessages({
  label,
  messages,
  empty,
  keep = false,
  watch,
}: {
  label: string;
  messages: readonly string[];
  /** What stands in their place before the first one. */
  empty?: string;
  /** Holds one height however many there are. */
  keep?: boolean;
  /** Something beside the list that takes room from it. */
  watch?: unknown;
}) {
  const list: RefObject<HTMLUListElement> = useRef<HTMLUListElement>(null);
  const count = messages.length;
  useEffect(() => {
    const element = list.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [count, watch]);
  return (
    <ul
      ref={list}
      aria-label={label}
      data-keep={keep}
      className={styles.messages}
    >
      {count === 0 && empty && (
        <li className="my-auto self-center text-[17px] font-medium text-[color:var(--look-on-soft)]">
          {empty}
        </li>
      )}
      {messages.map((message, index) => (
        <TravelCallBubble
          key={index}
          className={cn(
            "px-3 py-[3px] text-[16px] leading-[24px]",
            keep && index === 0 && "mt-auto",
            keep && index === count - 1 && "mb-auto",
          )}
        >
          {message}
        </TravelCallBubble>
      ))}
    </ul>
  );
}

/** Where the button would stand, when somebody else holds it. */
export function TravelCallHeld({
  children,
  person,
}: {
  children: ReactNode;
  person?: { avatarKey?: string; slot: TeamSlot };
}) {
  return (
    <QuestionTray>
      <p role="status" className={styles.still}>
        {person && (
          <PlayerAvatar
            avatarKey={person.avatarKey}
            slot={person.slot}
            size={36}
          />
        )}
        <bdi>{children}</bdi>
      </p>
    </QuestionTray>
  );
}

/** A phone with nothing to do yet: this side's character and one line. */
export function TravelCallPhoneWaiting({
  title,
  line,
}: {
  title: string;
  line?: string;
}) {
  const own = useOwnSlot();
  return (
    <TravelCallFrame testId="travel-call-phone-waiting">
      <QuestionStage>
        <QuestionCharacter slot={own} size="lg" pose="stand" />
        <QuestionTitle main>{title}</QuestionTitle>
        {line && <QuestionLine>{line}</QuestionLine>}
      </QuestionStage>
    </TravelCallFrame>
  );
}

/**
 * A round on a phone: the map on the stage, as big as the phone allows, with
 * the question under it; in the sheet the messages so far, and the button. Once
 * this side has locked, the sheet says who is still choosing.
 */
export function TravelCallPhonePlay({
  timer,
  title,
  line,
  sender,
  messages,
  empty,
  map,
  hint,
  tray,
  locked,
}: {
  timer?: TravelCallTimer;
  title: string;
  line: string;
  sender: string;
  messages: readonly string[];
  empty?: string;
  map: ReactNode;
  /** How to begin, over the map until there is a pin. */
  hint?: string;
  tray?: ReactNode;
  /** `rival`: whose turn it still is. Nobody's, once both are in. */
  locked?: { rival?: TeamSlot; title: string };
}) {
  const own = useOwnSlot();
  return (
    <TravelCallFrame testId="travel-call-phone-play">
      <QuestionStage
        {...(styles.mapped ? { className: styles.mapped } : {})}
        picture={
          <QuestionMedia>
            <div className={styles.board}>
              {map}
              {hint && (
                <p aria-hidden className={styles.boardHint}>
                  {hint}
                </p>
              )}
            </div>
          </QuestionMedia>
        }
      >
        <QuestionPrompt>{title}</QuestionPrompt>
      </QuestionStage>
      <QuestionSheet
        {...(locked?.rival
          ? { tone: "theirs" as const, slot: locked.rival }
          : {})}
        {...(timer ? { timer: <SeamRing {...timer} /> } : {})}
        {...(tray ? { tray } : {})}
      >
        {locked ? (
          <QuestionWaiting slot={locked.rival ?? own} title={locked.title}>
            <QuestionLine>{line}</QuestionLine>
          </QuestionWaiting>
        ) : (
          <>
            <QuestionLine>{line}</QuestionLine>
            <TravelCallMessages
              keep
              label={`رسائل ${sender}`}
              messages={messages}
              {...(empty ? { empty } : {})}
            />
          </>
        )}
      </QuestionSheet>
    </TravelCallFrame>
  );
}

/** The way on: the button, for whoever moves the match. */
export function TravelCallNext({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <QuestionTray>
      <QuestionButton
        data-testid="travel-call-phone-next"
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </QuestionButton>
    </QuestionTray>
  );
}

/** The place is out: the zoomed map with both pins, and what the place was. */
export function TravelCallRevealFrame({
  photo,
  placeName,
  under,
  map,
  tray,
  children,
}: {
  photo?: { src: string; alt: string };
  placeName: string;
  /** A landmark's country, or what the photo of a country shows. */
  under?: string;
  map: ReactNode;
  tray?: ReactNode;
  children: ReactNode;
}) {
  return (
    <TravelCallFrame testId="travel-call-phone-reveal">
      <QuestionStage
        {...(styles.untimed ? { className: styles.untimed } : {})}
        picture={
          <QuestionMedia>
            <div className={styles.board}>{map}</div>
          </QuestionMedia>
        }
      >
        <div className={styles.place}>
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- live media, any host
            <img src={photo.src} alt={photo.alt} />
          )}
          <div className="min-w-0">
            <QuestionTitle main>
              <BidiText>{placeName}</BidiText>
            </QuestionTitle>
            {under && (
              <QuestionLine>
                <BidiText>{under}</BidiText>
              </QuestionLine>
            )}
          </div>
        </div>
      </QuestionStage>
      <QuestionSheet {...(tray ? { tray } : {})}>{children}</QuestionSheet>
    </TravelCallFrame>
  );
}

/** What this team took from the place, beside a TV that shows both. */
export function TravelCallPhoneReveal({
  points,
  scored,
  line,
  ...reveal
}: Omit<ComponentProps<typeof TravelCallRevealFrame>, "children"> & {
  points?: string;
  scored: boolean;
  line: string;
}) {
  return (
    <TravelCallRevealFrame {...reveal}>
      {points && (
        <QuestionStamp
          testId="travel-call-phone-points"
          tone={scored ? "right" : "wrong"}
          className="self-center"
        >
          {points}
        </QuestionStamp>
      )}
      <QuestionLine>{line}</QuestionLine>
    </TravelCallRevealFrame>
  );
}
