"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { WorldRays } from "@/components/akwaan/world-rays";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { authoredText } from "../authored-text";
import {
  DeciderHighlight,
  useHasDeciderSlot,
  type Decider,
} from "../match/components/stage/decider-highlight";
import { NextArrow } from "../match/components/stage/drawn-phone";
import { PlayerLine } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import styles from "../match/components/stage/stage.module.css";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { PointChip } from "../match/components/stage/teams-stage";
import { personPhrase } from "../match/person-phrases";
import type { RyoDecision } from "../match/ryo-decision.presentation";
import { ryoCall, ryoTitleSize } from "./ryo-round-copy";
import { RyoTopRow } from "./ryo-tv-screen";
import type { RyoItem } from "./ryo-view-model";

export interface RyoTvPlayer {
  name: string;
  slot: TeamSlot;
}

/** A player's name in their team's colour. Long ones wrap, never cut. */
function NamePill({ player }: { player: RyoTvPlayer }) {
  return (
    <strong
      className={cn(
        "inline-block max-w-full rounded-[27px] border-[3px] border-[hsl(var(--brand-navy))] px-6 font-play font-bold text-white [overflow-wrap:anywhere]",
        player.name.length > 14
          ? "text-[21px] leading-[32px]"
          : "text-[29px] leading-[46px]",
        player.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
      )}
    >
      <bdi>{player.name}</bdi>
    </strong>
  );
}

function SmallPrompt({ item }: { item?: RyoItem }) {
  if (!item) return null;
  return (
    <p className="m-0 line-clamp-2 text-center font-question text-[22px] font-medium leading-[32px] text-brand-slate">
      <BidiText>{authoredText(item.prompt)}</BidiText>
    </p>
  );
}

function RayPage({
  rayColor,
  testId,
  children,
}: {
  rayColor: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <div
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden font-play text-[hsl(var(--brand-navy))]"
    >
      <WorldRays color={rayColor} centerY="50%" className="-z-10" />
      {children}
    </div>
  );
}

function Leaning({
  player,
  status,
  side,
}: {
  player: RyoTvPlayer;
  status: string;
  side: "right" | "left";
}) {
  return (
    <div className="flex w-[330px] min-w-0 flex-none flex-col items-center text-center">
      <span
        className={cn(
          "mb-3 block h-[300px] w-[278px]",
          side === "right" ? styles.ryoLeanLeft : styles.ryoLeanRight,
        )}
      >
        <TeamMascot slot={player.slot} className="size-full" />
      </span>
      <NamePill player={player} />
      <span className="mt-1.5 text-[22px] font-bold leading-[34px]">
        {status}
      </span>
    </div>
  );
}

/** The reader's word, in front of everyone, for as long as the server says. */
export function RyoTvConfrontation({
  item,
  itemIndex,
  scope,
  reader,
  answerer,
  read,
  seconds,
  fraction,
  rayColor,
}: {
  item?: RyoItem;
  itemIndex: number;
  scope?: string;
  reader: RyoTvPlayer;
  answerer: RyoTvPlayer;
  read: RyoDecision;
  seconds: number;
  fraction: number;
  rayColor: string;
}) {
  const called = `يا ${answerer.name}!`;
  const size = Math.min(
    ryoTitleSize(called, 480, 88),
    ryoTitleSize(ryoCall(read), 480, 88),
  );
  return (
    <RayPage rayColor={rayColor} testId="ryo-tv-confront">
      <RyoTopRow
        {...(scope ? { scope } : {})}
        itemNumber={Math.min(3, itemIndex + 1)}
      />
      <div className="mx-auto mt-2 w-full max-w-[1000px] px-8">
        <SmallPrompt {...(item ? { item } : {})} />
      </div>
      <div className="mx-auto box-border flex w-full max-w-[1240px] flex-1 items-center justify-between gap-5 px-8 pb-6">
        <Leaning player={reader} status="القرار عندي" side="right" />
        <div className="flex min-w-0 flex-1 flex-col items-center text-center">
          <p className="m-0 mb-1 text-[29px] font-bold leading-[42px] [overflow-wrap:anywhere]">
            كلمة <bdi>{reader.name}</bdi>
          </p>
          <h1
            key={read}
            data-testid="ryo-tv-call"
            style={{ fontSize: size }}
            className={cn(
              "akwaan-logo-title m-0 max-w-full leading-[1.3] [overflow-wrap:anywhere]",
              styles.ryoPop,
            )}
          >
            {ryoCall(read)} <br />
            يا <bdi>{answerer.name}</bdi>!
          </h1>
          <RingTimer
            size="tv"
            seconds={seconds}
            fraction={fraction}
            urgentFrom={3}
            className="mt-5"
          />
          <p className="m-0 mt-4 text-[25px] font-bold leading-[38px]">
            تثبت ولا تغيّر؟
          </p>
        </div>
        <Leaning player={answerer} status="ما راح أقول!" side="left" />
      </div>
    </RayPage>
  );
}

