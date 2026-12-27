"use client";

import type { CSSProperties, ReactNode } from "react";
import { Check, FastForward } from "lucide-react";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { UnderlinedWord } from "../match/components/key-word-title";
import { UnderlinedTitle } from "../match/components/underlined-title";
import {
  BombDial,
  BoomBurst,
} from "../match/components/stage/bomb-dial";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  FieldMascot,
  FieldTurnStatus,
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { useStageGlow } from "../match/components/stage/stage-context";
import styles from "../match/components/stage/stage.module.css";
import {
  BOMB_COPY,
  bombBoomTitle,
  bombStoppedLine,
  bombSurvivedLine,
  bombWinnerLine,
  type BombMoment,
} from "./bomb-view-model";

/** One side of the bomb on the room's screen. */
export interface BombTvTeam {
  id: string;
  name: string;
  slot: TeamSlot;
  /** This team's clock, in whole seconds. */
  seconds: number;
  /** 0..1 of its budget left. */
  share: number;
  /** Who holds the bomb for this team. */
  holder?: { name: string; avatarKey: string | undefined };
}

/**
 * «القنبلة» on the room's screen: the question in the top row, the picture
 * in the middle of the field, each team at its edge with its phone — the
 * holder's lit and typing with the bomb above it, the other's dark with its
 * stopped clock. The box under the picture is empty while a question is asked
 * and names the answer once it is closed, with that same question still up. A
 * right answer sends the bomb across; a spent clock blows it up over that
 * team's phone.
 */
export function BombTvScreen({
  scope,
  progress,
  prompt,
  picture,
  teams,
  activeTeamId,
  moment,
  rayColor,
}: {
  scope?: string;
  progress?: { current: number; total: number };
  prompt: string;
  /** The question's picture or clip, already in its card. */
  picture: ReactNode;
  teams: readonly [BombTvTeam, BombTvTeam];
  activeTeamId: string | undefined;
  moment: BombMoment;
  rayColor: string;
}) {
  const glow = useStageGlow(rayColor);
  const indexOf = (id: string | undefined) =>
    teams.findIndex((team) => team.id === id);
  let title: ReactNode = <UnderlinedTitle text={prompt} />;
  let side: string = BOMB_COPY.rule;
  let fieldTeams: [FieldTeam, FieldTeam];
  let overlay: ReactNode = null;
  let answer: string | undefined;
  let tone: AnswerTone | undefined;
  let shake = false;

  if (moment.kind === "beat") {
    answer = moment.answer;
    tone = moment.right ? "right" : "skipped";
  }
  if (moment.kind === "boom") {
    const loserIndex = Math.max(0, indexOf(moment.loserTeamId ?? activeTeamId));
    const loser = teams[loserIndex]!;
    const winner = teams[1 - loserIndex]!;
    title = <BoomTitle name={loser.name} />;
    side = bombWinnerLine(winner.name);
    answer = moment.answer;
    tone = "boom";
    shake = true;
    fieldTeams = teams.map((team, index) =>
      index === loserIndex
        ? field(team, {
            status: BOMB_COPY.timeUp,
            phone: <DrawnPhone slot={team.slot} state="cracked" tilt={9} />,
            pose: "sad",
            raised: true,
            // Drawn towards the picture, clear of the team's own name.
            above: (
              <BoomBurst
                size={290}
                className={cn(
                  "-mt-6",
                  index === 0 ? "-translate-x-9" : "translate-x-9",
                )}
              />
            ),
          })
        : field(team, {
            status: bombSurvivedLine(team.seconds),
            phone: (
              <DrawnPhone slot={team.slot} state="right" tilt={tiltOf(index)} />
            ),
            pose: "cheer",
            raised: true,
          }),
    ) as [FieldTeam, FieldTeam];
  } else if (moment.kind === "beat" && moment.passes) {
    // The old question stays as it is; only its answer and the bomb move.
    const fromIndex = Math.max(0, indexOf(moment.teamId));
    fieldTeams = teams.map((team, index) =>
      index === fromIndex
        ? field(team, {
            status: bombStoppedLine(team.seconds),
            phone: (
              <DrawnPhone slot={team.slot} state="right" tilt={tiltOf(index)} />
            ),
            pose: "cheer",
            raised: true,
          })
        : waitingField(team, index),
    ) as [FieldTeam, FieldTeam];
    overlay = (
      <BombFlight
        fromSlot={teams[fromIndex]!.slot}
        receiver={teams[1 - fromIndex]!}
        ms={moment.ms}
      />
    );
  } else {
    const hurry = moment.kind !== "count" && moment.hurry;
    fieldTeams = teams.map((team, index) =>
      team.id === activeTeamId
        ? field(team, {
            status: turnStatus(team),
            phone: (
              <DrawnPhone
                slot={team.slot}
                state="typing"
                tilt={tiltOf(index)}
              />
            ),
            raised: true,
            lit: true,
            above: (
              <BombDial
                seconds={team.seconds}
                share={team.share}
                size={hurry ? 206 : 168}
                hurry={hurry}
                still={moment.kind === "beat"}
                className={hurry ? "-mt-[34px]" : undefined}
              />
            ),
          })
        : waitingField(team, index),
    ) as [FieldTeam, FieldTeam];
  }

  return (
    <LookStage
      glow={glow}
      data-testid="bomb-stage"
      data-moment={moment.kind}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName="القنبلة"
        {...(progress ? { progress } : {})}
        title={title}
        question={moment.kind !== "boom"}
        titleSize={moment.kind !== "boom" && prompt.length > 48 ? "sm" : "lg"}
        sideWidth={250}
        end={
          <span
            data-testid="bomb-stage-side"
            className="text-end font-play text-[18px] font-medium leading-[27px] text-[color:var(--look-on-soft)] [text-wrap:balance]"
          >
            {side}
          </span>
        }
      />
      <PlayField
        teams={fieldTeams}
        rayColor={rayColor}
        overlay={overlay}
        className={shake ? styles.fieldShake : undefined}
        center={
          <div className="flex size-full items-center justify-center pb-[22px] pt-5">
            <div className="flex h-full w-full max-w-[556px] flex-col items-center justify-center gap-4">
              {picture && (
                // One fixed space for every picture, standing on the box: the
                // box never moves when the picture under the room's eyes does.
                <div className="flex min-h-0 w-full flex-1 items-end justify-center [container-type:size]">
                  {picture}
                </div>
              )}
              <AnswerBox tone={tone} answer={answer} />
            </div>
          </div>
        }
      />
    </LookStage>
  );
}

