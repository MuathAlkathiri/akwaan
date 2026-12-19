"use client";

import type { CSSProperties, ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  FIRST_NOTE_COPY,
  firstNoteSecondsLabel,
} from "../match/first-note.presentation";
import { PHONE_GOLD_BUTTON } from "./bomb-phone-screen";
import { PointerSlider } from "./closest-phone-screen";
import { ClipBars } from "./first-note-tv-screen";

const GOLD = cn(
  PHONE_GOLD_BUTTON,
  "h-[clamp(48px,calc(14dvh-40px),76px)] text-[26px]",
);
const WHITE =
  "box-border flex h-[clamp(48px,calc(10dvh-20px),62px)] w-full flex-none items-center justify-center rounded-[22px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white font-play text-[21px] font-bold text-[hsl(var(--brand-navy))] active:translate-y-px disabled:opacity-60";

/**
 * The bid, on the phone that holds the team's decision: what the other team
 * said (or that this team opens), the question, the seconds as a number and
 * as bars, what a right answer pays, and «مين أقرب»'s pointer to change it.
 * Gold sends the bid; white withdraws and lets the other team answer.
 *
 * A teammate sees the same screen with nothing to press and who decides.
 */
export function FirstNotePhoneBid({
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
  const span = slider.max - slider.min;
  const progress = span > 0 ? ((seconds - slider.min) / span) * 100 : 100;
  return (
    <PhoneFrameBody>
      <main
        data-testid="first-note-phone-bid"
        data-watch-only={readOnly ? "true" : "false"}
        className="box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[clamp(10px,3dvh,24px)] pt-[clamp(4px,1dvh,8px)] text-center"
      >
        <div
          data-testid="first-note-phone-strip"
          className="box-border flex flex-none items-center justify-between gap-3 rounded-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] py-[clamp(4px,1dvh,8px)] text-[19px] leading-[30px]"
        >
          <span className="flex min-w-0 items-center gap-[9px] font-medium">
            {strip.start}
          </span>
          <strong className="flex-none whitespace-nowrap">{strip.end}</strong>
        </div>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(4px,1.5dvh,12px)]">
          <h1 className="m-0 text-[24px] font-bold leading-[clamp(28px,5dvh,36px)]">
            {FIRST_NOTE_COPY.bidTitle}
          </h1>
          <strong
            data-testid="first-note-bid-value"
            className="text-[clamp(40px,calc(14dvh-46px),72px)] font-bold leading-[1.5]"
          >
            {firstNoteSecondsLabel(seconds)}
          </strong>
          <ClipBars filled={seconds} size="phone" />
          <span className="rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-mint px-5 text-[20px] font-bold leading-[clamp(32px,5.5dvh,38px)]">
            {FIRST_NOTE_COPY.ifRightYou(seconds)}
          </span>
        </div>
        <div className="mb-[clamp(6px,calc(4dvh-14px),18px)] flex-none">
          <PointerSlider
            gap={22}
            readOnly={readOnly}
            ariaLabel="عدد الثواني"
            testIds={{
              down: "first-note-bid-down",
              range: "first-note-bid-slider",
              up: "first-note-bid-up",
            }}
            slider={{
              min: slider.min,
              max: slider.max,
              step: 1,
              value: String(seconds),
              valueText: FIRST_NOTE_COPY.weKnowIn(seconds),
              onChange: (value) => slider.onChange(Number(value)),
              onNudge: (direction) =>
                slider.onChange(
                  Math.min(slider.max, Math.max(slider.min, seconds + direction)),
                ),
            }}
            style={
              {
                "--pointer-knob": "white",
                "--pointer-track": `linear-gradient(to right, hsl(var(--brand-gold)) ${progress}%, white 0)`,
              } as CSSProperties
            }
            ends={{ left: String(slider.min), right: String(slider.max) }}
            endsClassName="mt-[clamp(2px,calc(5dvh-22px),20px)] text-[18px] leading-[24px]"
          />
        </div>
        {readOnly ? (
          <p
            data-testid="first-note-phone-holder"
            className="m-0 flex min-h-[clamp(48px,calc(14dvh-40px),76px)] flex-none items-center justify-center text-[19px] font-medium text-brand-slate"
          >
            {readOnlyLine}
          </p>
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
                className={cn(WHITE, "mt-[clamp(6px,calc(4dvh-20px),14px)]")}
              >
                {FIRST_NOTE_COPY.pass}
              </button>
            )}
          </>
        )}
      </main>
    </PhoneFrameBody>
  );
}