function HeaderPlayer({
  player,
  part,
  delta,
  scored,
  end = false,
}: {
  player: RyoTvPlayer;
  part: string;
  delta: number;
  scored: boolean;
  end?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 max-w-[400px] items-center gap-4",
        end && "flex-row-reverse",
      )}
    >
      <span className="block h-[92px] w-[85px] flex-none">
        <TeamMascot slot={player.slot} className="size-full" />
      </span>
      <div className="flex min-w-0 flex-col items-center gap-0.5">
        <NamePill player={player} />
        <span className="text-[20px] font-bold leading-[30px]">{part}</span>
      </div>
      {/* Holds its place, so the name does not move when the point lands. */}
      <span className="flex w-[58px] flex-none justify-center">
        {scored && delta !== 0 && (
          <span className={styles.ryoPop}>
            <PointChip delta={delta} size="lg" />
          </span>
        )}
      </span>
    </div>
  );
}

function RevealCard({
  title,
  shadow,
  shown,
  testId,
  children,
}: {
  title: ReactNode;
  shadow: string;
  shown: boolean;
  testId: string;
  children: ReactNode;
}) {
  return (
    <section
      data-testid={testId}
      data-shown={shown ? "true" : "false"}
      style={{ boxShadow: `6px 7px 0 ${shadow}` }}
      className="box-border flex h-[226px] min-w-0 flex-1 basis-0 flex-col items-center rounded-[28px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 pb-4 pt-3 text-center"
    >
      <h2 className="m-0 line-clamp-2 text-[22px] font-bold leading-[32px] [overflow-wrap:anywhere]">
        {title}
      </h2>
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-1.5">
        {shown ? (
          children
        ) : (
          <span className="block w-[190px] rounded-[22px] border-4 border-dashed border-[hsl(var(--brand-navy))] bg-brand-lavender text-[60px] font-bold leading-[108px]">
            ؟
          </span>
        )}
      </div>
    </section>
  );
}

const STAMP =
  "inline-block whitespace-nowrap rounded-[20px] border-4 border-[hsl(var(--brand-navy))] px-6 font-play text-[40px] font-bold leading-[80px]";
const slotColor = (slot: TeamSlot) => `hsl(var(--team-${slot}-base))`;

