"use client";

import type { CSSProperties, ReactNode } from "react";
import { HUE_TRACK } from "../../../closest-colour";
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
  | "result"
  /** Lit, an answer box with a caret over a keyboard: this team is typing. */
  | "typing"
  /** Dark, a number over a pause mark: this team's clock is stopped. */
  | "paused"
  /** Dark and cracked: the bomb went off here. */
  | "cracked"
  /** White with a large green tick: this team answered right. */
  | "right"
  /** Lit, «؟» over a moving pointer: this team is placing its pointer. */
  | "pointer"
  /** Dark, an eye: this team is watching the screen. */
  | "watching"
  /** Dark, still sound bars: this team is listening. */
  | "listening"
  /** Lit, a gold hand button: this team may grab the answer («القطها»). */
  | "grab"
  /** White with a large red cross: this team answered wrong. */
  | "wrong"
  /** Lit, a red microphone over moving bars: this team is recording. */
  | "recording"
  /** Lit, a gold and a white button: this team is deciding («أفضل 5»). */
  | "deciding"
  /** Dark, three cards fanned: this team holds its cards and waits. */
  | "holding"
  /** Lit, three cards fanned: a card has just landed on this team. */
  | "dealt"
  /** Lit, a green bar over a gold one: keep the points or go on («الكومبو»). */
  | "decide"
  /** Lit, a gold bolt in a white circle: this team holds a trick («الكومبو»). */
  | "bolt"
  /** Dark, the same bolt: the trick has been played. */
  | "bolt-dark"
  /** Lit, a car card over a gold button: this team is looking («القطعة الدخيلة»). */
  | "spot"
  /** Lit, a hand in a dashed circle: this team is tapping the picture. */
  | "touch"
  /** Lit, a search box over a list with one row picked («خمّن المخفي»). */
  | "searching"
  /** Lit, a 3×3 grid with the free cells gold: this team is placing («إكس أو»). */
  | "grid"
  /** Lit, three buttons of one, two and three dots: choosing a level («المرحلة»). */
  | "levels"
  /** White, a die showing `figure` (1–6): this team has rolled («المرحلة»). */
  | "dice"
  /** White, a points chip showing `figure` (`chipTone` fill): a dish's score («لا تحرقها»). */
  | "points"
  /** White, a smoking pot: this team's dish burnt («لا تحرقها»). */
  | "burnt";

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
  figure,
  track = "plain",
  mark = "plain",
  goldCells = [],
  chipTone = "white",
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
  /** `paused`: the number the stopped clock shows. */
  figure?: ReactNode;
  /** `pointer`: the track the pointer runs on, plain or the colour wheel. */
  track?: "plain" | "hue";
  /** `pointer`: the mark above the track, a plain «؟» or a dashed swatch. */
  mark?: "plain" | "swatch";
  /** `grid`: the cells drawn gold (0–8, left to right, top to bottom). */
  goldCells?: readonly number[];
  /** `points`: the chip's fill — mint for points, gold for a full dish, white for none. */
  chipTone?: "mint" | "gold" | "white";
  className?: string;
  style?: CSSProperties;
}) {
  const lit =
    state === "answering" ||
    state === "reading" ||
    state === "waiting" ||
    state === "typing" ||
    state === "pointer" ||
    state === "grab" ||
    state === "recording" ||
    state === "deciding" ||
    state === "dealt" ||
    state === "decide" ||
    state === "bolt" ||
    state === "spot" ||
    state === "touch" ||
    state === "searching" ||
    state === "grid" ||
    state === "levels";
  const dark =
    state === "locked" ||
    state === "paused" ||
    state === "cracked" ||
    state === "watching" ||
    state === "listening" ||
    state === "holding" ||
    state === "bolt-dark";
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
            dark
              ? "bg-lobby-waiting"
              : state === "result" ||
                  state === "right" ||
                  state === "wrong" ||
                  state === "dice" ||
                  state === "points" ||
                  state === "burnt"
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
          {state === "typing" && (
            <span className="flex h-full flex-col gap-3">
              <span className="box-border flex h-[52px] items-center gap-1.5 rounded-xl border-2 border-[hsl(var(--brand-navy))] bg-white px-3">
                {[26, 38, 18].map((width) => (
                  <span
                    key={width}
                    className="block h-[9px] rounded-[9px] bg-[hsl(var(--brand-navy))]"
                    style={{ width }}
                  />
                ))}
                <span
                  className={cn(
                    "block h-6 w-[3px]",
                    slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
                    styles.caret,
                  )}
                />
              </span>
              <span className="mt-auto grid grid-cols-6 gap-[5px]">
                {Array.from({ length: 24 }, (_unused, index) => (
                  <i key={index} className="block h-[19px] rounded-[5px] bg-white" />
                ))}
              </span>
            </span>
          )}
          {state === "paused" && (
            <span className="flex flex-col items-center gap-1.5 pt-[26px] text-brand-dash">
              <strong className="akwaan-numeral font-play text-[62px] font-bold leading-[66px]">
                {figure}
              </strong>
              <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <rect x="6" y="4" width="4.5" height="16" rx="1.5" />
                <rect x="13.5" y="4" width="4.5" height="16" rx="1.5" />
              </svg>
            </span>
          )}
          {state === "cracked" && (
            <svg
              viewBox="0 0 160 260"
              aria-hidden
              className="absolute inset-0 size-full"
              preserveAspectRatio="none"
            >
              <path
                d="M80 60L62 104L84 132L58 190L66 260M62 104L20 118L0 108M84 132L126 146L160 134M80 60L104 88L98 120M58 190L22 206L0 232"
                fill="none"
                stroke="hsl(var(--brand-purple) / 0.75)"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {state === "right" && (
            <span className="flex justify-center pt-[22px]">
              <span
                className={cn(
                  "box-border flex size-24 items-center justify-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-brand-mint",
                  styles.checkIn,
                )}
              >
                <TickIcon size={56} />
              </span>
            </span>
          )}
          {state === "grab" && (
            <span className="flex flex-col items-center pt-3.5">
              <span
                className={cn(
                  "box-border flex size-[122px] items-center justify-center rounded-full border-4 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] shadow-[0_7px_0_hsl(var(--brand-navy))]",
                  styles.buz,
                )}
              >
                <HandIcon size={66} />
              </span>
            </span>
          )}
          {state === "wrong" && (
            <span className="flex justify-center pt-[22px]">
              <span className="box-border flex size-24 items-center justify-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-brand-coral">
                <CrossIcon size={52} />
              </span>
            </span>
          )}
          {state === "pointer" && (
            <span className="flex flex-col items-center gap-[30px] pt-5">
              {mark === "swatch" ? (
                <span className="box-border block size-[74px] rounded-full border-[2.5px] border-dashed border-[hsl(var(--brand-navy))] bg-white text-center font-play text-[42px] font-bold leading-[68px] text-[hsl(var(--brand-navy))]">
                  ؟
                </span>
              ) : (
                <strong className="font-play text-[62px] font-bold leading-[70px] text-[hsl(var(--brand-navy))]">
                  ؟
                </strong>
              )}
              <span
                dir="ltr"
                className="relative box-border block h-[18px] w-32 rounded-full border-2 border-[hsl(var(--brand-navy))]"
                style={{ background: track === "hue" ? HUE_TRACK : "white" }}
              >
                <i
                  className={cn(
                    "absolute -top-2.5 left-[40%] -ml-[17px] box-border block size-[34px] rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] shadow-[2px_3px_0_hsl(var(--brand-navy))]",
                    styles.knob,
                  )}
                />
              </span>
            </span>
          )}
          {state === "levels" && (
            <span className="flex flex-col gap-[10px] pt-1">
              {[1, 2, 3].map((dots) => (
                <span
                  key={dots}
                  className="box-border flex h-[58px] items-center justify-center gap-1.5 rounded-xl border-2 border-[hsl(var(--brand-navy))] bg-white shadow-[3px_4px_0_hsl(var(--brand-navy))]"
                >
                  {Array.from({ length: dots }, (_unused, index) => (
                    <i
                      key={index}
                      className="block size-3 rounded-full bg-[hsl(var(--brand-navy))]"
                    />
                  ))}
                </span>
              ))}
            </span>
          )}
          {state === "dice" && (
            <span className="flex justify-center pt-[34px]">
              <DieFace
                value={typeof figure === "number" ? figure : 1}
                size={112}
              />
            </span>
          )}
          {state === "points" && (
            <span className="flex justify-center pt-[26px]">
              <strong
                className={cn(
                  "box-border min-w-[104px] rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] px-4 pb-2.5 pt-1 text-center font-play text-[50px] font-bold leading-[70px] text-[hsl(var(--brand-navy))]",
                  chipTone !== "white" && "shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                  chipTone === "mint"
                    ? "bg-brand-mint"
                    : chipTone === "gold"
                      ? "bg-[hsl(var(--brand-gold))]"
                      : "bg-white",
                  styles.checkIn,
                )}
              >
                <bdi dir="ltr" className="akwaan-numeral">
                  {figure}
                </bdi>
              </strong>
            </span>
          )}
          {state === "burnt" && (
            <span className="flex justify-center pt-3.5">
              <BurntPot size={116} />
            </span>
          )}
          {state === "watching" && (
            <span className="flex justify-center pt-9">
              <svg width="104" height="72" viewBox="0 0 104 72" aria-hidden>
                <path
                  d="M4 36Q52 -20 100 36Q52 92 4 36Z"
                  fill="hsl(var(--lobby-line))"
                  stroke="hsl(var(--brand-navy))"
                  strokeWidth="4"
                />
                <circle cx="52" cy="36" r="17" fill="hsl(var(--brand-navy))" />
                <circle cx="58" cy="30" r="5" fill="white" />
              </svg>
            </span>
          )}
          {state === "listening" && (
            <span className="flex justify-center pt-11">
              <SoundBars heights={[20, 20, 30, 40, 50, 61, 17]} tone="dim" />
            </span>
          )}
          {state === "recording" && (
            <span className="flex flex-col items-center gap-[18px] pt-3.5">
              <span className="box-border flex size-[92px] items-center justify-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-brand-coral">
                <MicIcon size={50} />
              </span>
              <SoundBars heights={[16, 24, 34, 22, 30, 14, 26]} tone="live" height={44} />
            </span>
          )}
          {state === "deciding" && (
            <span className="flex flex-col gap-3.5 pt-2">
              {[
                { width: 70, fill: "bg-[hsl(var(--brand-gold))]" },
                { width: 56, fill: "bg-white" },
              ].map((button) => (
                <span
                  key={button.width}
                  className={cn(
                    "box-border flex h-[62px] items-center justify-center rounded-[14px] border-[2.5px] border-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))]",
                    button.fill,
                  )}
                >
                  <span
                    className="block h-2.5 rounded-[9px] bg-[hsl(var(--brand-navy))]"
                    style={{ width: button.width }}
                  />
                </span>
              ))}
            </span>
          )}
          {state === "decide" && (
            <span className="flex flex-col gap-3.5 pt-3">
              {["bg-brand-mint", "bg-[hsl(var(--brand-gold))]"].map((fill, index) => (
                <span
                  key={fill}
                  className={cn(
                    "box-border flex h-[62px] items-center justify-center rounded-xl border-2 border-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))]",
                    fill,
                  )}
                  style={{ transform: `rotate(${index === 0 ? 3 : 4}deg)` }}
                >
                  <span className="block h-2.5 w-14 rounded-[9px] bg-[hsl(var(--brand-navy))]" />
                </span>
              ))}
            </span>
          )}
          {state === "grid" && (
            <span dir="ltr" className="grid grid-cols-3 gap-[7px] pt-3.5">
              {Array.from({ length: 9 }, (_unused, cell) => (
                <span
                  key={cell}
                  className={cn(
                    "box-border aspect-square rounded-[10px] border-[2.5px] border-[hsl(var(--brand-navy))]",
                    goldCells.includes(cell)
                      ? "bg-[hsl(var(--brand-gold))]"
                      : "bg-white",
                  )}
                />
              ))}
            </span>
          )}
          {state === "searching" && (
            <span className="flex flex-col gap-[9px]">
              <span className="box-border flex h-11 items-center gap-2 rounded-[13px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-2.5">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--brand-navy))" strokeWidth="3" strokeLinecap="round" aria-hidden>
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M16 16l4 4" />
                </svg>
                <span className="block h-2 w-[46px] rounded-[9px] bg-[hsl(var(--brand-navy))]" />
              </span>
              {[
                { width: 74, fill: "bg-white" },
                { width: 52, fill: "bg-[hsl(var(--brand-gold))]" },
                { width: 88, fill: "bg-white" },
              ].map((row) => (
                <span
                  key={row.width}
                  className={cn(
                    "box-border flex h-9 items-center rounded-[11px] border-[2.5px] border-[hsl(var(--brand-navy))] px-3",
                    row.fill,
                  )}
                >
                  <span
                    className="block h-2 rounded-[9px] bg-[hsl(var(--brand-navy))]"
                    style={{ width: row.width }}
                  />
                </span>
              ))}
            </span>
          )}
          {state === "spot" && (
            <span className="flex flex-col gap-3 pt-2.5">
              <span className="box-border flex h-[88px] items-center justify-center rounded-[13px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white">
                <svg
                  width="78"
                  height="44"
                  viewBox="0 0 78 44"
                  fill="none"
                  stroke="hsl(var(--brand-navy))"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path
                    d="M5 32V22l14-3 9-12h20l12 12 13 3v10z"
                    className="fill-brand-wash"
                  />
                  <circle cx="21" cy="33" r="7" fill="white" />
                  <circle cx="57" cy="33" r="7" fill="white" />
                </svg>
              </span>
              <span className="box-border flex h-[50px] items-center justify-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] shadow-[0_4px_0_hsl(var(--brand-navy))]">
                <span className="block h-[9px] w-[58px] rounded-[9px] bg-[hsl(var(--brand-navy))]" />
              </span>
            </span>
          )}
          {state === "touch" && (
            <span className="flex justify-center pt-[26px]">
              <span
                className={cn(
                  "box-border flex size-[112px] items-center justify-center rounded-full border-4 border-dashed border-[hsl(var(--brand-navy))] bg-white",
                  styles.buz,
                )}
              >
                <HandIcon size={62} />
              </span>
            </span>
          )}
          {(state === "bolt" || state === "bolt-dark") && (
            <span className="flex justify-center pt-[22px]">
              <span className="box-border flex size-[104px] items-center justify-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white">
                <BoltIcon size={58} />
              </span>
            </span>
          )}
          {(state === "holding" || state === "dealt") && (
            <span className="flex justify-center pt-[34px]">
              {[-14, 0, 14].map((turn) => (
                <i
                  key={turn}
                  className="-mx-2 box-border block h-[62px] w-11 rounded-[9px] border-[3px] border-[hsl(var(--brand-navy))] bg-lobby-line"
                  style={{ transform: `rotate(${turn}deg)` }}
                />
              ))}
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

/** An open hand, raised: «القطها». */
export function HandIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="white"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M8 12.5V5a1.6 1.6 0 0 1 3.2 0v5.5V3.6a1.6 1.6 0 0 1 3.2 0v6.9V5a1.6 1.6 0 0 1 3.2 0v9c0 4.4-2.6 7.5-6.6 7.5-3 0-4.6-1.3-6-3.8L2.7 13.6c-.9-1.7 1.3-3 2.5-1.5z" />
    </svg>
  );
}

/** «ورّطوهم»'s bolt, gold, in the reference's line weight. */
export function BoltIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="hsl(var(--brand-gold))" />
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

/** A microphone, in the reference's line weight. */
export function MicIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
    </svg>
  );
}

