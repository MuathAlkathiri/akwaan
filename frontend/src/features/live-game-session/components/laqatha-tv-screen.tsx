"use client";

import type { CSSProperties, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { getMediaUrl } from "@/lib/api/media-url";
import {
  PlayField,
  PlayTopRow,
  TeamDot,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { useStageGlow } from "../match/components/stage/stage-context";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { PointChip } from "../match/components/stage/teams-stage";
import { UnderlinedTitle } from "../match/components/underlined-title";
import {
  LAQATHA_CHALLENGE_NAME,
  type LaqathaClueView,
} from "../match/laqatha.presentation";
import { MarhalaQuestionImage } from "./marhala-screen";
import cinema from "./laqatha-stage.module.css";
import { DeciderHighlight } from "../match/components/stage/decider-highlight";
import { personPhrase, type PersonPhraseKind } from "../match/person-phrases";

/** Every clue a movie has, worth 5 down to 1. */
const CLUE_COUNT = 5;

/**
 * «القطها» on the room's screen: the top row (the Scope, the headline over
 * «الفيلم 2 من 3», the clock or the way on), and the field with each team as
 * a narrow column at its edge and the moment in the middle.
 */
export function LaqathaTvScreen({
  scope,
  title,
  question = false,
  subtitle,
  titleSize = "xl",
  end,
  teams,
  center,
  rayColor,
  testId,
}: {
  scope?: string;
  title: string;
  /** The title is the question itself, so it wears the question face. */
  question?: boolean;
  subtitle?: ReactNode;
  titleSize?: "xl" | "lg" | "md";
  end?: ReactNode;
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
        challengeName={LAQATHA_CHALLENGE_NAME}
        title={<UnderlinedTitle text={title} />}
        question={question}
        titleSize={titleSize}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField columns teams={teams} rayColor={rayColor} center={center} />
    </LookStage>
  );
}

/** The clock at the top row's end, with what it counts down to. */
export function LaqathaTimer({
  seconds,
  fraction,
  label,
  urgentFrom,
}: {
  seconds: number;
  fraction: number;
  label: string;
  urgentFrom: number;
}) {
  return (
    <span
      className="flex flex-col items-center gap-2"
      data-testid="laqatha-timer"
    >
      <RingTimer
        seconds={seconds}
        fraction={fraction}
        size="tv-sm"
        urgentFrom={urgentFrom}
      />
      <span
        data-testid="laqatha-timer-label"
        className="whitespace-nowrap font-play text-[17px] font-medium leading-6 text-[color:var(--look-on-soft)]"
      >
        {label}
      </span>
    </span>
  );
}

/**
 * The cinema every moment of a movie happens in. Its curtains are open on the
 * clues and on the movie's name, and closed while a team types.
 */
export function LaqathaCinema({
  closed = false,
  children,
}: {
  closed?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      data-testid="laqatha-cinema"
      data-curtain={closed ? "closed" : "open"}
      className={cn(
        "relative mx-2 mb-4 mt-1 flex min-w-0 flex-1 self-stretch",
        cinema.cinema,
        closed && cinema.closed,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-x-7 bottom-[46px] top-5 rounded-2xl bg-[var(--look-cream)]"
      />
      {/* The curtains: these two are always the only spans here. */}
      <span aria-hidden className={cinema.curtain} />
      <span aria-hidden className={cinema.curtain} />
      <div aria-hidden className={cinema.rail} />
      <div aria-hidden className={cinema.seats}>
        {Array.from({ length: 9 }, (_unused, index) => (
          <i key={index} />
        ))}
      </div>
      <div
        className={cn(
          "relative flex min-w-0 flex-1 flex-col justify-center pb-[52px] pt-12",
          closed
            ? "z-[5] px-10 text-white"
            : cn(look.light, "px-[84px] text-[color:var(--look-ink)]"),
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** What a grab is worth, as a coin. */
export function LaqathaCoin({
  value,
  className,
  testId,
}: {
  value: number;
  className?: string;
  testId?: string;
}) {
  return (
    <strong
      {...(testId ? { "data-testid": testId } : {})}
      className={cn(
        "grid flex-none place-items-center rounded-full leading-none",
        cinema.coin,
        className,
      )}
    >
      {value}
    </strong>
  );
}

function ClueBody({
  clue,
  current,
}: {
  clue: LaqathaClueView;
  current: boolean;
}) {
  const asset = clue.media?.assets[0];
  if (clue.modality === "image" && asset) {
    return (
      <span
        className={cn(
          "flex min-w-0 flex-1 items-center gap-4",
          current && "justify-center",
        )}
      >
        <span
          className={cn(
            "block flex-none [&>[data-testid=marhala-question-image]]:max-w-none",
            current
              ? "w-[356px]"
              : "w-[78px] [&>[data-testid=marhala-question-image]]:rounded-lg",
          )}
        >
          <MarhalaQuestionImage
            url={asset.url}
            altText={asset.altText ?? `الدليل ${clue.order}`}
          />
        </span>
        {clue.text?.ar && (
          <span
            className={cn(
              "min-w-0 font-question",
              current
                ? "text-[24px] font-bold leading-[34px]"
                : "text-[19px] font-medium leading-[26px]",
            )}
          >
            <BidiText>{clue.text.ar}</BidiText>
          </span>
        )}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "min-w-0 flex-1 text-start font-question",
        current
          ? "text-[38px] font-bold leading-[52px] [text-wrap:balance]"
          : "text-[23px] font-medium leading-[30px] text-[color:var(--look-on-soft)]",
      )}
    >
      {clue.text?.ar ? <BidiText>{clue.text.ar}</BidiText> : null}
      {clue.modality === "audio" && asset && (
        <audio
          controls
          className="mt-2 w-full"
          src={getMediaUrl(asset.url)}
          data-testid={`laqatha-audio-${clue.order}`}
        />
      )}
    </span>
  );
}

/**
 * The clues on the cinema's screen: the ones that passed small above, each
 * with what it was worth, the newest large beside its coin, and a dot for
 * every one still to come. A picture clue takes the room it needs: the small
 * ones go two by two.
 */
export function LaqathaClueLadder({
  clues,
}: {
  clues: readonly LaqathaClueView[];
}) {
  const current = clues.at(-1);
  const earlier = clues.slice(0, -1);
  const future = Array.from(
    { length: Math.max(0, CLUE_COUNT - clues.length) },
    (_unused, index) => clues.length + index + 1,
  );
  const pairs = current?.modality === "image";
  return (
    <div
      className="flex w-full flex-col justify-center gap-3.5"
      data-testid="laqatha-clues"
      data-layout={pairs ? "pairs" : "ladder"}
    >
      {earlier.length > 0 && (
        <ol
          aria-label="الأدلة اللي راحت"
          className={cn(
            "m-0 list-none gap-x-6 gap-y-1.5 p-0",
            pairs ? "grid grid-cols-2" : "flex flex-col",
          )}
        >
          {earlier.map((clue) => (
            <li
              key={clue.order}
              data-testid={`laqatha-clue-${clue.order}`}
              className="flex min-h-9 items-center gap-3.5"
            >
              <strong className="grid size-9 flex-none place-items-center rounded-full bg-[var(--look-lavender-soft)] text-[20px] font-extrabold leading-none [font-family:var(--look-number-font)]">
                {clue.value}
              </strong>
              <ClueBody clue={clue} current={false} />
            </li>
          ))}
        </ol>
      )}
      {current && (
        <div
          key={current.order}
          data-testid={`laqatha-clue-${current.order}`}
          data-current="true"
          className={cn("flex min-h-[118px] items-center gap-6", cinema.clueIn)}
        >
          <LaqathaCoin
            value={current.value}
            className={cn("size-[112px] text-[68px]", cinema.flip)}
          />
          <ClueBody clue={current} current />
        </div>
      )}
      {future.length > 0 && (
        <ol
          aria-label="الأدلة الباقية"
          className="m-0 flex list-none justify-center gap-2.5 p-0"
        >
          {future.map((order) => (
            <li
              key={order}
              className="size-3.5 rounded-full bg-[var(--look-lavender)]"
            >
              <span className="sr-only">الدليل {order}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** «الكتابة عند سارة», with the player's character. */
export function LaqathaPlayerStatus({
  avatarKey,
  slot,
  kind,
  name,
  size = 42,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  kind: PersonPhraseKind;
  name: string;
  size?: number;
}) {
  return (
    <span className="flex min-w-0 items-center justify-center gap-2">
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={size} />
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
 * A player has grabbed: the curtain is closed, the team's character holds the
 * coin up, and beside it «اللقطة عند سارة» with what is at stake. The clues are
 * gone from the screen while they type, so the other team gets no extra
 * reading.
 */
export function LaqathaGrabCenter({
  line,
  avatarKey,
  slot,
  reward,
}: {
  line: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
  reward: number;
}) {
  return (
    <div
      className="flex w-full items-center justify-center gap-10"
      data-testid="laqatha-grabbed"
    >
      <span
        className={cn("flex flex-none flex-col items-center", cinema.jump)}
        style={{ "--from": slot === "1" ? 1 : -1 } as CSSProperties}
      >
        <LaqathaCoin
          value={reward}
          testId="laqatha-reward"
          className={cn("z-[1] -mb-4 size-[138px] text-[86px]", cinema.hold)}
        />
        <TeamMascot slot={slot} pose="cheer" className="size-[196px]" />
      </span>
      <span className="flex min-w-0 flex-col items-start gap-3 text-start">
        <span className={cn("flex max-w-full items-center gap-4", cinema.pop)}>
          <PlayerAvatar avatarKey={avatarKey} slot={slot} size={76} ring={4} />
          <strong
            className={cn(
              look.call,
              "min-w-0 [overflow-wrap:anywhere]",
              line.length > 22
                ? "text-[36px] leading-[50px]"
                : "text-[48px] leading-[66px]",
            )}
          >
            <UnderlinedTitle text={line} />
          </strong>
        </span>
        <span className="text-[40px] font-normal leading-[52px] [font-family:var(--look-title-font)]">
          نقاط لو صح
        </span>
        <span className="text-[23px] font-bold leading-[34px]">
          لو غلط يطلعون من هالفيلم
        </span>
      </span>
    </div>
  );
}

/**
 * The stamped title's size by its length, so the longest film name («Pirates
 * of the Caribbean: The Curse of the Black Pearl») stands whole on two lines,
 * and a longer one on three, inside the height the field has for it.
 */
export function revealTitleSize(title: string): string {
  if (title.length <= 16) return "text-[76px] leading-[112px]";
  if (title.length <= 28) return "text-[52px] leading-[78px]";
  if (title.length <= 56) return "text-[42px] leading-[60px]";
  return "text-[32px] leading-[46px]";
}

/**
 * The movie, out: its name on the cinema's screen (in gold when a team caught
 * it), who took how much, and the clues nobody needed to see.
 */
export function LaqathaRevealCenter({
  title,
  winner,
  lines,
}: {
  title: string;
  winner?: { name: string; slot: TeamSlot; points: number };
  lines: readonly string[];
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-5 text-center"
      data-testid="laqatha-reveal"
    >
      <strong
        data-testid="laqatha-reveal-title"
        className={cn(
          "max-w-full break-words rounded-[26px] px-10 pb-1.5 pt-3.5 font-normal [font-family:var(--look-title-font)] [text-wrap:balance]",
          revealTitleSize(title),
          winner ? "bg-[var(--look-gold)]" : "bg-[var(--look-lavender-soft)]",
          cinema.pop,
        )}
      >
        <BidiText>{title}</BidiText>
      </strong>
      {winner ? (
        <span className="flex max-w-full items-center gap-3.5 text-[29px] font-normal leading-[42px] [font-family:var(--look-title-font)]">
          <TeamDot slot={winner.slot} size={18} />
          <bdi className="min-w-0 truncate">{winner.name}</bdi>
          <PointChip delta={winner.points} size="lg" />
        </span>
      ) : (
        <strong className="text-[28px] font-normal leading-[42px] text-[color:var(--look-on-soft)] [font-family:var(--look-title-font)]">
          محد أخذ نقاط
        </strong>
      )}
      {lines.length > 0 && (
        <ul
          aria-label="الأدلة"
          className="m-0 flex list-none flex-col gap-1 p-0 text-[20px] font-medium leading-[30px] text-[color:var(--look-on-soft)]"
        >
          {lines.map((line) => (
            <li key={line}>
              <BidiText>{line}</BidiText>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
