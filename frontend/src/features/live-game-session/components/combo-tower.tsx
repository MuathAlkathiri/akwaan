"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { TeamMascot } from "../match/components/stage/team-mascot";
import stage from "../match/components/stage/stage.module.css";
import styles from "./combo.module.css";

/**
 * The gold coin that says what a run holds. One drawing for the room's screen
 * and every phone, so the two are read as the same number.
 */
export function ComboCoin({ points, size }: { points: number; size: number }) {
  return (
    <strong
      data-testid="combo-coin"
      className="box-border inline-flex flex-none items-center justify-center rounded-full border-[color:var(--look-gold-deep)] bg-[var(--look-gold)] font-extrabold leading-none text-[color:var(--look-ink)] [font-family:var(--look-number-font)]"
      style={{
        width: size,
        height: size,
        borderWidth: Math.max(3, Math.round(size / 18)),
        fontSize: Math.round(size * 0.58),
      }}
    >
      {points}
    </strong>
  );
}

/** Each floor stands a little off the one under it. */
const LEAN = [-5, 7, -3, 8, -5] as const;
/** Where a fallen floor lies: from the middle of the ground, and its turn. */
const FALLEN = [
  { x: -92, y: 0, turn: -6 },
  { x: 88, y: 14, turn: 13 },
  { x: -34, y: 58, turn: -17 },
  { x: 60, y: 104, turn: 26 },
  { x: -78, y: 138, turn: -34 },
] as const;

/** The character shrinks as its tower grows, so coin and all stay in the field. */
const SIZES = [
  { mascot: 164, coin: 92 },
  { mascot: 164, coin: 92 },
  { mascot: 156, coin: 88 },
  { mascot: 138, coin: 80 },
  { mascot: 116, coin: 72 },
  { mascot: 98, coin: 64 },
] as const;

const FLOOR =
  "box-border flex h-[44px] w-[210px] flex-none items-center justify-center gap-[13px] rounded-[12px]";

function Floor({
  index,
  fallen = false,
  fresh = false,
  className,
  style,
}: {
  index: number;
  fallen?: boolean;
  fresh?: boolean;
  className?: string | undefined;
  style?: CSSProperties;
}) {
  return (
    <span
      data-floor={index + 1}
      data-fresh={fresh ? "true" : "false"}
      className={cn(
        FLOOR,
        fallen
          ? "bg-[var(--look-wrong)]"
          : index % 2 === 0
            ? "bg-[var(--look-gold)]"
            : "bg-[var(--look-gold-deep)]",
        fresh && styles.drop,
        className,
      )}
      style={style}
    >
      {Array.from({ length: 5 }, (_, dot) => (
        <i
          key={dot}
          className="size-[9px] rounded-full bg-[var(--look-ink)] opacity-20"
        />
      ))}
    </span>
  );
}

/**
 * The run as a tower: a floor for every point it holds, and the team's
 * character on top holding the coin. The more it holds the more it sways.
 * When the run falls the floors lie red on the ground with the character
 * among them.
 *
 * What happened before this screen opened is drawn as it stands: a floor
 * drops, and a tower comes down, only in front of a room that saw it before.
 */
