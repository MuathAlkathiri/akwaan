"use client";

import { useContext, type CSSProperties } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { WorldRays } from "@/components/akwaan/world-rays";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import {
  firstNoteReward,
  firstNoteSecondsLabel,
} from "../first-note.presentation";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { Confetti, Crown, WinSound } from "./ryo-result-recap";
import { NextArrow } from "./stage/drawn-phone";
import { TeamDot } from "./stage/play-field";
import { useStageRayColor } from "./stage/stage-context";
import { TeamMascot } from "./stage/team-mascot";
import { signedPoint } from "./stage/teams-stage";
import styles from "./stage/stage.module.css";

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
  const rayColor = useStageRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const details = (result.details ?? {}) as FirstNoteDetails;
  const items = details.items ?? [];
  const teams = snapshot.teams;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  const podium = teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, teams).slot,
  }));

  return (
    <div
      data-testid="first-note-challenge-result"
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
          aria-label="الأغاني"
          className="min-w-0 flex-1 basis-0 self-center"
        >
          <h2 className="m-0 mb-3 text-[22px] font-bold leading-8">
            مين عرفها؟
          </h2>
          <ol
            className="m-0 flex max-w-[380px] list-none flex-col gap-2.5 p-0"
            data-testid="first-note-result-items"
          >
            {items.map((item, index) => {
              const won = item.winnerTeamId;
              const points = won
                ? (item.points?.[won] ?? firstNoteReward(item.finalBidSeconds))
                : 0;
              return (
                <li
                  key={`${index}:${item.title}`}
                  data-testid={`first-note-result-item-${index}`}
                  className={cn(
                    "box-border flex items-center justify-between gap-3.5 rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] pb-2.5 pt-2",
                    styles.resultRise,
                  )}
                  style={{ animationDelay: `${180 + index * 120}ms` }}
                >
                  <span className="min-w-0">
                    <strong className="block truncate text-[22px] font-bold leading-8">
                      <BidiText>{item.title}</BidiText>
                    </strong>
                    <span className="flex items-center gap-2 text-[18px] font-medium leading-[26px] text-brand-slate">
                      {won ? (
                        <>
                          <TeamDot
                            slot={teamIdentityOf(won, teams).slot}
                            size={14}
                          />
                          <bdi className="min-w-0 truncate">
                            {teamName(snapshot, won)}
                          </bdi>
                          <span className="flex-none whitespace-nowrap">
                            {item.stolen
                              ? "سرقوها"
                              : `من ${firstNoteSecondsLabel(item.finalBidSeconds)}`}
                          </span>
                        </>
                      ) : (
                        "محد عرفها"
                      )}
                    </span>
                  </span>
                  {won ? (
                    <strong className="flex-none rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-mint px-3 text-[22px] font-bold leading-[34px]">
                      <bdi dir="ltr">{signedPoint(points)}</bdi>
                    </strong>
                  ) : (
                    <span className="flex-none rounded-xl border-[2.5px] border-lobby-line bg-brand-lavender px-3 text-[18px] font-bold leading-[34px] text-brand-slate">
                      محد
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <div
          className="flex flex-none items-end self-end"
          data-testid="first-note-podium"
        >
          {podium.map((team, index) => {
            const won = team.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            const total = details.mechanicTotals?.[team.id] ?? 0;
            return (
              <div
                key={team.id}
                className="flex w-[236px] flex-none flex-col items-center justify-end"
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
                    data-testid={`first-note-total-${team.slot}`}
                    className={cn(
                      "akwaan-numeral font-bold",
                      won
                        ? "text-[104px] leading-[116px]"
                        : "text-[76px] leading-[88px]",
                    )}
                  >
                    {total}
                  </strong>
                  <span
                    className={cn(
                      "flex max-w-full items-center gap-2.5 px-2 font-bold",
                      team.name.length > 12
                        ? "text-[20px] leading-7"
                        : "text-[25px] leading-9",
                    )}
                  >
                    <TeamDot slot={team.slot} size={18} />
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
                  } as CSSProperties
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
