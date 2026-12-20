"use client";

import { useContext } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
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
import { signedPoint } from "./stage/teams-stage";
import styles from "./stage/stage.module.css";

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

function Flame() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="#FF7B6B"
      stroke="hsl(var(--brand-navy))"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden
      className="flex-none"
    >
      <path d="M12.5 2.5c.6 3.6 5.8 5.5 5.8 11a6.3 6.3 0 0 1-12.6 0c0-2.4 1.1-4 2.5-5.4.2 1.7.9 2.7 2 3.1-.6-3.5.2-6.6 2.3-8.7z" />
    </svg>
  );
}

/**
 * The finished «لا تحرقها», on its own full canvas: who took it, the way on,
 * the two teams on a podium whose height says who won, and every dish with
 * what each team made of it («كيف طلعت الأطباق؟») — a mint chip for its
 * points, gold for a full dish, and a coral «انحرق» for a burnt one.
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
  const rayColor = useStageRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const details = (result.details ?? {}) as LaTahriqhaDetails;
  const dishes = details.dishes ?? [];
  const teams = snapshot.teams;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  const podium = teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, teams).slot,
  }));
  const order = podium.map((team) => team.id);
  const totals = details.mechanicTotals ?? {};

  return (
    <div
      data-testid="la-tahriqha-challenge-result"
      data-outcome={winnerId ? "win" : "tie"}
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
          ) : (
            "تعادل!"
          )}
        </h1>
        <p className="m-0 text-[21px] font-medium leading-[30px] text-brand-slate">
          {winnerName
            ? "التحدي لكم، ومعه نقطة في المباراة"
            : "محد قدر على الثاني، وما فيه نقطة هالمرة"}
        </p>
      </header>

      <div className="mx-auto box-border flex w-full max-w-[1340px] flex-1 gap-8 px-8">
        <section
          aria-label="الأطباق"
          className="min-w-0 flex-[1.35] basis-0 self-center"
        >
          <h2 className="m-0 mb-3 text-[22px] font-bold leading-8">
            كيف طلعت الأطباق؟
          </h2>
          <ol
            className="m-0 flex max-w-[380px] list-none flex-col gap-3 p-0"
            data-testid="la-tahriqha-result-items"
          >
            {dishes.map((dish, index) => {
              const rows = (dish.teams ?? [])
                .slice()
                .sort((a, b) => order.indexOf(a.teamId) - order.indexOf(b.teamId));
              return (
                <li
                  key={`${index}:${dish.dishName}`}
                  data-testid={`la-tahriqha-result-dish-${index}`}
                  className={cn(
                    "box-border rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] pb-3.5 pt-2.5",
                    styles.resultRise,
                  )}
                  style={{ animationDelay: `${180 + index * 120}ms` }}
                >
                  <strong className="block truncate text-[22px] font-bold leading-[34px]">
                    <BidiText>{dish.dishName}</BidiText>
                  </strong>
                  <span className="mt-1.5 grid grid-cols-2 gap-2.5">
                    {rows.map((team) => (
                      <span
                        key={team.teamId}
                        data-testid={`la-tahriqha-result-chip-${index}-${teamIdentityOf(team.teamId, teams).slot}`}
                        data-outcome={
                          team.burned ? "burned" : team.perfect ? "perfect" : "points"
                        }
                        className="box-border flex h-10 items-center justify-between gap-2 rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] px-3 text-[19px] font-bold"
                        style={{
                          background: team.burned
                            ? "#FFE4DF"
                            : team.perfect
                              ? "hsl(var(--brand-gold))"
                              : "#DDF7EA",
                        }}
                      >
                        <Dot slot={teamIdentityOf(team.teamId, teams).slot} />
                        {team.burned ? (
                          <span className="flex items-center gap-1.5">
                            <Flame />
                            انحرق
                          </span>
                        ) : (
                          <bdi dir="ltr">{signedPoint(team.points)}</bdi>
                        )}
                      </span>
                    ))}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <div
          className="flex flex-none items-end self-end"
          data-testid="la-tahriqha-podium"
        >
          {podium.map((team, index) => {
            const won = team.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            const total = totals[team.id] ?? 0;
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
                    data-testid={`la-tahriqha-total-${team.slot}`}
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