/**
 * Sound as bars: `live` ones move (a clip playing, a voice recording), `dim`
 * ones stand still (a phone waiting to hear).
 */
export function SoundBars({
  heights,
  tone,
  height = 70,
  width = 10,
  className,
}: {
  heights: readonly number[];
  tone: "live" | "dim" | "purple";
  height?: number;
  width?: number;
  className?: string;
}) {
  const colour =
    tone === "dim"
      ? "hsl(var(--lobby-line))"
      : tone === "purple"
        ? "hsl(var(--brand-purple))"
        : "hsl(var(--brand-navy))";
  return (
    <span
      aria-hidden
      className={cn("flex items-center gap-[7px]", className)}
      style={{ height }}
    >
      {heights.map((bar, index) => (
        <i
          key={index}
          className={cn("block rounded-[9px]", tone !== "dim" && styles.bars)}
          style={{
            width,
            height: bar,
            background: colour,
            animationDelay: `${-((index % 7) / 10)}s`,
          }}
        />
      ))}
    </span>
  );
}

/** Pips of a die face, on a 3×3 grid (0–8). */
const PIPS: Record<number, readonly number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** A die, white with navy pips, slightly turned, as the references draw it. */
export function DieFace({
  value,
  size = 112,
  className,
  style,
}: {
  value: number;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const pips = PIPS[Math.min(6, Math.max(1, Math.round(value)))] ?? PIPS[1];
  const pip = size * 0.16;
  return (
    <span
      aria-hidden
      data-testid="die-face"
      data-value={value}
      className={cn(
        "box-border grid flex-none grid-cols-3 grid-rows-3 place-items-center bg-white",
        className,
      )}
      style={{
        width: size,
        height: size,
        padding: size * 0.12,
        borderRadius: size * 0.2,
        borderWidth: Math.max(3, size * 0.045),
        borderStyle: "solid",
        borderColor: "hsl(var(--brand-navy))",
        boxShadow: `${size * 0.04}px ${size * 0.06}px 0 hsl(var(--brand-navy))`,
        transform: "rotate(-8deg)",
        ...style,
      }}
    >
      {Array.from({ length: 9 }, (_unused, index) => (
        <i
          key={index}
          className="block rounded-full"
          style={{
            width: pip,
            height: pip,
            background: pips.includes(index)
              ? "hsl(var(--brand-navy))"
              : "transparent",
          }}
        />
      ))}
    </span>
  );
}

/** A burnt pot, smoke rising: a dish that one wrong pick burnt («لا تحرقها»). */
export function BurntPot({
  size = 116,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="طبق محروق"
      className={className}
    >
      <g fill="none" stroke="hsl(var(--brand-navy) / 0.4)" strokeWidth="6" strokeLinecap="round">
        <path className={styles.smoke} d="M42 46c-8-8 8-14 0-24" />
        <path
          className={styles.smoke}
          style={{ animationDelay: "0.5s" }}
          d="M61 42c-8-8 8-14 0-26"
        />
        <path
          className={styles.smoke}
          style={{ animationDelay: "1s" }}
          d="M80 46c-8-8 8-14 0-24"
        />
      </g>
      <path
        d="M20 60h82v28a18 18 0 0 1-18 18H38a18 18 0 0 1-18-18z"
        fill="hsl(var(--brand-navy) / 0.78)"
        stroke="hsl(var(--brand-navy))"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M20 70H8M102 70h12"
        stroke="hsl(var(--brand-navy))"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M44 78l10 8M54 78l-10 8M68 78l10 8M78 78l-10 8"
        stroke="white"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
