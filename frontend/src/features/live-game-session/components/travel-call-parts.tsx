import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";

/** The coral of a forbidden word or a blocked message, and of nothing else. */
export const TRAVEL_CALL_BLOCKED = "bg-[#FF7B6B]";

/** Always drawn with the coral, so colour never says it alone. */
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
      <circle
        cx="13"
        cy="13"
        r="11.5"
        fill="#fff"
        stroke="hsl(var(--brand-navy))"
        strokeWidth="2.4"
      />
      <path
        d="M9 9l8 8M17 9l-8 8"
        stroke="hsl(var(--brand-navy))"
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
        <g stroke="hsl(var(--brand-navy))" strokeWidth="3">
          <rect x="2" y="2" width="42" height="28" rx="6" fill="#fff" />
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
          fill="none"
          stroke="#4A5468"
          strokeWidth="2.4"
          strokeDasharray="5 5"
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
        "box-border max-w-full flex-none self-start border-[2.5px] border-[hsl(var(--brand-navy))] bg-[#EFECF8] font-question font-bold [direction:rtl] [overflow-wrap:anywhere]",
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
        "box-border flex max-w-full items-center gap-2 self-start rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] font-bold [overflow-wrap:anywhere]",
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
