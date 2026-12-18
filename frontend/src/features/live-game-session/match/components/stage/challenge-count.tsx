"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./stage.module.css";

/**
 * The count shared by every challenge that opens with one. Three numbers of
 * 650 ms, then «يلا!» for 700 ms — after a quiet lead of 1200 ms in which the
 * gold disc shows empty. The server opens the first question at `activation +
 * CHALLENGE_COUNT_LEAD_MS + CHALLENGE_COUNT_MS` (backend `challenge-count.ts`,
 * same names), so a screen that receives the state late still sees «3».
 */
export const CHALLENGE_COUNT_STEP_MS = 650;
export const CHALLENGE_COUNT_GO_MS = 700;
export const CHALLENGE_COUNT_MS =
  CHALLENGE_COUNT_STEP_MS * 3 + CHALLENGE_COUNT_GO_MS;
export const CHALLENGE_COUNT_LEAD_MS = 1200;

export type CountStep = 0 | 1 | 2 | 3;

const FACES = ["3", "2", "1", "يلا!"] as const;

/**
 * Which face of the count shows `elapsedMs` into it: 0–2 the numbers, 3 «يلا!»,
 * and `undefined` before it starts (the lead: the disc shows empty).
 */
export function countStepAt(elapsedMs: number): CountStep | undefined {
  if (elapsedMs < 0) return undefined;
  if (elapsedMs < CHALLENGE_COUNT_STEP_MS) return 0;
  if (elapsedMs < CHALLENGE_COUNT_STEP_MS * 2) return 1;
  if (elapsedMs < CHALLENGE_COUNT_STEP_MS * 3) return 2;
  return 3;
}

/**
 * «3، 2، 1، يلا!» in the gold disc.
 *
 * Derived, never counted: the caller says when the count started on this
 * device's clock (`startAt`, from the server's time), and the face is read from
 * how long ago that was. A screen that reloads halfway through therefore joins
 * the count where the room is, rather than starting it again. Before `startAt`
 * (the lead) the disc is empty: no «3» before its time, and no sound. It redraws on its
 * own short timer so each face lands on its beat, not on the session's
 * quarter-second tick.
 */
export function ChallengeCount({
  startAt,
  size,
  onStep,
}: {
  /** The count's first instant, in this device's `Date.now()` terms. */
  startAt: number;
  size: "tv" | "phone";
  /** Called once per face as it appears (for the room's sounds). */
  onStep?: (step: CountStep) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 40);
    return () => window.clearInterval(timer);
  }, []);
  // Never backwards: a new snapshot can shift `startAt` by a few milliseconds
  // either way, and a face must not step back from «2» to «3». A remount (a
  // refresh) starts from the server's time again.
  const reached = useRef<CountStep | undefined>(undefined);
  const derived = countStepAt(now - startAt);
  if (
    derived !== undefined &&
    (reached.current === undefined || derived > reached.current)
  ) {
    reached.current = derived;
  }
  const step = reached.current;
  // Each face sounds once, as it appears; the empty lead sounds nothing.
  const announced = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (step === undefined || announced.current === step) return;
    announced.current = step;
    onStep?.(step);
  }, [step, onStep]);

  const tv = size === "tv";
  return (
    <div
      role="timer"
      aria-label={step === undefined ? "جهزوا نفسكم" : FACES[step]}
      data-testid="challenge-count"
      data-step={step ?? "before"}
      className={cn(
        "relative box-border rounded-full border-4 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play font-bold leading-none text-[hsl(var(--brand-navy))]",
        "shadow-[8px_10px_0_hsl(var(--brand-purple)),16px_20px_0_hsl(var(--lobby-shadow-2))]",
        tv ? "size-[300px] text-[210px]" : "size-[240px] text-[165px]",
      )}
    >
      {step !== undefined && (
        <span
          key={step}
          className={cn(
            "absolute inset-0 flex items-center justify-center",
            step === 3 ? styles.countGo : styles.countNumber,
            step === 3 && (tv ? "text-[118px]" : "text-[92px]"),
          )}
        >
          {FACES[step]}
        </span>
      )}
    </div>
  );
}
