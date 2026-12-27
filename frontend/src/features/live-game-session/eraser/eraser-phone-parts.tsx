"use client";

import { useRef, type ReactNode } from "react";
import { Shield } from "lucide-react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import { RingTimer } from "../match/components/stage/ring-timer";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { ERASER_BLOCKS_PER_ROUND } from "../match/eraser.presentation";
import { PHONE_SOFT, PHONE_TITLE } from "../components/phone-look";
import type { RivalState } from "./eraser-client";
import styles from "./eraser.module.css";

export interface PhoneTimer {
  seconds: number;
  fraction: number;
  /** The seconds from which it turns red: less for a short choice. */
  urgentFrom?: number;
}

/** A round on a phone: the clock beside what to do, then whatever is played. */
export function EraserPhonePage({
  timer,
  title,
  line,
  testId,
  children,
}: {
  timer?: PhoneTimer;
  /** Left out where the page says it itself, larger. */
  title?: string;
  line?: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid={testId}
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-[clamp(6px,1.1dvh,12px)] px-3.5 pb-[clamp(8px,1.6dvh,16px)] pt-0.5",
          styles.page,
        )}
      >
        <div className="flex flex-none items-center gap-3">
          {timer && (
            <span className="flex-none [zoom:0.76]">
              <RingTimer
                seconds={timer.seconds}
                fraction={timer.fraction}
                size="phone-sm"
                {...(timer.urgentFrom ? { urgentFrom: timer.urgentFrom } : {})}
              />
            </span>
          )}
          <div className="min-w-0">
            {title && (
              <h1
                className={cn(
                  PHONE_TITLE,
                  "text-[clamp(22px,6.6vw,28px)] leading-[1.3]",
                )}
              >
                <BidiText>{title}</BidiText>
              </h1>
            )}
            {line && (
              <p
                className={cn(
                  PHONE_SOFT,
                  "m-0 text-[clamp(14px,4vw,17px)] font-medium leading-[1.4]",
                )}
              >
                {line}
              </p>
            )}
          </div>
        </div>
        {children}
      </main>
    </PhoneFrameBody>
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
      className="block h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--look-ink)_14%,transparent)]"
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
 * «صدّ!»: quiet while nothing is being taken, and lit for as long as a tap would
 * bring the swipe back. One in a round.
 */
export function GuardBar({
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
    <div
      role="group"
      aria-label="ممحاة الخصم"
      data-testid="eraser-guard-bar"
      data-open={open}
      className={cn(
        "box-border flex h-[52px] flex-none items-center gap-3 rounded-[18px] ps-4 pe-1.5 transition-colors motion-reduce:transition-none",
        open ? "text-white" : "bg-white",
      )}
      style={open ? { background: tint } : undefined}
    >
      <span
        role="status"
        className="flex min-w-0 flex-1 items-center gap-2.5 text-[17px] font-bold leading-6"
      >
        {open ? (
          "الخصم يمسح!"
        ) : (
          <>
            <span className="flex-none">ممحاة الخصم</span>
            <RubberLeft
              left={rival?.left ?? ERASER_BLOCKS_PER_ROUND}
              tint={tint}
              label="باقي للخصم"
            />
          </>
        )}
      </span>
      <button
        type="button"
        data-testid="eraser-guard"
        disabled={!open}
        // On the way down: a tap is worth more than a clean release here.
        onPointerDown={press}
        onClick={press}
        className={cn(
          "box-border flex h-10 flex-none items-center justify-center gap-1.5 rounded-[13px] px-4 text-[20px] font-normal leading-none text-[color:var(--look-ink)] [font-family:var(--look-title-font)]",
          open
            ? cn("bg-[var(--look-gold)]", styles.lit)
            : "bg-[var(--look-lavender-soft)] opacity-70",
        )}
      >
        <Shield aria-hidden className="size-[18px]" strokeWidth={2.4} />
        {used ? "راحت" : "صدّ!"}
      </button>
    </div>
  );
}
