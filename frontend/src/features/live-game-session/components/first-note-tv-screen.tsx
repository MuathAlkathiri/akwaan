"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  NavigatorCta,
  PlayField,
  PlayTopRow,
  TeamDot,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { PointChip } from "../match/components/stage/teams-stage";
import styles from "../match/components/stage/stage.module.css";
import {
  FIRST_NOTE_COPY,
  FIRST_NOTE_MAX_PLAYBACK_SECONDS,
  FIRST_NOTE_NAME,
  firstNoteSecondsLabel,
} from "../match/first-note.presentation";
import { DeciderHighlight } from "../match/components/stage/decider-highlight";
import { personPhrase, type PersonPhraseKind } from "../match/person-phrases";

/**
 * The clip's fifteen seconds as bars, one a second: the seconds a team asked
 * for in gold, the rest outlined. The same uneven skyline on every screen, so
 * a bid reads as «this much of the song» at a glance. Moving only while the
 * clip is actually playing.
 */
const SKYLINE = [19, 31, 24, 40, 29, 47, 35, 25, 42, 30, 50, 27, 38, 23, 34];

export function ClipBars({
  filled,
  size,
  live = false,
  className,
}: {
  /** How many of the fifteen seconds are bought. */
  filled: number;
  /** `bid` (the auction), `play` (answering), `steal`, `phone`. */
  size: "bid" | "play" | "steal" | "phone";
  /** The clip is playing: the gold bars move. */
  live?: boolean;
  className?: string;
}) {
  const box = {
    bid: { maxW: 780, h: "120px", gap: 9, bar: 38, border: 3, radius: 11 },
    play: { maxW: 998, h: "154px", gap: 12, bar: 49, border: 3, radius: 11 },
    steal: { maxW: 936, h: "144px", gap: 11, bar: 46, border: 3, radius: 11 },
    phone: {
      maxW: 328,
      h: "min(6.4dvh, 50px)",
      gap: 4,
      bar: 16,
      border: 2.4,
      radius: 5,
    },
  }[size];
  return (
    <div
      role="img"
      aria-label={`${firstNoteSecondsLabel(filled)} من ${FIRST_NOTE_MAX_PLAYBACK_SECONDS}`}
      data-testid="first-note-bars"
      data-filled={filled}
      dir="rtl"
      className={cn("flex w-full flex-none items-end justify-center", className)}
      style={{ maxWidth: box.maxW, height: box.h, gap: box.gap }}
    >
      {SKYLINE.map((height, index) => {
        const bought = index < filled;
        return (
          <i
            key={index}
            className={cn(
              "box-border block flex-1",
              bought
                ? "border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))]"
                : "border-[#9FB6C6] bg-white/55",
              bought && live && styles.bars,
            )}
            style={{
              maxWidth: box.bar,
              height: `${(height / 50) * 100}%`,
              borderWidth: box.border,
              borderStyle: "solid",
              borderRadius: box.radius,
              ...(bought && live
                ? {
                    transformOrigin: "50% 100%",
                    animationDelay: `${-((index * 13) % 7) / 10}s`,
                  }
                : {}),
            }}
          />
        );
      })}
    </div>
  );
}

/** «الفنان عبدالمجيد عبدالله»: the song's one clue, as a white chip. */
export function FirstNoteClueChip({
  label,
  clue,
}: {
  label?: string;
  clue: string;
}) {
  return (
    <div
      data-testid="first-note-clue"
      className="box-border flex max-w-full items-center gap-3.5 rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-6 pb-2 pt-1.5 text-[25px] font-bold leading-[38px] shadow-[4px_5px_0_hsl(var(--brand-navy))]"
    >
      {label && (
        <span className="flex-none text-[20px] font-medium text-brand-slate">
          <BidiText>{label}</BidiText>
        </span>
      )}
      <span className="min-w-0 truncate font-question">
        <BidiText>{clue}</BidiText>
      </span>
    </div>
  );
}

/** A team's line on the field with the acting player's character before it. */
export function FirstNoteWho({
  kind,
  name,
  avatarKey,
  slot,
}: {
  kind: PersonPhraseKind;
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <span
      data-testid="first-note-who"
      className="flex min-w-0 items-center justify-center gap-2"
    >
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={42} />
      <bdi className="truncate">{personPhrase(kind, name)}</bdi>
      <DeciderHighlight
        kind={kind}
        name={name}
        avatarKey={avatarKey}
        slot={slot}
      />
    </span>
  );
}

/** A bid as the room heard it, oldest first; every bid but the standing one struck. */
export interface FirstNoteBidChip {
  slot: TeamSlot;
  seconds: number;
  standing: boolean;
}