/** The reveal: the reader's word, the answer, the secret, then the last line. */
export function RyoTvReveal({
  item,
  itemIndex,
  scope,
  reader,
  answerer,
  read,
  selectedAnswer,
  correctAnswer,
  correct,
  secretStamp,
  ending,
  deltas,
  shown,
  rayColor,
  lastItem,
  navigator,
  onAdvance,
  advancing,
}: {
  item?: RyoItem;
  itemIndex: number;
  scope?: string;
  reader: RyoTvPlayer;
  answerer: RyoTvPlayer;
  read: RyoDecision | null;
  /** What was answered, or `undefined` when nothing was. */
  selectedAnswer?: string;
  correctAnswer: string;
  correct: boolean;
  secretStamp: string;
  ending: string;
  deltas: { reader: number; answerer: number };
  shown: { call: boolean; answer: boolean; secret: boolean; ending: boolean };
  rayColor: string;
  lastItem: boolean;
  /** Whose phone moves the room on, by the server; absent when nobody's. */
  navigator?: Decider;
  onAdvance?: () => void;
  advancing?: boolean;
}) {
  const said = useHasDeciderSlot();
  const answer = selectedAnswer ?? "ما فيه جواب";
  const next = lastItem ? "شوفوا النتيجة" : `السؤال ${itemIndex + 2}`;
  const nextClass =
    "box-border flex h-[60px] flex-none items-center gap-3 whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6 text-[24px] font-bold";
  return (
    <RayPage rayColor={rayColor} testId="ryo-tv-reveal">
      <RyoTopRow
        {...(scope ? { scope } : {})}
        itemNumber={Math.min(3, itemIndex + 1)}
      />
      <header className="mx-auto box-border flex w-full max-w-[1312px] items-center justify-between gap-5 px-8 pt-1">
        <HeaderPlayer
          player={reader}
          part="الإحساس"
          delta={deltas.reader}
          scored={shown.ending}
        />
        <div className="min-w-0 flex-1">
          <SmallPrompt {...(item ? { item } : {})} />
        </div>
        <HeaderPlayer
          player={answerer}
          part="الجواب"
          delta={deltas.answerer}
          scored={shown.ending}
          end
        />
      </header>
      <div className="mx-auto mt-3 box-border flex w-full max-w-[1180px] gap-7 px-8">
        <RevealCard
          testId="ryo-tv-card-call"
          title={
            <>
              كلمة <bdi>{reader.name}</bdi>
            </>
          }
          shadow={slotColor(reader.slot)}
          shown={shown.call}
        >
          <span
            className={cn(
              STAMP,
              "-rotate-[5deg] bg-brand-lavender",
              styles.ryoStamp,
            )}
          >
            {read ? ryoCall(read) : "ولا كلمة"}
          </span>
        </RevealCard>
        <RevealCard
          testId="ryo-tv-card-answer"
          title={
            <>
              جواب <bdi>{answerer.name}</bdi>
            </>
          }
          shadow={slotColor(answerer.slot)}
          shown={shown.answer}
        >
          <span
            data-testid="ryo-tv-answer"
            data-correct={correct}
            className={cn(
              "box-border flex min-h-[88px] min-w-[190px] max-w-full items-center justify-center rounded-[22px] border-4 border-[hsl(var(--brand-navy))] px-4 py-1 font-question font-bold [overflow-wrap:anywhere]",
              answer.length > 24
                ? "text-[21px] leading-[28px]"
                : answer.length > 11
                  ? "text-[28px] leading-[36px]"
                  : "pb-3 pt-0 text-[42px] leading-[60px]",
              correct ? "bg-brand-mint" : "bg-brand-coral",
              styles.ryoFlip,
            )}
          >
            <BidiText>{answer}</BidiText>
          </span>
          {!correct && (
            <span
              data-testid="ryo-tv-correct"
              className={cn(
                "max-w-full font-bold [overflow-wrap:anywhere]",
                correctAnswer.length > 24
                  ? "text-[17px] leading-[22px]"
                  : "text-[22px] leading-[30px]",
              )}
            >
              الصح <BidiText>{correctAnswer}</BidiText>
            </span>
          )}
        </RevealCard>
        <RevealCard
          testId="ryo-tv-card-secret"
          title="والسر؟"
          shadow="hsl(var(--brand-gold))"
          shown={shown.secret}
        >
          <span
            className={cn(
              STAMP,
              "rotate-[4deg] bg-[hsl(var(--brand-gold))]",
              styles.ryoStamp,
            )}
          >
            {secretStamp}
          </span>
        </RevealCard>
      </div>
      <div className="mx-auto box-border flex w-full max-w-[1312px] flex-1 flex-col items-center justify-center px-8 py-2">
        {shown.ending && (
          <h1
            data-testid="ryo-tv-ending"
            style={{ fontSize: ryoTitleSize(ending, 1180, 92) }}
            className={cn(
              "akwaan-logo-title m-0 max-w-full text-center leading-[1.35] [overflow-wrap:anywhere]",
              styles.ryoEnding,
            )}
          >
            {ending}
          </h1>
        )}
      </div>
      {/* Its room is kept from the first beat, so nothing jumps at the last. */}
      <footer className="mx-auto mb-4 flex min-h-[64px] items-center justify-center gap-5 px-8">
        {shown.ending && (
          <>
            {navigator && <DeciderHighlight {...navigator} />}
            {navigator && !said && (
              <PlayerLine
                avatarKey={navigator.avatarKey}
                slot={navigator.slot}
                className="max-w-[420px] gap-[9px] text-[20px] font-bold leading-[30px]"
              >
                <bdi data-testid="ryo-tv-navigator" className="line-clamp-2">
                  {personPhrase(navigator.kind, navigator.name)}
                </bdi>
              </PlayerLine>
            )}
            {onAdvance ? (
              <button
                type="button"
                data-testid="ryo-tv-next"
                disabled={advancing}
                onClick={onAdvance}
                className={cn(
                  nextClass,
                  "transition-transform hover:-translate-y-0.5 disabled:opacity-60",
                )}
              >
                {next}
                <NextArrow size={28} />
              </button>
            ) : (
              <strong data-testid="ryo-tv-next" className={nextClass}>
                {next}
                <NextArrow size={28} />
              </strong>
            )}
          </>
        )}
      </footer>
    </RayPage>
  );
}
