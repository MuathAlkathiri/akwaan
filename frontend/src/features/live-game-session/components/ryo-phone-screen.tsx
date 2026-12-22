"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { ChallengePhoneCount } from "../match/components/stage/challenge-count-screens";
import { NextArrow } from "../match/components/stage/drawn-phone";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { signedPoint } from "../match/components/stage/teams-stage";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";

/** count-phone: the same count as the screen, under «اقرأ خصمك». */
export function RyoPhoneCount({ startAt }: { startAt: number }) {
  return (
    <ChallengePhoneCount title="اقرأ خصمك" startAt={startAt} testId="ryo-phone-count" />
  );
}

/** after-right-phone / after-wrong-phone: how the question went for this team. */
export function RyoPhoneAfter({
  slot,
  delta,
  title,
  line,
  verdict,
  nav,
}: {
  slot: TeamSlot;
  delta: number;
  title: string;
  line?: string;
  /** «عجبني السؤال» / «فيه غلط؟», as the shell offers them. */
  verdict?: ReactNode;
  nav:
    | { kind: "button"; label: string; onClick: () => void; busy: boolean }
    | { kind: "line"; text: string; slot: TeamSlot; avatarKey?: string }
    | { kind: "none" };
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="ryo-phone-after"
        data-delta={delta}
        className="box-border flex flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-3.5 text-center"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
          <span className="block h-[clamp(60px,16dvh,130px)] w-[clamp(56px,15dvh,120px)]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
          <strong
            data-testid="ryo-phone-after-points"
            className={cn(
              "-rotate-2 rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] px-[22px] text-[clamp(32px,6dvh,44px)] font-bold leading-[1.4] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
              delta > 0 ? "bg-brand-mint" : delta < 0 ? "bg-brand-coral" : "bg-white",
            )}
          >
            <bdi dir="ltr">{signedPoint(delta)}</bdi>
          </strong>
          <h1 className="m-0 mt-[clamp(6px,2dvh,18px)] break-words font-play text-[clamp(22px,3.8dvh,28px)] font-bold leading-[1.5]">
            <BidiText>{title}</BidiText>
          </h1>
          {line && (
            <p className="m-0 break-words text-[18px] leading-7 text-brand-slate">
              <BidiText>{line}</BidiText>
            </p>
          )}
        </div>
        {verdict && <div className="mb-[clamp(8px,2dvh,18px)]">{verdict}</div>}
        {nav.kind === "button" ? (
          <button
            type="button"
            data-testid="ryo-phone-next"
            disabled={nav.busy}
            onClick={nav.onClick}
            className="box-border flex h-[clamp(58px,9.5dvh,72px)] w-full items-center justify-center gap-3.5 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[25px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60"
          >
            {nav.label}
            <NextArrow size={26} />
          </button>
        ) : nav.kind === "line" ? (
          <span
            data-testid="ryo-phone-navigator"
            className="flex min-h-[clamp(58px,9.5dvh,72px)] items-center justify-center gap-2.5 text-[18px] font-medium text-brand-slate"
          >
            {nav.avatarKey ? (
              <PlayerAvatar avatarKey={nav.avatarKey} slot={nav.slot} size={36} />
            ) : (
              <span
                aria-hidden
                className={cn(
                  "box-border size-3.5 flex-none rounded-full border-2 border-[hsl(var(--brand-navy))]",
                  nav.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
                )}
              />
            )}
            <bdi>{nav.text}</bdi>
          </span>
        ) : null}
      </main>
    </PhoneFrameBody>
  );
}

/** A plain wait, in the phone's own type. */
export function RyoPhoneWaiting({
  children,
  testId,
}: {
  children: ReactNode;
  testId: string;
}) {
  return (
    <PhoneFrameBody>
      <p
        data-testid={testId}
        className="m-0 flex flex-1 items-center justify-center px-6 text-center font-play text-[20px] font-bold leading-8 text-brand-slate"
      >
        {children}
      </p>
    </PhoneFrameBody>
  );
}