/** The auction's centre: the clue, the standing bid, its bars and the bids so far. */
export function FirstNoteBidCenter({
  clue,
  standing,
  bids,
}: {
  clue: ReactNode;
  /** The lowest bid so far; absent before the opening bid. */
  standing?: { seconds: number; teamName: string; slot: TeamSlot };
  bids: readonly FirstNoteBidChip[];
}) {
  return (
    <div
      data-testid="first-note-bid-center"
      className="flex w-full flex-col items-center gap-[18px]"
    >
      {clue}
      <div className="flex items-center gap-[26px]">
        <strong
          key={standing?.seconds ?? "none"}
          data-testid="first-note-standing-bid"
          className={cn(
            "box-border whitespace-nowrap rounded-[30px] border-4 border-[hsl(var(--brand-navy))] bg-white px-[34px] pb-5 text-[70px] font-bold leading-[100px] shadow-[7px_8px_0_hsl(var(--brand-navy))]",
            styles.inn,
          )}
        >
          {standing ? firstNoteSecondsLabel(standing.seconds) : "؟"}
        </strong>
        {standing && (
          <span className="flex flex-col items-start whitespace-nowrap text-[25px] font-bold leading-[38px]">
            <span className="flex items-center gap-[9px]">
              <TeamDot slot={standing.slot} size={17} />
              <bdi className="max-w-[260px] truncate">{standing.teamName}</bdi>
            </span>
            <span className="font-medium text-brand-slate">
              {FIRST_NOTE_COPY.ifRight(standing.seconds)}
            </span>
          </span>
        )}
      </div>
      <ClipBars filled={standing?.seconds ?? 0} size="bid" />
      {bids.length > 0 && (
        <ul
          aria-label="المزايدات"
          data-testid="first-note-bid-chips"
          className="m-0 flex list-none items-center gap-2.5 p-0"
        >
          {bids.map((bid, index) => (
            <li
              key={`${index}:${bid.seconds}`}
              data-standing={bid.standing ? "true" : "false"}
              className={cn(
                "flex items-center gap-2 rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-3.5 text-[20px] font-bold leading-[34px]",
                !bid.standing && "line-through opacity-60",
              )}
            >
              <TeamDot slot={bid.slot} size={14} />
              <span className="akwaan-numeral">{bid.seconds}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Answering or stealing: the clue or the stamp, the bought seconds, and the prize. */
export function FirstNotePlayCenter({
  top,
  filled,
  size,
  live,
  line,
}: {
  top: ReactNode;
  filled: number;
  size: "play" | "steal";
  live: boolean;
  line: string;
}) {
  return (
    <div
      data-testid="first-note-play-center"
      className="flex w-full flex-col items-center gap-7"
    >
      {top}
      <ClipBars filled={filled} size={size} live={live} />
      <strong
        data-testid="first-note-prize"
        className="rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-7 pb-1.5 pt-0.5 shadow-[4px_5px_0_hsl(var(--brand-navy))]"
        style={{
          fontSize: size === "play" ? 30 : 28,
          lineHeight: size === "play" ? "46px" : "44px",
        }}
      >
        <BidiText>{line}</BidiText>
      </strong>
    </div>
  );
}

/** «الفريق الثاني يسرقونها؟», stamped gold across the centre. */
export function FirstNoteStamp({
  children,
  tone = "gold",
  size = "md",
}: {
  children: ReactNode;
  tone?: "gold" | "white";
  /** `md`: the steal's question; `lg`: the song's title on the reveal. */
  size?: "md" | "lg";
}) {
  return (
    <strong
      data-testid="first-note-stamp"
      className={cn(
        "inline-block max-w-full -rotate-[4deg] whitespace-nowrap border-[hsl(var(--brand-navy))] font-bold",
        tone === "gold" ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
        size === "lg"
          ? "rounded-[28px] border-4 px-12 pb-4 pt-0.5 text-[74px] leading-[116px] shadow-[7px_8px_0_hsl(var(--brand-navy))]"
          : "rounded-2xl border-[3.5px] px-[26px] pb-2 pt-0.5 text-[38px] leading-[59px] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
        styles.stamp,
      )}
    >
      <bdi className="block truncate">{children}</bdi>
    </strong>
  );
}

/** The reveal's centre: the song, its clue, and who took the points. */
export function FirstNoteRevealCenter({
  title,
  clue,
  winner,
}: {
  title: string;
  clue?: string;
  /** The team that named it and its points; absent when nobody did. */
  winner?: { name: string; slot: TeamSlot; points: number };
}) {
  return (
    <div
      data-testid="first-note-reveal-center"
      className="flex w-full flex-col items-center gap-6"
    >
      <FirstNoteStamp tone={winner ? "gold" : "white"} size="lg">
        {title}
      </FirstNoteStamp>
      {clue && (
        <span className="font-question text-[26px] font-medium leading-[38px]">
          <BidiText>{clue}</BidiText>
        </span>
      )}
      {winner ? (
        <span
          data-testid="first-note-reveal-winner"
          className="flex items-center gap-3.5 text-[30px] font-bold leading-[44px]"
        >
          <TeamDot slot={winner.slot} size={18} />
          <bdi className="max-w-[420px] truncate">{winner.name}</bdi>
          <PointChip delta={winner.points} size="lg" />
        </span>
      ) : (
        <span
          data-testid="first-note-reveal-nobody"
          className="text-[28px] font-bold leading-[42px]"
        >
          {FIRST_NOTE_COPY.nobodyPoints}
        </span>
      )}
    </div>
  );
}

/**
 * «من أول نغمة» on the room's screen: the headline and the song's place in
 * the top row (the way on at its end after a reveal), the two teams at the
 * edges with their phones, and the moment in the middle.
 */
export function FirstNoteTvStage({
  scope,
  title,
  subtitle,
  titleSize = "xl",
  end,
  teams,
  center,
  rayColor,
  phase,
}: {
  scope?: string;
  title: string;
  subtitle?: string;
  titleSize?: "xl" | "lg";
  end?: ReactNode;
  teams: readonly [FieldTeam, FieldTeam];
  center: ReactNode;
  rayColor: string;
  phase: string;
}) {
  return (
    <section
      dir="rtl"
      data-testid="first-note-tv"
      data-phase={phase}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={FIRST_NOTE_NAME}
        title={title}
        titleSize={titleSize}
        {...(subtitle ? { subtitle: <BidiText>{subtitle}</BidiText> } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField
        columns
        teams={teams}
        rayColor={rayColor}
        center={
          <div className="flex w-full flex-col items-center justify-center px-2.5 pb-[18px] pt-3 text-center">
            {center}
          </div>
        }
      />
    </section>
  );
}

export { NavigatorCta };
