"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { UnderlinedWord } from "../match/components/key-word-title";
import { RingTimer } from "../match/components/stage/ring-timer";
import { UnderlinedTitle } from "../match/components/underlined-title";
import {
  FieldTurnStatus,
  NavigatorCta,
  PlayField,
  PlayTopRow,
  TeamDot,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { PointChip } from "../match/components/stage/teams-stage";
import { useStageGlow } from "../match/components/stage/stage-context";
import styles from "../match/components/stage/stage.module.css";
import {
  FIRST_NOTE_COPY,
  FIRST_NOTE_MAX_PLAYBACK_SECONDS,
  FIRST_NOTE_NAME,
  firstNoteSecondsLabel,
} from "../match/first-note.presentation";
import type { PersonPhraseKind } from "../match/person-phrases";
import { RecordDrawing } from "./first-note-clue";
import note from "./first-note.module.css";

/**
 * The clip's fifteen seconds as bars, one a second: the seconds a team asked
 * for in gold, the rest faint. The same uneven skyline on every screen, so
 * a bid reads as «this much of the song» at a glance. Moving only while the
 * clip is actually playing.
 */
const SKYLINE = [19, 31, 24, 40, 29, 47, 35, 25, 42, 30, 50, 27, 38, 23, 34];

export function ClipBars({
  filled,
  size,
  live = false,
  locked,
  className,
}: {
  /** How many of the fifteen seconds are bought. */
  filled: number;
  size: "tv" | "phone";
  /** The clip is playing: the gold bars move. */
  live?: boolean;
  /** From this second up nobody may bid any more: those bars nearly go. */
  locked?: number;
  className?: string;
}) {
  const phone = size === "phone";
  return (
    <div
      role="img"
      aria-label={`${firstNoteSecondsLabel(filled)} من ${FIRST_NOTE_MAX_PLAYBACK_SECONDS}`}
      data-testid="first-note-bars"
      data-filled={filled}
      dir="rtl"
      className={cn(
        "flex w-full flex-none items-end justify-center",
        phone ? "h-[clamp(34px,8dvh,64px)] gap-[5px]" : "h-[116px] gap-2.5",
        className,
      )}
    >
      {SKYLINE.map((height, index) => {
        const bought = index < filled;
        return (
          <i
            key={index}
            data-bought={bought ? "true" : "false"}
            {...(!bought && locked !== undefined && index + 1 >= locked
              ? { "data-locked": "true" }
              : {})}
            className={cn(
              "block flex-1 rounded-full",
              note.bar,
              bought
                ? "bg-[var(--look-gold)]"
                : locked !== undefined && index + 1 >= locked
                  ? "bg-white/10"
                  : "bg-white/25",
              bought && live && styles.bars,
            )}
            style={{
              height: `${(height / 50) * 100}%`,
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

/** «7 ثواني» with its number large; «ثانية» and «ثانيتين» carry none. */
function SecondsValue({ seconds, phone }: { seconds: number; phone: boolean }) {
  const label = firstNoteSecondsLabel(seconds);
  const number = label.match(/^\d+/)?.[0];
  const word = number ? label.slice(number.length).trim() : label;
  return (
    <>
      {number && (
        <span
          className={cn(
            "font-extrabold leading-none [font-family:var(--look-number-font)]",
            phone ? "text-[clamp(34px,6.4dvh,52px)]" : "text-[92px]",
          )}
        >
          {number}
        </span>
      )}
      {number ? " " : null}
      <span
        className={cn(
          number
            ? phone
              ? "text-[clamp(20px,3.4dvh,27px)]"
              : "text-[46px]"
            : phone
              ? "text-[clamp(28px,5dvh,42px)]"
              : "text-[68px]",
        )}
      >
        {word}
      </span>
    </>
  );
}

/**
 * How much of the song is asked for: the seconds, their bars, and what a right
 * answer pays. One shape on the room's screen and on every phone (there, on a
 * small dark screen of its own).
 */
export function FirstNoteCounter({
  seconds,
  size = "tv",
  live = false,
  line,
  bars,
  tight = false,
  valueTestId = "first-note-counter-value",
}: {
  /** Absent before the opening bid: «؟». */
  seconds?: number;
  size?: "tv" | "phone";
  live?: boolean;
  line?: ReactNode;
  /** The bars, when they can be dragged. */
  bars?: ReactNode;
  /** Lower bars, when a call stands above them. */
  tight?: boolean;
  valueTestId?: string;
}) {
  const phone = size === "phone";
  return (
    <div
      data-testid="first-note-counter"
      className={cn(
        "flex w-full flex-col items-center",
        phone
          ? "gap-[clamp(3px,0.9dvh,8px)]"
          : cn("max-w-[540px]", tight ? "gap-2" : "gap-3.5"),
      )}
    >
      <strong
        key={seconds ?? "none"}
        data-testid={valueTestId}
        className={cn(
          "flex items-baseline justify-center whitespace-nowrap font-normal text-white [font-family:var(--look-title-font)]",
          phone
            ? "min-h-[clamp(36px,7dvh,56px)] gap-1.5"
            : "min-h-[100px] gap-3",
          !phone && styles.inn,
        )}
      >
        {seconds === undefined ? (
          <span className={phone ? "text-[44px]" : "text-[84px] leading-none"}>
            ؟
          </span>
        ) : (
          <SecondsValue seconds={seconds} phone={phone} />
        )}
      </strong>
      {bars ?? (
        <ClipBars
          filled={seconds ?? 0}
          size={size}
          live={live}
          {...(tight ? { className: "h-[84px]" } : {})}
        />
      )}
      {line}
    </div>
  );
}

/** «لو صح 9 نقاط», its points in gold. */
export function FirstNotePrize({
  text,
  size = "tv",
  testId,
}: {
  text: string;
  size?: "tv" | "phone";
  testId?: string;
}) {
  // «… لو صح 9 نقاط»: gold from what follows «صح».
  const at = text.lastIndexOf("صح ") + 3;
  return (
    <span
      {...(testId ? { "data-testid": testId } : {})}
      className={cn(
        "text-center font-play font-bold text-[color:var(--look-lavender)] [text-wrap:balance]",
        size === "phone"
          ? "text-[clamp(14px,2.2dvh,17px)] leading-[1.45]"
          : "text-[26px] leading-[38px]",
      )}
    >
      <BidiText>{text.slice(0, at)}</BidiText>
      <span className="text-[color:var(--look-gold)]">
        <BidiText>{text.slice(at)}</BidiText>
      </span>
    </span>
  );
}

/** A team's line on the field with the acting player's character before it. */
export function FirstNoteWho(props: {
  kind: PersonPhraseKind;
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <span data-testid="first-note-who" className="flex min-w-0 justify-center">
      <FieldTurnStatus {...props} />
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
  fresh = false,
}: {
  clue: ReactNode;
  /** The lowest bid so far; absent before the opening bid. */
  standing?: { seconds: number; teamName: string; slot: TeamSlot };
  bids: readonly FirstNoteBidChip[];
  /** This song has just begun: the clue takes the middle first. */
  fresh?: boolean;
}) {
  return (
    <div
      data-testid="first-note-bid-center"
      className={cn(
        "relative flex w-full flex-col items-center gap-3.5",
        fresh && note.fresh,
      )}
    >
      {fresh && (
        <>
          <strong
            className={cn(
              look.call,
              note.shout,
              "absolute inset-x-0 -top-7 z-[2] text-[58px] leading-[80px]",
            )}
          >
            انتبهوا <UnderlinedWord>للتلميح!</UnderlinedWord>
          </strong>
          <span
            aria-hidden
            className={cn(
              note.bigRecord,
              "absolute left-1/2 top-[62px] z-[1] -translate-x-1/2",
            )}
          >
            <RecordDrawing spinning className="size-[230px]" />
          </span>
        </>
      )}
      <div
        className={cn("flex max-w-full justify-center", fresh && note.plate)}
      >
        {clue}
      </div>
      <div
        className={cn(
          "flex w-full flex-col items-center gap-3",
          fresh && note.after,
        )}
      >
        <FirstNoteCounter
          {...(standing ? { seconds: standing.seconds } : {})}
          valueTestId="first-note-standing-bid"
          {...(standing
            ? {
                line: (
                  <span className="flex max-w-full items-center justify-center gap-4">
                    <span className="flex min-w-0 items-center gap-2 text-[22px] font-bold leading-[38px]">
                      <TeamDot slot={standing.slot} size={16} />
                      <bdi className="max-w-[240px] truncate">
                        {standing.teamName}
                      </bdi>
                    </span>
                    <FirstNotePrize
                      text={FIRST_NOTE_COPY.ifRight(standing.seconds)}
                    />
                  </span>
                ),
              }
            : {})}
        />
        {bids.length > 0 && (
          <ul
            aria-label="المزايدات"
            data-testid="first-note-bid-chips"
            className="m-0 flex max-w-full list-none flex-wrap items-center justify-center gap-2 p-0"
          >
            {bids.map((bid, index) => (
              <li
                key={`${index}:${bid.seconds}`}
                data-standing={bid.standing ? "true" : "false"}
                className={cn(
                  "min-w-[54px] rounded-full px-3.5 text-center text-[22px] font-extrabold leading-[34px] [font-family:var(--look-number-font)]",
                  bid.slot === "1"
                    ? "bg-team-1-fill text-team-1-fill-foreground"
                    : "bg-team-2-fill text-team-2-fill-foreground",
                  !bid.standing && "line-through opacity-55",
                )}
              >
                {bid.seconds}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Answering or stealing: the clue, the steal's call, the bought seconds, and the prize. */
export function FirstNotePlayCenter({
  clue,
  clock,
  call,
  filled,
  live,
  line,
}: {
  clue: ReactNode;
  /** The minute, once the clip has been played. */
  clock?: { seconds: number; fraction: number };
  /** «الفريق الثاني يسرقونها؟», on a steal. */
  call?: ReactNode;
  filled: number;
  live: boolean;
  line: string;
}) {
  return (
    <div
      data-testid="first-note-play-center"
      className={cn(
        "flex w-full flex-col items-center",
        call ? "gap-2" : "gap-3.5",
      )}
    >
      {/* Beside the plate, out of the column: it may not push the counter down. */}
      <div className="relative flex max-w-full justify-center">
        {clue}
        {clock && (
          <span className="absolute start-full top-1/2 ms-6 -translate-y-1/2">
            <RingTimer size="tv-md" {...clock} />
          </span>
        )}
      </div>
      {call}
      <FirstNoteCounter
        seconds={filled}
        live={live}
        tight={Boolean(call)}
        line={<FirstNotePrize text={line} testId="first-note-prize" />}
      />
    </div>
  );
}

/** «الفريق الثاني يسرقونها؟», called across the centre. */
export function FirstNoteStamp({ children }: { children: string }) {
  return (
    <strong
      data-testid="first-note-stamp"
      className={cn(
        look.call,
        note.pop,
        "max-w-full text-[40px] leading-[56px] [overflow-wrap:anywhere]",
      )}
    >
      <UnderlinedTitle text={children} tone="gold" />
    </strong>
  );
}

/** The song's name, whole: a long one gets smaller before it gets a line. */
function titleSize(title: string): string {
  if (title.length <= 14) return "text-[74px] leading-[96px]";
  if (title.length <= 26) return "text-[50px] leading-[66px]";
  return "text-[36px] leading-[50px]";
}

/** The reveal's centre: the song, its clue, and who took the points. */
export function FirstNoteRevealCenter({
  title,
  clue,
  winner,
}: {
  title: string;
  clue?: ReactNode;
  /** The team that named it and its points; absent when nobody did. */
  winner?: { name: string; slot: TeamSlot; points: number };
}) {
  return (
    <div
      data-testid="first-note-reveal-center"
      className="flex w-full flex-col items-center gap-5"
    >
      <strong
        data-testid="first-note-stamp"
        className={cn(
          note.pop,
          "box-border max-w-full rounded-[30px] px-11 pb-1.5 pt-4 font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)] [overflow-wrap:anywhere] [text-wrap:balance]",
          titleSize(title),
          winner ? "bg-[var(--look-gold)]" : "bg-[var(--look-cream)]",
        )}
      >
        <BidiText>{title}</BidiText>
      </strong>
      {clue}
      {winner ? (
        <span
          data-testid="first-note-reveal-winner"
          className="flex max-w-full items-center gap-3.5 text-[30px] font-normal leading-[44px] [font-family:var(--look-title-font)]"
        >
          <TeamDot slot={winner.slot} size={18} />
          <bdi className="min-w-0 truncate">{winner.name}</bdi>
          <PointChip delta={winner.points} size="lg" />
        </span>
      ) : (
        <span
          data-testid="first-note-reveal-nobody"
          className="text-[28px] font-normal leading-[42px] text-[color:var(--look-on-soft)] [font-family:var(--look-title-font)]"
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
  titleSize: size = "xl",
  end,
  teams,
  center,
  rayColor,
  phase,
  clueMoment = false,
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
  /** A song has just begun: the clue is shown large first. */
  clueMoment?: boolean;
}) {
  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid="first-note-tv"
      data-phase={phase}
      data-clue-moment={clueMoment ? "true" : "false"}
      className={cn(
        "relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play",
        clueMoment && note.freshStage,
      )}
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={FIRST_NOTE_NAME}
        title={<UnderlinedTitle text={title} />}
        titleSize={size}
        {...(subtitle ? { subtitle: <BidiText>{subtitle}</BidiText> } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField
        teams={teams}
        rayColor={rayColor}
        center={
          <div className="flex w-full flex-col items-center justify-center px-1 pb-4 pt-2 text-center">
            {center}
          </div>
        }
      />
    </LookStage>
  );
}

export { NavigatorCta };
