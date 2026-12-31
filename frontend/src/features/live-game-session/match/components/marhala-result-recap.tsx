"use client";

import type { LiveSessionSnapshot } from "../../model";
import { useOnePlayer } from "../../components/button-lines";
import type { MatchChallengeResult } from "../types";
import {
  MARHALA_FINISH_POSITION,
  MARHALA_START_POSITION,
} from "../marhala.presentation";
import { PodiumResult, podiumTeams, type PodiumTeam } from "./podium-result";
import { TeamDot } from "./stage/play-field";
import { cn } from "@/lib/utils";
import styles from "./stage/stage.module.css";

interface MarhalaDetails {
  endedBy?: "finish" | "content-exhausted";
  positions?: Record<string, number>;
  turnsPlayed?: number;
}

/**
 * The finished «المرحلة», on its own full canvas (batch 5): who took it,
 * where each team stopped on the board («وين وصلوا؟»), the two teams on a
 * podium standing on their station numbers, and the way on.
 *
 * Two endings: a team reached the finish, or the questions ran out before
 * anyone did — not a draw and not an error, and said as such. The race's
 * stations stay apart from the Match score.
 *
 * Read-only and entirely server-sourced.
 */
export function MarhalaResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const one = useOnePlayer();
  const where = one ? "وين وصلتوا؟" : "وين وصلوا؟";
  const details = (result.details ?? {}) as MarhalaDetails;
  const exhausted = details.endedBy === "content-exhausted";
  const winnerId = result.tie ? null : result.winnerTeamId;
  const positionOf = (team: PodiumTeam) =>
    Math.min(
      details.positions?.[team.id] ?? MARHALA_START_POSITION,
      MARHALA_FINISH_POSITION,
    );
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="marhala-result-recap"
      podiumTestId="marhala-podium"
      outcome={winnerId ? "win" : exhausted ? "exhausted" : "tie"}
      {...(exhausted
        ? {
            noWinner: {
              title: "خلصت الأسئلة!",
              line: "محد وصل النهاية، وما فيه نقطة هالمرة",
            },
          }
        : {})}
      listLabel={where}
      listTitle={where}
      total={positionOf}
      totalTestId={(team) => `marhala-station-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-3 p-0"
        data-testid="marhala-result-teams"
      >
        {podiumTeams(snapshot).map((team, index) => {
          const position = positionOf(team);
          return (
            <li
              key={team.id}
              data-testid={`marhala-result-team-${team.slot}`}
              className={cn(
                "box-border flex max-w-[460px] flex-col gap-2.5 rounded-[20px] bg-[var(--look-cream)] px-[18px] pb-4 pt-3 text-[color:var(--look-ink)]",
                styles.resultRise,
              )}
              style={{ animationDelay: `${180 + index * 120}ms` }}
            >
              <span className="flex items-center justify-between gap-3">
                <strong className="flex min-w-0 items-center gap-2 text-[23px] font-normal leading-8 [font-family:var(--look-title-font)]">
                  <TeamDot slot={team.slot} size={16} />
                  <bdi className="min-w-0 truncate">{team.name}</bdi>
                </strong>
                <span className="flex-none text-[17px] font-medium leading-[26px] text-brand-slate">
                  {position >= MARHALA_FINISH_POSITION
                    ? one
                      ? "عند النهاية"
                      : "وصلوا النهاية"
                    : one
                      ? `عند المحطة ${position}`
                      : `وقفوا عند ${position}`}
                </span>
              </span>
              <span
                aria-hidden
                className="block h-3.5 overflow-hidden rounded-full bg-[var(--look-lavender-soft)]"
              >
                <span
                  className="block h-full rounded-full bg-[var(--look-gold-deep)]"
                  style={{
                    width: `${Math.round(
                      ((position - MARHALA_START_POSITION) /
                        (MARHALA_FINISH_POSITION - MARHALA_START_POSITION)) *
                        100,
                    )}%`,
                  }}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </PodiumResult>
  );
}