type AnswerTone = "right" | "skipped" | "boom";

const TONES: Record<AnswerTone, string> = {
  right: "bg-[var(--look-right)] text-white",
  skipped: "bg-[var(--look-lavender-soft)] text-[color:var(--look-ink)]",
  boom: "bg-[var(--look-gold)] text-[color:var(--look-ink)]",
};

/** An answer the box can hold on one line at its full size. */
const SHORT_ANSWER = 22;

/**
 * The answer's own place, under the picture: empty while the question is asked,
 * then the answer — green with a tick when it was right, quiet after a skip.
 * The same size either way, so nothing around it moves.
 */
function AnswerBox({
  tone,
  answer,
}: {
  tone: AnswerTone | undefined;
  answer: string | undefined;
}) {
  const shown = tone && answer ? tone : undefined;
  return (
    <div
      data-testid="bomb-answer-box"
      {...(shown ? { "data-answer": shown } : {})}
      className={cn(
        "box-border flex h-[76px] w-full max-w-[460px] flex-none items-center justify-center gap-3 rounded-[20px] px-5",
        shown
          ? TONES[shown]
          : "border-2 border-[color:color-mix(in_srgb,var(--look-on)_24%,transparent)]",
      )}
    >
      {shown && (
        <>
          {shown === "right" && (
            <Check
              className="size-10 flex-none"
              strokeWidth={4}
              aria-label="صح"
            />
          )}
          {shown === "skipped" && (
            <FastForward
              className="size-7 flex-none -scale-x-100 fill-current"
              aria-label="تخطوه"
            />
          )}
          <strong
            data-testid="answer-chip"
            className={cn(
              "min-w-0 text-center font-normal [font-family:var(--look-title-font)] [overflow-wrap:anywhere]",
              answer!.length > SHORT_ANSWER
                ? "line-clamp-2 text-[23px] leading-[33px]"
                : "text-[40px] leading-[60px]",
            )}
          >
            <bdi>{answer}</bdi>
          </strong>
        </>
      )}
    </div>
  );
}

