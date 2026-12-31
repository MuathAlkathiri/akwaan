"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { authoredText } from "../authored-text";
import {
  DeciderHighlight,
  useHasDeciderSlot,
  type Decider,
} from "../match/components/stage/decider-highlight";
import {
  splitKeyWord,
  UnderlinedWord,
} from "../match/components/key-word-title";
import { NextArrow } from "../match/components/stage/drawn-phone";
import { useStageGlow } from "../match/components/stage/stage-context";
import { PlayerLine } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import styles from "../match/components/stage/stage.module.css";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { PointChip } from "../match/components/stage/teams-stage";
import { personPhrase } from "../match/person-phrases";
import type { RyoDecision } from "../match/ryo-decision.presentation";
import { ryoCall, ryoTitleSize, type RyoEarned } from "./ryo-round-copy";
import { RyoTopRow } from "./ryo-tv-screen";
import type { RyoItem } from "./ryo-view-model";

export interface RyoTvPlayer {
  name: string;
  slot: TeamSlot;
}

/** A player's name in their team's colour. Long ones wrap, never cut. */
function NamePill({ player }: { player: RyoTvPlayer }) {
  const long = player.name.length > 14;
  return (
    <strong
      data-testid="ryo-name-pill"
      data-long={long ? "true" : "false"}
      className={cn(
        "inline-block max-w-full rounded-[27px] px-6 text-center font-normal [font-family:var(--look-title-font)] [overflow-wrap:anywhere]",
        long ? "text-[23px] leading-[34px]" : "text-[32px] leading-[50px]",
        player.slot === "1"
          ? "bg-team-1-fill text-team-1-fill-foreground"
          : "bg-team-2-fill text-team-2-fill-foreground",
      )}
    >
      <bdi>{player.name}</bdi>
    </strong>
  );
}

function SmallPrompt({ item }: { item?: RyoItem }) {
  if (!item) return null;
  return (
    <p className="m-0 line-clamp-2 text-center font-question text-[22px] font-medium leading-[32px] text-[color:var(--look-on-soft)]">
      <BidiText>{authoredText(item.prompt)}</BidiText>
    </p>
  );
}

/** The charcoal page of a round's moment, lit by the World's colour. */
function RoundPage({
  rayColor,
  testId,
  children,
}: {
  rayColor: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      {children}
    </LookStage>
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
    <RoundPage rayColor={rayColor} testId="ryo-tv-confront">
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
              look.call,
              "m-0 max-w-full leading-[1.35] [overflow-wrap:anywhere]",
              styles.ryoPop,
            )}
          >
            <UnderlinedWord>{ryoCall(read)}</UnderlinedWord> <br />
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
    </RoundPage>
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
  edge,
  shown,
  testId,
  children,
}: {
  title: ReactNode;
  /** The card's edge: its player's team, or gold for the secret. */
  edge: string;
  shown: boolean;
  testId: string;
  children: ReactNode;
}) {
  return (
    <section
      data-testid={testId}
      data-shown={shown ? "true" : "false"}
      style={{ borderColor: edge }}
      className={cn(
        look.light,
        "box-border flex h-[226px] min-w-0 flex-1 basis-0 flex-col items-center rounded-[26px] border-[5px] border-solid bg-[var(--look-cream)] px-4 pb-4 pt-3 text-center text-[color:var(--look-ink)]",
      )}
    >
      <h2 className="m-0 line-clamp-2 text-[22px] font-bold leading-[32px] [overflow-wrap:anywhere]">
        {title}
      </h2>
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-1.5">
        {shown ? (
          children
        ) : (
          <span className="block w-[190px] rounded-[22px] bg-[var(--look-lavender-soft)] text-[60px] leading-[108px] text-[color:var(--look-purple)] [font-family:var(--look-title-font)]">
            ؟
          </span>
        )}
      </div>
    </section>
  );
}

/** The team that took the question, told why, and its point. */
function EarnedPill({
  entry,
  slot,
}: {
  entry: RyoEarned & { team: string };
  slot: TeamSlot;
}) {
  return (
    <span
      data-testid={`ryo-tv-earned-${entry.side}`}
      className={cn(
        "inline-flex min-w-0 max-w-[960px] items-center gap-3 rounded-full py-1.5 pe-2 ps-5 text-[26px] font-bold leading-[42px]",
        slot === "1"
          ? "bg-team-1-fill text-team-1-fill-foreground"
          : "bg-team-2-fill text-team-2-fill-foreground",
        styles.ryoPop,
      )}
    >
      <span className="min-w-0 truncate">
        يا <bdi>{entry.team}</bdi>،
      </span>
      <span className="flex-none">{entry.text}</span>
      <PointChip delta={entry.delta} size="lg" />
    </span>
  );
}

