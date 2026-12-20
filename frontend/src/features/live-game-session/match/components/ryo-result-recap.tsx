"use client";

import { useContext, useEffect } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { WorldRays } from "@/components/akwaan/world-rays";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { teamName } from "../presentation";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import {
  ryoAnswered,
  ryoDecisionText,
  ryoNoPoints,
  ryoPointsOf,
} from "../../components/ryo-view-model";
import { useRyoRayColor } from "../../components/ryo-tv-screen";
import { CrossIcon, NextArrow, TickIcon } from "./stage/drawn-phone";
import { usePlaySound } from "./stage/play-sound";
import { TeamMascot } from "./stage/team-mascot";
import { signedPoint } from "./stage/teams-stage";
import styles from "./stage/stage.module.css";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";

/**
 * One RYO item, as the server recorded it.
 *
 * The answer, whether it was right, the opposing team's blind read, the two
 * participants who were authoritative for them, and the points it moved for
 * each team.
 */
export interface RyoResultItem {
  itemIndex?: number;
  prompt?: string;
  answeringTeamId?: string;
  answererParticipantId?: string;
  selectedAnswer?: string | number | null;
  correctAnswer?: string | number | null;
  correct?: boolean;
  opposingTeamId?: string;
  deciderParticipantId?: string;
  decision?: "trust" | "steal" | string;
  /** Whether the answering team sent an answer at all. */
  answerSubmitted?: boolean;
  /** Whether the reading team decided; a missing read is scored as trust. */
  decisionSubmitted?: boolean;
  /** Every team's points from this item, both teams always present. */
  pointsByTeam?: Record<string, number>;
  /**
   * The signed payoff this interaction moved *inside the mechanic*, from a
   * record before `pointsByTeam`. Not a Match point.
   */
  mechanicPoints?: Array<{ teamId: string; points: number }>;
}

export interface RyoResultDetails {
  itemsPlayed?: number;
  items?: RyoResultItem[];
  /** The challenge's own signed totals, e.g. `{ teamA: 2, teamB: -1 }`. */
  mechanicTotals?: Record<string, number>;
  tie?: boolean;
}

/** Results already cheered on this screen, so a re-render never cheers twice. */
const cheered = new Set<string>();