function PlayGlyph() {
  return (
    <svg
      width="34"
      height="36"
      viewBox="0 0 34 36"
      aria-hidden
      fill="none"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="4"
      strokeLinejoin="round"
    >
      <path d="M6 4l24 14L6 32z" />
    </svg>
  );
}

/**
 * The answer, on the phone that holds it: the question and the prize, the big
 * «شغّلوا المقطع» that plays the bought seconds on the room's screen (as often
 * as the team likes), then the name and «أرسلوا الجواب».
 */
export function FirstNotePhoneAnswer({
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
        className="box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[clamp(10px,3.3dvh,26px)] pt-[clamp(4px,1.3dvh,10px)] text-center"
        onSubmit={(event) => {
          event.preventDefault();
          if (!sendDisabled) onSend();
        }}
      >
        <h1 className="m-0 mt-1.5 font-question text-[30px] font-bold leading-[44px]">
          {FIRST_NOTE_COPY.songTitle}
        </h1>
        <span className="text-[19px] leading-[30px] text-brand-slate">
          {prize}
        </span>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(8px,2.8dvh,22px)]">
          <button
            type="button"
            data-testid="first-note-play-clip"
            disabled={readOnly || playBusy}
            onClick={onPlay}
            className="box-border flex w-[270px] flex-col items-center gap-[clamp(2px,1dvh,8px)] rounded-[34px] border-4 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] pb-[clamp(10px,3dvh,24px)] pt-[clamp(10px,2.8dvh,22px)] text-[25px] font-bold leading-[38px] shadow-[0_9px_0_hsl(var(--brand-navy))] transition-transform active:translate-y-1 active:shadow-[0_4px_0_hsl(var(--brand-navy))] disabled:opacity-60"
          >
            <PlayGlyph />
            {FIRST_NOTE_COPY.play}
          </button>
          <span className="text-[18px] leading-7 text-brand-slate">
            {FIRST_NOTE_COPY.playLine(seconds)}
          </span>
        </div>
        {readOnly ? (
          <p
            data-testid="first-note-phone-holder"
            className="m-0 flex min-h-[clamp(48px,9.7dvh,76px)] flex-none items-center justify-center text-[19px] font-medium text-brand-slate"
          >
            {readOnlyLine}
          </p>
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
                className="box-border h-[clamp(48px,9dvh,70px)] w-full rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 font-play text-[22px] font-medium text-[hsl(var(--brand-navy))] placeholder:text-brand-slate/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-gold)/0.45)]"
              />
            </label>
            <div className="h-[clamp(8px,2dvh,16px)] flex-none" />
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
      </form>
    </PhoneFrameBody>
  );
}

/**
 * The other team's phone while one team listens or answers: that team's
 * character, what it is doing, and what this team gets if it slips.
 */
export function FirstNotePhoneWait({
  slot,
  title,
  line,
  testId = "first-note-phone-wait",
}: {
  /** The team being waited on. */
  slot: TeamSlot;
  title: ReactNode;
  line?: ReactNode;
  testId?: string;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid={testId}
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(6px,1.8dvh,14px)] px-6 pb-[clamp(16px,5dvh,40px)] pt-[clamp(6px,1.5dvh,12px)] text-center"
      >
        <span className="block h-[clamp(72px,18dvh,140px)] w-[130px]">
          <TeamMascot slot={slot} className="size-full" />
        </span>
        <h1 className="m-0 mt-[clamp(2px,1dvh,8px)] break-words text-[32px] font-bold leading-[46px] [text-wrap:balance]">
          {title}
        </h1>
        {line && (
          <p className="m-0 text-[20px] leading-8 text-brand-slate [text-wrap:balance]">
            {line}
          </p>
        )}
      </main>
    </PhoneFrameBody>
  );
}
