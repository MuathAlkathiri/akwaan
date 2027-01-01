"use client";

import { useOnePlayer } from "../../components/button-lines";
import { MovingXoMark, markOf } from "../../components/moving-xo-board";
import type { LiveSessionSnapshot } from "../../model";
import {
  MOVING_XO_CONTENT_EXHAUSTED_COPY,
  correctByTeamOf,
} from "../moving-xo.presentation";
import type { MatchChallengeResult } from "../types";
import { cn } from "@/lib/utils";
import { PodiumResult, podiumTeams } from "./podium-result";
import styles from "./stage/stage.module.css";

/**
 * The finished «إكس أو المتحرك», on its own full canvas (reference
 * XoResult): who took it, how each team played it («كيف لعبوها؟» — the line
 * or not, and how many it answered right), the two teams on a podium of
 * right answers whose height says who won, and the way on.
 *
 * Read-only and entirely server-sourced.
 */
export function MovingXoResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const one = useOnePlayer();
  const exhausted = result.details.endedBy === "content-exhausted";
  const correct = correctByTeamOf(result.details.correctByTeam);
  const winnerId = result.tie ? null : result.winnerTeamId;

  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="moving-xo-result-recap"
      podiumTestId="moving-xo-podium"
      outcome={winnerId ? "win" : exhausted ? "exhausted" : "draw"}
      noWinner={
        exhausted
          ? { title: "خلصت الألغاز", line: MOVING_XO_CONTENT_EXHAUSTED_COPY }
          : {
              title: "تعادل!",
              line: "امتلت اللوحة وما أحد كمّلها، وما فيه نقطة هالمرة",
            }
      }
      listTitle="كيف لعبوها؟"
      listLabel="كيف لعبوها؟"
      total={(team) => correct[team.id] ?? 0}
      totalTestId={(team) => `moving-xo-total-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-3.5 p-0"
        data-testid="moving-xo-result-rows"
      >
        {podiumTeams(snapshot).map((team, index) => {
          const mark = markOf(team.id, snapshot.teams);
          return (
            <li
              key={team.id}
              data-testid={`moving-xo-result-row-${team.slot}`}
              className={cn(
                "box-border flex max-w-[400px] items-center gap-4 rounded-[20px] bg-[var(--look-cream)] px-[18px] pb-4 pt-3.5 text-[color:var(--look-ink)]",
                styles.resultRise,
              )}
              style={{ animationDelay: `${180 + index * 120}ms` }}
            >
              {mark && (
                <MovingXoMark symbol={mark.symbol} slot={mark.slot} size={60} />
              )}
              <span className="min-w-0">
                <strong className="block text-[21px] font-bold leading-[30px]">
                  {one
                    ? team.id === winnerId
                      ? "3 على خط!"
                      : "ما اكتمل الخط"
                    : winnerId
                      ? team.id === winnerId
                        ? "كمّلوا 3 على خط"
                        : "ما لحقوا يكمّلون"
                      : "ما كمّلوا خط"}
                </strong>
                <span className="text-[18px] font-medium leading-[26px] text-brand-slate">
                  {one ? "" : "جاوبوا "}
                  {correct[team.id] ?? 0} صح
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </PodiumResult>
  );
}
