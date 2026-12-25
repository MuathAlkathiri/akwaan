"use client";

import { useEffect, useRef, useState } from "react";
import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";
import styles from "./stage.module.css";

/**
 * The count shared by every challenge that opens with one. Three numbers of
 * 650 ms, then «يلا!» for 700 ms — after a quiet lead of 1200 ms in which only
 * the challenge's name and the two teams show. The server opens the first question at `activation +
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
 * and `undefined` before it starts (the lead: no number yet).
 */
export function countStepAt(elapsedMs: number): CountStep | undefined {
  if (elapsedMs < 0) return undefined;
  if (elapsedMs < CHALLENGE_COUNT_STEP_MS) return 0;
  if (elapsedMs < CHALLENGE_COUNT_STEP_MS * 2) return 1;
  if (elapsedMs < CHALLENGE_COUNT_STEP_MS * 3) return 2;
  return 3;
}

/** Where a challenge's count stands on the server's clock. */
export interface ChallengeCountWindow {
  /** The count's first instant («3»), in server time. */
  startServerMs: number;
  /** Negative during the lead. */
  elapsedMs: number;
  /** In the lead: no number, never «3» early. */
  before: boolean;
  step: CountStep | undefined;
}

/**
 * The count before a challenge's first question, read from the server's
 * `visibleFrom` (the moment the question opens) and the server's clock.
 *
 * `undefined` once the question is open, or when there is no `visibleFrom`.
 * The count itself is the CHALLENGE_COUNT_MS before `visibleFrom`; anything
 * earlier is the lead (`before`). Every screen derives the same beats, so one
 * that reloads in the middle joins the count where the room is.
 */
export function challengeCountWindow(input: {
  visibleFrom: string | null | undefined;
  serverNowMs: number;
}): ChallengeCountWindow | undefined {
  if (!input.visibleFrom) return undefined;
  const visibleMs = Date.parse(input.visibleFrom);
  if (!Number.isFinite(visibleMs)) return undefined;
  if (visibleMs - input.serverNowMs <= 0) return undefined;
  const startServerMs = visibleMs - CHALLENGE_COUNT_MS;
  const elapsedMs = input.serverNowMs - startServerMs;
  return {
    startServerMs,
    elapsedMs,
    before: elapsedMs < 0,
    step: countStepAt(elapsedMs),
  };
}

/**
 * The count's first instant on this device's own `Date.now()` clock, for
 * `ChallengeCount`: the server's start minus this snapshot's clock offset, so
 * it is fixed per snapshot rather than drifting with the session's tick.
 */
export function countStartOnDevice(
  window: ChallengeCountWindow,
  serverAnchorMs: number,
  snapshotReceivedAtMs: number | undefined,
): number {
  return Number.isFinite(serverAnchorMs) && snapshotReceivedAtMs !== undefined
    ? window.startServerMs - (serverAnchorMs - snapshotReceivedAtMs)
    : Date.now() - window.elapsedMs;
}

/**
 * The face of the count that shows now, or nothing during the lead.
 *
 * Derived, never counted: the caller says when the count started on this
 * device's clock (`startAt`, from the server's time), and the face is read from
 * how long ago that was. A screen that reloads halfway through therefore joins
 * the count where the room is, rather than starting it again. It re-reads on
 * its own short timer so each face lands on its beat, not on the session's
 * quarter-second tick.
 */
export function useCountStep(
  startAt: number,
  /** Called once per face as it appears (for the room's sounds). */
  onStep?: (step: CountStep) => void,
): CountStep | undefined {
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
  // Each face sounds once, as it appears; the lead sounds nothing.
  const announced = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (step === undefined || announced.current === step) return;
    announced.current = step;
    onStep?.(step);
  }, [step, onStep]);
  return step;
}

/** The count's face for a step: the number, large and outlined, or «يلا!». */
export function CountFace({
  step,
  className,
}: {
  step: CountStep | undefined;
  className?: string;
}) {
  return (
    <div
      role="timer"
      aria-label={step === undefined ? "جهزوا نفسكم" : FACES[step]}
      data-testid="challenge-count"
      data-step={step ?? "before"}
      className={cn(look.call, "leading-none", className)}
    >
      {step !== undefined && (
        <span
          key={step}
          className={cn(
            "flex items-center justify-center whitespace-nowrap",
            step === 3
              ? cn(styles.countGo, "text-[color:var(--look-gold)]")
              : cn(styles.countNumber, look.number),
          )}
        >
          {FACES[step]}
        </span>
      )}
    </div>
  );
}

/**
 * «3، 2، 1، يلا!» on its own, for a page that wants only the number. Before
 * `startAt` (the lead) it is empty: no «3» before its time, and no sound.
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
  const step = useCountStep(startAt, onStep);
  return (
    <CountFace
      step={step}
      className={cn(
        "grid place-items-center",
        size === "tv" ? "size-[300px] text-[210px]" : "size-[240px] text-[165px]",
      )}
    />
  );
}
