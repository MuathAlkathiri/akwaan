import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import styles from "./first-note.module.css";

/** A drawn vinyl record: dark, two grooves, a light on it and a pink heart. */
export function RecordDrawing({
  spinning = false,
  className,
}: {
  /** The clip is playing, or the clue has just been put up. */
  spinning?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      data-spinning={spinning ? "true" : "false"}
      className={cn("block flex-none", spinning && styles.spin, className)}
    >
      <circle cx="50" cy="50" r="49" fill="var(--look-ink)" />
      <g fill="none" stroke="var(--look-device-off)" strokeWidth="1.6">
        <circle cx="50" cy="50" r="41" />
        <circle cx="50" cy="50" r="33" />
        <circle cx="50" cy="50" r="25" />
      </g>
      <path
        d="M14 42A37 37 0 0 1 30 19M86 58A37 37 0 0 1 70 81"
        fill="none"
        stroke="var(--look-lavender)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="50" cy="50" r="17" fill="hsl(var(--team-2-base))" />
      <circle cx="50" cy="50" r="4.5" fill="var(--look-cream)" />
    </svg>
  );
}

/**
 * The song's one clue («الفنان عبدالمجيد عبدالله») on a gold plate with a
 * record beside it. The same plate stands on the room's screen and on every
 * phone for the whole song, so nobody has to remember it.
 */
export function FirstNoteClue({
  label,
  clue,
  size = "tv",
  spinning = false,
  nod,
  fresh = false,
}: {
  label?: string;
  clue: string;
  size?: "tv" | "phone";
  spinning?: boolean;
  /** How many bids so far: every new one nudges the plate. */
  nod?: number;
  /** This song has just begun (phones only; the TV stages its own moment). */
  fresh?: boolean;
}) {
  const phone = size === "phone";
  return (
    <div
      key={nod}
      data-testid="first-note-clue"
      className={cn(
        "box-border flex max-w-full items-center bg-[var(--look-gold)] text-start text-[color:var(--look-ink)]",
        phone
          ? "w-full flex-none gap-3 rounded-[18px] px-3.5 py-1.5"
          : "gap-4 rounded-[24px] px-6 py-2",
        nod ? styles.nod : undefined,
        fresh && styles.phoneFresh,
      )}
    >
      <RecordDrawing
        spinning={spinning || fresh}
        className={phone ? "size-[clamp(34px,6dvh,46px)]" : "size-[66px]"}
      />
      <span className="flex min-w-0 flex-col">
        {label && (
          <span
            className={cn(
              "font-bold",
              phone ? "text-[14px] leading-5" : "text-[19px] leading-6",
            )}
          >
            <BidiText>{label}</BidiText>
          </span>
        )}
        <span
          className={cn(
            "font-normal [font-family:var(--look-title-font)] [overflow-wrap:anywhere]",
            phone
              ? clue.length > 24
                ? "text-[18px] leading-[24px]"
                : "text-[23px] leading-[30px]"
              : clue.length > 30
                ? "line-clamp-2 text-[27px] leading-[34px]"
                : clue.length > 18
                  ? "text-[34px] leading-[44px]"
                  : "text-[42px] leading-[52px]",
          )}
        >
          <BidiText>{clue}</BidiText>
        </span>
      </span>
    </div>
  );
}
