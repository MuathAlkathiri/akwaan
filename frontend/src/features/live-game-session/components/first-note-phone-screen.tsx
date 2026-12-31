"use client";

import {
  useRef,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { knownWorldColour } from "@/lib/world-colour";
import { cn } from "@/lib/utils";
import look from "@/components/look/look.module.css";
import sideways from "../match/components/phone-sideways.module.css";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { RingTimer } from "../match/components/stage/ring-timer";
import { useFarView } from "../far/far-view";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  FIRST_NOTE_COPY,
  FIRST_NOTE_MAX_PLAYBACK_SECONDS,
} from "../match/first-note.presentation";
import {
  ClipBars,
  FirstNoteCounter,
  FirstNotePrize,
} from "./first-note-tv-screen";
import {
  PHONE_FIELD,
  PHONE_GOLD,
  PHONE_QUIET,
  PHONE_SOFT,
  PHONE_TITLE,
} from "./phone-look";

const PAGE =
  "box-border flex min-h-0 flex-1 flex-col gap-[clamp(6px,1.4dvh,14px)] overflow-hidden px-[18px] pb-[clamp(10px,2.4dvh,22px)] pt-[clamp(2px,0.8dvh,8px)] text-center";
const SPREAD =
  "flex min-h-0 w-full flex-1 flex-col items-center justify-evenly gap-[clamp(4px,1.1dvh,10px)]";
/** The clue first, always in the same place, and the rest under it. */
const COLUMN = "flex min-h-0 flex-1 flex-col items-center self-stretch";
const FOOT = "flex flex-none flex-col gap-[clamp(6px,1.2dvh,11px)]";
const GOLD = cn(PHONE_GOLD, "h-[clamp(48px,8.6dvh,68px)] text-[25px]");

/** A small dark screen on the cream phone, lit like the room's. */
function PhonePanel({ children }: { children: ReactNode }) {
  const glow = knownWorldColour("الأغاني");
  return (
    <div
      className={cn(
        look.glow,
        "box-border w-full flex-none rounded-[20px] bg-[color:var(--look-ground)] [background-image:var(--look-light)] px-4 pb-[clamp(6px,1.2dvh,12px)] pt-[clamp(4px,0.9dvh,10px)]",
      )}
      style={{ "--look-glow": glow } as CSSProperties}
    >
      {children}
    </div>
  );
}

const STEP =
  "size-[clamp(44px,6.8dvh,54px)] flex-none rounded-full bg-[var(--look-lavender-soft)] text-[30px] font-extrabold leading-none text-[color:var(--look-ink)] [font-family:var(--look-number-font)] active:scale-95 disabled:opacity-50 motion-reduce:active:scale-100";

/**
 * The bars themselves are the slider: a finger on them picks the second under
 * it, and never one the auction no longer allows. The range input behind them
 * is what a keyboard and a screen reader use.
 */
function BidBars({
  seconds,
  slider,
  disabled,
}: {
  seconds: number;
  slider: { min: number; max: number; onChange: (value: number) => void };
  disabled: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = box.current?.getBoundingClientRect();
    if (disabled || !bounds?.width) return;
    // The first second is the first bar on the right.
    const share = (bounds.right - event.clientX) / bounds.width;
    const bar = Math.floor(share * FIRST_NOTE_MAX_PLAYBACK_SECONDS) + 1;
    const value = Math.min(slider.max, Math.max(slider.min, bar));
    if (value !== seconds) slider.onChange(value);
  };
  return (
    <div
      ref={box}
      data-testid="first-note-bid-bars"
      className={cn(
        "relative w-full touch-none rounded-xl has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[var(--look-gold)]",
        !disabled && "cursor-pointer",
      )}
      onPointerDown={(event) => {
        if (disabled) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        pick(event);
      }}
      onPointerMove={(event) => {
        if (event.buttons) pick(event);
      }}
    >
      <ClipBars filled={seconds} size="phone" locked={slider.max + 1} />
      <input
        type="range"
        aria-label="عدد الثواني"
        aria-valuetext={FIRST_NOTE_COPY.weKnowIn(seconds)}
        min={slider.min}
        max={slider.max}
        step={1}
        value={String(seconds)}
        disabled={disabled}
        onChange={(event) => slider.onChange(Number(event.target.value))}
        data-testid="first-note-bid-slider"
        className="sr-only"
      />
    </div>
  );
}

/**
 * The bid, on the phone that holds the team's decision: the song's clue, what
 * the other team said (or that this team opens), the seconds as a number and
 * as bars a finger drags, and what a right answer pays. Gold sends the bid;
 * white withdraws and lets the other team answer.
 *
 * A teammate sees the same screen with nothing to press and who decides.
 */