const STAMP =
  "inline-block whitespace-nowrap rounded-[20px] px-7 text-[46px] font-normal leading-[84px] [font-family:var(--look-title-font)]";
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
  notes = [],
  correct,
  secretStamp,
  ending,
  deltas,
  earned,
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
  /** What each clip was, a line for each; most questions have none. */
  notes?: readonly string[];
  correct: boolean;
  secretStamp: string;
  ending: string;
  deltas: { reader: number; answerer: number };
  /** Whose point the question was, said in words under its last line. */
  earned: Array<RyoEarned & { team: string }>;
  shown: { call: boolean; answer: boolean; secret: boolean; ending: boolean };
  rayColor: string;
  lastItem: boolean;
  /** Whose phone moves the room on, by the server; absent when nobody's. */
  navigator?: Decider;
  onAdvance?: () => void;
  advancing?: boolean;
}) {
  const said = useHasDeciderSlot();
  const [endingRest, endingWord] = splitKeyWord(ending);
  // A point said in words under the last line is not drawn twice.
  const saidBelow = (side: RyoEarned["side"]) =>
    earned.some((entry) => entry.side === side);
  const answer = selectedAnswer ?? "ما فيه جواب";
  const next = lastItem ? "شوفوا النتيجة" : `السؤال ${itemIndex + 2}`;
  const nextClass =
    "box-border flex h-[60px] flex-none items-center gap-3 whitespace-nowrap rounded-full bg-[var(--look-gold)] px-7 text-[28px] font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)]";
  return (
    <RoundPage rayColor={rayColor} testId="ryo-tv-reveal">
      <RyoTopRow
        {...(scope ? { scope } : {})}
        itemNumber={Math.min(3, itemIndex + 1)}
      />
      <header className="mx-auto box-border flex w-full max-w-[1312px] items-center justify-between gap-5 px-8 pt-1">
        <HeaderPlayer
          player={reader}
          part="الإحساس"
          delta={saidBelow("reader") ? 0 : deltas.reader}
          scored={shown.ending}
        />
        <div className="min-w-0 flex-1">
          <SmallPrompt {...(item ? { item } : {})} />
        </div>
        <HeaderPlayer
          player={answerer}
          part="الجواب"
          delta={saidBelow("answerer") ? 0 : deltas.answerer}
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
          edge={slotColor(reader.slot)}
          shown={shown.call}
        >
          <span
            className={cn(
              STAMP,
              "-rotate-[5deg] bg-white",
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
          edge={slotColor(answerer.slot)}
          shown={shown.answer}
        >
          <span
            data-testid="ryo-tv-answer"
            data-correct={correct}
            className={cn(
              "box-border flex min-h-[88px] min-w-[190px] max-w-full items-center justify-center rounded-[22px] px-5 py-1 font-question font-bold text-white [overflow-wrap:anywhere]",
              answer.length > 24
                ? "text-[21px] leading-[28px]"
                : answer.length > 11
                  ? "text-[28px] leading-[36px]"
                  : "pb-3 pt-0 text-[42px] leading-[60px]",
              correct ? "bg-[var(--look-right)]" : "bg-[var(--look-wrong)]",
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
          edge="var(--look-gold)"
          shown={shown.secret}
        >
          <span
            className={cn(
              STAMP,
              "rotate-[4deg] bg-[var(--look-gold)]",
              styles.ryoStamp,
            )}
          >
            {secretStamp}
          </span>
        </RevealCard>
      </div>
      {notes.length > 0 && (
        // Its room is kept from the first beat, and it comes with the answer.
        <ul
          data-testid="ryo-tv-notes"
          className={cn(
            "mx-auto mb-0 mt-4 box-border grid w-full max-w-[1180px] list-none grid-cols-2 gap-x-8 gap-y-2 px-8 font-question text-[22px] font-medium leading-[30px]",
            !shown.answer && "invisible",
          )}
        >
          {notes.map((note) => (
            <li
              key={note}
              data-answer={note.startsWith(`${correctAnswer}:`)}
              className={cn(
                "truncate text-[color:var(--look-on-soft)]",
                note.startsWith(`${correctAnswer}:`) &&
                  "font-bold text-[color:var(--look-gold)]",
              )}
            >
              <BidiText>{note}</BidiText>
            </li>
          ))}
        </ul>
      )}
      <div className="mx-auto box-border flex w-full max-w-[1312px] flex-1 flex-col items-center justify-center gap-3 px-8 py-2">
        {shown.ending && (
          <h1
            data-testid="ryo-tv-ending"
            style={{ fontSize: ryoTitleSize(ending, 1180, 66) }}
            className={cn(
              look.call,
              "m-0 max-w-full text-center leading-[1.35] [overflow-wrap:anywhere]",
              styles.ryoEnding,
            )}
          >
            {endingRest}
            <UnderlinedWord>{endingWord}</UnderlinedWord>
          </h1>
        )}
        {shown.ending && earned.length > 0 && (
          <div
            data-testid="ryo-tv-earned"
            className="flex max-w-full items-center justify-center gap-4"
          >
            {earned.map((entry) => (
              <EarnedPill
                key={entry.side}
                entry={entry}
                slot={(entry.side === "reader" ? reader : answerer).slot}
              />
            ))}
          </div>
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
    </RoundPage>
  );
}
