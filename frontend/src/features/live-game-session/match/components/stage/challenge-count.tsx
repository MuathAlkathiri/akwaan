"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./stage.module.css";

/** Three numbers of 650 ms, then «يلا!» for 700 ms. */
export const CHALLENGE_COUNT_STEP_MS = 650;
export const CHALLENGE_COUNT_GO_MS = 700;
export const CHALLENGE_COUNT_MS =
  CHALLENGE_COUNT_STEP_MS * 3 + CHALLENGE_COUNT_GO_MS;

const FACES = ["3", "2", "1", "يلا!"] as const;

/** Which face of the count shows `elapsedMs` into it: 0–2 the numbers, 3 «يلا!». */
export function countStepAt(elapsedMs: number): 0 | 1 | 2 | 3 {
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
 * the count where the room is, rather than starting it again. It redraws on its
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
  onStep?: (step: 0 | 1 | 2 | 3) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 40);
    return () => window.clearInterval(timer);
  }, []);
  // Never backwards: a new snapshot can shift `startAt` by a few milliseconds
  // either way, and a face must not step back from «2» to «3». A remount (a
  // refresh) starts from the server's time again.
  const reached = useRef<0 | 1 | 2 | 3>(0);
  const derived = countStepAt(Math.max(0, now - startAt));
  if (derived > reached.current) reached.current = derived;
  const step = reached.current;
  const announced = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (announced.current === step) return;
    announced.current = step;
    onStep?.(step);
  }, [step, onStep]);

  const tv = size === "tv";
  return (
    <div
      role="timer"
      aria-label={step === 3 ? "يلا!" : `${FACES[step]}`}
      data-testid="challenge-count"
      data-step={step}
      className={cn(
        "relative box-border rounded-full border-4 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play font-bold leading-none text-[hsl(var(--brand-navy))]",
        "shadow-[8px_10px_0_hsl(var(--brand-purple)),16px_20px_0_hsl(var(--lobby-shadow-2))]",
        tv ? "size-[300px] text-[210px]" : "size-[240px] text-[165px]",
      )}
    >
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
    </div>
  );
}
