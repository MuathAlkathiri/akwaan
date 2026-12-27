"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import type { EraserRound } from "../eraser.presentation";
import type { MatchChallengeResult } from "../types";
import { PodiumResult, podiumTeams } from "./podium-result";
import styles from "./stage/stage.module.css";
import { signedPoint } from "./stage/teams-stage";

interface EraserDetails {
  mechanicTotals?: Record<string, number>;
  rounds?: EraserRound[];
}

/** What a team took from a word: its colour, pale when it took nothing. */
const CHIP = {
  "1": {
    paid: "bg-team-1-fill text-team-1-fill-foreground",
    none: "bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]",
  },
  "2": {
    paid: "bg-team-2-fill text-team-2-fill-foreground",
    none: "bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
  },
} as const;

/**
 * The finished «رسمسح»: who took it, each word with who scored on it, and the
 * two teams on their podium. Read-only and entirely server-sourced.
 */
export function EraserResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const details = (result.details ?? {}) as EraserDetails;
  const order = podiumTeams(snapshot).map((team) => team.id);
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="eraser-challenge-result"
      podiumTestId="eraser-podium"
      outcome={!result.tie && result.winnerTeamId ? "win" : "tie"}
      listLabel="الكلمات"
      listTitle="وش رسمتوا؟"
      total={(team) => details.mechanicTotals?.[team.id] ?? 0}
      totalTestId={(team) => `eraser-total-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-3 p-0"
        data-testid="eraser-result-words"
      >
        {(details.rounds ?? []).map((round, index) => {
          const word = round.word ?? "ما اكتملت";
          return (
            <li
              key={`${index}:${word}`}
              data-testid={`eraser-result-word-${index}`}
              className={cn(
                "box-border flex max-w-[460px] items-center gap-3 rounded-[20px] bg-[var(--look-cream)] px-4 py-3 text-[color:var(--look-ink)]",
                styles.resultRise,
              )}
              style={{ animationDelay: `${180 + index * 120}ms` }}
            >
              <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-[var(--look-glow)] text-[22px] font-extrabold text-white [font-family:var(--look-number-font)]">
                {index + 1}
              </span>
              <strong className="line-clamp-2 min-w-0 flex-1 text-[20px] font-bold leading-7">
                <BidiText>{word}</BidiText>
              </strong>
              {order.map((teamId) => {
                const points = round.points[teamId] ?? 0;
                const { slot } = teamIdentityOf(teamId, snapshot.teams);
                return (
                  <strong
                    key={teamId}
                    data-testid={`eraser-result-chip-${index}-${slot}`}
                    className={cn(
                      "min-w-[58px] flex-none rounded-full px-3 text-center text-[20px] font-extrabold leading-[34px] [font-family:var(--look-number-font)]",
                      points > 0 ? CHIP[slot].paid : CHIP[slot].none,
                    )}
                  >
                    <bdi dir="ltr">{signedPoint(points)}</bdi>
                  </strong>
                );
              })}
            </li>
          );
        })}
      </ol>
    </PodiumResult>
  );
}
