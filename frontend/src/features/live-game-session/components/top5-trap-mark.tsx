import type { TeamSlot } from "@/lib/team-identity";

/**
 * The trap, drawn: grey jaws with two eyes on a base in the colour of the team
 * that planted it (the game's red where the team is not said).
 *
 * The width is a default any stylesheet rule replaces; the height follows it.
 * Without one, an iPhone draws the trap as wide as its row, over the names
 * (playtest, 2027-01-02).
 */
export function Top5TrapMark({
  slot,
  label,
  className,
}: {
  slot?: TeamSlot;
  /** Said to a screen reader; without it the drawing is decoration. */
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 150"
      width={46}
      data-testid="top5-trap"
      {...(slot ? { "data-slot": slot } : {})}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
      className={className}
    >
      <g
        stroke="#1b173b"
        strokeWidth="8"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M22 112Q22 24 100 24T178 112L158 92 142 116 124 90 100 118 76 90 58 116 42 92Z"
          fill="#c9c6d6"
        />
        <path
          d="M12 112H188Q186 142 100 142T12 112Z"
          fill={slot ? `hsl(var(--team-${slot}-base))` : "var(--look-wrong)"}
        />
        <circle cx="68" cy="66" r="9" fill="#fff" />
        <circle cx="132" cy="66" r="9" fill="#fff" />
        <path d="M52 48l24 9M148 48l-24 9" fill="none" />
      </g>
    </svg>
  );
}
