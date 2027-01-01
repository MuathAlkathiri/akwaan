"use client";

import type { ReactNode } from "react";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";

const DOT: Record<TeamSlot, string> = {
  "1": "bg-team-1-base",
  "2": "bg-team-2-base",
};

function Dot({ slot, size }: { slot: TeamSlot; size: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "box-border flex-none rounded-full border-2 border-white/70",
        DOT[slot],
      )}
    />
  );
}

/**
 * The top of a play phone: a thin bar in the player's team colour, then
 * «أنت مع …» and the Match score, own team first. Everything under it is
 * cream — the phone is a controller, and the team colour says whose it is
 * without painting the page.
 *
 * Shared by every challenge played on phones; the challenge fills `children`.
 */
export function PhoneFrameHeader({
  teamName,
  slot,
  score,
  end,
  alone = false,
}: {
  teamName: string;
  slot: TeamSlot;
  /** The Match score, this phone's team first. */
  score?: { own: number; other: number; otherSlot: TeamSlot };
  /** A small control at the end of the row (the turn-alert switch). */
  end?: ReactNode;
  /** One player a side: the name is the player's own, not a team they are on. */
  alone?: boolean;
}) {
  return (
    <div data-testid="phone-frame-header" className="shrink-0">
      <div
        aria-hidden
        data-testid="phone-frame-bar"
        className={cn("h-1.5", DOT[slot])}
      />
      <header className="flex items-center justify-between gap-2.5 px-[18px] py-3 font-sans text-[color:var(--look-on)]">
        <strong className="flex min-w-0 items-center gap-[9px] text-[17px] font-normal leading-6 [font-family:var(--look-title-font)] min-[380px]:text-[19px]">
          <Dot slot={slot} size={16} />
          <span className="min-w-0 break-words">
            {!alone && "أنت مع "}
            <bdi>{teamName}</bdi>
          </span>
        </strong>
        <span className="flex flex-none items-center gap-2">
          {score && (
            <strong
              dir="ltr"
              data-testid="phone-frame-score"
              className="flex items-center gap-2 text-[18px] font-extrabold [font-family:var(--look-number-font)]"
            >
              <Dot slot={slot} size={14} />
              <span className="akwaan-numeral">
                {score.own} : {score.other}
              </span>
              <Dot slot={score.otherSlot} size={14} />
            </strong>
          )}
          {end}
        </span>
      </header>
    </div>
  );
}

/** The cream page under the header, holding whatever the challenge draws. */
export function PhoneFrameBody({
  children,
  tone = "white",
  className,
}: {
  children: ReactNode;
  /** `lavender` while a team waits for the screen (locked in). */
  tone?: "white" | "lavender";
  className?: string;
}) {
  return (
    <div
      data-testid="phone-frame-body"
      className={cn(
        look.light,
        "flex min-h-0 flex-1 flex-col font-play text-[hsl(var(--brand-navy))]",
        tone === "lavender"
          ? "bg-[var(--look-lavender-soft)]"
          : "bg-[var(--look-cream)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
