"use client";

import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { usePlaySound } from "./play-sound";
import styles from "./stage.module.css";

/** Results already cheered on this screen, so a re-render never cheers twice. */
const cheered = new Set<string>();

export function WinSound({ resultId }: { resultId: string }) {
  const play = usePlaySound();
  useEffect(() => {
    if (cheered.has(resultId)) return;
    cheered.add(resultId);
    play("win");
  }, [play, resultId]);
  return null;
}

export function Crown() {
  return (
    <svg
      width="76"
      height="56"
      viewBox="0 0 76 56"
      aria-hidden
      strokeLinejoin="round"
    >
      <path
        d="M6 16l15 14L38 5l17 25 15-14-3 36H9z"
        fill="var(--look-gold)"
        stroke="var(--look-ink)"
        strokeWidth="3.5"
      />
      <circle cx="38" cy="39" r="4.6" fill="#e0246f" />
      <circle cx="21" cy="41" r="3.4" fill="#2f63f0" />
      <circle cx="55" cy="41" r="3.4" fill="#2f63f0" />
    </svg>
  );
}

/** Where each piece comes to rest: scattered behind the result, never in a line. */
const CONFETTI = [
  { left: 8, top: 9, turn: 24, delay: 0, slot: "gold" },
  { left: 17, top: 27, turn: -18, delay: 380, slot: "1" },
  { left: 26, top: 40, turn: 40, delay: 120, slot: "mint" },
  { left: 38, top: 9, turn: 24, delay: 620, slot: "2" },
  { left: 49, top: 27, turn: -18, delay: 240, slot: "gold" },
  { left: 61, top: 0, turn: 0, delay: 500, slot: "coral" },
  { left: 72, top: 40, turn: 40, delay: 60, slot: "1" },
  { left: 83, top: 27, turn: -18, delay: 440, slot: "mint" },
  { left: 92, top: 0, turn: 0, delay: 200, slot: "2" },
] as const;

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-[5]">
      {CONFETTI.map((piece, index) => (
        <i
          key={index}
          className={cn(
            "absolute block h-[18px] w-[10px] rounded-[3px]",
            piece.slot === "gold"
              ? "bg-[hsl(var(--brand-gold))]"
              : piece.slot === "mint"
                ? "bg-[var(--look-lavender)]"
                : piece.slot === "coral"
                  ? "bg-[var(--look-low)]"
                  : piece.slot === "1"
                    ? "bg-team-1-base"
                    : "bg-team-2-base",
            styles.confetti,
          )}
          style={{
            left: `${piece.left}%`,
            top: `${piece.top}%`,
            rotate: `${piece.turn}deg`,
            animationDelay: `${piece.delay}ms`,
          }}
        />
      ))}
    </div>
  );
}
