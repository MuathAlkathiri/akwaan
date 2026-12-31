"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { useOnePlayer } from "../../components/button-lines";
import { teamName } from "../presentation";
import {
  firstNoteReward,
  firstNoteSecondsLabel,
} from "../first-note.presentation";
import {
  PodiumResult,
  PodiumResultRow,
  PodiumResultTeam,
} from "./podium-result";

interface FirstNoteDetails {
  mechanicTotals?: Record<string, number>;
  items?: Array<{
    title: string;
    finalBidSeconds: number;
    auctionTeamId?: string;
    winnerTeamId: string | null;
    stolen: boolean;
    points?: Record<string, number>;
  }>;
}

/**
 * The finished «من أول نغمة», on its own full canvas: who took it, each song
 * with who named it — from how many seconds, or stolen — and what it was
 * worth («مين عرفها؟»), the two teams on a podium whose height says who won,
 * and the way on.
 *
 * Read-only and entirely server-sourced.
 */
export function FirstNoteResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  /** Cheer for a winner; off for a preview. */
  sound?: boolean;
}) {
  const alone = useOnePlayer();
  const details = (result.details ?? {}) as FirstNoteDetails;
  const won = result.tie ? null : result.winnerTeamId;
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="first-note-challenge-result"
      podiumTestId="first-note-podium"
      outcome={won ? "win" : "tie"}
      listLabel="الأغاني"
      listTitle="مين عرفها؟"
      total={(team) => details.mechanicTotals?.[team.id] ?? 0}
      totalTestId={(team) => `first-note-total-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-2.5 p-0"
        data-testid="first-note-result-items"
      >
        {(details.items ?? []).map((item, index) => {
          const winner = item.winnerTeamId;
          return (
            <PodiumResultRow
              key={`${index}:${item.title}`}
              index={index}
              testId={`first-note-result-item-${index}`}
              title={<BidiText>{item.title}</BidiText>}
              {...(winner
                ? {
                    points:
                      item.points?.[winner] ??
                      firstNoteReward(item.finalBidSeconds),
                  }
                : {})}
            >
              {winner ? (
                <PodiumResultTeam
                  slot={teamIdentityOf(winner, snapshot.teams).slot}
                  name={teamName(snapshot, winner)}
                >
                  {item.stolen
                    ? alone
                      ? "سرقة"
                      : "سرقوها"
                    : `من ${firstNoteSecondsLabel(item.finalBidSeconds)}`}
                </PodiumResultTeam>
              ) : (
                "محد عرفها"
              )}
            </PodiumResultRow>
          );
        })}
      </ol>
    </PodiumResult>
  );
}
