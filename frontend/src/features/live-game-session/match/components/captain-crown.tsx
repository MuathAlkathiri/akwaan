import { cn } from "@/lib/utils";

function CrownShape({ transform }: { transform?: string }) {
  return (
    <path
      transform={transform}
      d="M8 58L4 16l22 17L46 5l20 28 22-17-4 42z"
      fill="var(--look-gold)"
      stroke="var(--look-ink)"
      strokeWidth="8"
      strokeLinejoin="round"
    />
  );
}

/** The captain's crown beside words. */
export function CrownMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-1 0 94 63"
      aria-hidden
      className={cn("block h-5 w-auto flex-none", className)}
    >
      <CrownShape />
    </svg>
  );
}

/** On the captain's own phone while it waits. */
export function CaptainBadge({ className }: { className?: string }) {
  return (
    <p
      data-testid="captain-badge"
      className={cn(
        "m-0 inline-flex max-w-full flex-none items-center justify-center gap-2.5 rounded-full bg-[var(--look-surface-3)] px-6 text-[20px] font-bold leading-[clamp(34px,6cqh,42px)] text-white",
        className,
      )}
    >
      <CrownMark />
      شارة القائد معك
    </p>
  );
}

/**
 * Where a crown sits on each head, in the characters' own drawing units: the
 * middle of its foot. A team's character goes by its slot.
 */
const CROWN_PERCH: Record<string, readonly [number, number]> = {
  astronaut: [0, -244],
  alien: [0, -256],
  robot: [0, -230],
  planet: [0, -203],
  star: [0, -231],
  moon: [14, -262],
  rocket: [0, -224],
  ufo: [0, -232],
  comet: [0, -204],
  sun: [0, -198],
  satellite: [0, -213],
  nebula: [0, -193],
  "1": [0, -230],
  "2": [0, -256],
};

/**
 * The captain's crown, on the head. Drawn on the same board as the character
 * under it, so it stays there at every size the seat gives them.
 */
export function CaptainCrown({
  wearer,
  testId = "captain-crown",
}: {
  /** The character's key, or the team's slot for a team's own character. */
  wearer: string;
  testId?: string;
}) {
  const [x, y] = CROWN_PERCH[wearer] ?? CROWN_PERCH["1"];
  return (
    <svg
      viewBox="-140 -306 280 310"
      data-perch={`${x},${y}`}
      role="img"
      aria-label="القائد"
      data-testid={testId}
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <CrownShape
        transform={`translate(${x} ${y}) scale(0.8) translate(-46 -58)`}
      />
    </svg>
  );
}