export function ComboTower({
  slot,
  floors,
  cleared,
  fallen = false,
  shaken = false,
  coin,
  stamp,
}: {
  slot: TeamSlot;
  /** One for every point (or, fallen, for every question it had taken). */
  floors: number;
  /** Questions this run has taken. */
  cleared: number;
  fallen?: boolean;
  /** The trick has just hit it. */
  shaken?: boolean;
  /** What the character holds up; nothing once the points are in the safe. */
  coin?: ReactNode;
  stamp?: ReactNode;
}) {
  const seen = useRef({ floors, before: floors, fallen, falling: false });
  if (seen.current.floors !== floors || seen.current.fallen !== fallen) {
    seen.current = {
      floors,
      before: seen.current.floors,
      fallen,
      falling: fallen && !seen.current.fallen,
    };
  }
  const { before, falling } = seen.current;
  const size = SIZES[Math.min(floors, SIZES.length - 1)]!;

  if (fallen) {
    const shown = Math.min(floors, FALLEN.length);
    return (
      <div
        data-testid="combo-ladder"
        data-cleared={cleared}
        data-fallen="true"
        data-falling={falling ? "true" : "false"}
        className="relative h-[390px] w-[400px] flex-none"
      >
        {Array.from({ length: shown }, (_, index) => {
          const spot = FALLEN[index]!;
          return (
            <Floor
              key={index}
              index={index}
              fallen
              className={cn("absolute left-1/2 -ml-[105px]", falling && styles.fall)}
              style={
                {
                  bottom: 22 + spot.y,
                  transform: `translateX(${spot.x}px) rotate(${spot.turn}deg)`,
                  "--from": `translate(${LEAN[index]}px, ${spot.y - index * 48}px)`,
                } as CSSProperties
              }
            />
          );
        })}
        <span
          className={cn(
            "absolute left-1/2 -ml-[66px] block size-[132px]",
            falling && styles.fall,
          )}
          style={
            {
              bottom: 22 + (shown > 1 ? 118 : shown > 0 ? 46 : 0),
              transform: "translateX(18px) rotate(14deg)",
              "--from": "translateY(-90px)",
            } as CSSProperties
          }
        >
          <TeamMascot slot={slot} pose="sad" className="size-full" />
        </span>
        {stamp && (
          <div className="absolute left-1/2 top-0 -translate-x-1/2">{stamp}</div>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="combo-ladder"
      data-cleared={cleared}
      data-fallen="false"
      data-falling="false"
      className={cn("relative w-[226px] flex-none pb-[18px]", shaken && stage.shake)}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-[10px] h-3 rounded-full bg-black/35"
      />
      <div
        className={cn(
          "relative flex flex-col items-center",
          coin && floors > 0 && styles.sway,
        )}
        style={
          {
            "--sway": `${floors * 0.5}deg`,
            "--sway-time": `${2.2 - floors * 0.22}s`,
          } as CSSProperties
        }
      >
        {coin}
        <span
          className={cn("block", coin && "-mt-1.5")}
          style={{ width: size.mascot, height: size.mascot }}
        >
          <TeamMascot
            slot={slot}
            pose={coin || floors > 0 ? "cheer" : "stand"}
            className="size-full"
          />
        </span>
        <span className="flex flex-col-reverse gap-1">
          {Array.from({ length: floors }, (_, index) => (
            <Floor
              key={index}
              index={index}
              fresh={index >= before}
              style={{ marginInlineStart: LEAN[index % LEAN.length] }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

/** The coin's size for a tower this high. */
export function comboCoinSize(floors: number): number {
  return SIZES[Math.min(floors, SIZES.length - 1)]!.coin;
}

export type ComboSafeState = "open" | "chained" | "shut";

/**
 * The safe beside the tower: open while the points may still be kept,
 * chained by «ورّطوهم» (the other team's character sits on it), and shut on
 * the points once they are kept.
 */
export function ComboSafe({
  state,
  slot,
  sitter = false,
  children,
}: {
  state: ComboSafeState;
  /** The playing team, on whose side it stands. */
  slot: TeamSlot;
  /** The other team's character is on top of it. */
  sitter?: boolean;
  /** What is written on the safe. */
  children?: ReactNode;
}) {
  return (
    <div
      data-testid="combo-safe"
      data-state={state}
      className="relative w-[150px] flex-none"
    >
      {sitter && (
        <span className="absolute inset-x-0 bottom-full -mb-1.5 mx-auto block size-[92px]">
          <TeamMascot
            slot={slot === "1" ? "2" : "1"}
            pose="cheer"
            className="size-full"
          />
        </span>
      )}
      <svg
        viewBox="0 0 130 120"
        aria-hidden
        className="block w-full overflow-visible"
        style={slot === "2" ? { transform: "scaleX(-1)" } : undefined}
        fill="none"
        stroke="var(--look-ink)"
        strokeWidth={5}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M22 104v11h16v-11M82 104v11h16v-11"
          fill="var(--look-purple)"
        />
        <rect
          x={8}
          y={10}
          width={104}
          height={96}
          rx={15}
          fill="var(--look-lavender)"
        />
        <rect
          x={21}
          y={23}
          width={78}
          height={70}
          rx={9}
          fill={state === "shut" ? "var(--look-right)" : "var(--look-ink)"}
        />
        {state === "open" && (
          <path
            d="M99 23l24-9v88l-24-9z"
            fill="var(--look-lavender-soft)"
          />
        )}
        {state === "chained" && (
          <>
            {["M6 26L114 96", "M114 26L6 96"].map((d) => (
              <g key={d}>
                <path d={d} strokeWidth={15} />
                <path
                  d={d}
                  stroke="var(--look-gold)"
                  strokeWidth={8}
                  strokeDasharray="9 13"
                />
              </g>
            ))}
            <path d="M50 55v-9a10 10 0 0 1 20 0v9" strokeWidth={6} />
            <rect
              x={40}
              y={53}
              width={40}
              height={32}
              rx={7}
              fill="var(--look-wrong)"
            />
          </>
        )}
      </svg>
      {children && (
        <span
          className={cn(
            "absolute left-[16%] top-[19%] flex h-[58%] w-[60%] items-center justify-center",
            slot === "2" && "left-[24%]",
          )}
        >
          {children}
        </span>
      )}
    </div>
  );
}
