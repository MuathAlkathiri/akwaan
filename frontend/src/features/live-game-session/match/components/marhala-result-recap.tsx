"use client";

import { useContext } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { Confetti, Crown, WinSound } from "./ryo-result-recap";
import { NextArrow } from "./stage/drawn-phone";
import { useStageRayColor } from "./stage/stage-context";
import { TeamMascot } from "./stage/team-mascot";
import {
  MARHALA_FINISH_POSITION,
  MARHALA_START_POSITION,
} from "../marhala.presentation";
import styles from "./stage/stage.module.css";

interface MarhalaDetails {
  endedBy?: "finish" | "content-exhausted";
  positions?: Record<string, number>;
  turnsPlayed?: number;
}

function Dot({ slot, size = 14 }: { slot: TeamSlot; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "box-border inline-block flex-none rounded-full border-2 border-[hsl(var(--brand-navy))]",
        slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
      )}
    />
  );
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
  const rayColor = useStageRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const details = (result.details ?? {}) as MarhalaDetails;
  const exhausted = details.endedBy === "content-exhausted";
  const teams = snapshot.teams;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  const podium = teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, teams).slot,
    position: Math.min(
      details.positions?.[team.id] ?? MARHALA_START_POSITION,
      MARHALA_FINISH_POSITION,
    ),
  }));

  return (
    <div
      data-testid="marhala-result-recap"
      data-outcome={winnerId ? "win" : exhausted ? "exhausted" : "tie"}
      className="relative isolate flex min-h-[640px] flex-1 flex-col overflow-hidden rounded-[28px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      {sound && winnerId && (
        <CountdownSurfaceProvider surface="stage">
          <WinSound resultId={result.id} />
        </CountdownSurfaceProvider>
      )}
      <WorldRays color={rayColor} centerY="62%" className="-z-10" />
      {winnerId && <Confetti />}

      <header className={cn("px-6 pt-[18px] text-center", styles.fadeUp)}>
        <h1 className="akwaan-logo-title m-0 break-words text-[62px] leading-[84px]">
          {winnerName ? (
            <>
              كفو يا <bdi>{winnerName}</bdi>!
            </>
          ) : exhausted ? (
            "خلصت الأسئلة!"
          ) : (
            "تعادل!"
          )}
        </h1>
        <p className="m-0 text-[21px] font-medium leading-[30px] text-brand-slate">
          {winnerName
            ? "التحدي لكم، ومعه نقطة في المباراة"
            : exhausted
              ? "محد وصل النهاية، وما فيه نقطة هالمرة"
              : "محد قدر على الثاني، وما فيه نقطة هالمرة"}
        </p>
      </header>

      <div className="mx-auto box-border flex w-full max-w-[1340px] flex-1 gap-8 px-8">
        <section
          aria-label="وين وصلوا؟"
          className="min-w-0 flex-[1.35] basis-0 self-center"
        >
          <h2 className="m-0 mb-3 text-[22px] font-bold leading-8">
            وين وصلوا؟
          </h2>
          <ol
            className="m-0 flex max-w-[380px] list-none flex-col gap-3 p-0"
            data-testid="marhala-result-teams"
          >
            {podium.map((team, index) => {
              const done = team.position >= MARHALA_FINISH_POSITION;
              return (
                <li
                  key={team.id}
                  data-testid={`marhala-result-team-${team.slot}`}
                  className={cn(
                    "box-border flex flex-col gap-2.5 rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] pb-4 pt-3",
                    styles.resultRise,
                  )}
                  style={{ animationDelay: `${180 + index * 120}ms` }}
                >
                  <span className="flex items-center justify-between gap-3">
                    <strong className="flex min-w-0 items-center gap-2 text-[22px] font-bold leading-8">
                      <Dot slot={team.slot} />
                      <bdi className="min-w-0 truncate">{team.name}</bdi>
                    </strong>
                    <span className="flex-none text-[18px] font-medium leading-[26px] text-brand-slate">
                      {done ? "وصلوا النهاية" : `وقفوا عند ${team.position}`}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="block h-3.5 overflow-hidden rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender"
                  >
                    <span
                      className="block h-full rounded-full bg-[hsl(var(--brand-gold))]"
                      style={{
                        width: `${Math.round(
                          ((team.position - MARHALA_START_POSITION) /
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
        </section>

        <div
          className="flex flex-none items-end self-end"
          data-testid="marhala-podium"
        >
          {podium.map((team, index) => {
            const won = team.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            const total = team.position;
            return (
              <div
                key={team.id}
                className="flex w-[clamp(180px,15.5vw,236px)] flex-none flex-col items-center justify-end"
                data-winner={won ? "true" : "false"}
              >
                <span
                  className={cn(
                    "relative -mb-2.5 block",
                    won
                      ? "size-[184px]"
                      : winnerId
                        ? "size-[136px]"
                        : "size-[160px]",
                  )}
                >
                  {won && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -top-11 left-1/2 -translate-x-1/2",
                        styles.crownDrop,
                      )}
                    >
                      <Crown />
                    </span>
                  )}
                  <TeamMascot slot={team.slot} className="size-full" />
                </span>
                <div
                  className={cn(
                    "relative box-border flex w-full flex-col items-center border-[3px] border-b-0 border-[hsl(var(--brand-navy))] pt-2.5",
                    won ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
                    index === 0
                      ? "rounded-t-[22px]"
                      : "rounded-tl-[22px] border-r-0",
                    styles.podiumRise,
                  )}
                  style={{ height, animationDelay: `${index * 120}ms` }}
                >
                  <strong
                    data-testid={`marhala-station-${team.slot}`}
                    className={cn(
                      "akwaan-numeral font-bold",
                      won
                        ? "text-[104px] leading-[116px]"
                        : "text-[76px] leading-[88px]",
                    )}
                  >
                    {total}
                  </strong>
                  <span className="flex max-w-full items-center gap-2.5 text-[25px] font-bold leading-9">
                    <Dot slot={team.slot} size={18} />
                    <bdi className="line-clamp-2 min-w-0 break-words text-center">
                      {team.name}
                    </bdi>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <section className="flex min-w-0 flex-1 basis-0 flex-col items-end self-center">
          <div className="flex flex-col items-center gap-3">
            <span className="text-[21px] font-medium leading-7 text-brand-slate">
              اللي بعده
            </span>
            {continueAction ? (
              <button
                type="button"
                disabled={continueAction.disabled}
                onClick={
                  continueAction.inert ? undefined : continueAction.onClick
                }
                data-testid={
                  continueAction.inert
                    ? "challenge-result-continue-preview"
                    : "challenge-result-continue"
                }
                className={cn(
                  "box-border flex h-[72px] items-center gap-3.5 whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-7 text-[28px] font-bold text-[hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5 disabled:opacity-60",
                  styles.lit,
                )}
                style={
                  {
                    "--lit-ring": "hsl(var(--brand-gold) / 0.45)",
                  } as React.CSSProperties
                }
              >
                {continueAction.label}
                <NextArrow size={28} />
              </button>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
