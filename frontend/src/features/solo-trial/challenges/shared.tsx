"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { PHONE_GOLD_BUTTON } from "@/features/live-game-session/components/bomb-phone-screen";
import { Stamp } from "@/features/live-game-session/components/marhala-phone-screen";
import { signedPoint } from "@/features/live-game-session/match/components/stage/teams-stage";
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

/** Longer than a double tap, shorter than reading anything. */
const SETTLE_MS = 350;

const ScreenChange = createContext<() => void>(() => undefined);

/**
 * Drops a tap that lands within a moment of the screen changing under it. Every
 * screen here keeps its buttons in the same place, so the second of a double
 * tap would otherwise answer a question nobody has read yet.
 */
export function TapGuard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const changedAt = useRef(0);
  const changed = useCallback(() => {
    changedAt.current = Date.now();
  }, []);
  return (
    <ScreenChange.Provider value={changed}>
      <div
        className={className}
        onClickCapture={(event) => {
          if (Date.now() - changedAt.current >= SETTLE_MS) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {children}
      </div>
    </ScreenChange.Provider>
  );
}

/** Tells the guard that the player now sees another screen. */
export function useScreen(name: string) {
  const changed = useContext(ScreenChange);
  useLayoutEffect(() => changed(), [name, changed]);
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
  /** Absent where the screen below says it itself. */
  tag?: string;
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
      {tag && (
        <span
          data-testid="trial-tag"
          className="col-span-3 mt-0.5 text-center text-[16px] font-medium leading-6 text-brand-slate"
        >
          <bdi>{tag}</bdi>
        </span>
      )}
    </header>
  );
}

/** The gold button at the foot of a screen. */
export function TrialButton({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={PHONE_GOLD_BUTTON}
    >
      {children}
    </button>
  );
}

/** «مقمق جاوب: 75», one line of a reveal. */
export function RevealLine({
  label,
  value,
  mark,
  testId,
}: {
  label: string;
  value: string;
  /** Right, wrong, or neither. */
  mark?: "right" | "wrong";
  testId?: string;
}) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "box-border flex w-full items-center justify-between gap-3 rounded-[20px] border-[2.5px] border-brand-navy px-4 py-[min(1.4dvh,11px)]",
        mark === "right"
          ? "bg-brand-mint"
          : mark === "wrong"
            ? "bg-brand-coral"
            : "bg-white",
      )}
    >
      <span className="flex-none text-[17px] font-medium leading-7">
        {label}
      </span>
      <strong className="min-w-0 break-words text-left font-question text-[20px] font-bold leading-8">
        <BidiText>{value}</BidiText>
      </strong>
    </div>
  );
}

/** What a question gave each side, side by side. */
export function RevealPoints({
  opponentName,
  player,
  opponent,
}: {
  opponentName: string;
  player: number;
  opponent: number;
}) {
  const cell = (name: string, value: number, testId: string) => (
    <div className="flex flex-1 flex-col items-center gap-0.5">
      <strong
        data-testid={testId}
        className={cn(
          "min-w-[84px] rounded-2xl border-[2.5px] border-brand-navy px-4 text-[32px] font-bold leading-[48px] shadow-[3px_4px_0_hsl(var(--brand-navy))]",
          value > 0
            ? "bg-brand-mint"
            : value < 0
              ? "bg-brand-coral"
              : "bg-white",
        )}
      >
        <bdi dir="ltr">{signedPoint(value)}</bdi>
      </strong>
      <span className="text-[18px] font-bold leading-7">
        <bdi>{name}</bdi>
      </span>
    </div>
  );
  return (
    <div className="flex w-full max-w-[300px]">
      {cell("أنت", player, "trial-points-player")}
      {cell(opponentName, opponent, "trial-points-opponent")}
    </div>
  );
}

/** The screen after a question: a stamp, what happened, and «التالي». */
export function TrialReveal({
  stamp,
  tone,
  children,
  onNext,
  nextLabel = "التالي",
}: {
  stamp: string;
  tone: "green" | "coral";
  children: ReactNode;
  onNext: () => void;
  nextLabel?: string;
}) {
  return (
    <main
      data-testid="trial-reveal"
      className="flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[clamp(14px,3dvh,26px)] text-center font-play text-brand-navy"
    >
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[2.4dvh]">
        <Stamp tone={tone} size={36}>
          {stamp}
        </Stamp>
        {children}
      </div>
      <TrialButton onClick={onNext}>{nextLabel}</TrialButton>
    </main>
  );
}
