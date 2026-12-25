"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import {
  PodiumResult,
  PodiumResultRow,
  PodiumResultTeam,
} from "./podium-result";

interface LaqathaDetails {
  mechanicTotals?: Record<string, number>;
  items?: Array<{
    title: string;
    winnerTeamId: string | null;
    solvedAtClue: number | null;
    points?: Record<string, number>;
  }>;
}

/**
 * The finished «القطها», on its own full canvas: who took it, each movie
 * with who caught it from which clue and what it was worth («مين لقطها؟»),
 * the two teams on a podium whose height says who won, and the way on.
 *
 * Read-only and entirely server-sourced.
 */
export function LaqathaResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const details = result.details as LaqathaDetails;
  const won = result.tie ? null : result.winnerTeamId;
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="laqatha-challenge-result"
      podiumTestId="laqatha-podium"
      outcome={won ? "win" : "tie"}
      listLabel="الأسئلة"
      listTitle="مين لقطها؟"
      total={(team) => details.mechanicTotals?.[team.id] ?? 0}
      totalTestId={(team) => `laqatha-total-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-3 p-0"
        data-testid="laqatha-result-items"
      >
        {(details.items ?? []).map((item, index) => {
          const winner = item.winnerTeamId;
          return (
            <PodiumResultRow
              key={`${index}:${item.title}`}
              index={index}
              testId={`laqatha-result-item-${index}`}
              title={<BidiText>{item.title}</BidiText>}
              {...(winner
                ? {
                    points:
                      item.points?.[winner] ??
                      (typeof item.solvedAtClue === "number"
                        ? 6 - item.solvedAtClue
                        : 0),
                  }
                : {})}
            >
              {winner ? (
                <PodiumResultTeam
                  slot={teamIdentityOf(winner, snapshot.teams).slot}
                  name={teamName(snapshot, winner)}
                >
                  من الدليل {item.solvedAtClue}
                </PodiumResultTeam>
              ) : (
                "محد عرفه"
              )}
            </PodiumResultRow>
          );
        })}
      </ol>
    </PodiumResult>
  );
}