export function WinSound({ resultId }: { resultId: string }) {
  const play = usePlaySound();
  useEffect(() => {
    if (cheered.has(resultId)) return;
    cheered.add(resultId);
    play("win");
  }, [play, resultId]);
  return null;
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
 * The finished «اقرأ خصمك», on its own full canvas: who took it, each
 * question's answer with what both teams did and what it earned them, the two
 * teams on a podium whose height says who won, and the way on.
 *
 * Read-only and entirely server-sourced: the winner comes from the record, and
 * every point shown is one the server published for that item.
 */
export function RyoResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  /** Cheer for a winner; off for a preview. */
  sound?: boolean;
}) {
  const rayColor = useRyoRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const details = result.details as RyoResultDetails | undefined;
  const items = details?.items ?? [];
  const teams = snapshot.teams;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;

  const itemPoints = items.map((item) =>
    ryoPointsOf(
      item as unknown as Record<string, unknown>,
      {
        ...(item.answeringTeamId
          ? { answeringTeamId: item.answeringTeamId }
          : {}),
        ...(item.opposingTeamId ? { opposingTeamId: item.opposingTeamId } : {}),
      },
    ),
  );
  // The two teams, in the Match's own order: the first on the right.
  const podium = teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, teams).slot,
  }));

  return (
    <div
      data-testid="ryo-result-recap"
      data-outcome={winnerId ? "win" : "tie"}
      className="relative isolate flex min-h-[640px] flex-1 flex-col overflow-hidden rounded-[28px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      {sound && winnerId && (
        <CountdownSurfaceProvider surface="stage">
          <WinSound resultId={result.id} />
        </CountdownSurfaceProvider>
      )}
      <WorldRays color={rayColor} centerY="64%" className="-z-10" />
      {winnerId && <Confetti />}

      <header
        data-testid="ryo-result-winner"
        className={cn("px-8 pt-6 text-center", styles.fadeUp)}
      >
        <h1 className="akwaan-logo-title m-0 break-words text-[clamp(44px,4.4vw,62px)] leading-[1.35]">
          {winnerName ? (
            <>
              كفو يا <bdi>{winnerName}</bdi>!
            </>
          ) : (
            "تعادل!"
          )}
        </h1>
        <p
          data-testid="ryo-match-point"
          className="m-0 mt-1 text-[22px] font-medium leading-[34px] text-brand-slate"
        >
          {winnerName
            ? "التحدي لكم، ومعه نقطة في المباراة"
            : "محد قدر على الثاني، وما فيه نقطة هالمرة"}
        </p>
      </header>

      <div className="mx-auto box-border grid w-full max-w-[1312px] flex-1 grid-cols-[minmax(0,1fr)_auto_220px] items-end gap-8 px-8 pb-0 pt-5">
        <section aria-label="مين أخذها؟" className="self-center pb-8">
          <h2 className="m-0 mb-3 text-[21px] font-bold leading-8">
            مين أخذها؟
          </h2>
          <ol
            className="m-0 flex list-none flex-col gap-2.5 p-0"
            data-testid="ryo-result-items"
          >
            {items.map((item, index) => {
              const points = itemPoints[index] ?? {};
              const answeringSlot = teamIdentityOf(
                item.answeringTeamId,
                teams,
              ).slot;
              const opposingSlot = teamIdentityOf(
                item.opposingTeamId,
                teams,
              ).slot;
              const answered = ryoAnswered(
                item as unknown as Record<string, unknown>,
              );
              // In the Match's own team order, the first team's chip first.
              const order = (teamId: string) => {
                const at = teams.findIndex((team) => team.id === teamId);
                return at < 0 ? teams.length : at;
              };
              const earned = Object.entries(points)
                .filter(([, delta]) => delta !== 0)
                .sort(([a], [b]) => order(a) - order(b));
              return (
                <li
                  key={item.itemIndex ?? index}
                  data-testid={`ryo-result-item-${index}`}
                  className={cn(
                    "box-border flex items-center gap-4 rounded-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-4 py-2.5",
                    styles.resultRise,
                  )}
                  style={{ animationDelay: `${180 + index * 120}ms` }}
                >
                  <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-lobby-card-2 text-[22px] font-bold text-white">
                    {index + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <strong className="truncate text-[20px] font-bold leading-7">
                      <BidiText>{String(item.correctAnswer ?? "—")}</BidiText>
                    </strong>
                    <span className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[16px] font-medium leading-6 text-brand-slate">
                      <span
                        className="inline-flex items-center gap-1.5 whitespace-nowrap"
                        data-testid={`ryo-result-answer-${index}`}
                      >
                        <Dot slot={answeringSlot} />
                        <span className="sr-only">
                          {teamName(snapshot, item.answeringTeamId)}
                        </span>
                        {answered ? (
                          <>
                            {item.correct ? "جاوبوا صح" : "جاوبوا غلط"}
                            <span
                              className={cn(
                                "inline-flex size-5 items-center justify-center rounded-full border-2 border-[hsl(var(--brand-navy))]",
                                item.correct ? "bg-sem-success" : "bg-sem-error",
                              )}
                            >
                              {item.correct ? (
                                <TickIcon size={12} />
                              ) : (
                                <CrossIcon size={11} />
                              )}
                            </span>
                          </>
                        ) : (
                          "ما جاوبوا"
                        )}
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 whitespace-nowrap"
                        data-testid={`ryo-result-read-${index}`}
                      >
                        <Dot slot={opposingSlot} />
                        <span className="sr-only">
                          {teamName(snapshot, item.opposingTeamId)}
                        </span>
                        {ryoDecisionText(item.decision, item.decisionSubmitted)}
                      </span>
                    </span>
                  </div>
                  <span
                    // Two points stack, so the decisions beside them never wrap.
                    className="flex flex-none flex-col items-end gap-1"
                    data-testid={`ryo-result-points-${index}`}
                  >
                    {ryoNoPoints(points) || earned.length === 0 ? (
                      <span className="rounded-[10px] border-[2.5px] border-lobby-line bg-brand-lavender px-3 text-[17px] font-bold leading-[30px] text-brand-slate">
                        محد
                      </span>
                    ) : (
                      earned.map(([teamId, delta]) => (
                        <span
                          key={teamId}
                          data-delta={delta}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-[10px] border-[2.5px] border-[hsl(var(--brand-navy))] px-2.5 text-[18px] font-bold leading-[30px]",
                            delta > 0 ? "bg-brand-mint" : "bg-brand-coral",
                          )}
                        >
                          <Dot slot={teamIdentityOf(teamId, teams).slot} size={12} />
                          <span className="sr-only">
                            {teamName(snapshot, teamId)}
                          </span>
                          <bdi dir="ltr">{signedPoint(delta)}</bdi>
                        </span>
                      ))
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="flex items-end" data-testid="ryo-podium">
          {podium.map((team, index) => {
            const won = team.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            const total = details?.mechanicTotals?.[team.id];
            return (
              <div
                key={team.id}
                className="flex w-[236px] flex-col items-center"
                data-testid={`ryo-podium-${team.slot}`}
                data-winner={won ? "true" : "false"}
              >
                <div className="relative flex flex-col items-center">
                  {won && (
                    <span
                      aria-hidden
                      className={cn("absolute -top-11", styles.crownDrop)}
                    >
                      <Crown />
                    </span>
                  )}
                  <span
                    className={cn(
                      "block",
                      won ? "size-[184px]" : winnerId ? "size-[136px]" : "size-[160px]",
                    )}
                  >
                    <TeamMascot slot={team.slot} className="size-full" />
                  </span>
                </div>
                <div
                  className={cn(
                    "box-border flex w-full flex-col items-center gap-1.5 border-[2.5px] border-[hsl(var(--brand-navy))] px-3 pb-3 pt-4",
                    won ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
                    index === 0
                      ? "rounded-tr-[22px]"
                      : "rounded-tl-[22px] border-r-0",
                    styles.podiumRise,
                  )}
                  style={{ minHeight: height, animationDelay: `${index * 120}ms` }}
                >
                  {typeof total === "number" && (
                    // The challenge total, plain like the reference: no plus
                    // sign, the true minus when a team ends below zero.
                    <strong
                      data-testid={`ryo-mechanic-total-${team.slot}`}
                      className={cn(
                        "font-bold",
                        won
                          ? "text-[104px] leading-[116px]"
                          : "text-[76px] leading-[88px]",
                      )}
                    >
                      <bdi dir="ltr">
                        {total < 0 ? `−${Math.abs(total)}` : String(total)}
                      </bdi>
                    </strong>
                  )}
                  <strong className="flex max-w-full items-center gap-2 text-center text-[22px] font-bold leading-[30px]">
                    <Dot slot={team.slot} size={16} />
                    <bdi className="line-clamp-2 min-w-0 break-words">
                      {team.name}
                    </bdi>
                  </strong>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-3 self-center pb-8 text-center">
          <span className="text-[20px] font-medium leading-[26px] text-brand-slate">
            اللي بعده
          </span>
          {continueAction ? (
            <button
              type="button"
              disabled={continueAction.disabled}
              onClick={continueAction.inert ? undefined : continueAction.onClick}
              data-testid={
                continueAction.inert
                  ? "challenge-result-continue-preview"
                  : "challenge-result-continue"
              }
              className={cn(
                "box-border flex h-[72px] items-center gap-3 whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6 text-[27px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5 disabled:opacity-60",
              )}
            >
              {continueAction.label}
              <NextArrow size={28} />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Crown() {
  return (
    <svg
      width="76"
      height="56"
      viewBox="0 0 76 56"
      aria-hidden
      stroke="hsl(var(--brand-navy))"
      strokeWidth="3.5"
      strokeLinejoin="round"
      fill="hsl(var(--brand-gold))"
    >
      <path d="M6 18l16 14L38 6l16 26 16-14-6 34H12z" />
    </svg>
  );
}

const CONFETTI = [
  { left: 8, delay: 0, slot: "gold" },
  { left: 17, delay: 380, slot: "1" },
  { left: 26, delay: 120, slot: "mint" },
  { left: 38, delay: 620, slot: "2" },
  { left: 49, delay: 240, slot: "gold" },
  { left: 61, delay: 500, slot: "coral" },
  { left: 72, delay: 60, slot: "1" },
  { left: 83, delay: 440, slot: "mint" },
  { left: 92, delay: 200, slot: "2" },
] as const;

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-[5]">
      {CONFETTI.map((piece, index) => (
        <i
          key={index}
          className={cn(
            "absolute top-0 block h-[18px] w-[10px] rounded-[3px] border-2 border-[hsl(var(--brand-navy))]",
            piece.slot === "gold"
              ? "bg-[hsl(var(--brand-gold))]"
              : piece.slot === "mint"
                ? "bg-brand-mint"
                : piece.slot === "coral"
                  ? "bg-brand-coral"
                  : piece.slot === "1"
                    ? "bg-team-1-base"
                    : "bg-team-2-base",
            styles.confetti,
          )}
          style={{ left: `${piece.left}%`, animationDelay: `${piece.delay}ms` }}
        />
      ))}
    </div>
  );
}
