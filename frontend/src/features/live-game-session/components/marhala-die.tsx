import { cn } from "@/lib/utils";

/** Where each number's dots stand, in a 100-wide face. */
const PIPS: Readonly<Record<number, readonly [number, number][]>> = {
  1: [[50, 50]],
  2: [
    [30, 30],
    [70, 70],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [30, 30],
    [70, 30],
    [30, 70],
    [70, 70],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [30, 26],
    [70, 26],
    [30, 50],
    [70, 50],
    [30, 74],
    [70, 74],
  ],
};

/** «المرحلة»'s die in the new look: a flat lavender face with ink dots. */
export function MarhalaDie({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const pips = PIPS[Math.min(6, Math.max(1, Math.round(value)))]!;
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      data-testid="die-face"
      data-value={value}
      className={cn("block", className)}
    >
      <rect width="100" height="100" rx="19" fill="var(--look-lavender)" />
      <rect width="100" height="92" rx="19" fill="var(--look-lavender-soft)" />
      {pips.map(([x, y]) => (
        <circle
          key={`${x}:${y}`}
          cx={x}
          cy={y - 3}
          r="9"
          fill="var(--look-ink)"
        />
      ))}
    </svg>
  );
}
