"use client";

import type { CSSProperties, ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import styles from "./stage.module.css";

/**
 * What a drawn phone is showing.
 *
 * - `waiting` — on, in the team's tint, nothing on it yet (the count).
 * - `answering` — the answer tiles, lit: this team is choosing.
 * - `reading` — two blank choices, lit: this team is reading the other.
 * - `locked` — dark, with a gold tick: this team has sent its choice.
 * - `result` — white, with the verdict and what the team chose.
 *
 * The phone never shows *which* tile or read a team chose before the result:
 * `answering` and `reading` are the same picture for every team, and `locked`
 * carries no choice at all. Only `result` takes the choice, and only the
 * outcome the server has already published.
 */
export type DrawnPhoneState =
  | "waiting"
  | "answering"
  | "reading"
  | "locked"
  | "result";

export interface DrawnPhoneResult {
  /** The verdict circle: a tick or a cross. */
  tone: "right" | "wrong";
  /** «اختاروا» / «قالوا». */
  label: ReactNode;
  /** The choice itself, or «ما جاوبوا». */
  value: ReactNode;
}

const TINT: Record<TeamSlot, string> = {
  "1": "bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]",
  "2": "bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
};

const RING: Record<TeamSlot, string> = {
  "1": "hsl(var(--team-1-base) / 0.28)",
  "2": "hsl(var(--team-2-base) / 0.25)",
};

/** The Arabic option letters, in order. */
export const OPTION_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"] as const;

export function DrawnPhone({
  slot,
  state,
  tilt = 0,
  letters = OPTION_LETTERS.slice(0, 4),
  result,
  className,
  style,
}: {
  slot: TeamSlot;
  state: DrawnPhoneState;
  /** Degrees; the reference leans the first team's phone right, the second's left. */
  tilt?: number;
  /** The tiles drawn while answering: one per option, at most four. */
  letters?: readonly string[];
  result?: DrawnPhoneResult;
  className?: string;
  style?: CSSProperties;
}) {
  const lit = state === "answering" || state === "reading" || state === "waiting";
  return (
    <div
      aria-hidden
      data-testid="drawn-phone"
      data-team-slot={slot}
      data-phone-state={state}
      className={cn("h-[300px] w-[184px] flex-none", className)}
      style={{ transform: `rotate(${tilt}deg)`, ...style }}
    >
      <div
        // Keyed by the state, so locking in replays the drop.
        key={state}
        className={cn(
          "box-border h-full w-full rounded-[30px] bg-[hsl(var(--brand-navy))] p-[10px]",
          lit && styles.lit,
          state === "locked" && styles.lockDrop,
        )}
        style={{ "--lit-ring": RING[slot] } as CSSProperties}
      >
        <div
          className={cn(
            "relative box-border h-full w-full overflow-hidden rounded-[21px] px-[14px] pb-[14px] pt-[30px]",
            state === "locked"
              ? "bg-lobby-waiting"
              : state === "result"
                ? "bg-white"
                : TINT[slot],
          )}
        >
          <span className="absolute left-1/2 top-[9px] -ml-[22px] h-2 w-11 rounded-[9px] bg-[hsl(var(--brand-navy))]" />
          {state === "answering" && (
            <span className="grid grid-cols-2 gap-[10px] pt-1">
              {letters.slice(0, 4).map((letter) => (
                <span
                  key={letter}
                  className="box-border h-[74px] rounded-xl border-2 border-[hsl(var(--brand-navy))] bg-white text-center font-play text-[30px] font-bold leading-[68px] text-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))]"
                >
                  {letter}
                </span>
              ))}
            </span>
          )}
          {state === "reading" && (
            <span className="flex h-full flex-col gap-3">
              <span className="flex flex-col items-center gap-[7px] py-1.5">
                <span className="block h-2 w-4/5 rounded-[9px] bg-brand-dash" />
                <span className="block h-2 w-[55%] rounded-[9px] bg-brand-dash" />
              </span>
              {[62, 74].map((width) => (
                <span
                  key={width}
                  className="box-border flex h-[58px] items-center justify-center rounded-xl border-2 border-[hsl(var(--brand-navy))] bg-white shadow-[3px_4px_0_hsl(var(--brand-navy))]"
                >
                  <span
                    className="block h-2.5 rounded-[9px] bg-[hsl(var(--brand-navy))]"
                    style={{ width }}
                  />
                </span>
              ))}
            </span>
          )}
          {state === "locked" && (
            <span className="flex h-[170px] items-center justify-center">
              <span
                className={cn(
                  "box-border flex size-[92px] items-center justify-center rounded-full bg-[hsl(var(--brand-gold))]",
                  styles.checkIn,
                )}
              >
                <TickIcon size={56} />
              </span>
            </span>
          )}
          {state === "result" && result && (
            <span className="flex flex-col items-center gap-1.5 text-center">
              <span
                className={cn(
                  "box-border flex size-[58px] items-center justify-center rounded-full border-[2.5px] border-[hsl(var(--brand-navy))]",
                  result.tone === "right" ? "bg-sem-success" : "bg-sem-error",
                )}
              >
                {result.tone === "right" ? (
                  <TickIcon size={34} />
                ) : (
                  <CrossIcon size={30} />
                )}
              </span>
              <span className="font-play text-base leading-[22px] text-brand-slate">
                {result.label}
              </span>
              <strong className="line-clamp-4 break-words font-play text-[23px] font-bold leading-[30px] text-[hsl(var(--brand-navy))] [overflow-wrap:anywhere]">
                {result.value}
              </strong>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function TickIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function CrossIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="3.2"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/** The next-arrow of the reference's gold buttons (points left, in RTL). */
export function NextArrow({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M20 12H5" />
      <path d="M11 5l-7 7 7 7" />
    </svg>
  );
}

/** A small phone in a team's colour: «this happens on a phone». */
export function PhoneGlyph({ slot }: { slot: TeamSlot }) {
  return (
    <svg width="20" height="30" viewBox="0 0 20 30" aria-hidden className="flex-none">
      <rect
        x="1.5"
        y="1.5"
        width="17"
        height="27"
        rx="4.5"
        className={slot === "1" ? "fill-team-1-base" : "fill-team-2-base"}
        stroke="hsl(var(--brand-navy))"
        strokeWidth="3"
      />
    </svg>
  );
}
