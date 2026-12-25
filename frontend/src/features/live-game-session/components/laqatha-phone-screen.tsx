"use client";

import type { ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { CrossIcon, HandIcon } from "../match/components/stage/drawn-phone";
import sideways from "../match/components/phone-sideways.module.css";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import styles from "../match/components/stage/stage.module.css";
import cinema from "./laqatha-stage.module.css";
import { LaqathaCoin } from "./laqatha-tv-screen";
import { PHONE_FIELD, PHONE_GOLD, PHONE_SOFT, PHONE_TITLE } from "./phone-look";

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
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[min(4.4dvh,34px)] pt-[min(1.5dvh,12px)] text-center",
          sideways.page,
        )}
      >
        <div className="my-auto flex items-center gap-4">
          <LaqathaCoin
            key={reward}
            value={reward}
            testId="laqatha-phone-reward"
            className={cn(
              "size-[clamp(72px,11.8dvh,92px)] text-[clamp(44px,7.2dvh,56px)]",
              cinema.flip,
            )}
          />
          <span className="text-start text-[25px] font-normal leading-[32px] [font-family:var(--look-title-font)]">
            نقاط الحين
            <br />
            <span
              className={cn("font-play text-[17px] font-medium", PHONE_SOFT)}
            >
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
            "box-border flex size-[clamp(48px,39.7dvh,310px)] flex-none flex-col items-center justify-center gap-1 rounded-full text-[clamp(36px,6dvh,46px)] font-normal leading-[1.3] text-[color:var(--look-ink)] transition-transform [font-family:var(--look-title-font)] justify-self-center active:scale-95 disabled:opacity-70 motion-reduce:active:scale-100",
            sideways.press,
            cinema.grab,
            !disabled && styles.buz,
          )}
        >
          <span className="block size-[clamp(56px,12dvh,96px)] [&>svg]:size-full">
            <HandIcon size={96} />
          </span>
          {sending ? "لحظة…" : "القطها!"}
        </button>
        <p
          className={cn(
            "m-0 mt-auto pt-[min(3.3dvh,26px)] text-[19px] font-medium leading-[30px]",
            PHONE_SOFT,
          )}
        >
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
    <PhoneFrameBody className={sideways.frame}>
      <div
        data-testid="laqatha-answer"
        className="flex flex-none items-center gap-3.5 px-[18px] pt-1"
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
          <strong className="block text-[26px] font-normal leading-[35px] [font-family:var(--look-title-font)]">
            لقطتها!
          </strong>
          <span
            className={cn("text-[18px] font-medium leading-[27px]", PHONE_SOFT)}
          >
            لك <bdi dir="ltr">+{reward}</bdi> لو صح
          </span>
        </div>
      </div>
      <main className="box-border flex min-h-0 flex-1 flex-col justify-center px-[18px] py-[min(3.3dvh,26px)]">
        <h1 className="m-0 mb-[min(2.8dvh,22px)] text-center text-[clamp(28px,4.4dvh,36px)] font-normal leading-[1.4] [font-family:var(--look-title-font)]">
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
            className={cn(
              PHONE_FIELD,
              "h-[clamp(48px,9.2dvh,72px)] text-[23px]",
            )}
          />
        </label>
        <div className="mt-[min(2dvh,16px)]">
          <button
            type="button"
            data-testid="laqatha-answer-submit"
            disabled={disabled || !answer.trim()}
            onClick={onSubmit}
            className={cn(
              PHONE_GOLD,
              "h-[clamp(48px,9.7dvh,72px)] text-[27px]",
            )}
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
        <h1
          className={cn(
            PHONE_TITLE,
            "mt-[min(1dvh,8px)] text-[clamp(26px,4.2dvh,34px)] leading-[1.4]",
          )}
        >
          {title}
        </h1>
        {line && (
          <p
            className={cn(
              "m-0 text-[20px] font-medium leading-8 [text-wrap:balance]",
              PHONE_SOFT,
            )}
          >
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
      className="!size-[min(15.4dvh,120px)] [&_svg]:!size-[82%]"
    />
  );
}

/** The red cross of a team that is out of this movie. */
export function LaqathaOutFigure() {
  return (
    <span className="box-border flex size-[min(15.4dvh,120px)] items-center justify-center rounded-full bg-[var(--look-wrong)] [&_svg]:size-[47%] [&_svg]:stroke-white">
      <CrossIcon size={56} />
    </span>
  );
}
