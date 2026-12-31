"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PlayTopRow } from "../match/components/stage/play-field";
import { RingTimer } from "../match/components/stage/ring-timer";
import { useStageGlow } from "../match/components/stage/stage-context";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { FitLabel } from "./fit-label";
import { Top5TrapMark } from "./top5-trap-mark";
import styles from "./top5-traps.module.css";
import {
  TOP5_TRAPS_COPY as COPY,
  top5CaughtLine,
  top5EndLine,
  top5LeftLine,
  top5NotOneLine,
  top5Place,
  top5PointsLine,
  top5TopicLine,
  top5TrappersOf,
  type Top5Name,
  type Top5TrapsPlay,
} from "./top5-traps-view-model";

export interface Top5TrapsTeam {
  id: string;
  name: string;
  slot: TeamSlot;
}

const NAME_SIZES = { oneLine: { max: 32, min: 27 }, twoLineMax: 30 };
const FILL: Record<TeamSlot, string> = {
  "1": "bg-team-1-fill text-team-1-fill-foreground",
  "2": "bg-team-2-fill text-team-2-fill-foreground",
};

/**
 * «ازرعوا الفخ» on the room's screen: the topic, the ten names between the two
 * teams, whose turn it is and how many of the five are left. A trap that bites,
 * and a plain miss, take the whole screen for a moment; a topic that is over
 * shows every place and both teams' traps on the names themselves.
 *
 * Display only, and it knows no trap before the server tells the room.
 */
export function Top5TrapsTvScreen({
  scope,
  play,
  teams,
  clock,
  rayColor,
}: {
  scope?: string;
  play: Top5TrapsPlay;
  teams: readonly [Top5TrapsTeam, Top5TrapsTeam];
  clock?: { seconds: number; fraction: number };
  rayColor: string;
}) {
  const { phase, opening, end } = play;
  const teamOf = (id: string | undefined | null) =>
    teams.find((team) => team.id === id);
  const opened =
    opening && play.names.find((name) => name.id === opening.entryId);
  const acting = opening?.teamId ?? play.turnTeamId;
  const playing =
    phase === "picking" || phase === "suspense" || phase === "reveal";
  const line = end
    ? top5EndLine(play, teams)
    : phase === "planting"
      ? COPY.plantTv
      : phase === "suspense"
        ? COPY.suspense
        : top5LeftLine(play.remaining);

  const poseOf = (team: Top5TrapsTeam) => {
    if (end) {
      const own = play.scores[team.id] ?? 0;
      const rival = play.scores[teams.find((one) => one !== team)!.id] ?? 0;
      return play.lastTopic
        ? play.winnerTeamId === team.id
          ? "cheer"
          : "stand"
        : own > rival
          ? "cheer"
          : "stand";
    }
    if (!opening) return "stand";
    if (opening.pointsTeamId === team.id) return "cheer";
    return opening.teamId === team.id ? "sad" : "stand";
  };
  const statusOf = (team: Top5TrapsTeam): ReactNode => {
    if (end) {
      return (
        <>
          <Top5TrapMark slot={team.slot} />
          <span>{COPY.theirTraps}</span>
        </>
      );
    }
    if (phase === "planting") {
      return play.plantedTeamIds.includes(team.id)
        ? COPY.planted
        : COPY.planting;
    }
    if (team.id !== acting) return null;
    return COPY.theirTurn;
  };

  const side = (team: Top5TrapsTeam) => (
    <section
      data-testid={`top5-team-${team.slot}`}
      data-team-id={team.id}
      data-on={playing && acting === team.id ? "true" : "false"}
      aria-label={team.name}
      className={styles.team}
    >
      <span aria-hidden className={styles.teamCharacter}>
        <TeamMascot
          slot={team.slot}
          pose={poseOf(team)}
          className="size-full"
        />
      </span>
      <strong
        className={styles.teamName}
        data-long={team.name.length > 14 ? "true" : "false"}
      >
        <bdi>{team.name}</bdi>
      </strong>
      <strong
        data-testid={`top5-score-${team.slot}`}
        className={cn(styles.score, FILL[team.slot])}
      >
        {play.scores[team.id] ?? 0}
      </strong>
      <div className={styles.status}>{statusOf(team)}</div>
    </section>
  );

  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid="top5-panel"
      data-phase={phase}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={
          play.topicCount > 1 || play.topicIndex > 0
            ? `${COPY.name} · ${top5TopicLine(play.topicIndex, play.topicCount)}`
            : COPY.name
        }
        title={play.title}
        question
        titleSize={play.title.length > 48 ? "sm" : "md"}
        sideWidth={256}
        end={
          // As tall without the ring, so the names do not jump.
          <span className="flex min-h-[76px] items-center">
            {clock && (
              <RingTimer
                seconds={clock.seconds}
                fraction={clock.fraction}
                size="tv-xs"
                {...(phase === "picking" ? { urgentFrom: 5 } : {})}
              />
            )}
          </span>
        }
      />
      <div className={styles.field}>
        {side(teams[0])}
        <ul className={styles.cards} aria-label={play.title}>
          {play.names.map((name) => (
            <NameCard
              key={`${play.topicIndex}:${name.id}`}
              name={name}
              teams={teams}
              over={Boolean(end)}
              held={play.pendingEntryId === name.id}
              fresh={opening?.entryId === name.id}
              trappers={top5TrappersOf(end, name.id)}
            />
          ))}
        </ul>
        {side(teams[1])}
      </div>
      <p
        role="status"
        data-testid="top5-line"
        data-end={end ? "true" : "false"}
        className={styles.foot}
      >
        <BidiText>{line}</BidiText>
      </p>
      {opening && opened && opening.kind !== "real" && (
        <Call
          trapped={opening.kind === "trap"}
          label={opened.label}
          points={opening.points}
          loser={teamOf(opening.teamId)}
          catcher={teamOf(opening.pointsTeamId)}
        />
      )}
    </LookStage>
  );
}

