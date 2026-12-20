"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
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
import { signedPoint } from "../match/components/stage/teams-stage";
import styles from "../match/components/stage/stage.module.css";
import {
  LAQATHA_CHALLENGE_NAME,
  type LaqathaClueView,
} from "../match/laqatha.presentation";
import { MarhalaQuestionImage } from "./marhala-screen";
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
  title: ReactNode;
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
    <section
      dir="rtl"
      data-testid={testId}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={LAQATHA_CHALLENGE_NAME}
        title={title}
        question={question}
        titleSize={titleSize}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField columns teams={teams} rayColor={rayColor} center={center} />
    </section>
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
        className="whitespace-nowrap font-play text-[17px] font-medium leading-6 text-brand-slate"
      >
        {label}
      </span>
    </span>
  );
}

function ClueBadge({
  value,
  size,
}: {
  value: number;
  size: "sm" | "lg" | "future";
}) {
  return (
    <span
      className={cn(
        "box-border flex-none border-[3px] text-center font-play font-bold",
        size === "lg"
          ? "size-[92px] rounded-[26px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[60px] leading-[84px] text-[hsl(var(--brand-navy))]"
          : size === "sm"
            ? "size-11 rounded-xl border-[hsl(var(--brand-navy))] bg-[#EAE4FA] text-[25px] leading-9 text-[hsl(var(--brand-navy))]"
            : "size-[42px] rounded-xl border-[#A79BCB] bg-transparent text-[24px] leading-[34px] text-[#7F74A6]",
      )}
    >
      {value}
    </span>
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
      <span className="flex min-w-0 flex-1 items-center justify-center gap-4">
        <span
          className={cn(
            "block flex-none [&>[data-testid=marhala-question-image]]:max-w-none",
            current ? "w-[338px]" : "w-[96px]",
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
              "min-w-0 font-question font-medium",
              current ? "text-[24px] leading-[34px]" : "text-[19px] leading-[26px]",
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
        "min-w-0 flex-1 font-question",
        current
          ? "text-[36px] font-bold leading-[52px] [text-wrap:balance]"
          : "text-[23px] font-medium leading-8",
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
 * The clues fallen so far as numbered cards, the newest large, and the ones
 * still to come as dashed places. A picture clue takes the room it needs: the
 * cards around it go two by two.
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
  const list = pairs
    ? "grid grid-cols-2 gap-2.5"
    : "flex flex-col gap-2.5";
  return (
    <div
      className="flex w-full flex-col justify-center gap-2.5 px-1.5 pb-4 pt-3.5"
      data-testid="laqatha-clues"
      data-layout={pairs ? "pairs" : "ladder"}
    >
      {earlier.length > 0 && (
        <ol aria-label="الأدلة اللي راحت" className={cn("m-0 list-none p-0", list)}>
          {earlier.map((clue) => (
            <li
              key={clue.order}
              data-testid={`laqatha-clue-${clue.order}`}
              className="box-border flex min-h-[62px] items-center gap-4 rounded-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-3.5 py-1"
            >
              <ClueBadge value={clue.value} size="sm" />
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
          className={cn(
            "box-border flex min-h-32 items-center gap-[22px] rounded-3xl border-[3.5px] border-[hsl(var(--brand-navy))] bg-white px-5 py-3.5 shadow-[6px_7px_0_hsl(var(--brand-navy))]",
            styles.inn,
          )}
        >
          <ClueBadge value={current.value} size="lg" />
          <ClueBody clue={current} current />
        </div>
      )}
      {future.length > 0 && (
        <ol aria-label="الأدلة الباقية" className={cn("m-0 list-none p-0", list)}>
          {future.map((order) => (
            <li
              key={order}
              className="box-border flex h-14 items-center gap-4 rounded-[18px] border-[2.5px] border-dashed border-[#A79BCB] bg-white/50 px-3.5 py-1"
            >
              <ClueBadge value={CLUE_COUNT + 1 - order} size="future" />
              <span className="font-play text-[20px] text-[#6F6596]">
                الدليل {order}
              </span>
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
 * A player has grabbed: their character and «اللقطة عند سارة» stamped across the
 * middle, and what the grab is worth — the clues are gone from the screen
 * while they type, so the other team gets no extra reading.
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
      className="flex flex-col items-center justify-center gap-[30px]"
      data-testid="laqatha-grabbed"
    >
      <span className="flex items-center gap-[22px]">
        <PlayerAvatar avatarKey={avatarKey} slot={slot} size={112} ring={5} />
        <strong
          className={cn(
            "inline-block -rotate-[4deg] whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-[26px] pb-2 pt-0.5 font-play text-[54px] font-bold leading-[84px] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
            styles.stamp,
          )}
        >
          <BidiText>{line}</BidiText>
        </strong>
      </span>
      <div className="mt-1.5 flex items-center gap-[22px]">
        <span
          data-testid="laqatha-reward"
          className="akwaan-numeral box-border h-[150px] min-w-[150px] rounded-[40px] border-4 border-[hsl(var(--brand-navy))] bg-white text-center text-[104px] font-bold leading-[132px] shadow-[7px_8px_0_hsl(var(--brand-navy))]"
        >
          {reward}
        </span>
        <span className="font-play text-[28px] font-bold leading-[42px]">
          نقاط لو صح
          <br />
          <span className="font-medium text-brand-slate">
            لو غلط يطلعون من هالفيلم
          </span>
        </span>
      </div>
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
 * The movie, out: its name stamped (gold when a team caught it), who took
 * how much, and the clues nobody needed to see.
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
      className="flex flex-col items-center justify-center gap-6 text-center"
      data-testid="laqatha-reveal"
    >
      <strong
        data-testid="laqatha-reveal-title"
        className={cn(
          "max-w-[640px] -rotate-[4deg] break-words rounded-[28px] border-4 border-[hsl(var(--brand-navy))] px-11 pb-3.5 pt-1 font-play font-bold shadow-[7px_8px_0_hsl(var(--brand-navy))] [text-wrap:balance]",
          revealTitleSize(title),
          winner ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
          styles.stamp,
        )}
      >
        <BidiText>{title}</BidiText>
      </strong>
      {winner ? (
        <span className="flex items-center gap-3.5 font-play text-[30px] font-bold leading-[44px]">
          <TeamDot slot={winner.slot} size={18} />
          <bdi>{winner.name}</bdi>
          <span className="rounded-[14px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-mint px-[18px]">
            <bdi dir="ltr">{signedPoint(winner.points)}</bdi>
          </span>
        </span>
      ) : (
        <strong className="font-play text-[30px] font-bold leading-[44px]">
          محد أخذ نقاط
        </strong>
      )}
      {lines.length > 0 && (
        <ul
          aria-label="الأدلة"
          className="m-0 mt-1 flex list-none flex-col gap-1 p-0 font-play text-[20px] font-medium leading-[30px]"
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
