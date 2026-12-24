"use client";

import look from "@/components/look/look.module.css";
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
          className="akwaan-numeral absolute -translate-x-1/2 -translate-y-1/2 text-[31cqw] font-extrabold leading-none text-white [font-family:var(--look-number-font)]"
          style={{ left: `${(62 / 120) * 100}%`, top: `${(72 / 120) * 100}%` }}
        >
          {seconds}
        </strong>
      </div>
    </div>
  );
}

/** The burst's puffs around its middle: angle, distance and radius. */
const PUFFS = [
  [0, 92, 44],
  [38, 96, 40],
  [76, 90, 46],
  [115, 96, 41],
  [152, 92, 45],
  [190, 97, 39],
  [228, 91, 46],
  [266, 96, 40],
  [304, 92, 45],
  [335, 97, 38],
] as const;

const puff = ([angle, far, radius]: (typeof PUFFS)[number], scale: number) => ({
  cx: Math.round(150 + Math.cos((angle * Math.PI) / 180) * far * scale),
  cy: Math.round(150 + Math.sin((angle * Math.PI) / 180) * far * scale),
  r: Math.round(radius * scale),
});

/** «بوووم!»: a cloud of red and gold where the bomb went off. */
export function BoomBurst({
  size = 330,
  className,
}: {
  size?: number;
  className?: string;
}) {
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
        {/* The dark edge first, so the puffs read as one drawn cloud. */}
        <g fill={NAVY} stroke={NAVY} strokeWidth="12">
          {PUFFS.map((item) => (
            <circle key={item[0]} {...puff(item, 1)} />
          ))}
        </g>
        <g fill={CORAL}>
          <circle cx="150" cy="150" r="96" />
          {PUFFS.map((item) => (
            <circle key={item[0]} {...puff(item, 1)} />
          ))}
        </g>
        <g fill={GOLD}>
          <circle cx="150" cy="150" r="74" />
          {PUFFS.map((item) => (
            <circle key={item[0]} {...puff(item, 0.74)} />
          ))}
        </g>
      </svg>
      <strong
        className={cn(
          look.call,
          "absolute inset-0 flex -rotate-[7deg] items-center justify-center leading-none",
        )}
        style={{ fontSize: Math.round(size * 0.23) }}
      >
        بوووم!
      </strong>
    </div>
  );
}

/**
 * The answer over the picture: a gold chip, the way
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
        "box-border inline-block max-w-full break-words rounded-[20px] bg-[var(--look-gold)] text-center font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)]",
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
