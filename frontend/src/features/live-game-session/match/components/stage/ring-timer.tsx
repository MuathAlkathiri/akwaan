"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import styles from "./stage.module.css";

/** The last stretch of a question, when the ring turns red. */
export const RING_TIMER_URGENT_SECONDS = 10;

const SIZES = {
  // The shared screen's face, between the two teams.
  tv: { box: 148, hole: 57, digits: "text-[62px]", border: 3, shadow: "5px 6px" },
  // A phone's, under its header.
  phone: { box: 96, hole: 35, digits: "text-[40px]", border: 3, shadow: "4px 5px" },
  // The play field's centre, large («مين أقرب» numbers).
  "tv-lg": { box: 190, hole: 68, digits: "text-[80px]", border: 3, shadow: "4px 5px" },
  // The play field's centre, above a track («بين مرساتين»).
  "tv-md": { box: 150, hole: 54, digits: "text-[63px]", border: 3, shadow: "4px 5px" },
  // The top row's end, when the centre holds a picture or a clip.
  "tv-sm": { box: 92, hole: 33, digits: "text-[39px]", border: 3, shadow: "4px 5px" },
  // The top row's end beside a count («أفضل 5»).
  "tv-xs": { box: 74, hole: 27, digits: "text-[31px]", border: 3, shadow: "4px 5px" },
  // A phone's, beside a line («أفضل 5»).
  "phone-sm": { box: 72, hole: 26, digits: "text-[30px]", border: 3, shadow: "4px 5px" },
} as const;

export type RingTimerSize = keyof typeof SIZES;

/**
 * The round timer every play screen shares: the seconds in the middle and the
 * time left as a gold arc around them. In the last ten seconds the arc turns
 * red; on a phone a wave also leaves it every second, on the shared screen it
 * beats once a second. The background around it never changes.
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
  const arc = urgent ? "hsl(var(--sem-error))" : "hsl(var(--brand-gold))";
  const style: CSSProperties = {
    width: spec.box,
    height: spec.box,
    borderWidth: spec.border,
    boxShadow: `${spec.shadow} 0 hsl(var(--brand-navy))`,
    background: `radial-gradient(circle, white 0 ${spec.hole}px, transparent ${spec.hole + 0.5}px), conic-gradient(${arc} ${share}%, white 0)`,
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
          "flex items-center justify-center rounded-full border-solid border-[hsl(var(--brand-navy))]",
          urgent &&
            (size === "phone" || size === "phone-sm"
              ? styles.tick
              : styles.timerBeat),
        )}
      >
        <strong
          className={cn(
            "akwaan-numeral font-play font-bold leading-none text-[hsl(var(--brand-navy))]",
            spec.digits,
          )}
        >
          {seconds}
        </strong>
      </div>
    </div>
  );
}
