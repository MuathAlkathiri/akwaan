import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";

/** The red of a forbidden word or a blocked message, and of nothing else. */
export const TRAVEL_CALL_BLOCKED = "bg-[var(--look-wrong)] text-white";

/** Always drawn with the red, so colour never says it alone. */
export function TravelCallCross({ size }: { size: number }) {
  return (
    <svg
      data-testid="travel-call-cross"
      viewBox="0 0 26 26"
      width={size}
      height={size}
      aria-hidden
      className="flex-none"
    >
      <circle cx="13" cy="13" r="12" fill="white" />
      <path
        d="M9 9l8 8M17 9l-8 8"
        stroke="var(--look-wrong)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** One of the five messages: sealed in the team's colour, or still to send. */
export function TravelCallEnvelope({
  slot,
  sent,
  width,
}: {
  slot: TeamSlot;
  sent: boolean;
  width: number;
}) {
  return (
    <svg
      viewBox="0 0 46 32"
      width={width}
      height={(width * 32) / 46}
      aria-hidden
      data-sent={sent}
      className="block flex-none"
    >
      {sent ? (
        <g stroke="var(--look-ink)" strokeWidth="3">
          <rect x="2" y="2" width="42" height="28" rx="6" fill="white" />
          <path d="M4 5l19 14L42 5" fill="none" strokeLinejoin="round" />
          <circle
            cx="23"
            cy="19"
            r="5"
            fill={`hsl(var(--team-${slot}-base))`}
            strokeWidth="2.4"
          />
        </g>
      ) : (
        <rect
          x="2"
          y="2"
          width="42"
          height="28"
          rx="6"
          fill={`hsl(var(--team-${slot}-base) / 0.16)`}
          stroke={`hsl(var(--team-${slot}-base) / 0.75)`}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

/** A message as every screen draws it: the same for either team. */
export function TravelCallBubble({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <li
      className={cn(
        "box-border max-w-full flex-none self-start bg-[var(--look-lavender-soft)] font-question font-bold text-[color:var(--look-ink)] [direction:rtl] [overflow-wrap:anywhere]",
        className,
      )}
      style={{ borderRadius: "16px 4px 16px 16px" }}
    >
      <BidiText>{children}</BidiText>
    </li>
  );
}

/** The message that did not get through, struck through beside its cross. */
export function TravelCallStruck({
  children,
  size,
  className,
}: {
  children: ReactNode;
  size: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "box-border flex max-w-full items-center gap-2 self-start rounded-2xl font-bold [overflow-wrap:anywhere]",
        TRAVEL_CALL_BLOCKED,
        className,
      )}
    >
      <TravelCallCross size={size} />
      <span className="min-w-0">
        انحجبت: <s>{children}</s>
      </span>
    </span>
  );
}