function NameCard({
  name,
  teams,
  over,
  held,
  fresh,
  trappers,
}: {
  name: Top5Name;
  teams: readonly Top5TrapsTeam[];
  over: boolean;
  held: boolean;
  fresh: boolean;
  trappers: string[];
}) {
  const opener = teams.find((team) => team.id === name.teamId);
  // A topic that closed on its own may leave a real name nobody opened.
  const state =
    name.kind ?? (over ? (name.rank ? "missed" : "wrong") : "closed");
  const place = name.rank ? top5Place(name.rank) : undefined;
  const catcher = teams.find((team) => team.id !== name.teamId);
  return (
    <li
      data-testid="top5-name"
      data-state={state}
      data-held={held ? "true" : "false"}
      className={cn(styles.card, held && styles.held, fresh && styles.turned)}
      {...(state === "real" && opener ? { "data-slot": opener.slot } : {})}
      data-planted={over && trappers.length > 0 ? "true" : "false"}
    >
      {over
        ? trappers.length > 0 && (
            <span className={styles.planted}>
              {teams
                .filter((team) => trappers.includes(team.id))
                .map((team) => (
                  <Top5TrapMark
                    key={team.id}
                    slot={team.slot}
                    label={`فخ ${team.name}`}
                  />
                ))}
            </span>
          )
        : name.kind === "trap" &&
          catcher && (
            <Top5TrapMark slot={catcher.slot} className={styles.sprung} />
          )}
      <span className={styles.label}>
        <FitLabel text={name.label} sizes={NAME_SIZES} height={72} />
      </span>
      {place ? (
        <span className={styles.told}>
          <b>{place}</b>
          {name.valueLabel && <BidiText>{name.valueLabel}</BidiText>}
        </span>
      ) : state === "wrong" || state === "trap" ? (
        <span className={styles.told}>{COPY.notOne}</span>
      ) : null}
    </li>
  );
}

/** «فخ!» and «غلط!», over the names. */
function Call({
  trapped,
  label,
  points,
  loser,
  catcher,
}: {
  trapped: boolean;
  label: string;
  points: number;
  loser: Top5TrapsTeam | undefined;
  catcher: Top5TrapsTeam | undefined;
}) {
  return (
    <div
      role="status"
      data-testid={trapped ? "top5-trap-call" : "top5-wrong-call"}
      className={styles.call}
    >
      {trapped && loser && catcher && (
        <Top5TrapDuo loser={loser.slot} catcher={catcher.slot} />
      )}
      <strong className={cn(look.call, styles.word)}>
        {trapped ? COPY.trap : COPY.wrong}
      </strong>
      {trapped && loser && catcher ? (
        <>
          <p className={styles.said}>
            <BidiText>{top5CaughtLine(catcher.name, loser.name)}</BidiText>
          </p>
          <p className={styles.said}>
            <BidiText>{top5PointsLine(points, catcher.name)}</BidiText>
          </p>
        </>
      ) : (
        <>
          <p className={styles.said}>
            <BidiText>{top5NotOneLine(label)}</BidiText>
          </p>
          <p className={styles.said}>{COPY.noTrap}</p>
        </>
      )}
    </div>
  );
}

/** The trap coming down on whoever fell in it, and the other side laughing. */
export function Top5TrapDuo({
  loser,
  catcher,
  className = styles.duo,
}: {
  loser: TeamSlot;
  catcher: TeamSlot;
  className?: string | undefined;
}) {
  return (
    <div aria-hidden className={className}>
      <div className={styles.laughing}>
        <TeamMascot slot={catcher} pose="cheer" className="size-full" />
      </div>
      <div className={styles.bitten}>
        <TeamMascot slot={loser} pose="sad" className="size-full" />
        <span className={styles.snap}>
          <Top5TrapMark slot={catcher} />
        </span>
      </div>
    </div>
  );
}
