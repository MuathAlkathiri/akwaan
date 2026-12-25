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

interface QassaAtharDetails {
  tie?: boolean;
  totals?: Record<string, number>;
  rounds?: Array<{
    roundIndex: number;
    nameAr: string;
    winnerTeamId: string | null;
    points: number;
    guessesUsed: number;
  }>;
}

/**
 * The finished «خمّن المخفي», on its own full canvas: who took it, each
 * hidden animal with who found it on which guess and what it was worth
 * («مين عرفه؟»), the two teams on a podium whose height says who won, and the
 * way on.
 *
 * Read-only and entirely server-sourced.
 */
export function QassaAtharResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const details = (result.details ?? {}) as QassaAtharDetails;
  const won = result.tie ? null : result.winnerTeamId;
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="qassa-athar-challenge-result"
      podiumTestId="qassa-athar-podium"
      outcome={won ? "win" : "tie"}
      listLabel="الأسئلة"
      listTitle="مين عرفه؟"
      total={(team) => details.totals?.[team.id] ?? 0}
      totalTestId={(team) => `qassa-athar-total-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-3 p-0"
        data-testid="qassa-athar-result-items"
      >
        {(details.rounds ?? []).map((item, index) => {
          const winner = item.winnerTeamId;
          return (
            <PodiumResultRow
              key={`${index}:${item.nameAr}`}
              index={index}
              testId={`qassa-athar-result-round-${index}`}
              title={<BidiText>{item.nameAr}</BidiText>}
              {...(winner ? { points: item.points } : {})}
            >
              {winner ? (
                <PodiumResultTeam
                  slot={teamIdentityOf(winner, snapshot.teams).slot}
                  name={teamName(snapshot, winner)}
                >
                  من التخمين {item.guessesUsed}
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
