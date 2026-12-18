"use client";

import type { ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { CrossIcon, HandIcon } from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import styles from "../match/components/stage/stage.module.css";

/**
 * The race on a phone: what a grab is worth now (it falls with every clue)
 * and one big «القطها!» button.
 */
export function LaqathaPhoneGrab({
  reward,
  onGrab,
  disabled,
  sending,
}: {
  reward: number;
  onGrab: () => void;
  disabled: boolean;
  sending: boolean;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="laqatha-claim-cta"
        className="box-border flex flex-1 flex-col items-center px-[18px] pb-[min(4.4dvh,34px)] pt-[min(1.5dvh,12px)] text-center"
      >
        <div className="my-auto flex items-center gap-4">
          <strong
            data-testid="laqatha-phone-reward"
            className="akwaan-numeral box-border flex h-[min(12.8dvh,100px)] min-w-[100px] items-center justify-center rounded-[28px] border-[3.5px] border-[hsl(var(--brand-navy))] bg-white font-play text-[66px] font-bold shadow-[5px_6px_0_hsl(var(--brand-navy))]"
          >
            {reward}
          </strong>
          <span className="text-right font-play text-[22px] font-bold leading-[34px]">
            نقاط الحين
            <br />
            <span className="text-[18px] font-medium text-brand-slate">
              تنقص مع كل دليل
            </span>
          </span>
        </div>
        <button
          type="button"
          data-testid="laqatha-claim"
          disabled={disabled}
          onClick={onGrab}
          className={cn(
            "box-border flex size-[clamp(48px,39.7dvh,310px)] flex-none flex-col items-center justify-center gap-1 rounded-full border-[5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[46px] font-bold leading-[60px] text-[hsl(var(--brand-navy))] shadow-[0_13px_0_hsl(var(--brand-navy))] transition-transform active:translate-y-[6px] active:shadow-[0_7px_0_hsl(var(--brand-navy))] disabled:opacity-70",
            !disabled && styles.buz,
          )}
        >
          <span className="block size-[clamp(30px,12dvh,96px)] [&>svg]:size-full">
            <HandIcon size={96} />
          </span>
          {sending ? "لحظة…" : "القطها!"}
        </button>
        <p className="m-0 mt-auto pt-[min(3.3dvh,26px)] font-play text-[19px] leading-[30px] text-brand-slate">
          عرفتوا الفيلم؟ القطوها قبلهم
        </p>
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The grabber's own phone: their clock, what a right answer is worth, and
 * the one field for the movie's name. Nobody else on the team gets it.
 */
export function LaqathaPhoneType({
  timer,
  reward,
  answer,
  onAnswer,
  onSubmit,
  disabled,
  sending,
}: {
  timer?: { seconds: number; fraction: number };
  reward: number;
  answer: string;
  onAnswer: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  sending: boolean;
}) {
  return (
    <PhoneFrameBody>
      <div
        data-testid="laqatha-answer"
        className="flex items-center gap-3.5 px-[18px] pt-1"
      >
        {timer && (
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="phone-sm"
            urgentFrom={5}
          />
        )}
        <div className="min-w-0 flex-1 font-play">
          <strong className="block text-[24px] font-bold leading-[35px]">
            لقطتها!
          </strong>
          <span className="text-[18px] leading-[27px] text-brand-slate">
            لك <bdi dir="ltr">+{reward}</bdi> لو صح
          </span>
        </div>
      </div>
      <main className="box-border flex flex-1 flex-col px-[18px] py-[min(3.3dvh,26px)]">
        <h1 className="m-0 mb-[min(2.8dvh,22px)] text-center font-play text-[34px] font-bold leading-[50px]">
          وش اسم الفيلم؟
        </h1>
        <label>
          <span className="sr-only">اسم الفيلم</span>
          <input
            // eslint-disable-next-line jsx-a11y/no-autofocus -- the window is 25 seconds; every tap costs time
            autoFocus
            type="text"
            autoComplete="off"
            value={answer}
            onChange={(event) => onAnswer(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onSubmit();
            }}
            placeholder="اكتب اسم الفيلم"
            data-testid="laqatha-answer-input"
            className="box-border h-[clamp(48px,9.2dvh,72px)] w-full rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 font-play text-[23px] font-medium text-[hsl(var(--brand-navy))] outline-none focus-visible:border-[hsl(var(--brand-gold))]"
          />
        </label>
        <div className="mt-[min(2dvh,16px)]">
          <button
            type="button"
            data-testid="laqatha-answer-submit"
            disabled={disabled || !answer.trim()}
            onClick={onSubmit}
            className="box-border h-[clamp(48px,9.7dvh,76px)] w-full rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[26px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60"
          >
            {sending ? "نرسل…" : "أرسل الجواب"}
          </button>
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/**
 * A phone that waits: lavender, a figure (the grabbing team's character, a
 * teammate's own, or the red cross of a team that is out), a headline and a
 * line under it.
 */
export function LaqathaPhoneWait({
  figure,
  title,
  line,
  testId,
}: {
  figure: ReactNode;
  title: ReactNode;
  line?: ReactNode;
  testId: string;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid={testId}
        className="box-border flex flex-1 flex-col items-center justify-center gap-[min(1.8dvh,14px)] px-6 pb-[min(5.1dvh,40px)] pt-[min(1.5dvh,12px)] text-center"
      >
        {figure}
        <h1 className="m-0 mt-[min(1dvh,8px)] break-words font-play text-[32px] font-bold leading-[46px] [text-wrap:balance]">
          {title}
        </h1>
        {line && (
          <p className="m-0 font-play text-[20px] leading-8 text-brand-slate [text-wrap:balance]">
            {line}
          </p>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** The grabbing team's character, for the other team's wait. */
export function LaqathaMascotFigure({ slot }: { slot: TeamSlot }) {
  return (
    <span className="block h-[min(18dvh,140px)] w-[130px]">
      <TeamMascot slot={slot} className="size-full" />
    </span>
  );
}

/** The teammate who grabbed, for the rest of the team's wait. */
export function LaqathaPlayerFigure({
  avatarKey,
  slot,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <PlayerAvatar
      avatarKey={avatarKey}
      slot={slot}
      size={120}
      ring={5}
      className="!size-[min(15.4dvh,120px)]"
    />
  );
}

/** The red cross of a team that is out of this movie. */
export function LaqathaOutFigure() {
  return (
    <span className="box-border flex size-[min(15.4dvh,120px)] items-center justify-center rounded-full border-4 border-[hsl(var(--brand-navy))] bg-brand-coral">
      <CrossIcon size={56} />
    </span>
  );
}
