"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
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
import { TeamMascot } from "../match/components/stage/team-mascot";
import styles from "../match/components/stage/stage.module.css";
import { COMBO_CHALLENGE_NAME } from "../match/combo.presentation";
import type { PersonPhraseKind } from "../match/person-phrases";
import {
  DeciderHighlight,
  type Decider,
} from "../match/components/stage/decider-highlight";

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

const STEP =
  "box-border flex h-[66px] items-center justify-center whitespace-nowrap rounded-2xl text-center font-play font-bold";

function ComboStep({
  kind,
  width,
  children,
}: {
  kind: "next" | "later" | "done" | "forced";
  /** Fixed, or the ladder's own width when absent. */
  width?: number;
  children: ReactNode;
}) {
  return (
    <div
      data-testid={`combo-step-${kind}`}
      style={width ? { width } : undefined}
      className={cn(
        STEP,
        width ? "" : "w-full",
        width !== undefined && width < 220 ? "text-[21px]" : "text-[22px]",
        kind === "later" &&
          "border-[3px] border-dashed border-[#C9BFDD] bg-white/35 text-[#8A80A6]",
        kind === "next" &&
          "border-[3px] border-dashed border-[hsl(var(--brand-navy))] bg-white/65 text-[hsl(var(--brand-navy))]",
        kind === "done" &&
          "border-[3.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
        kind === "forced" &&
          "border-[3.5px] border-[hsl(var(--brand-navy))] bg-brand-coral text-[hsl(var(--brand-navy))]",
      )}
    >
      {children}
    </div>
  );
}

function doneLabel(question: number) {
  return (
    <>
      السؤال {question} · <bdi dir="ltr">+1</bdi>
    </>
  );
}

/**
 * The run as a ladder: the questions still to play above (the next one in a
 * dark dashed line), the playing team's character on the step it stands on,
 * and the questions it already took below in gold. The forced question is a
 * coral step on top.
 */
export function ComboLadder({
  slot,
  cleared,
  upcoming,
  forced,
  width,
  wobble = false,
  className,
}: {
  slot: TeamSlot;
  /** Questions already taken, 1-based. */
  cleared: number;
  /** Questions still to play, nearest first. */
  upcoming: readonly number[];
  /** The forced question is next (or open). */
  forced: boolean;
  /** Fixed; otherwise as wide as `className` lets it be. */
  width?: number;
  wobble?: boolean;
  className?: string;
}) {
  // The forced question takes the next step; any after it stay above.
  const above = [...(forced ? upcoming.slice(1) : upcoming)].reverse();
  return (
    <div
      data-testid="combo-ladder"
      data-cleared={cleared}
      className={cn("flex-none", wobble && styles.shake, className)}
      style={width ? { width } : undefined}
    >
      <div className="mb-2.5 flex flex-col gap-1">
        {above.map((question, index) => (
          <ComboStep
            key={question}
            kind={!forced && index === above.length - 1 ? "next" : "later"}
            {...(width ? { width } : {})}
          >
            السؤال {question}
          </ComboStep>
        ))}
        {forced && (
          <ComboStep kind="forced" {...(width ? { width } : {})}>
            إجباري · <bdi dir="ltr">+2</bdi>
          </ComboStep>
        )}
      </div>
      <span className="relative z-[2] mx-auto -mb-[5px] block size-[108px]">
        <TeamMascot slot={slot} className="size-full" />
      </span>
      <div className="flex flex-col gap-1">
        {Array.from({ length: cleared }, (_, index) => cleared - index).map(
          (question) => (
            <ComboStep
              key={question}
              kind="done"
              {...(width ? { width } : {})}
            >
              {doneLabel(question)}
            </ComboStep>
          ),
        )}
      </div>
    </div>
  );
}

/** What the run holds: the gold numeral (mint once kept) and its line. */
export function ComboStake({
  points,
  label,
  tone = "gold",
}: {
  points: number;
  label: string;
  tone?: "gold" | "mint";
}) {
  return (
    <div
      data-testid="combo-streak"
      className="flex flex-col items-center text-center"
    >
      <strong
        data-testid="combo-streak-points"
        className={cn(
          "akwaan-numeral box-border min-w-[118px] rounded-3xl border-[3.5px] border-[hsl(var(--brand-navy))] px-5 pb-1 text-[72px] font-bold leading-[96px] shadow-[5px_6px_0_hsl(var(--brand-navy))]",
          tone === "mint" ? "bg-brand-mint" : "bg-[hsl(var(--brand-gold))]",
        )}
      >
        {points}
      </strong>
      <span className="mt-3.5 whitespace-nowrap font-play text-[21px] font-bold leading-[31px]">
        {label}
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
        "inline-block -rotate-[4deg] whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] bg-brand-coral px-[26px] pb-2 pt-0.5 font-play font-bold shadow-[4px_5px_0_hsl(var(--brand-navy))]",
        size === "lg" ? "text-[30px] leading-[46px]" : "text-[25px] leading-[39px]",
        styles.stamp,
      )}
    >
      <BidiText>{String(children)}</BidiText>
    </strong>
  );
}

