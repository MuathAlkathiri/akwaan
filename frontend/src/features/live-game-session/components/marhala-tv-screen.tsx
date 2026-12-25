"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import { cn } from "@/lib/utils";
import {
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { OPTION_LETTERS } from "../match/components/stage/drawn-phone";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { useStageGlow } from "../match/components/stage/stage-context";
import { RingTimer } from "../match/components/stage/ring-timer";
import type { TeamSlot } from "@/lib/team-identity";
import { MARHALA_CHALLENGE_NAME } from "../match/marhala.presentation";
import { DeciderHighlight } from "../match/components/stage/decider-highlight";
import marhalaStyles from "../match/components/marhala-stage.module.css";
import { MarhalaDie } from "./marhala-die";
import { personPhrase, type PersonPhraseKind } from "../match/person-phrases";

/**
 * «المرحلة» on the room's screen (batch 5): the top row (the Scope, the
 * headline, the clock), the question's four choices in one row when there are
 * any, and the field — each team as a narrow column at its edge and the board
 * in the middle, beside the question's picture when it has one.
 */
export function MarhalaTvScreen({
  scope,
  title,
  question = false,
  titleSize = "lg",
  subtitle,
  end,
  options,
  teams,
  center,
  rayColor,
  testId,
}: {
  scope?: string;
  title: ReactNode;
  /** The title is the question itself, so it wears the question face. */
  question?: boolean;
  titleSize?: "xl" | "lg" | "md" | "sm";
  subtitle?: ReactNode;
  end?: ReactNode;
  options?: ReactNode;
  teams: readonly [FieldTeam, FieldTeam];
  center: ReactNode;
  rayColor: string;
  testId: string;
}) {
  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={MARHALA_CHALLENGE_NAME}
        title={title}
        question={question}
        titleSize={titleSize}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      {options}
      <PlayField columns teams={teams} rayColor={rayColor} center={center} />
    </LookStage>
  );
}

export interface MarhalaLevelChip {
  label: string;
  dice: string;
  available: boolean;
  /** The stations this level could reach, with what each one does. */
  stations: ReadonlyArray<{
    position: number;
    kind: "plain" | "up" | "down" | "finish";
  }>;
}

