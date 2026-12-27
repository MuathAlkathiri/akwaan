"use client";

import { useContext, type CSSProperties, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { WorldRays } from "@/components/akwaan/world-rays";
import type { LookPose } from "@/components/look/look-character";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { NextArrow } from "./drawn-phone";
import {
  DeciderHighlight,
  useHasDeciderSlot,
  type Decider,
} from "./decider-highlight";
import { TitleText } from "../key-word-title";
import { personPhrase, type PersonPhraseKind } from "../../person-phrases";
import { PlayerAvatar } from "./player-badge";
import { ChallengeAbortSlotContext } from "./stage-context";
import { TeamMascot } from "./team-mascot";
import styles from "./stage.module.css";

/** A team name the field can hold on one line at its full size. */
const SHORT_NAME = 12;

/**
 * The row above a play field: the Scope and the challenge (and how far in) at
 * the start, the screen's headline in the middle, and whatever the moment
 * needs at the end — a line of rules, a timer, the way on. The host's way back
 * to the board sits at the very end when the stage lends one.
 */
export function PlayTopRow({
  scope,
  challengeName,
  progress,
  title,
  question = false,
  titleSize = "lg",
  subtitle,
  end,
  sideWidth = 220,
}: {
  scope?: string;
  challengeName: string;
  /** «السؤال 2 من 3»: which question, of how many. */
  progress?: { current: number; total: number };
  title: ReactNode;
  /** The title is the question itself, so it wears the question face. */
  question?: boolean;
  /** `lg` while a question is asked (46px), `md` on a reveal (40px), `sm` for a long one; `xl` (50px) for a short headline over a subtitle. */
  titleSize?: "xl" | "lg" | "md" | "sm";
  /** A line under the title: «الفيلم 2 من 3». */
  subtitle?: ReactNode;
  end?: ReactNode;
  /** The two side columns' width: 220 for «مين أقرب», 250 for «القنبلة». */
  sideWidth?: number;
}) {
  const abort = useContext(ChallengeAbortSlotContext);
  return (
    <div
      data-testid="play-top-row"
      className="mx-auto box-border grid w-full max-w-[1376px] items-center gap-5 px-8 pb-4 pt-3.5"
      style={{
        gridTemplateColumns: `minmax(0, ${sideWidth}px) minmax(0, 1fr) minmax(0, ${sideWidth}px)`,
      }}
    >
      <div className="flex min-w-0 flex-col items-start gap-2">
        {scope && (
          <span
            data-testid="play-scope"
            className="max-w-full truncate rounded-full bg-[var(--look-purple)] px-[18px] text-[20px] font-normal leading-9 text-white [font-family:var(--look-title-font)]"
          >
            <BidiText>{scope}</BidiText>
          </span>
        )}
        <span className="flex items-center gap-3 whitespace-nowrap font-play text-[18px] font-medium leading-[26px] text-[color:var(--look-on-soft)]">
          {challengeName}
          {progress && (
            <span
              role="img"
              aria-label={`السؤال ${progress.current} من ${progress.total}`}
              data-testid="play-progress"
              className="flex gap-[5px]"
            >
              {Array.from({ length: progress.total }, (_unused, index) => (
                <i
                  key={index}
                  className={cn(
                    "block h-2 w-[30px] rounded-[9px]",
                    index < progress.current
                      ? "bg-[var(--look-gold-deep)]"
                      : "bg-[color-mix(in_srgb,var(--look-on)_18%,transparent)]",
                  )}
                />
              ))}
            </span>
          )}
        </span>
      </div>
      <div className="min-w-0 text-center">
        <h1
          data-testid="play-title"
          className={cn(
            "m-0 text-center text-[color:var(--look-on)] [overflow-wrap:anywhere] [text-wrap:balance]",
            question ? "font-question font-bold" : "font-normal [font-family:var(--look-title-font)]",
            titleSize === "xl"
              ? "text-[50px] leading-[71px]"
              : titleSize === "lg"
                ? "text-[44px] leading-[60px]"
                : titleSize === "md"
                  ? "text-[38px] leading-[54px]"
                  : "text-[32px] leading-[46px]",
          )}
        >
          {typeof title === "string" ? <TitleText>{title}</TitleText> : title}
        </h1>
        {subtitle && (
          <span
            data-testid="play-subtitle"
            className="mt-0.5 block font-play text-[22px] font-medium leading-[34px] text-[color:var(--look-on-soft)]"
          >
            {subtitle}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col items-end justify-center gap-2">
        {end}
        {abort}
      </div>
    </div>
  );
}

/** One team on the play field. */
export interface FieldTeam {
  id: string;
  name: string;
  slot: TeamSlot;
  /** The line under the name: «ينتظرون», «الدور على سارة», a point chip. */
  status: ReactNode;
  /** The team's drawn phone, already in its state. */
  phone: ReactNode;
  /** The team in play: its phone stands higher out of the field's foot. */
  raised?: boolean;
  /** Drawn above the phone (the bomb over the holder's phone). */
  above?: ReactNode;
  /** Extra classes on the phone's holder (a shake, a rise). */
  phoneClassName?: string;
  phoneStyle?: CSSProperties;
  /** Drawn across the top of the team's side (its cards in «أفضل 5»). */
  top?: ReactNode;
  /** Drawn before the name instead of the team's dot (a team's X or O). */
  badge?: ReactNode;
  /**
   * What stands under the name instead of the team's character: `null` for
   * nothing (the character is elsewhere — climbing «الكومبو»'s ladder).
   */
  mascot?: ReactNode;
}

/**
 * The field a play screen stands on: the World's light from the top row to the foot of the screen, each team's name and character at its own
 * edge with its drawn phone rising out of the foot beside it, and the moment
 * itself in the middle. The first team is on the right, the second on the
 * left. Built for every challenge played on phones.
 */
export function PlayField({
  teams,
  center,
  rayColor,
  overlay,
  label = "الفريقين",
  columns = false,
  columnWidth,
  className,
}: {
  teams: readonly [FieldTeam, FieldTeam];
  center?: ReactNode;
  rayColor: string;
  /** Drawn over the whole field (a flight path, a burst). */
  overlay?: ReactNode;
  label?: string;
  /**
   * Each team as one narrow column — name, status, phone, no character — so
   * the centre gets the width (a ladder of clues in «القطها»).
   */
  columns?: boolean;
  /** With `columns`: each team column's width (214 by default). */
  columnWidth?: number;
  className?: string;
}) {
  const [first, second] = teams;
  if (columns) {
    return (
      <section
        aria-label={label}
        data-testid="play-field"
        data-layout="columns"
        className={cn(
          "relative isolate min-h-0 flex-1 overflow-hidden",
          className,
        )}
      >
        <WorldRays color={rayColor} centerY="44%" className="-z-10" />
        <div className="absolute inset-0 mx-auto box-border flex max-w-[1420px] gap-3.5 px-[22px]">
          <FieldColumn team={first} width={columnWidth} />
          <div className="flex min-w-0 flex-1 items-center justify-center self-stretch">
            {center}
          </div>
          <FieldColumn team={second} width={columnWidth} />
        </div>
        {overlay}
      </section>
    );
  }
  return (
    <section
      aria-label={label}
      data-testid="play-field"
      className={cn(
        "relative isolate min-h-0 flex-1 overflow-hidden",
        className,
      )}
    >
      <WorldRays color={rayColor} centerY="44%" className="-z-10" />
      <div className="absolute inset-0 mx-auto box-border flex max-w-[1420px] gap-3.5 px-[22px]">
        <div className="relative flex w-[388px] flex-none items-stretch justify-start gap-2.5">
          {first.top}
          <FieldPlate team={first} />
          <FieldPhone team={first} />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center self-stretch">
          {center}
        </div>
        <div className="relative flex w-[388px] flex-none items-stretch justify-end gap-2.5">
          {second.top}
          <FieldPhone team={second} />
          <FieldPlate team={second} />
        </div>
      </div>
      {overlay}
    </section>
  );
}

function FieldPhone({ team }: { team: FieldTeam }) {
  return (
    <div
      data-testid={`play-field-phone-${team.slot}`}
      data-raised={team.raised ? "true" : "false"}
      className={cn(
        // Moved, not re-laid: a margin here re-laid the whole field each frame.
        "relative -mb-11 self-end transition-[translate] duration-300 motion-reduce:transition-none",
        team.raised ? "[translate:0_0]" : "[translate:0_48px]",
        team.phoneClassName,
      )}
      style={team.phoneStyle}
    >
      {team.phone}
      {team.above && (
        <div className="absolute left-1/2 top-[-118px] z-[3] -translate-x-1/2">
          {team.above}
        </div>
      )}
    </div>
  );
}

function FieldColumn({ team, width }: { team: FieldTeam; width?: number }) {
  const long = team.name.length > SHORT_NAME;
  return (
    <div
      data-testid={`play-field-team-${team.slot}`}
      data-team-id={team.id}
      className="flex w-[214px] flex-none flex-col items-center justify-end text-center"
      style={width ? { width } : undefined}
    >
      <strong
        className={cn(
          "flex max-w-full items-center justify-center gap-[9px] text-center font-normal text-[color:var(--look-on)] [font-family:var(--look-title-font)]",
          long ? "text-[19px] leading-[25px]" : "text-[25px] leading-[35px]",
        )}
      >
        {team.badge ?? <TeamDot slot={team.slot} size={17} />}
        <bdi className="line-clamp-2 min-w-0 break-words">{team.name}</bdi>
      </strong>
      <span className="mb-3.5 mt-0.5 flex max-w-full items-center justify-center text-center font-play text-[19px] font-medium leading-[28px] text-[color:var(--look-on-soft)]">
        {team.status}
      </span>
      <div
        data-testid={`play-field-phone-${team.slot}`}
        data-raised={team.raised ? "true" : "false"}
        className={cn("relative -mb-14", team.phoneClassName)}
        style={team.phoneStyle}
      >
        {team.phone}
      </div>
    </div>
  );
}

function FieldPlate({ team }: { team: FieldTeam }) {
  const long = team.name.length > SHORT_NAME;
  return (
    <div
      data-testid={`play-field-team-${team.slot}`}
      data-team-id={team.id}
      className="flex w-[172px] flex-none flex-col items-center self-end"
    >
      <strong
        className={cn(
          "flex max-w-full items-center justify-center gap-[9px] text-center font-normal text-[color:var(--look-on)] [font-family:var(--look-title-font)]",
          long ? "text-[19px] leading-[25px]" : "text-[24px] leading-[34px]",
        )}
      >
        <TeamDot slot={team.slot} size={16} />
        <bdi className="line-clamp-2 min-w-0 break-words">{team.name}</bdi>
      </strong>
      <span className="mb-2 mt-0.5 flex max-w-[190px] items-center justify-center text-center font-play text-[18px] font-medium leading-[27px] text-[color:var(--look-on-soft)]">
        {team.status}
      </span>
      {team.mascot !== undefined ? (
        team.mascot
      ) : (
        <FieldMascot slot={team.slot} />
      )}
    </div>
  );
}

/**
 * A team's character under its name, standing on the foot of the screen. A
 * screen that draws it in another pose hands this as the team's `mascot`.
 */
export function FieldMascot({
  slot,
  pose,
  className,
}: {
  slot: TeamSlot;
  pose?: LookPose;
  className?: string;
}) {
  return (
    <span
      data-testid="field-mascot"
      className={cn("mb-1 block size-[116px]", className)}
    >
      <TeamMascot
        slot={slot}
        {...(pose ? { pose } : {})}
        className="size-full"
      />
    </span>
  );
}

/** A team's dot: its colour, in a faint ring. */
export function TeamDot({
  slot,
  size = 14,
}: {
  slot: TeamSlot;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "box-border flex-none rounded-full border-2 border-white/70",
        slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
      )}
    />
  );
}

/**
 * «الدور على سارة», with the player's character, in the plate's status line —
 * and large, under the header, where the whole room looks.
 */
export function FieldTurnStatus({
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
    <span className="flex min-w-0 items-center justify-center gap-1.5 text-[17px] text-[color:var(--look-on)]">
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={36} />
      <bdi className="line-clamp-2 min-w-0">{personPhrase(kind, name)}</bdi>
      <DeciderHighlight
        kind={kind}
        name={name}
        avatarKey={avatarKey}
        slot={slot}
      />
    </span>
  );
}

/**
 * The way on after a reveal, in the top row's end: the gold «السؤال 3» (or
 * «شوفوا النتيجة»). Who moves the room on is said large under the header, or
 * under the pill on a screen without that strip. A button where this screen
 * may press it, the same pill drawn still where it may not.
 */
export function NavigatorCta({
  label,
  person,
  onAdvance,
  advancing,
}: {
  label: string;
  /** Whose phone moves the room on; absent when nobody is named. */
  person?: Decider;
  onAdvance?: () => void;
  advancing?: boolean;
}) {
  const said = useHasDeciderSlot();
  const pill =
    "box-border flex h-[62px] items-center gap-3 whitespace-nowrap rounded-full bg-[var(--look-gold)] px-6 text-[26px] font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)]";
  const ring = {
    "--lit-ring": "hsl(var(--brand-gold) / 0.45)",
  } as CSSProperties;
  return (
    <div
      className="flex flex-none flex-col items-center gap-2"
      data-testid="navigator-cta"
    >
      {onAdvance ? (
        <button
          type="button"
          data-testid="navigator-next"
          disabled={advancing}
          onClick={onAdvance}
          className={cn(
            pill,
            styles.lit,
            "transition-transform hover:-translate-y-0.5 disabled:opacity-60",
          )}
          style={ring}
        >
          {label}
          <NextArrow size={28} />
        </button>
      ) : (
        <strong
          data-testid="navigator-next"
          className={cn(pill, styles.lit)}
          style={ring}
        >
          {label}
          <NextArrow size={28} />
        </strong>
      )}
      {person && <DeciderHighlight {...person} />}
      {person && !said && (
        <span
          data-testid="navigator-line"
          className="flex max-w-[260px] items-center gap-1.5 font-play text-[18px] font-medium leading-[26px] text-[color:var(--look-on)]"
        >
          <PlayerAvatar
            avatarKey={person.avatarKey}
            slot={person.slot}
            size={30}
            ring={2.5}
          />
          <bdi className="line-clamp-2">
            {personPhrase(person.kind, person.name)}
          </bdi>
        </span>
      )}
    </div>
  );
}
