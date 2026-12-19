"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { PHONE_GOLD_BUTTON } from "@/features/live-game-session/components/bomb-phone-screen";
import { cn } from "@/lib/utils";
import type { TrialChallenge } from "../pack";
import type { ChallengeResult } from "../rules";

/** What every challenge is given, and all it gives back. */
export interface ChallengeProps<C extends TrialChallenge> {
  challenge: C;
  opponentName: string;
  onFinish: (result: ChallengeResult) => void;
}

/** A callback that answers the first call only, however fast the taps are. */
export function useOnce<T>(callback: (value: T) => void): (value: T) => void {
  const called = useRef(false);
  return useCallback(
    (value: T) => {
      if (called.current) return;
      called.current = true;
      callback(value);
    },
    [callback],
  );
}

function Dot({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "box-border size-3.5 flex-none rounded-full border-2 border-brand-navy",
        className,
      )}
    />
  );
}

/**
 * The line at the top of every challenge: the player, the opponent, the score
 * between them, and what this question is about (its game, «2 من 3»).
 */
export function TrialHeader({
  opponentName,
  score,
  tag,
}: {
  opponentName: string;
  score: { player: ReactNode; opponent: ReactNode };
  tag: string;
}) {
  return (
    <header className="grid flex-none grid-cols-[1fr_auto_1fr] items-center gap-2 px-[18px] pb-1 pt-3 font-play text-[18px] font-bold leading-7 text-brand-navy">
      <span className="flex min-w-0 items-center gap-2">
        <Dot className="bg-team-1-base" />
        أنت
      </span>
      <strong
        dir="rtl"
        data-testid="trial-score"
        className="rounded-full border-[2.5px] border-brand-navy bg-brand-lavender px-4 text-[19px] leading-8"
      >
        <bdi dir="ltr">{score.player}</bdi> :{" "}
        <bdi dir="ltr">{score.opponent}</bdi>
      </strong>
      <span className="flex min-w-0 items-center justify-end gap-2">
        <bdi className="truncate">{opponentName}</bdi>
        <Dot className="bg-team-2-base" />
      </span>
      <span
        data-testid="trial-tag"
        className="col-span-3 mt-0.5 text-center text-[16px] font-medium leading-6 text-brand-slate"
      >
        <bdi>{tag}</bdi>
      </span>
    </header>
  );
}

/** The gold button at the foot of a screen. */
export function TrialButton({
  children,
  onClick,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(PHONE_GOLD_BUTTON, className)}
    >
      {children}
    </button>
  );
}
