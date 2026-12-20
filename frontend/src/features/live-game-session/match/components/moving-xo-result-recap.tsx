"use client";

import { useContext, type CSSProperties } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { MovingXoMark, markOf } from "../../components/moving-xo-board";
import type { LiveSessionSnapshot } from "../../model";
import {
  MOVING_XO_CONTENT_EXHAUSTED_COPY,
  correctByTeamOf,
} from "../moving-xo.presentation";
import { teamName } from "../presentation";
import type { MatchChallengeResult } from "../types";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { Confetti, Crown, WinSound } from "./ryo-result-recap";
import { NextArrow } from "./stage/drawn-phone";
import { useStageRayColor } from "./stage/stage-context";
import { TeamMascot } from "./stage/team-mascot";
import styles from "./stage/stage.module.css";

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
  const rayColor = useStageRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const endedBy = result.details.endedBy;
  const exhausted = endedBy === "content-exhausted";
  const correct = correctByTeamOf(result.details.correctByTeam);
  const teams = snapshot.teams;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  const winnerPoints =
    result.matchPoints.find((entry) => entry.teamId === winnerId)?.points ?? 1;
  const sides = teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, teams).slot,
    mark: markOf(team.id, teams),
    correct: correct[team.id] ?? 0,
  }));

  return (
    <div
      data-testid="moving-xo-result-recap"
      data-outcome={winnerId ? "win" : exhausted ? "exhausted" : "draw"}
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
            "خلصت الألغاز"
          ) : (
            "تعادل!"
          )}
        </h1>
        <p className="m-0 text-[21px] font-medium leading-[30px] text-brand-slate">
          {winnerName
            ? winnerPoints > 1
              ? "التحدي لكم، ومعه نقطتين في المباراة"
              : "التحدي لكم، ومعه نقطة في المباراة"
            : exhausted
              ? MOVING_XO_CONTENT_EXHAUSTED_COPY
              : "امتلت اللوحة وما أحد كمّلها، وما فيه نقطة هالمرة"}
        </p>
      </header>

      <div className="mx-auto box-border flex w-full max-w-[1340px] flex-1 gap-8 px-8">
        <section
          aria-label="كيف لعبوها؟"
          className="min-w-0 flex-1 basis-0 self-center"
        >
          <h2 className="m-0 mb-3 text-[22px] font-bold leading-8">
            كيف لعبوها؟
          </h2>
          <ol
            className="m-0 flex max-w-[380px] list-none flex-col gap-3.5 p-0"
            data-testid="moving-xo-result-rows"
          >
            {sides.map((side, index) => (
              <li
                key={side.id}
                data-testid={`moving-xo-result-row-${side.slot}`}
                className={cn(
                  "box-border flex items-center gap-4 rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] pb-4 pt-3.5",
                  styles.resultRise,
                )}
                style={{ animationDelay: `${180 + index * 120}ms` }}
              >
                {side.mark && (
                  <MovingXoMark
                    symbol={side.mark.symbol}
                    slot={side.mark.slot}
                    size={46}
                  />
                )}
                <span className="min-w-0">
                  <strong className="block text-[21px] font-bold leading-[30px]">
                    {winnerId
                      ? side.id === winnerId
                        ? "كمّلوا 3 على خط"
                        : "ما لحقوا يكمّلون"
                      : "ما كمّلوا خط"}
                  </strong>
                  <span className="text-[18px] font-medium leading-[26px] text-brand-slate">
                    جاوبوا {side.correct} صح
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div
          className="flex flex-none items-end self-end"
          data-testid="moving-xo-podium"
        >
          {sides.map((side, index) => {
            const won = side.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            return (
              <div
                key={side.id}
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
                  <TeamMascot slot={side.slot} className="size-full" />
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
                    data-testid={`moving-xo-total-${side.slot}`}
                    className={cn(
                      "akwaan-numeral font-bold",
                      won
                        ? "text-[104px] leading-[116px]"
                        : "text-[76px] leading-[88px]",
                    )}
                  >
                    {side.correct}
                  </strong>
                  <span className="flex max-w-full items-center gap-2.5 text-[25px] font-bold leading-9">
                    <Dot slot={side.slot} size={18} />
                    <bdi className="line-clamp-2 min-w-0 break-words text-center">
                      {side.name}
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
                  { "--lit-ring": "hsl(var(--brand-gold) / 0.45)" } as CSSProperties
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