/** «انفجرت عند معذه!», called out, with the line under the team's name. */
function BoomTitle({ name }: { name: string }) {
  const title = bombBoomTitle(name);
  return (
    <span
      className={cn(
        look.call,
        "block",
        name.length > 14
          ? "text-[42px] leading-[60px]"
          : "text-[56px] leading-[74px]",
      )}
    >
      {title.slice(0, title.lastIndexOf(name))}
      <UnderlinedWord>
        <bdi>{name}</bdi>!
      </UnderlinedWord>
    </span>
  );
}

function tiltOf(index: number): number {
  return index === 0 ? 4 : -4;
}

/** The team without the bomb: its phone dark, with its stopped clock. */
function waitingField(team: BombTvTeam, index: number): FieldTeam {
  return field(team, {
    status: BOMB_COPY.waiting,
    phone: (
      <DrawnPhone
        slot={team.slot}
        state="paused"
        figure={team.seconds}
        tilt={tiltOf(index)}
      />
    ),
  });
}

function turnStatus(team: BombTvTeam): ReactNode {
  return team.holder ? (
    <FieldTurnStatus
      kind="turn"
      name={team.holder.name}
      avatarKey={team.holder.avatarKey}
      slot={team.slot}
    />
  ) : (
    BOMB_COPY.waiting
  );
}

function field(
  team: BombTvTeam,
  rest: {
    status: ReactNode;
    phone: ReactNode;
    raised?: boolean;
    lit?: boolean;
    above?: ReactNode;
    /** How the team's character takes it; standing by default. */
    pose?: "cheer" | "sad";
  },
): FieldTeam {
  return {
    id: team.id,
    name: team.name,
    slot: team.slot,
    status: rest.status,
    phone: rest.lit ? (
      <div
        className={styles.lit}
        style={
          {
            "--lit-ring":
              team.slot === "1"
                ? "hsl(var(--team-1-base) / 0.45)"
                : "hsl(var(--team-2-base) / 0.45)",
            borderRadius: 30,
          } as CSSProperties
        }
      >
        {rest.phone}
      </div>
    ) : (
      rest.phone
    ),
    ...(rest.raised ? { raised: true } : {}),
    ...(rest.above ? { above: rest.above } : {}),
    ...(rest.pose
      ? {
          mascot: <FieldMascot slot={team.slot} pose={rest.pose} />,
        }
      : {}),
  };
}

/**
 * The bomb on its way to the other team: a dotted arc over the field and the
 * bomb crossing it, showing the clock it is carrying to the receiver. Both
 * pass behind the picture, and are gone when the next question appears.
 */
function BombFlight({
  fromSlot,
  receiver,
  ms,
}: {
  fromSlot: TeamSlot;
  receiver: BombTvTeam;
  /** The beat's length: the bomb lands inside it. */
  ms: number;
}) {
  // The first team stands on the right (RTL), the second on the left.
  const rightToLeft = fromSlot === "1";
  return (
    <>
      <svg
        viewBox="0 0 1440 480"
        preserveAspectRatio="none"
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[1] size-full"
      >
        <path
          d="M1130 190C1010 40 430 40 310 200"
          fill="none"
          stroke="var(--look-gold)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="2 20"
        />
      </svg>
      <div
        data-testid="bomb-flight"
        className={cn(
          "pointer-events-none absolute left-1/2 top-3.5 -z-[1] -ml-[75px]",
          styles.fly,
        )}
        style={
          {
            "--fly-from": rightToLeft ? "380px" : "-380px",
            "--fly-to": rightToLeft ? "-380px" : "380px",
            animationFillMode: "forwards",
            ...(ms > 0 ? { animationDuration: `${Math.round(ms * 0.95)}ms` } : {}),
          } as CSSProperties
        }
      >
        <BombDial
          seconds={receiver.seconds}
          share={receiver.share}
          size={150}
          still
        />
      </div>
    </>
  );
}
