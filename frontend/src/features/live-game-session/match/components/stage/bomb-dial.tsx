"use client";

import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";
import boom from "./bomb-stage.module.css";
import styles from "./stage.module.css";

const NAVY = "hsl(var(--brand-navy))";
const GOLD = "hsl(var(--brand-gold))";
const CORAL = "#FF7B6B";
/** The light edge that lifts the dark bomb off the charcoal page. */
const EDGE = "var(--look-cream)";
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
  /** No sway and no wave: it flies, or its clock is standing still. */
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
        !still &&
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
            stroke={EDGE}
            strokeWidth="11"
            strokeLinecap="round"
          />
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
          <rect
            x="56"
            y="20"
            width="24"
            height="16"
            rx="5"
            fill={NAVY}
            stroke={EDGE}
            strokeWidth="3"
          />
          <circle
            cx="62"
            cy="72"
            r="46"
            fill={NAVY}
            stroke={EDGE}
            strokeWidth="3.5"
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

/** The bomb alone, with no clock on it: who will hold it, before the start. */
export function BombMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="8 -4 112 124"
      aria-hidden
      data-testid="bomb-mark"
      className={cn("flex-none overflow-visible", className)}
    >
      <path
        d="M74 26Q84 10 98 14"
        fill="none"
        stroke={EDGE}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <g fill={NAVY} stroke={EDGE} strokeWidth="4">
        <rect x="56" y="20" width="24" height="16" rx="5" />
        <circle cx="62" cy="72" r="46" />
      </g>
      <path
        d="M74 26Q84 10 98 14"
        fill="none"
        stroke={NAVY}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M34 66a28 28 0 0 1 18 -20"
        fill="none"
        stroke={GOLD}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        className={styles.spark}
        d="M102 -2Q104 11 117 13Q104 15 102 28Q100 15 87 13Q100 11 102 -2Z"
        fill={GOLD}
        stroke={NAVY}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The fireball's layers, from the smoke behind to the light in the middle. */
const FIRE = [
  {
    fill: "#4B4466",
    puffs: [
      [244, 177, 40], [203, 226, 30], [138, 239, 46], [78, 211, 34], [52, 154, 40],
      [72, 96, 30], [128, 62, 46], [195, 70, 34], [240, 115, 40],
    ],
  },
  {
    fill: "#F0564A",
    puffs: [
      [220, 156, 42], [199, 196, 34], [155, 214, 46], [109, 202, 42], [82, 166, 34],
      [87, 122, 46], [121, 91, 42], [169, 88, 34], [208, 114, 46], [150, 150, 78],
    ],
  },
  {
    fill: "#F5A742",
    puffs: [
      [190, 170, 34], [163, 191, 28], [128, 187, 38], [106, 162, 34], [110, 130, 28],
      [137, 109, 38], [172, 113, 34], [194, 138, 28], [150, 150, 58],
    ],
  },
  {
    fill: "#FFE7AE",
    puffs: [
      [175, 155, 24], [162, 171, 30], [139, 172, 24], [125, 156, 30], [129, 136, 24],
      [149, 126, 30], [170, 135, 24], [150, 150, 38],
    ],
  },
] as const;

/** What flies out of it: angle, distance, length, thickness and colour. */
const SPARKS = [
  [12, 280, 22, 10, "#EFCF8E"],
  [58, 276, 14, 12, "#FF6B5E"],
  [97, 282, 24, 9, "#F7F4ED"],
  [141, 278, 13, 13, "#EFCF8E"],
  [188, 284, 20, 10, "#FF6B5E"],
  [229, 276, 15, 12, "#EFCF8E"],
  [268, 280, 26, 9, "#F7F4ED"],
  [312, 278, 14, 14, "#FF6B5E"],
  [338, 283, 18, 10, "#EFCF8E"],
] as const;

/** «بوووم!»: a soft ball of fire and smoke where the bomb went off. */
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
      className={cn("relative [container-type:inline-size]", className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 300 300"
        aria-hidden
        className="size-full overflow-visible"
      >
        {SPARKS.map(([angle, x, width, height, fill], index) => (
          <g key={angle} transform={`rotate(${angle} 150 150)`}>
            <rect
              className={boom.fly}
              style={{ animationDelay: `${index * 0.02}s` }}
              x={x}
              y={150 - height / 2}
              width={width}
              height={height}
              rx={height / 2}
              fill={fill}
            />
          </g>
        ))}
        {FIRE.map(({ fill, puffs }, index) => (
          <g
            key={fill}
            fill={fill}
            className={boom.puff}
            style={{ animationDelay: `${index * 0.06}s` }}
          >
            {puffs.map(([cx, cy, r]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
            ))}
          </g>
        ))}
      </svg>
      <span className="absolute inset-0 flex -rotate-[5deg] items-center justify-center">
        <strong
          className={cn(
            look.call,
            boom.word,
            "whitespace-nowrap text-[23cqw] leading-none",
          )}
        >
          بوووم!
        </strong>
      </span>
    </div>
  );
}

/** The same fire, small and still: where the bomb went off, in a list. */
export function BoomMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 300 300"
      width={size}
      height={size}
      aria-hidden
      data-testid="bomb-result-boom"
      className="flex-none"
    >
      {FIRE.map(({ fill, puffs }) => (
        <g key={fill} fill={fill}>
          {puffs.map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      ))}
    </svg>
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
