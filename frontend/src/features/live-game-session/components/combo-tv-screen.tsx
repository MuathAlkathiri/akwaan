"use client";

import { useRef, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { DrawnPhone, type DrawnPhoneState } from "../match/components/stage/drawn-phone";
import {
  FieldTurnStatus,
  NavigatorCta,
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { RingTimer } from "../match/components/stage/ring-timer";
import { useStageGlow } from "../match/components/stage/stage-context";
import styles from "../match/components/stage/stage.module.css";
import { UnderlinedTitle } from "../match/components/underlined-title";
import { COMBO_CHALLENGE_NAME } from "../match/combo.presentation";
import type { PersonPhraseKind } from "../match/person-phrases";
import {
  DeciderHighlight,
  type Decider,
} from "../match/components/stage/decider-highlight";
import {
  ComboCoin,
  ComboSafe,
  ComboTower,
  comboCoinSize,
} from "./combo-tower";

/** «نقطة», «نقطتين», «3 نقاط» — never «2 نقاط». */
export function comboPointsLabel(count: number): string {
  if (count === 1) return "نقطة";
  if (count === 2) return "نقطتين";
  if (count >= 3 && count <= 10) return `${count} نقاط`;
  return `${count} نقطة`;
}

/** Where a team's run stands on the room's screen. */
export type ComboTvMoment =
  /** A question is open; `forced` once «ورّطوهم» has been revealed. */
  | { kind: "question"; forced: boolean }
  /** Right answer: keep the points or go on. */
  | { kind: "decide"; answer: string }
  /** Right answer, but the other team had played «ورّطوهم». */
  | { kind: "trap"; byName: string }
  /** Wrong (or no) answer: the run's points are gone. */
  | { kind: "fall"; answer: string }
  /** The run's points are kept. */
  | { kind: "bank" };

export interface ComboTvTeam {
  id: string;
  name: string;
  slot: TeamSlot;
}

export interface ComboPerson {
  name: string;
  avatarKey: string | undefined;
}

/** What stands on the other side of the tower: the question it may go on to. */
function NextStep({ kind, label }: { kind: "next" | "forced"; label: ReactNode }) {
  return (
    <strong
      data-testid={`combo-step-${kind}`}
      className={cn(
        "box-border flex min-h-[54px] w-full items-center justify-center rounded-[14px] px-2 pt-0.5 text-center text-[25px] font-normal leading-[34px] [font-family:var(--look-title-font)]",
        kind === "forced"
          ? "bg-[var(--look-wrong)] text-white"
          : "bg-[var(--look-gold)] text-[color:var(--look-ink)]",
      )}
    >
      <span>{label}</span>
    </strong>
  );
}

/** «ثبّتوا» over the safe, «كمّلوا» over the next question. */
function ChoicePill({ children, green }: { children: ReactNode; green?: boolean }) {
  return (
    <strong
      className={cn(
        "mx-auto block w-fit whitespace-nowrap rounded-full px-5 pb-0.5 pt-1 text-[27px] font-normal leading-[38px] [font-family:var(--look-title-font)]",
        green
          ? "bg-[var(--look-right)] text-white"
          : "bg-[var(--look-gold)] text-[color:var(--look-ink)]",
      )}
    >
      {children}
    </strong>
  );
}

/** What the run holds, and what that means now. */
function ComboStake({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      data-testid="combo-streak"
      className="flex flex-col items-center text-center"
    >
      <span className="whitespace-nowrap font-play text-[20px] font-bold leading-[32px] text-[color:var(--look-on)]">
        {label}
      </span>
      <span data-testid="combo-streak-points" className="flex">
        {children}
      </span>
    </div>
  );
}

function Stamp({
  children,
  size = "md",
}: {
  children: ReactNode;
  size?: "md" | "lg";
}) {
  return (
    <strong
      data-testid="combo-stamp"
      className={cn(
        "inline-block -rotate-[4deg] rounded-[18px] bg-[var(--look-wrong)] px-6 pb-1 pt-1.5 text-center font-normal text-white [font-family:var(--look-title-font)]",
        size === "lg"
          ? "whitespace-nowrap text-[36px] leading-[50px]"
          : "w-max max-w-[250px] text-[27px] leading-[36px] [text-wrap:balance]",
        styles.stamp,
      )}
    >
      <BidiText>{String(children)}</BidiText>
    </strong>
  );
}

export interface ComboTvNav {
  label: string;
  /** Whose phone starts the next round. */
  person?: Decider;
  onAdvance?: () => void;
  advancing?: boolean;
}

/**
 * «الكومبو» on the room's screen: the question (or what just happened) in the
 * top row, both teams at the edges with their phones, and in the middle the
 * playing team's tower with what the run holds, between the safe and the
 * question it may go on to. Nothing here says whether
 * the other team has already played «ورّطوهم»: until the reveal the server
 * shows its trick as still in hand, and so does this screen.
 */
export function ComboTvPlay({
  scope,
  moment,
  prompt,
  questionNumber,
  questionsPerRun,
  cleared,
  stake,
  floors,
  timer,
  picture,
  teams,
  activeTeamId,
  otherHasTrick,
  holder,
  nav,
  rayColor,
}: {
  scope?: string;
  moment: ComboTvMoment;
  prompt: string;
  /** The open (or just answered) question, 1-based. */
  questionNumber: number;
  questionsPerRun: number;
  /** Questions this run has taken. */
  cleared: number;
  /** The run's points: at stake, or kept. */
  stake: number;
  /**
   * The tower's floors, where they are not the run's points: during the beat
   * of a wrong answer the points are gone and the tower still stands.
   */
  floors?: number;
  timer?: { seconds: number; fraction: number };
  picture?: ReactNode;
  /** In the Match's order: the first team on the right. */
  teams: readonly [ComboTvTeam, ComboTvTeam];
  activeTeamId: string;
  /** The other team still shows its trick in hand (as the server tells it). */
  otherHasTrick: boolean;
  /** Who holds the question (or the decision) on the playing team. */
  holder?: ComboPerson;
  nav?: ComboTvNav;
  rayColor: string;
}) {
  const glow = useStageGlow(rayColor);
  const active = teams.find((team) => team.id === activeTeamId) ?? teams[0];
  const kind = moment.kind;
  // A forced question pays more than one, so a tower can be taller than its
  // questions: it comes down with every floor the room saw. A screen opened
  // after the points went has only the questions to go by.
  const stood = useRef<number>();
  const lost = kind === "fall" || floors !== undefined;
  if (!lost) stood.current = stake;
  const standing = lost ? (stood.current ?? floors ?? cleared) : stake;
  const forcedNext =
    (kind === "question" && moment.forced) || kind === "trap";
  const holderStatus = (kind: PersonPhraseKind, nobody: string) =>
    holder ? (
      <FieldTurnStatus
        kind={kind}
        name={holder.name}
        avatarKey={holder.avatarKey}
        slot={active.slot}
      />
    ) : (
      nobody
    );

  const activeStatus: ReactNode =
    kind === "question"
      ? moment.forced
        ? "مجبورين يكملون"
        : holderStatus("turn", "يجاوبون")
      : kind === "decide"
        ? holderStatus("decision", "يقررون")
        : kind === "trap"
          ? "مجبورين يكملون"
          : kind === "fall"
            ? "غلطوا"
            : "خلصت جولتهم";
  const activePhone: DrawnPhoneState =
    kind === "question" || kind === "trap"
      ? "typing"
      : kind === "decide"
        ? "decide"
        : kind === "fall"
          ? "wrong"
          : "right";
  const otherStatus =
    kind === "question"
      ? otherHasTrick
        ? "معهم توريطة وحدة"
        : "يتفرجون"
      : kind === "decide"
        ? "ينتظرون قرارهم"
        : kind === "trap"
          ? "يضحكون"
          : "جاهم الدور";
  const otherPhone: DrawnPhoneState =
    kind === "question" && otherHasTrick
      ? "bolt"
      : kind === "trap"
        ? "bolt-dark"
        : "watching";

  const coin = (
    <ComboStake
      label={
        kind === "decide"
          ? "يا تثبت، يا تروح"
          : forcedNext
            ? "كلها على المحك"
            : "على المحك"
      }
    >
      <ComboCoin points={stake} size={comboCoinSize(standing)} />
    </ComboStake>
  );
  const withPicture = kind === "question" && Boolean(picture);

  const fieldTeams = teams.map((team, index) => {
    const isActive = team.id === active.id;
    return {
      id: team.id,
      name: team.name,
      slot: team.slot,
      status: isActive ? activeStatus : otherStatus,
      phone: (
        <DrawnPhone
          slot={team.slot}
          state={isActive ? activePhone : otherPhone}
          tilt={index === 0 ? 4 : -4}
        />
      ),
      raised: isActive || otherPhone === "bolt",
      // The playing team's character is on its tower, not on its plate, and
      // the one that played the trick is on the safe.
      ...(isActive || kind === "trap"
        ? { mascot: <span aria-hidden className="block h-[46px]" /> }
        : {}),
    } satisfies FieldTeam;
  }) as [FieldTeam, FieldTeam];

  // Keyed and always in the same row, so one tower lives through the run: the
  // one the room saw standing is the one that sways, grows and comes down.
  const tower = (
    <ComboTower
      key="tower"
      slot={active.slot}
      cleared={cleared}
      floors={standing}
      fallen={kind === "fall"}
      shaken={kind === "trap"}
      {...(kind === "fall" || kind === "bank" ? {} : { coin })}
      {...(kind === "fall"
        ? { stamp: <Stamp size="lg">راح الرصيد كله!</Stamp> }
        : {})}
    />
  );
  let safeSide: ReactNode = null;
  let nextSide: ReactNode = null;
  if (kind === "bank") {
    safeSide = (
      <ComboSafe state="shut" slot={active.slot}>
        <span
          data-testid="combo-streak"
          className="flex flex-col items-center text-white"
        >
          <strong
            data-testid="combo-streak-points"
            className="text-[46px] font-extrabold leading-[46px] [font-family:var(--look-number-font)]"
          >
            {stake}
          </strong>
          <span className="font-play text-[16px] font-bold leading-[22px]">
            مضمونة
          </span>
        </span>
      </ComboSafe>
    );
  } else if (kind !== "fall") {
    safeSide = (
      <>
        {kind === "decide" && (
          <div className="mb-2.5">
            <ChoicePill green>ثبّتوا</ChoicePill>
          </div>
        )}
        <ComboSafe
          state={forcedNext ? "chained" : "open"}
          slot={active.slot}
          sitter={kind === "trap"}
        />
      </>
    );
    nextSide = forcedNext ? (
      <NextStep
        kind="forced"
        label={
          <>
            إجباري · <bdi dir="ltr">+2</bdi>
          </>
        }
      />
    ) : kind === "decide" ? (
      <>
        <div className="mb-2.5">
          <ChoicePill>كمّلوا</ChoicePill>
        </div>
        <NextStep kind="next" label={`السؤال ${questionNumber + 1}`} />
      </>
    ) : null;
  }
  // The safe stands on the playing team's own side of the tower.
  const sides = [
    <div key="safe" className="relative w-[150px] flex-none pb-[18px]">
      {safeSide}
    </div>,
    tower,
    <div key="next" className="relative w-[150px] flex-none pb-[92px]">
      {kind === "trap" && (
        <div
          className={cn(
            "absolute bottom-full mb-[104px]",
            active.id === teams[0].id ? "right-0" : "left-0",
          )}
        >
          <Stamp>{`${moment.byName} ورّطوهم!`}</Stamp>
        </div>
      )}
      {nextSide}
    </div>,
  ];
  const row = withPicture
    ? [
        tower,
        <div
          key="picture"
          className="flex min-h-0 min-w-0 flex-1 items-center justify-center self-stretch py-5"
        >
          {picture}
        </div>,
      ]
    : kind === "fall"
      ? [tower]
      : active.id === teams[0].id
        ? sides
        : [...sides].reverse();
  const center = (
    <div
      className={cn(
        "flex items-end",
        withPicture
          ? "w-full min-w-0 gap-6 self-stretch"
          : "justify-center gap-2 self-end",
      )}
    >
      {row}
    </div>
  );

  const title =
    kind === "question"
      ? prompt
      : kind === "decide"
        ? "نوقف ولا نكمّل؟"
        : kind === "trap"
          ? "تورّطوا!"
          : kind === "fall"
            ? "طاح الكومبو!"
            : `ثبّتوا ${comboPointsLabel(stake)}!`;
  const subtitle: ReactNode =
    kind === "decide" || kind === "fall" ? (
      moment.answer ? (
        <>
          الجواب{" "}
          <strong className="font-bold text-[color:var(--look-gold)]">
            <BidiText>{moment.answer}</BidiText>
          </strong>
        </>
      ) : undefined
    ) : kind === "trap" ? (
      `ما فيه تثبيت، لازم يلعبون السؤال ${questionNumber + 1}`
    ) : kind === "bank" ? (
      "محد يقدر ياخذها منهم"
    ) : (
      `السؤال ${questionNumber} من ${questionsPerRun}`
    );

  const end: ReactNode = nav ? (
    <NavigatorCta
      label={nav.label}
      {...(nav.person ? { person: nav.person } : {})}
      {...(nav.onAdvance
        ? { onAdvance: nav.onAdvance, advancing: nav.advancing ?? false }
        : {})}
    />
  ) : timer ? (
    <RingTimer seconds={timer.seconds} fraction={timer.fraction} size="tv-sm" />
  ) : null;

  return (
    <LookStage
      glow={glow}
      data-testid="combo-stage"
      data-moment={kind}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      {/* Trapped into one more question: their plate says so, and the room
          still sees whose phone it is on. */}
      {forcedNext && holder && (
        <DeciderHighlight
          kind="turn"
          name={holder.name}
          avatarKey={holder.avatarKey}
          slot={active.slot}
        />
      )}
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={COMBO_CHALLENGE_NAME}
        title={
          kind === "question" ? (
            <span data-testid="combo-prompt">
              <BidiText>{title}</BidiText>
            </span>
          ) : (
            <UnderlinedTitle text={title} />
          )
        }
        question={kind === "question"}
        titleSize={
          kind === "question" ? (title.length > 60 ? "sm" : "md") : "xl"
        }
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        end={end}
      />
      <PlayField
        teams={fieldTeams}
        rayColor={rayColor}
        center={center}
        columns={withPicture}
      />
    </LookStage>
  );
}

/** The question's picture, on a cream card. */
export function ComboPicture({ url, alt }: { url: string; alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      data-testid="combo-picture"
      className="box-border block max-h-[min(420px,100%)] max-w-full rounded-[28px] bg-[var(--look-cream)] object-contain p-3"
    />
  );
}
