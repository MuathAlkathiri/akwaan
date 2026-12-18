"use client";

import { cn } from "@/lib/utils";
import styles from "./stage.module.css";

const NAVY = "hsl(var(--brand-navy))";
const GOLD = "hsl(var(--brand-gold))";
const CORAL = "#FF7B6B";
/** The ring's circumference (r = 36). */
const RING = 2 * Math.PI * 36;

/**
 * «القنبلة»: a navy bomb whose face is its team's clock — the seconds in
 * white, and a ring of what is left of the team's budget. It sways while
 * calm; in a hurry (the last ten seconds) it shakes, its spark and ring turn
 * coral, and two waves ripple out from it. Nothing behind it changes colour.
 *
 * `size` is the drawing's box in px; the seconds scale with it.
 */
export function BombDial({
  seconds,
  share,
  size,
  hurry = false,
  still = false,
  label,
  className,
}: {
  seconds: number;
  /** 0..1: the share of the team's budget still left. */
  share: number;
  /** px, or `fill` to take its parent's box (a phone sizes it by height). */
  size: number | "fill";
  hurry?: boolean;
  /** No sway (a flying bomb keeps its own motion). */
  still?: boolean;
  /** The timer's spoken label; «باقي 32 ثانية» by default. */
  label?: string;
  className?: string;
}) {
  const accent = hurry ? CORAL : GOLD;
  const box = size === "fill" ? "100%" : size;
  return (
    <div
      className={cn("relative flex-none [container-type:size]", className)}
      style={{ width: box, height: box }}
    >
      {hurry &&
        // Two waves from the bomb's body, half a beat apart.
        [0, -0.5].map((delay) => (
          <span
            key={delay}
            aria-hidden
            data-testid="bomb-wave"
            className={cn("absolute", styles.wave)}
            style={{
              width: "78%",
              height: "78%",
              left: `${(62 / 120) * 100 - 39}%`,
              top: `${(72 / 120) * 100 - 39}%`,
              animationDelay: `${delay}s`,
            }}
          />
        ))}
      <div
        role="timer"
        aria-label={label ?? `باقي ${seconds} ثانية`}
        data-testid="bomb-dial"
        data-hurry={hurry ? "true" : "false"}
        data-urgency={
          seconds <= 0
            ? "expired"
            : seconds <= 5
              ? "critical"
              : hurry
                ? "warning"
                : "calm"
        }
        className={cn(
          "absolute inset-0",
          !still && (hurry ? styles.bombShake : styles.sway),
        )}
      >
        <svg
          viewBox="0 0 120 120"
          aria-hidden
          className="absolute inset-0 size-full overflow-visible"
        >
          <path
            d="M74 26Q84 10 98 14"
            fill="none"
            stroke={NAVY}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            className={styles.spark}
            d="M102 -2Q104 11 117 13Q104 15 102 28Q100 15 87 13Q100 11 102 -2Z"
            fill={accent}
            stroke={NAVY}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="56" y="20" width="24" height="16" rx="5" fill={NAVY} />
          <circle
            cx="62"
            cy="72"
            r="46"
            fill={NAVY}
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <circle
            cx="62"
            cy="72"
            r="36"
            fill="none"
            stroke="#3B3566"
            strokeWidth="6"
          />
          <circle
            cx="62"
            cy="72"
            r="36"
            fill="none"
            stroke={accent}
            strokeWidth="6"
            strokeDasharray={`${Math.max(0, Math.min(1, share)) * RING} 240`}
            strokeLinecap="round"
            transform="rotate(-90 62 72)"
          />
        </svg>
        <strong
          className="akwaan-numeral absolute -translate-x-1/2 -translate-y-1/2 font-play text-[31cqw] font-bold leading-none text-white"
          style={{ left: `${(62 / 120) * 100}%`, top: `${(72 / 120) * 100}%` }}
        >
          {seconds}
        </strong>
      </div>
    </div>
  );
}

/** «بوووم!»: a coral and gold burst where the bomb went off. */
export function BoomBurst({
  size = 330,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const outer =
    "M300.0 150.0L251.0 174.9L269.5 212.7L227.8 219.0L235.2 273.4L186.9 247.2L166.3 284.0L137.5 253.2L96.8 290.3L90.9 235.6L49.0 239.5L57.9 198.3L4.4 185.9L46.0 150.0L18.9 117.7L57.9 101.7L37.7 50.5L90.9 64.4L102.1 23.8L137.5 46.8L168.1 1.1L186.9 52.8L226.7 38.9L227.8 81.0L282.8 80.3L251.0 125.1Z";
  return (
    <div
      data-testid="bomb-boom"
      className={cn("relative", styles.boom, className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 300 300"
        aria-hidden
        className="size-full overflow-visible"
      >
        <path d={outer} transform="translate(7 9)" fill={NAVY} />
        <path
          d={outer}
          fill={CORAL}
          stroke={NAVY}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M259.8 172.3L219.0 186.4L222.3 220.3L188.3 217.9L175.4 259.1L145.5 227.9L116.1 244.9L104.1 213.1L61.3 218.4L77.3 178.3L49.6 158.6L73.6 134.5L50.9 97.7L94.1 95.6L100.4 62.2L132.3 74.0L156.4 38.2L176.2 76.5L209.3 68.5L211.8 102.4L254.4 109.4L227.7 143.3Z"
          fill={GOLD}
          stroke={NAVY}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <strong
        className="absolute inset-0 flex -rotate-[7deg] items-center justify-center font-play font-bold leading-none text-[hsl(var(--brand-navy))]"
        style={{ fontSize: Math.round(size * 0.19) }}
      >
        بوووم!
      </strong>
    </div>
  );
}

/**
 * The answer over the picture: a gold chip with two hard shadows, the way
 * the reveal of every phone challenge names the answer.
 */
export function AnswerChip({
  children,
  size = "lg",
  className,
}: {
  children: React.ReactNode;
  size?: "lg" | "md";
  className?: string;
}) {
  return (
    <strong
      data-testid="answer-chip"
      className={cn(
        "box-border inline-block max-w-full -rotate-[1.5deg] break-words rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-center font-play font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-purple)),10px_12px_0_hsl(var(--lobby-shadow-2))]",
        size === "lg"
          ? "px-10 pb-2 text-[46px] leading-[68px]"
          : "px-6 pb-1 text-[30px] leading-[46px]",
        className,
      )}
    >
      {children}
    </strong>
  );
}
