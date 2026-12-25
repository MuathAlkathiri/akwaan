"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { PodiumResult, podiumTeams } from "./podium-result";
import { TeamDot } from "./stage/play-field";
import styles from "./stage/stage.module.css";
import { signedPoint } from "./stage/teams-stage";

interface LaTahriqhaDetails {
  tie?: boolean;
  mechanicTotals?: Record<string, number>;
  dishes?: Array<{
    dishName: string;
    teams?: Array<{
      teamId: string;
      points: number;
      burned: boolean;
      perfect: boolean;
    }>;
  }>;
}

/** What a team made of a dish. */
const CHIP = {
  burned: "bg-[var(--look-ink)] text-white",
  perfect: "bg-[var(--look-gold)]",
  points: "bg-[color-mix(in_srgb,var(--look-right)_24%,white)]",
} as const;

function Flame() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="var(--look-low)"
      aria-hidden
      className="flex-none"
    >
      <path d="M12.5 2.5c.6 3.6 5.8 5.5 5.8 11a6.3 6.3 0 0 1-12.6 0c0-2.4 1.1-4 2.5-5.4.2 1.7.9 2.7 2 3.1-.6-3.5.2-6.6 2.3-8.7z" />
    </svg>
  );
}

/**
 * The finished «لا تحرقها», on its own full canvas: who took it, every dish
 * with what each team made of it («كيف طلعت الأطباق؟») — green for its points,
 * gold for a full dish, and a dark «انحرق» for a burnt one — the two teams on a
 * podium whose height says who won, and the way on.
 *
 * Read-only and entirely server-sourced.
 */
export function LaTahriqhaResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const details = (result.details ?? {}) as LaTahriqhaDetails;
  const order = podiumTeams(snapshot).map((team) => team.id);
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="la-tahriqha-challenge-result"
      podiumTestId="la-tahriqha-podium"
      outcome={!result.tie && result.winnerTeamId ? "win" : "tie"}
      listLabel="الأطباق"
      listTitle="كيف طلعت الأطباق؟"
      total={(team) => details.mechanicTotals?.[team.id] ?? 0}
      totalTestId={(team) => `la-tahriqha-total-${team.slot}`}
    >
      <ol
        className="m-0 flex list-none flex-col gap-3 p-0"
        data-testid="la-tahriqha-result-items"
      >
        {(details.dishes ?? []).map((dish, index) => {
          const rows = (dish.teams ?? [])
            .slice()
            .sort((a, b) => order.indexOf(a.teamId) - order.indexOf(b.teamId));
          return (
            <li
              key={`${index}:${dish.dishName}`}
              data-testid={`la-tahriqha-result-dish-${index}`}
              className={cn(
                "box-border flex max-w-[420px] items-start gap-3 rounded-[20px] bg-[var(--look-cream)] px-4 py-3 text-[color:var(--look-ink)]",
                styles.resultRise,
              )}
              style={{ animationDelay: `${180 + index * 120}ms` }}
            >
              <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-[var(--look-glow)] text-[22px] font-extrabold text-white [font-family:var(--look-number-font)]">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <strong className="line-clamp-2 text-[20px] font-bold leading-7">
                  <BidiText>{dish.dishName}</BidiText>
                </strong>
                <span className="mt-1.5 grid grid-cols-2 gap-2.5">
                  {rows.map((team) => {
                    const { slot } = teamIdentityOf(
                      team.teamId,
                      snapshot.teams,
                    );
                    const outcome = team.burned
                      ? "burned"
                      : team.perfect
                        ? "perfect"
                        : "points";
                    return (
                      <span
                        key={team.teamId}
                        data-testid={`la-tahriqha-result-chip-${index}-${slot}`}
                        data-outcome={outcome}
                        className={cn(
                          "box-border flex h-9 items-center justify-between gap-2 rounded-full px-3 text-[19px] font-bold",
                          CHIP[outcome],
                        )}
                      >
                        <TeamDot slot={slot} />
                        {team.burned ? (
                          <span className="flex items-center gap-1.5">
                            <Flame />
                            انحرق
                          </span>
                        ) : (
                          <bdi
                            dir="ltr"
                            className="font-extrabold [font-family:var(--look-number-font)]"
                          >
                            {signedPoint(team.points)}
                          </bdi>
                        )}
                      </span>
                    );
                  })}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </PodiumResult>
  );
}
