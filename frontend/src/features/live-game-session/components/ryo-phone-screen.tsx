"use client";

import type { ComponentProps, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { ChallengePhoneCount } from "../match/components/stage/challenge-count-screens";
import { NextArrow } from "../match/components/stage/drawn-phone";
import sideways from "../match/components/phone-sideways.module.css";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { signedPoint } from "../match/components/stage/teams-stage";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";

/** count-phone: the same count as the screen, under «اقرأ خصمك». */
export function RyoPhoneCount({
  startAt,
  onStep,
}: {
  startAt: number;
  onStep?: ComponentProps<typeof ChallengePhoneCount>["onStep"];
}) {
  return (
    <ChallengePhoneCount title="اقرأ خصمك" startAt={startAt} testId="ryo-phone-count" {...(onStep ? { onStep } : {})} />
  );
}

/** The way on after a reveal: a button, who holds it, or nothing. */
export type PhoneNav =
  | { kind: "button"; label: string; onClick: () => void; busy: boolean }
  | { kind: "line"; text: string; slot: TeamSlot; avatarKey?: string }
  | { kind: "none" };

function PhoneNavRow({ nav }: { nav: PhoneNav }) {
  return nav.kind === "button" ? (
    <button
      type="button"
      data-testid="ryo-phone-next"
      disabled={nav.busy}
      onClick={nav.onClick}
      className="box-border flex h-[clamp(58px,9.5dvh,72px)] w-full items-center justify-center gap-3.5 rounded-full bg-[var(--look-gold)] text-[28px] font-normal text-[color:var(--look-ink)] transition-transform [font-family:var(--look-title-font)] active:scale-[0.98] disabled:opacity-60"
    >
      {nav.label}
      <NextArrow size={26} />
    </button>
  ) : nav.kind === "line" ? (
    <span
      data-testid="ryo-phone-navigator"
      className="flex min-h-[clamp(58px,9.5dvh,72px)] items-center justify-center gap-2.5 text-[18px] font-medium text-[color:var(--look-on-soft)]"
    >
      {nav.avatarKey ? (
        <PlayerAvatar avatarKey={nav.avatarKey} slot={nav.slot} size={36} />
      ) : (
        <span
          aria-hidden
          className={cn(
            "size-3.5 flex-none rounded-full",
            nav.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
          )}
        />
      )}
      <bdi>{nav.text}</bdi>
    </span>
  ) : null;
}

/** after-right-phone / after-wrong-phone: how the question went for this team. */
export function RyoPhoneAfter({
  slot,
  delta,
  title,
  line,
  detail,
  verdict,
  nav,
}: {
  slot: TeamSlot;
  delta: number;
  title: string;
  line?: string;
  /** The answer and what each side sent, when there is no TV to show it. */
  detail?: ReactNode;
  /** «عجبني السؤال» / «فيه غلط؟», as the shell offers them. */
  verdict?: ReactNode;
  nav: PhoneNav;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="ryo-phone-after"
        data-delta={delta}
        className={cn(
          "box-border flex flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-3.5 text-center",
          sideways.after,
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
          {!detail && (
            <span className="block h-[clamp(60px,16dvh,130px)] w-[clamp(56px,15dvh,120px)]">
              <TeamMascot slot={slot} className="size-full" />
            </span>
          )}
          <strong
            data-testid="ryo-phone-after-points"
            className={cn(
              "-rotate-2 rounded-2xl px-[22px] text-[clamp(32px,6dvh,44px)] font-extrabold leading-[1.4] [font-family:var(--look-number-font)]",
              delta > 0
                ? "bg-[var(--look-right)] text-white"
                : delta < 0
                  ? "bg-[var(--look-wrong)] text-white"
                  : "bg-white text-[color:var(--look-ink)]",
            )}
          >
            <bdi dir="ltr">{signedPoint(delta)}</bdi>
          </strong>
          <h1 className="m-0 mt-[clamp(6px,2dvh,18px)] break-words text-[clamp(25px,4.4dvh,34px)] font-normal leading-[1.45] [font-family:var(--look-title-font)]">
            <BidiText>{title}</BidiText>
          </h1>
          {line && (
            <p className="m-0 break-words text-[18px] leading-7 text-[color:var(--look-on-soft)]">
              <BidiText>{line}</BidiText>
            </p>
          )}
          {detail}
        </div>
        {verdict && <div className="mb-[clamp(8px,2dvh,18px)]">{verdict}</div>}
        <PhoneNavRow nav={nav} />
      </main>
    </PhoneFrameBody>
  );
}

/** A plain wait, in the phone's own type, with the way on when there is one. */
export function RyoPhoneWaiting({
  children,
  testId,
  nav,
}: {
  children: ReactNode;
  testId: string;
  nav?: PhoneNav;
}) {
  return (
    <PhoneFrameBody>
      <p
        data-testid={testId}
        className="m-0 flex flex-1 items-center justify-center px-6 text-center font-play text-[20px] font-bold leading-8 text-[color:var(--look-on-soft)]"
      >
        {children}
      </p>
      {nav && nav.kind !== "none" && (
        <div className="px-[18px] pb-[clamp(14px,3dvh,26px)] text-center">
          <PhoneNavRow nav={nav} />
        </div>
      )}
    </PhoneFrameBody>
  );
}
