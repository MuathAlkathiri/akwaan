"use client";

import type { CSSProperties, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { UnderlinedWord } from "../match/components/key-word-title";
import { UnderlinedTitle } from "../match/components/underlined-title";
import {
  AnswerChip,
  BombDial,
  BoomBurst,
} from "../match/components/stage/bomb-dial";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  FieldTurnStatus,
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { useStageGlow } from "../match/components/stage/stage-context";
import styles from "../match/components/stage/stage.module.css";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  BOMB_COPY,
  bombBoomTitle,
  bombStoppedLine,
  bombSurvivedLine,
  bombWentToLine,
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
 * stopped clock. A right answer is named beside the title, never over the
 * picture — by then it is the next question's — and sends the bomb across; a
 * spent clock blows it up over that team's phone, with the answer.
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
  let side: ReactNode = BOMB_COPY.rule;
  let fieldTeams: [FieldTeam, FieldTeam];
  let overlay: ReactNode = null;
  let answer: string | undefined;
  let shake = false;

  if (moment.kind === "boom") {
    const loserIndex = Math.max(0, indexOf(moment.loserTeamId ?? activeTeamId));
    const loser = teams[loserIndex]!;
    const winner = teams[1 - loserIndex]!;
    title = <BoomTitle name={loser.name} />;
    side = bombWinnerLine(winner.name);
    answer = moment.answer;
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
  } else if (moment.kind === "pass") {
    const fromIndex = Math.max(0, indexOf(moment.fromTeamId));
    const receiver = teams[1 - fromIndex]!;
    // Both take the room the next question's own lines will take, so nothing
    // below moves when they change over.
    title = (
      <Holding space={prompt} question>
        <PassTitle answer={moment.answer} />
      </Holding>
    );
    side = (
      <Holding space={BOMB_COPY.rule} align="end">
        {bombWentToLine(receiver.name)}
      </Holding>
    );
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
        : field(team, {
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
          }),
    ) as [FieldTeam, FieldTeam];
    overlay = (
      <BombFlight fromSlot={teams[fromIndex]!.slot} receiver={receiver} />
    );
  } else {
    const hurry = moment.kind === "play" && moment.hurry;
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
                className={hurry ? "-mt-[34px]" : undefined}
              />
            ),
          })
        : field(team, {
            status: BOMB_COPY.waiting,
            phone: (
              <DrawnPhone
                slot={team.slot}
                state="paused"
                figure={team.seconds}
                tilt={tiltOf(index)}
              />
            ),
          }),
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
        question={moment.kind === "play" || moment.kind === "count"}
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
            <div className="relative flex w-full max-w-[556px] flex-col items-center">
              {picture}
              {answer && (
                <div
                  className={cn(
                    "flex w-full justify-center",
                    picture ? "absolute inset-x-0 bottom-[26px]" : "",
                  )}
                >
                  <AnswerChip>
                    <bdi>{answer}</bdi>
                  </AnswerChip>
                </div>
              )}
            </div>
          </div>
        }
      />
    </LookStage>
  );
}

/**
 * Draws `children` in exactly the space `space` would take: centred over it,
 * or standing on its foot, where a longer line grows upwards.
 */
function Holding({
  space,
  question = false,
  align = "center",
  children,
}: {
  space: string;
  /** `space` is the question, so it is measured in the question face. */
  question?: boolean;
  align?: "center" | "end";
  children: ReactNode;
}) {
  return (
    <span className="relative block">
      <span
        aria-hidden
        className={cn("invisible block", question && "font-question")}
      >
        <BidiText>{space || "\u00a0"}</BidiText>
      </span>
      <span
        className={cn(
          "absolute inset-x-0",
          align === "end"
            ? "bottom-0"
            : "inset-y-0 flex items-center justify-center",
        )}
      >
        {children}
      </span>
    </span>
  );
}

/** An answer the title's line can hold at the chip's full size. */
const SHORT_ANSWER = 26;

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

/** «جاوبوا صح!» and the answer they gave, on one line. */
function PassTitle({ answer }: { answer: string | undefined }) {
  return (
    <span className="flex max-w-full items-center justify-center gap-5">
      <span
        className={cn(
          look.call,
          "flex-none whitespace-nowrap text-[50px] leading-[60px]",
        )}
      >
        <UnderlinedTitle text={BOMB_COPY.passTitle} tone="gold" />
      </span>
      {answer && (
        <AnswerChip
          size="md"
          className={cn(
            // Green: it was the right one. The boom's own answer stays gold.
            "min-w-0 bg-[var(--look-right)] text-white",
            answer.length > SHORT_ANSWER &&
              "line-clamp-2 px-5 pb-1.5 pt-1 text-[21px] leading-[31px]",
          )}
        >
          <bdi>{answer}</bdi>
        </AnswerChip>
      )}
    </span>
  );
}

function tiltOf(index: number): number {
  return index === 0 ? 4 : -4;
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
          mascot: (
            <span className="-mb-2 block size-[116px]">
              <TeamMascot
                slot={team.slot}
                pose={rest.pose}
                className="size-full"
              />
            </span>
          ),
        }
      : {}),
  };
}

/**
 * The bomb on its way to the other team: a dotted arc over the field and the
 * bomb crossing it, showing the clock it is carrying to the receiver. Both
 * pass behind the picture: it is the next question, and its clock is running.
 */
function BombFlight({
  fromSlot,
  receiver,
}: {
  fromSlot: TeamSlot;
  receiver: BombTvTeam;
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
