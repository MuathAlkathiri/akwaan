"use client";

import { useRef, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import {
  QuestionButton,
  QuestionStage,
  QuestionTray,
} from "../match/components/stage/question-frame";
import { RingTimer } from "../match/components/stage/ring-timer";
import { ERASER_BLOCKS_PER_ROUND } from "../match/eraser.presentation";
import { useButtonLines } from "../components/button-lines";
import type { RivalState } from "./eraser-client";
import styles from "./eraser.module.css";

export interface PhoneTimer {
  seconds: number;
  fraction: number;
  /** The seconds from which it turns red: less for a short choice. */
  urgentFrom?: number;
}

/**
 * The stage of a phone that draws, erases or guesses: the clock beside what to
 * do, then the page, as large as the room allows. The clock is here and not on
 * the frame's seam because the seam lies over the page's lower edge.
 */
export function EraserPageStage({
  timer,
  title,
  line,
  aside,
  letters,
  children,
}: {
  timer?: PhoneTimer;
  title: string;
  line: string;
  /** At the row's far end: the last wrong guess. */
  aside?: ReactNode;
  letters?: ReactNode;
  /** The page itself. */
  children: ReactNode;
}) {
  return (
    <QuestionStage
      className={styles.stage}
      board={
        <>
          <div className={styles.row}>
            {timer && (
              <span className={styles.clock}>
                <RingTimer
                  seconds={timer.seconds}
                  fraction={timer.fraction}
                  size="phone-sm"
                  {...(timer.urgentFrom
                    ? { urgentFrom: timer.urgentFrom }
                    : {})}
                />
              </span>
            )}
            <div className={styles.said}>
              <h1>
                <BidiText>{title}</BidiText>
              </h1>
              <p>{line}</p>
            </div>
            {aside}
          </div>
          {letters}
          <div className={styles.fit}>{children}</div>
        </>
      }
    />
  );
}

/** How much of the rival's eraser is left, as a bar in their colour. */
export function RubberLeft({
  left,
  tint,
  label,
}: {
  left: number;
  /** A CSS colour. */
  tint: string;
  label: string;
}) {
  return (
    <span
      role="img"
      aria-label={`${label} ${left} من ${ERASER_BLOCKS_PER_ROUND}`}
      data-testid="eraser-left"
      className="block h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,currentColor_20%,transparent)]"
    >
      <i
        aria-hidden
        className="block h-full rounded-full transition-[width] duration-200 motion-reduce:transition-none"
        style={{
          width: `${(left / ERASER_BLOCKS_PER_ROUND) * 100}%`,
          background: tint,
        }}
      />
    </span>
  );
}

/** Whether «صدّ!» would still count, by the round's own clock. */
export const guardOpen = (rival: RivalState | null, elapsedMs: number) =>
  rival !== null &&
  !rival.guardUsed &&
  rival.guardUntil !== null &&
  elapsedMs < rival.guardUntil;

/**
 * «صدّ!», in the tray under the thumb: quiet while nothing is being taken, and
 * lit in the rival's colour for as long as a tap would bring the swipe back.
 * One in a round.
 */
export function GuardTray({
  rival,
  elapsedMs,
  tint,
  onGuard,
}: {
  rival: RivalState | null;
  elapsedMs: number;
  tint: string;
  onGuard: () => void;
}) {
  const lines = useButtonLines();
  const open = guardOpen(rival, elapsedMs);
  const used = rival?.guardUsed ?? false;
  // A tap is a press and then a click: one «صدّ!», not two.
  const pressedAt = useRef(-Infinity);
  const press = () => {
    if (!open || Date.now() - pressedAt.current < 600) return;
    pressedAt.current = Date.now();
    onGuard();
  };
  return (
    <QuestionTray>
      <div
        role="group"
        aria-label="ممحاة الخصم"
        data-testid="eraser-guard-bar"
        data-open={open}
        className={styles.guard}
      >
        <span role="status" className={styles.rival}>
          {open ? (
            <b>الخصم يمسح!</b>
          ) : (
            <>
              <span>ممحاة الخصم</span>
              <RubberLeft
                left={rival?.left ?? ERASER_BLOCKS_PER_ROUND}
                tint={tint}
                label="باقي للخصم"
              />
            </>
          )}
        </span>
        <QuestionButton
          data-testid="eraser-guard"
          disabled={!open}
          // On the way down: a tap is worth more than a clean release here.
          onPointerDown={press}
          onClick={press}
          className={cn(open && styles.lit)}
          {...(used ? {} : { note: lines.eraserGuard })}
        >
          {used ? "راحت" : "صدّ!"}
        </QuestionButton>
      </div>
    </QuestionTray>
  );
}