/** A station a level could reach: green up, red down, gold at the finish. */
export function MarhalaStationChip({
  position,
  kind,
  size = "tv",
}: MarhalaLevelChip["stations"][number] & { size?: "tv" | "phone" }) {
  return (
    <span
      data-kind={kind}
      className={cn(
        "box-border flex items-center justify-center gap-1 font-extrabold [font-family:var(--look-number-font)]",
        size === "tv"
          ? "h-[38px] min-w-[38px] rounded-[11px] px-1.5 text-[21px]"
          : "h-[clamp(34px,5.2dvh,42px)] min-w-[40px] rounded-xl px-1.5 text-[20px]",
        kind === "up"
          ? "bg-[var(--look-right)] text-white"
          : kind === "down"
            ? "bg-[var(--look-wrong)] text-white"
            : kind === "finish"
              ? "bg-[var(--look-gold-deep)] text-[color:var(--look-ink)]"
              : "bg-white text-[color:var(--look-ink)]",
      )}
    >
      {position}
      {(kind === "up" || kind === "down") && (
        <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden>
          <path
            d={
              kind === "down"
                ? "M6 1v12M1.5 8.5 6 13l4.5-4.5"
                : "M6 13V1M1.5 5.5 6 1l4.5 4.5"
            }
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}

/**
 * The three levels under «وش تختارون؟», each with the die it rolls and the
 * stations it could reach.
 */
export function MarhalaLevelChips({
  levels,
}: {
  levels: readonly MarhalaLevelChip[];
}) {
  return (
    <ul
      data-testid="marhala-level-chips"
      className="mx-auto box-border grid w-full max-w-[1120px] list-none grid-cols-3 gap-3.5 px-8 pb-2 pt-0"
    >
      {levels.map((level) => (
        <li
          key={level.label}
          className={cn(
            "box-border flex min-w-0 items-center justify-between gap-3 rounded-[20px] bg-[var(--look-surface-3)] px-5 py-1.5 text-white",
            !level.available && "line-through opacity-45",
          )}
        >
          <span className="min-w-0 text-start">
            <strong
              className={cn(
                "block text-[30px] font-normal leading-[38px] [font-family:var(--look-title-font)]",
              )}
            >
              {level.label}
            </strong>{" "}
            <span className="block whitespace-nowrap text-[17px] font-medium leading-6 text-[color:var(--look-lavender)]">
              {level.dice}
            </span>
          </span>
          <span className="flex flex-none gap-1.5">
            {level.stations.map((station) => (
              <MarhalaStationChip key={station.position} {...station} />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The question's choices in one row across the screen. On a reveal the right
 * one is green and the one the team chose, when wrong, red.
 */
export function MarhalaOptionsRow({
  options,
  correctId,
  chosenId,
}: {
  options: ReadonlyArray<{ id: string; label: string }>;
  correctId?: string;
  chosenId?: string;
}) {
  return (
    <ol
      aria-label="الاختيارات"
      data-testid="marhala-options"
      className="mx-auto box-border grid w-full max-w-[1376px] list-none gap-3.5 px-8 pb-4"
      style={{
        gridTemplateColumns: `repeat(${Math.min(options.length, 4)}, minmax(0, 1fr))`,
      }}
    >
      {options.slice(0, 4).map((option, index) => {
        const right = option.id === correctId;
        const chosen = option.id === chosenId && !right;
        return (
          <li
            key={option.id}
            data-testid={`marhala-option-${option.id}`}
            data-state={right ? "right" : chosen ? "wrong" : "plain"}
            className={cn(
              "box-border flex h-[58px] min-w-0 items-center gap-3 rounded-[18px] px-3 font-question text-[24px] font-bold",
              right
                ? "bg-[var(--look-right)] text-white"
                : chosen
                  ? "bg-[var(--look-wrong)] text-white"
                  : "bg-[var(--look-cream)] text-[color:var(--look-ink)]",
              // On a reveal the other choices step back.
              correctId && !right && !chosen && "opacity-50",
            )}
          >
            <span className="grid size-9 flex-none place-items-center rounded-[11px] bg-[var(--look-glow)] text-[21px] font-normal leading-none text-white [font-family:var(--look-title-font)]">
              {OPTION_LETTERS[index]}
            </span>
            <span className="line-clamp-2 min-w-0 text-[clamp(17px,1.6vw,24px)] leading-tight">
              <BidiText>{option.label}</BidiText>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** The clock at the top row's end. */
export function MarhalaTimer({
  seconds,
  fraction,
  urgentFrom = 10,
}: {
  seconds: number;
  fraction: number;
  urgentFrom?: number;
}) {
  return (
    <span data-testid="marhala-timer">
      <RingTimer
        seconds={seconds}
        fraction={fraction}
        size="tv-sm"
        urgentFrom={urgentFrom}
      />
    </span>
  );
}

/** «القرار عند سارة» / «الدور على سارة», with her character. */
export function MarhalaPlayerStatus({
  avatarKey,
  slot,
  kind,
  name,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  kind: PersonPhraseKind;
  name: string;
}) {
  return (
    <span className="flex min-w-0 items-center justify-center gap-2">
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={42} />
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
 * The middle of the field: the board, the question's picture beside it, and
 * the die that has just come up over it.
 */
export function MarhalaBoardCenter({
  board,
  media,
  die,
}: {
  board: ReactNode;
  media?: ReactNode;
  /** The number the die shows while it lies over the board. */
  die?: number;
}) {
  return (
    <div
      className="flex size-full min-w-0 gap-3.5"
      data-testid="marhala-center"
    >
      {media && (
        <div
          data-testid="marhala-media"
          className="flex min-w-0 flex-[0_1_48%] items-center justify-center self-stretch pb-5 pt-[18px] [&_[data-testid=marhala-question-image]]:max-w-none"
        >
          <div className="w-full">{media}</div>
        </div>
      )}
      <div className="relative my-2 min-w-0 flex-1 self-stretch">
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none",
            die !== undefined && "opacity-40",
          )}
        >
          {board}
        </div>
        {die !== undefined && (
          <div
            data-testid="marhala-tv-die"
            className="absolute inset-0 grid place-items-center"
          >
            <MarhalaDie
              key={die}
              value={die}
              className={cn("size-[168px]", marhalaStyles.dieLand)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
