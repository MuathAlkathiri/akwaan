"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import styles from "./stage.module.css";

/** The last stretch of a question, when the ring turns red. */
export const RING_TIMER_URGENT_SECONDS = 10;

const SIZES = {
  // The shared screen's face, between the two teams.
  tv: { box: 148, hole: 61, digits: "text-[62px]" },
  // A phone's, under its header.
  phone: { box: 96, hole: 37, digits: "text-[40px]" },
  // The play field's centre, large («مين أقرب» numbers).
  "tv-lg": { box: 190, hole: 72, digits: "text-[80px]" },
  // The play field's centre, above a track («بين مرساتين»).
  "tv-md": { box: 150, hole: 58, digits: "text-[63px]" },
  // The top row's end, when the centre holds a picture or a clip.
  "tv-sm": { box: 92, hole: 35, digits: "text-[39px]" },
  // The top row's end beside a count («أفضل 5»).
  "tv-xs": { box: 74, hole: 29, digits: "text-[31px]" },
  // A phone's, beside a line («أفضل 5»).
  "phone-sm": { box: 72, hole: 28, digits: "text-[30px]" },
  // On the seam of a phone's question frame, over its own navy disc.
  seam: { box: 66, hole: 26, digits: "text-[25px]" },
} as const;

export type RingTimerSize = keyof typeof SIZES;

/**
 * The round timer every play screen shares: the seconds in the middle and the
 * time left as a gold arc around them. In the last ten seconds the arc turns
 * red; on a phone a wave also leaves it every second, on the shared screen it
 * beats once a second. Its own dark face reads on a light screen and a dark one.
 *
 * Presentation only — `seconds` and `fraction` come from the server's deadline.
 */
export function RingTimer({
  seconds,
  fraction,
  size,
  className,
  entering = false,
  urgentFrom = RING_TIMER_URGENT_SECONDS,
}: {
  seconds: number;
  /** 0–1: the share of the window still left. */
  fraction: number;
  size: RingTimerSize;
  className?: string;
  /** Scale in with the question (the shared screen's arrival). */
  entering?: boolean;
  /** The seconds from which the ring turns red; shorter windows go red later. */
  urgentFrom?: number;
}) {
  const spec = SIZES[size];
  const urgent = seconds > 0 && seconds <= urgentFrom;
  const share = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
  const arc = urgent ? "var(--look-low)" : "var(--look-gold)";
  const style: CSSProperties = {
    width: spec.box,
    height: spec.box,
    background: `radial-gradient(circle, var(--look-surface) 0 ${spec.hole}px, transparent ${spec.hole + 0.5}px), conic-gradient(${arc} ${share}%, var(--look-track) 0)`,
  };
  return (
    <div
      role="timer"
      aria-label={`باقي ${seconds} ثانية`}
      data-testid="ring-timer"
      data-urgent={urgent ? "true" : "false"}
      data-size={size}
      className={cn("flex-none", entering && styles.timerIn, className)}
    >
      <div
        // Keyed by the second, so the beat and the wave restart each second.
        key={urgent ? seconds : "calm"}
        style={style}
        className={cn(
          "flex items-center justify-center rounded-full",
          size === "seam" &&
            "m-[3px] outline outline-[3px] outline-[var(--look-ink)]",
          urgent &&
            (size === "phone" || size === "phone-sm" || size === "seam"
              ? styles.tick
              : styles.timerBeat),
        )}
      >
        <strong
          className={cn(
            "akwaan-numeral font-extrabold leading-none text-white [font-family:var(--look-number-font)]",
            spec.digits,
          )}
        >
          {seconds}
        </strong>
      </div>
    </div>
  );
}