export function FirstNotePhoneBid({
  clue,
  strip,
  seconds,
  slider,
  onBid,
  bidDisabled,
  sending = false,
  pass,
  readOnly = false,
  readOnlyLine,
}: {
  clue?: ReactNode;
  /** «أنتم تبدون · من 8 إلى 15», or «الفريق الثاني قالوا · 7 ثواني». */
  strip: { start: ReactNode; end: string };
  seconds: number;
  slider: {
    min: number;
    max: number;
    onChange: (value: number) => void;
  };
  onBid: () => void;
  bidDisabled: boolean;
  /** The bid is on its way: «نرسلها…» until the server answers. */
  sending?: boolean;
  pass?: { onClick: () => void; disabled: boolean };
  readOnly?: boolean;
  readOnlyLine?: ReactNode;
}) {
  const nudge = (direction: 1 | -1) =>
    slider.onChange(
      Math.min(slider.max, Math.max(slider.min, seconds + direction)),
    );
  return (
    <PhoneFrameBody>
      <main
        data-testid="first-note-phone-bid"
        data-watch-only={readOnly ? "true" : "false"}
        className={cn(PAGE, sideways.page)}
      >
        <div className={COLUMN}>
          {clue}
          <div className={SPREAD}>
            <h1
              className={cn(
                PHONE_TITLE,
                "text-[clamp(22px,3.6dvh,29px)] leading-[1.4]",
              )}
            >
              {FIRST_NOTE_COPY.bidTitle}
            </h1>
            <PhonePanel>
              <FirstNoteCounter
                size="phone"
                seconds={seconds}
                valueTestId="first-note-bid-value"
                bars={
                  <BidBars
                    seconds={seconds}
                    slider={slider}
                    disabled={readOnly}
                  />
                }
                line={
                  <FirstNotePrize
                    size="phone"
                    text={FIRST_NOTE_COPY.ifRightYou(seconds)}
                  />
                }
              />
            </PhonePanel>
          </div>
        </div>
        <div className={cn(FOOT, sideways.press)}>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="زوّد"
              data-testid="first-note-bid-up"
              disabled={readOnly}
              onClick={() => nudge(1)}
              className={STEP}
            >
              +
            </button>
            <div
              data-testid="first-note-phone-strip"
              className="flex min-w-0 flex-1 flex-col items-center text-[17px] leading-[1.45]"
            >
              <span
                className={cn(
                  "flex max-w-full items-center gap-1.5 font-medium",
                  PHONE_SOFT,
                )}
              >
                {strip.start}
              </span>
              <strong className="whitespace-nowrap font-extrabold">
                {strip.end}
              </strong>
            </div>
            <button
              type="button"
              aria-label="نقّص"
              data-testid="first-note-bid-down"
              disabled={readOnly}
              onClick={() => nudge(-1)}
              className={STEP}
            >
              −
            </button>
          </div>
          {readOnly ? (
            <PhoneHolder>{readOnlyLine}</PhoneHolder>
          ) : (
            <>
              <button
                type="button"
                data-testid="first-note-submit-bid"
                disabled={bidDisabled}
                onClick={onBid}
                className={GOLD}
              >
                {sending ? "نرسلها…" : FIRST_NOTE_COPY.weKnowIn(seconds)}
              </button>
              {pass && (
                <button
                  type="button"
                  data-testid="first-note-pass"
                  disabled={pass.disabled}
                  onClick={pass.onClick}
                  className={cn(
                    PHONE_QUIET,
                    "h-[clamp(46px,7.4dvh,58px)] text-[21px]",
                  )}
                >
                  {FIRST_NOTE_COPY.pass}
                </button>
              )}
            </>
          )}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

function PhoneHolder({ children }: { children: ReactNode }) {
  return (
    <p
      data-testid="first-note-phone-holder"
      className={cn(
        "m-0 flex min-h-[clamp(48px,8.6dvh,68px)] flex-none items-center justify-center text-[19px] font-bold",
        PHONE_SOFT,
      )}
    >
      {children}
    </p>
  );
}

function PlayGlyph() {
  return (
    <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden>
      <path
        d="M3 3l14 9-14 9z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface PhoneClock {
  seconds: number;
  fraction: number;
}

/**
 * The answer, on the phone that holds it: the clue, the bought seconds and the
 * prize, «شغّلوا المقطع» that plays them on the room's screen (as often as the
 * team likes), then the name and «أرسلوا الجواب».
 */
export function FirstNotePhoneAnswer({
  clue,
  clock,
  seconds,
  prize,
  onPlay,
  playBusy,
  answer,
  onAnswer,
  onSend,
  sendDisabled,
  sending = false,
  readOnly = false,
  readOnlyLine,
}: {
  clue?: ReactNode;
  /** The minute, once the clip has been played. */
  clock?: PhoneClock;
  /** The seconds the clip runs for this team. */
  seconds: number;
  prize: string;
  onPlay: () => void;
  playBusy: boolean;
  answer: string;
  onAnswer: (value: string) => void;
  onSend: () => void;
  sendDisabled: boolean;
  /** The answer is on its way. */
  sending?: boolean;
  readOnly?: boolean;
  readOnlyLine?: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      <form
        data-testid="first-note-phone-answer"
        data-watch-only={readOnly ? "true" : "false"}
        className={cn(PAGE, sideways.page)}
        onSubmit={(event) => {
          event.preventDefault();
          if (!sendDisabled) onSend();
        }}
      >
        <div className={COLUMN}>
          {clue}
          <div className={SPREAD}>
            <div className="flex items-center justify-center gap-4">
              <h1
                className={cn(
                  PHONE_TITLE,
                  "text-[clamp(25px,4.2dvh,34px)] leading-[1.4]",
                )}
              >
                {FIRST_NOTE_COPY.songTitle}
              </h1>
              {clock && <RingTimer size="phone-sm" {...clock} />}
            </div>
            <PhonePanel>
              <FirstNoteCounter
                size="phone"
                seconds={seconds}
                line={<FirstNotePrize size="phone" text={prize} />}
              />
            </PhonePanel>
          </div>
        </div>
        <div className={cn(FOOT, sideways.press)}>
          <button
            type="button"
            data-testid="first-note-play-clip"
            disabled={readOnly || playBusy}
            onClick={onPlay}
            className={GOLD}
          >
            <PlayGlyph />
            {FIRST_NOTE_COPY.play}
          </button>
          <span className={cn("text-[16px] font-medium leading-6", PHONE_SOFT)}>
            {FIRST_NOTE_COPY.playLine(seconds)}
          </span>
          {readOnly ? (
            <PhoneHolder>{readOnlyLine}</PhoneHolder>
          ) : (
            <>
              <label className="flex-none">
                <span className="sr-only">اسم الأغنية</span>
                <input
                  type="text"
                  dir="auto"
                  value={answer}
                  onChange={(event) => onAnswer(event.target.value)}
                  placeholder={FIRST_NOTE_COPY.answerPlaceholder}
                  data-testid="first-note-answer-input"
                  autoComplete="off"
                  className={cn(
                    PHONE_FIELD,
                    "h-[clamp(48px,8dvh,64px)] text-[21px]",
                  )}
                />
              </label>
              <button
                type="submit"
                data-testid="first-note-submit-answer"
                disabled={sendDisabled}
                className={GOLD}
              >
                {sending ? "نرسلها…" : FIRST_NOTE_COPY.send}
              </button>
            </>
          )}
        </div>
      </form>
    </PhoneFrameBody>
  );
}

/**
 * The other team's phone while one team bids, listens or answers: the clue,
 * that team's character, what it is doing, what this team gets if it slips,
 * and the seconds on the table.
 */
export function FirstNotePhoneWait({
  clue,
  clock,
  slot,
  title,
  line,
  seconds,
  testId = "first-note-phone-wait",
}: {
  clue?: ReactNode;
  /** That team's minute, once its clip has been played. */
  clock?: PhoneClock;
  /** The team being waited on. */
  slot: TeamSlot;
  title: ReactNode;
  line?: ReactNode;
  /** The seconds the room's screen shows; absent before the opening bid. */
  seconds?: number;
  testId?: string;
}) {
  // The TV's copy over this page has the characters, and leaves no room here.
  const copyUp = useFarView()?.copyUp === true;
  return (
    <PhoneFrameBody tone="lavender">
      <main data-testid={testId} className={cn(PAGE, sideways.page)}>
        {clue}
        <div
          className={cn(
            SPREAD,
            "!justify-center",
            sideways.press,
            copyUp && clock && "!flex-row flex-wrap !gap-3",
          )}
        >
          <span className="flex items-center justify-center gap-4">
            {!copyUp && (
              <span className="block size-[clamp(72px,17dvh,132px)]">
                <TeamMascot slot={slot} className="size-full" />
              </span>
            )}
            {clock && <RingTimer size="phone-sm" {...clock} />}
          </span>
          <h1
            className={cn(
              PHONE_TITLE,
              "text-[clamp(25px,4.2dvh,34px)] leading-[1.4]",
              copyUp && clock && "min-w-0 flex-1 !text-[22px]",
            )}
          >
            {title}
          </h1>
          {line && !(copyUp && clock) && (
            <p
              className={cn(
                "m-0 text-[18px] font-medium leading-7 [text-wrap:balance]",
                PHONE_SOFT,
              )}
            >
              {line}
            </p>
          )}
        </div>
        {seconds !== undefined && (
          <PhonePanel>
            <FirstNoteCounter
              size="phone"
              seconds={seconds}
              line={
                <FirstNotePrize
                  size="phone"
                  text={FIRST_NOTE_COPY.ifRight(seconds)}
                />
              }
            />
          </PhonePanel>
        )}
      </main>
    </PhoneFrameBody>
  );
}
