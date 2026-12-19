"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import {
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { OPTION_LETTERS } from "../match/components/stage/drawn-phone";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import type { TeamSlot } from "@/lib/team-identity";
import { MARHALA_CHALLENGE_NAME } from "../match/marhala.presentation";
import { DeciderHighlight } from "../match/components/stage/decider-highlight";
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
    <section
      dir="rtl"
      data-testid={testId}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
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
    </section>
  );
}

/** The three levels under «وش تختارون؟», each with the die it rolls. */
export function MarhalaLevelChips({
  levels,
}: {
  levels: ReadonlyArray<{ label: string; dice: string; available: boolean }>;
}) {
  return (
    <span
      data-testid="marhala-level-chips"
      className="mt-2 flex flex-wrap items-center justify-center gap-3"
    >
      {levels.map((level) => (
        <span
          key={level.label}
          className={cn(
            "box-border whitespace-nowrap rounded-[14px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-[#EAE4FA] px-5 font-play text-[22px] font-bold leading-[42px] text-[hsl(var(--brand-navy))]",
            !level.available && "opacity-45 line-through",
          )}
        >
          {level.label}{" "}
          <span className="font-medium text-brand-slate">{level.dice}</span>
        </span>
      ))}
    </span>
  );
}

/**
 * The question's choices in one row across the screen. On a reveal the right
 * one is green and the one the team chose, when wrong, coral.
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
              "box-border flex h-[58px] min-w-0 items-center gap-3 rounded-2xl border-[2.5px] px-3.5 font-question text-[24px] font-bold",
              right
                ? "border-[hsl(var(--brand-navy))] bg-brand-mint"
                : chosen
                  ? "border-[hsl(var(--brand-navy))] bg-brand-coral"
                  : "border-[#CFC5F0] bg-[#F9F7FE]",
            )}
          >
            <span className="size-9 flex-none rounded-[10px] bg-[#57429F] text-center text-[21px] leading-[34px] text-white">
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

/** The middle of the field: the board, and the question's picture beside it. */
export function MarhalaBoardCenter({
  board,
  media,
}: {
  board: ReactNode;
  media?: ReactNode;
}) {
  return (
    <div className="flex size-full min-w-0 gap-3.5" data-testid="marhala-center">
      {media && (
        <div
          data-testid="marhala-media"
          className="flex min-w-0 flex-[0_1_48%] items-center justify-center self-stretch pb-5 pt-[18px] [&_[data-testid=marhala-question-image]]:max-w-none"
        >
          <div className="w-full">{media}</div>
        </div>
      )}
      <div className="relative my-2 min-w-0 flex-1 self-stretch">{board}</div>
    </div>
  );
}
