"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import {
  PhoneResult,
  PhoneResultList,
  PhoneResultRow,
  usePhoneResult,
} from "./phone-result";
import { PodiumResult, podiumTeams } from "./podium-result";
import styles from "./stage/stage.module.css";
import { signedPoint } from "./stage/teams-stage";

interface TravelCallDetails {
  mechanicTotals?: Record<string, number>;
  rounds?: Array<{
    placeName: string;
    country: string;
    teams?: Array<{ teamId: string; points: number; pin: unknown }>;
  }>;
}

/** What a team took from a place: its colour, pale when it took nothing. */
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
 * The finished «رسالة من المسافر», on its own full canvas: who took it, each
 * place with what either team took from it («وين وصلتوا؟»), the two teams on a
 * podium whose height says who won, and the way on.
 *
 * Read-only and entirely server-sourced.
 */
export function TravelCallResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const details = (result.details ?? {}) as TravelCallDetails;
  const order = podiumTeams(snapshot).map((team) => team.id);
  const phone = Boolean(usePhoneResult());
  const inOrder = (round: NonNullable<TravelCallDetails["rounds"]>[number]) =>
    (round.teams ?? [])
      .slice()
      .sort((a, b) => order.indexOf(a.teamId) - order.indexOf(b.teamId));
  const chip = (
    team: { teamId: string; points: number },
    index: number,
    className: string,
  ) => {
    const { slot } = teamIdentityOf(team.teamId, snapshot.teams);
    return (
      <strong
        key={team.teamId}
        data-testid={`travel-call-result-chip-${index}-${slot}`}
        className={cn(
          "flex-none rounded-full text-center font-extrabold [font-family:var(--look-number-font)]",
          className,
          team.points > 0 ? CHIP[slot].paid : CHIP[slot].none,
        )}
      >
        <bdi dir="ltr">{signedPoint(team.points)}</bdi>
      </strong>
    );
  };
  if (phone) {
    return (
      <PhoneResult
        result={result}
        snapshot={snapshot}
        listTitle="الأماكن"
        valueOf={(teamId) => details.mechanicTotals?.[teamId] ?? 0}
      >
        <PhoneResultList>
          {(details.rounds ?? []).map((round, index) => (
            <PhoneResultRow
              key={`${index}:${round.placeName}`}
              index={index}
              testId={`travel-call-result-place-${index}`}
              main={<BidiText>{round.placeName}</BidiText>}
              end={
                <span className="flex flex-none gap-1.5">
                  {inOrder(round).map((team) =>
                    chip(
                      team,
                      index,
                      "min-w-[46px] px-2 text-[18px] leading-[30px]",
                    ),
                  )}
                </span>
              }
            />
          ))}
        </PhoneResultList>
      </PhoneResult>
    );
  }
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="travel-call-challenge-result"
      podiumTestId="travel-call-podium"
      outcome={!result.tie && result.winnerTeamId ? "win" : "tie"}
      listLabel="الأماكن"
      listTitle="وين وصلتوا؟"
      total={(team) => details.mechanicTotals?.[team.id] ?? 0}
      totalTestId={(team) => `travel-call-total-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-3 p-0"
        data-testid="travel-call-result-places"
      >
        {(details.rounds ?? []).map((round, index) => {
          return (
            <li
              key={`${index}:${round.placeName}`}
              data-testid={`travel-call-result-place-${index}`}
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
                <BidiText>{round.placeName}</BidiText>
              </strong>
              {inOrder(round).map((team) =>
                chip(
                  team,
                  index,
                  "min-w-[58px] px-3 text-[20px] leading-[34px]",
                ),
              )}
            </li>
          );
        })}
      </ol>
    </PodiumResult>
  );
}