function LockIcon() {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 24 24"
      fill="none"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" fill="#5FD6A0" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** The run's taken questions, fallen off the ladder, with the character. */
function FallenLadder({ slot, cleared }: { slot: TeamSlot; cleared: number }) {
  const spots = [
    { left: -34, bottom: 6, turn: -7 },
    { left: 190, bottom: 34, turn: 24 },
    { left: 70, bottom: 96, turn: -19 },
    { left: 150, bottom: 150, turn: 12 },
  ];
  return (
    <div
      data-testid="combo-fallen"
      className="relative h-[400px] w-[430px] flex-none"
    >
      {Array.from({ length: Math.min(cleared, spots.length) }, (_, index) => {
        const spot = spots[index]!;
        return (
          <div
            key={index}
            className="absolute"
            style={{
              left: spot.left,
              bottom: spot.bottom,
              transform: `rotate(${spot.turn}deg)`,
            }}
          >
            <ComboStep kind="done" width={250}>
              {doneLabel(index + 1)}
            </ComboStep>
          </div>
        );
      })}
      <span
        className="absolute block size-[112px]"
        style={{ left: 150, bottom: 206, transform: "rotate(28deg)" }}
      >
        <TeamMascot slot={slot} className="size-full" />
      </span>
      <div className="absolute left-1/2 top-1 -translate-x-1/2">
        <Stamp size="lg">راح الرصيد كله!</Stamp>
      </div>
    </div>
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
 * playing team's ladder with what the run holds. Nothing here says whether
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
  const active = teams.find((team) => team.id === activeTeamId) ?? teams[0];
  const kind = moment.kind;
  const forcedNext =
    (kind === "question" && moment.forced) || kind === "trap";
  const upcoming = Array.from(
    { length: Math.max(0, questionsPerRun - cleared) },
    (_, index) => cleared + 1 + index,
  );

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

  const stakeBox =
    kind === "bank" ? (
      <ComboStake points={stake} label="مضمونة" tone="mint" />
    ) : (
      <ComboStake
        points={stake}
        label={
          kind === "decide"
            ? "يا تثبت، يا تروح"
            : forcedNext
              ? "كلها على المحك"
              : "على المحك"
        }
      />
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
      // The playing team's character climbs the ladder, not its plate.
      ...(isActive
        ? { mascot: <span aria-hidden className="block h-[46px]" /> }
        : {}),
    } satisfies FieldTeam;
  }) as [FieldTeam, FieldTeam];

  let center: ReactNode;
  if (kind === "fall") {
    center = (
      <div className="flex items-end justify-center self-end">
        <FallenLadder slot={active.slot} cleared={cleared} />
      </div>
    );
  } else if (withPicture) {
    // The picture takes the middle: both teams stand as narrow columns, and
    // what the run holds stands beside a narrower ladder.
    center = (
      <div className="flex w-full min-w-0 items-end gap-6 self-stretch">
        <div className="mb-8 self-center">{stakeBox}</div>
        <div className="self-end">
          <ComboLadder
            slot={active.slot}
            cleared={cleared}
            upcoming={upcoming}
            forced={forcedNext}
            width={184}
          />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center self-stretch py-5">
          {picture}
        </div>
      </div>
    );
  } else {
    center = (
      <div className="flex w-full min-w-0 items-end justify-center gap-[34px] self-end">
        <ComboLadder
          slot={active.slot}
          cleared={cleared}
          upcoming={kind === "bank" ? [] : upcoming}
          forced={forcedNext}
          wobble={kind === "trap"}
          // As wide as the reference's 250px where the field allows, never
          // pushing what the run holds under a phone.
          className="w-[clamp(176px,calc(100%-152px),250px)]"
        />
        <div className="relative flex w-[118px] flex-none flex-col items-center gap-2.5 self-center">
          {kind === "trap" && (
            // Leans out over the other team's side, never over the ladder.
            <div className="absolute bottom-full right-0 mb-[26px]">
              <Stamp>{`${moment.byName} ورّطوهم!`}</Stamp>
            </div>
          )}
          {kind === "bank" && <LockIcon />}
          {stakeBox}
        </div>
      </div>
    );
  }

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
          <strong className="font-bold text-[hsl(var(--brand-navy))]">
            <BidiText>{moment.answer}</BidiText>
          </strong>
        </>
      ) : undefined
    ) : kind === "trap" ? (
      `ما فيه تثبيت، لازم يلعبون السؤال ${questionNumber + 1}`
    ) : kind === "bank" ? (
      "محد يقدر ياخذها منهم"
    ) : undefined;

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
    <section
      dir="rtl"
      data-testid="combo-stage"
      data-moment={kind}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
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
            title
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
    </section>
  );
}

/** The question's picture, framed the way the reference draws it. */
export function ComboPicture({ url, alt }: { url: string; alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      data-testid="combo-picture"
      className="box-border block max-h-[min(420px,100%)] max-w-full rounded-[26px] border-[3px] border-[hsl(var(--brand-navy))] bg-white object-contain shadow-[6px_7px_0_hsl(var(--brand-navy))]"
    />
  );
}
