import { cn } from "@/lib/utils";

/**
 * The shapes the public pages and the game share: cards, tags and pills.
 *
 * The new look is flat: a hairline and a soft shadow that lifts a card off a
 * light page, and no thick outline or hard offset shadow anywhere.
 *
 * They live here rather than in the home page because every screen uses the
 * same shapes, and a second copy is how two pages end up with two borders.
 */

/** The edge of a card, at the three sizes the pages use. */
export const STICKER = {
  /** Cards and section tags. */
  base: "border border-[color:var(--look-line)] shadow-[0_4px_18px_rgb(27_23_59/0.12)]",
  /** How-to-play cards, which sit slightly prouder of the page. */
  raised:
    "border border-[color:var(--look-line)] shadow-[0_8px_26px_rgb(27_23_59/0.16)]",
  /** Small ones: the question count, the join button, vote buttons. */
  small:
    "border border-[color:var(--look-line)] shadow-[0_2px_8px_rgb(27_23_59/0.12)]",
} as const;

/**
 * A section heading, tilted a degree or two.
 *
 * The tilt alternates in the design — purple leans one way, gold the other —
 * so it reads as placed by hand rather than as a template. The angle is part
 * of the identity, not decoration to drop on a narrow screen.
 */
export function SectionTag({
  tone,
  tilt = -2,
  children,
  className,
}: {
  tone: "purple" | "gold" | "white";
  /** Degrees. Negative leans right in RTL. */
  tilt?: number;
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    purple: "bg-[var(--look-purple)] text-white",
    gold: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
    white: "bg-white text-[hsl(var(--brand-navy))]",
  };

  return (
    <span
      style={{ transform: `rotate(${tilt}deg)` }}
      className={cn(
        "inline-flex min-h-16 items-center rounded-[14px] px-7",
        "text-h2 font-normal [font-family:var(--look-title-font)]",
        STICKER.base,
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * The primary action: a gold pill.
 *
 * One per screen. The identity has exactly one "press this" colour, and a
 * second gold pill in view is a second answer to what the player should do
 * next.
 */
export function GoldPill({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex min-h-[3.5rem] items-center justify-center rounded-full px-10",
        "text-h3 font-normal [font-family:var(--look-title-font)] sm:min-h-[4.25rem]",
        "border-0 bg-[var(--look-gold)] text-[color:var(--look-ink)]",
        "transition-transform duration-150 hover:-translate-y-0.5",
        // A disabled primary keeps its shape and loses the gold: it
        // still reads as the main action, so the player looks for what unlocks
        // it rather than for a different button.
        "disabled:translate-y-0 disabled:bg-[#E9E6F2] disabled:text-brand-plum disabled:shadow-none",
        className,
      )}
    >
      {children}
    </button>
  );
}

/**
 * A small gold pill that says something rather than does something — the
 * challenge name under a world. Not a button, and never styled like one.
 */
export function ChallengePill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex min-h-[1.625rem] items-center gap-1.5 whitespace-nowrap rounded-full bg-[hsl(var(--brand-gold))] px-3 text-small font-bold text-[hsl(var(--brand-navy))]">
      <Spark className="size-2.5 shrink-0" />
      {children}
    </span>
  );
}

/**
 * The four-pointed spark from the logo.
 *
 * It is the one ornament the identity repeats, so it is drawn once from the
 * same path the design uses and scaled by its container.
 */
export function Spark({
  className,
  fill = "hsl(var(--brand-navy))",
  outlined = false,
}: {
  className?: string;
  fill?: string;
  /** Drawn with the navy line around it, as the stickers wear it. */
  outlined?: boolean;
}) {
  return (
    <svg
      viewBox={outlined ? "-12 -12 24 24" : "-10 -10 20 20"}
      aria-hidden="true"
      className={className}
    >
      <path
        d="M0 -10 Q1.8 -1.8 10 0 Q1.8 1.8 0 10 Q-1.8 1.8 -10 0 Q-1.8 -1.8 0 -10Z"
        fill={fill}
        {...(outlined
          ? {
              stroke: "hsl(var(--brand-navy))",
              strokeWidth: 1.6,
              strokeLinejoin: "round" as const,
            }
          : {})}
      />
    </svg>
  );
}
