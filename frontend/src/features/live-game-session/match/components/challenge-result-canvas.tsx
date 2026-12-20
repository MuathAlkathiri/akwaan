"use client";

import { useContext, type CSSProperties, type ReactNode } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import { teamName } from "../presentation";
import type { MatchChallengeResult } from "../types";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { Confetti, Crown, WinSound } from "./ryo-result-recap";
import { NextArrow } from "./stage/drawn-phone";
import { TeamDot } from "./stage/play-field";
import { useStageRayColor } from "./stage/stage-context";
import { TeamMascot } from "./stage/team-mascot";
import { signedPoint } from "./stage/teams-stage";
import styles from "./stage/stage.module.css";

/** One round of the finished challenge, a line of the recap. */
export interface ResultRow {
  key: string;
  testId?: string;
  /** The answer, in words, a number, a colour or a picture. */
  main: ReactNode;
  /** Who did what with it, under the answer. Left out of a long recap. */
  sub?: ReactNode;
  /** What it was worth or how it ended, at the row's end. */
  end?: ReactNode;
}

/** Up to here each round gets its two-line card; past it, one line each. */
const ROOMY_ROWS = 6;
/** The most one screen holds, in two columns. Older rounds are counted. */
const MOST_ROWS = 16;

/** What a round was worth, and to whom: a dot and the points. */
export function ResultPoints({ slot, points }: { slot: TeamSlot; points: number }) {
  return (
    <strong
      className={cn(
        "flex flex-none items-center gap-2 rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] px-3 text-[22px] font-bold leading-[34px]",
        points > 0 ? "bg-brand-mint" : "bg-brand-coral",
      )}
    >
      <TeamDot slot={slot} size={14} />
      <bdi dir="ltr">{signedPoint(points)}</bdi>
    </strong>
  );
}

/** A round nobody gained from, said calmly: «محد», «تخطي». */
export function ResultQuiet({ children }: { children: ReactNode }) {
  return (
    <span className="flex-none whitespace-nowrap rounded-xl border-[2.5px] border-lobby-line bg-brand-lavender px-3 text-[18px] font-bold leading-[34px] text-brand-slate">
      {children}
    </span>
  );
}

/**
 * The finished challenge on its own full canvas, for every challenge without a
 * drawn result of its own: who took it and the Match point, its rounds in
 * short, both teams on a podium whose height says who won, the Match's new
 * score, and the way on. Who picks next stands above it, in the Match's
 * highlight strip.
 *
 * However many rounds were played it is one screen: past six they become one
 * line each in two columns, and past sixteen the latest are shown and the rest
 * counted. Read-only and entirely server-sourced.
 */
export function ChallengeResultCanvas({
  result,
  snapshot,
  testId,
  listTitle,
  rows,
  totals,
  unit,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  testId: string;
  listTitle: string;
  rows: ResultRow[];
  /** The challenge's own count per team, on its podium. */
  totals?: Record<string, number>;
  /** What the count counts, under the number. */
  unit?: string;
  sound?: boolean;
}) {
  const rayColor = useStageRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const teams = snapshot.teams;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  const matchPoint = winnerId
    ? (result.matchPoints?.find((entry) => entry.teamId === winnerId)?.points ?? 1)
    : 0;
  const podium = teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, teams).slot,
    score: snapshot.match?.standings?.find((entry) => entry.teamId === team.id)
      ?.displayTotal,
  }));
  const long = rows.length > ROOMY_ROWS;
  const hidden = Math.max(0, rows.length - MOST_ROWS);
  const shown = rows.slice(hidden);

  return (
    <div
      data-testid={testId}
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
        <h1
          data-testid="challenge-result-winner"
          className="akwaan-logo-title m-0 break-words text-[62px] leading-[84px]"
        >
          {winnerName ? (
            <>
              كفو يا <bdi>{winnerName}</bdi>!
            </>
          ) : (
            "تعادل!"
          )}
        </h1>
        <p
          data-testid="challenge-match-point"
          className="m-0 text-[21px] font-medium leading-[30px] text-brand-slate"
        >
          {!winnerName
            ? "محد قدر على الثاني، وما فيه نقطة هالمرة"
            : matchPoint === 2
              ? "التحدي لكم، ومعه نقطتين في المباراة"
              : "التحدي لكم، ومعه نقطة في المباراة"}
        </p>
      </header>

      <div
        className={cn(
          "mx-auto box-border flex w-full max-w-[1340px] flex-1 px-8",
          long ? "gap-6" : "gap-8",
          rows.length === 0 && "justify-center",
        )}
      >
        {rows.length > 0 && (
          <section
            aria-label={listTitle}
            className={cn(
              "min-w-0 basis-0 self-center py-4",
              long ? "flex-[2.1]" : "flex-[1.6]",
            )}
          >
            <h2 className="m-0 mb-3 flex items-baseline gap-3 text-[22px] font-bold leading-8">
              {listTitle}
              {hidden > 0 && (
                <span
                  data-testid="challenge-result-earlier"
                  className="text-[18px] font-medium text-brand-slate"
                >
                  وقبلها {hidden}
                </span>
              )}
            </h2>
            <ol
              data-testid="challenge-result-rows"
              data-long={long}
              className={cn(
                "m-0 list-none p-0",
                long
                  ? "grid grid-flow-col grid-cols-2 gap-x-3 gap-y-2"
                  : "flex max-w-[540px] flex-col gap-2.5",
              )}
              style={
                long
                  ? { gridTemplateRows: `repeat(${Math.ceil(shown.length / 2)}, auto)` }
                  : undefined
              }
            >
              {shown.map((row, index) => (
                <li
                  key={row.key}
                  {...(row.testId ? { "data-testid": row.testId } : {})}
                  className={cn(
                    "box-border flex min-w-0 items-center border-[2.5px] border-[hsl(var(--brand-navy))] bg-white",
                    long
                      ? "h-12 gap-2.5 rounded-[14px] pe-2 ps-1.5"
                      : "gap-3.5 rounded-[20px] py-2.5 pe-4 ps-3.5",
                    styles.resultRise,
                  )}
                  style={{ animationDelay: `${180 + index * (long ? 50 : 110)}ms` }}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid flex-none place-items-center bg-[hsl(var(--brand-purple))] font-bold text-white",
                      long
                        ? "size-8 rounded-[10px] text-[18px]"
                        : "size-10 rounded-xl text-[22px]",
                    )}
                  >
                    {hidden + index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong
                      className={cn(
                        "block truncate font-bold",
                        long ? "text-[20px] leading-8" : "text-[24px] leading-9",
                      )}
                    >
                      {row.main}
                    </strong>
                    {!long && row.sub && (
                      <span className="block text-[18px] font-medium leading-[26px] text-brand-slate">
                        {row.sub}
                      </span>
                    )}
                  </span>
                  {row.end}
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="flex flex-none items-end self-end" data-testid="challenge-podium">
          {podium.map((team, index) => {
            const won = team.id === winnerId;
            return (
              <div
                key={team.id}
                className={cn(
                  "flex flex-none flex-col items-center justify-end",
                  long ? "w-[176px]" : "w-[clamp(180px,15.5vw,236px)]",
                )}
                data-winner={won ? "true" : "false"}
              >
                <span
                  className={cn(
                    "relative -mb-2.5 block",
                    won
                      ? long
                        ? "size-[150px]"
                        : "size-[184px]"
                      : winnerId
                        ? long
                          ? "size-[116px]"
                          : "size-[136px]"
                        : "size-[150px]",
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
                    "relative box-border flex w-full flex-col items-center border-[3px] border-b-0 border-[hsl(var(--brand-navy))] px-2 pt-2",
                    won ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
                    won
                      ? "rounded-t-[22px]"
                      : index === 0
                        ? "rounded-tr-[22px] border-l-0"
                        : "rounded-tl-[22px] border-r-0",
                    // Level ground keeps both its corners and its middle line.
                    !winnerId && index === 0 && "border-l-[3px]",
                    styles.podiumRise,
                  )}
                  style={{
                    height: winnerId ? (won ? 240 : 190) : 200,
                    animationDelay: `${index * 120}ms`,
                  }}
                >
                  {totals && (
                    <>
                      <strong
                        data-testid={`challenge-total-${team.slot}`}
                        className={cn(
                          "akwaan-numeral font-bold",
                          won
                            ? "text-[92px] leading-[100px]"
                            : "text-[68px] leading-[76px]",
                        )}
                      >
                        {totals[team.id] ?? 0}
                      </strong>
                      {unit && (
                        <span className="text-[18px] font-medium leading-6">
                          {unit}
                        </span>
                      )}
                    </>
                  )}
                  <span
                    className={cn(
                      "mt-1 flex max-w-full items-center gap-2 font-bold",
                      long ? "text-[20px] leading-[26px]" : "text-[23px] leading-[30px]",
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
          <div className="flex flex-col items-center gap-7">
            {podium.length === 2 && podium.every((team) => team.score !== undefined) && (
              <div
                data-testid="challenge-result-match-score"
                className={cn(
                  "box-border flex flex-col items-center gap-1 rounded-[22px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-6 pb-3 pt-2",
                  styles.resultRise,
                )}
                style={{ animationDelay: "420ms" }}
              >
                <span className="whitespace-nowrap text-[19px] font-medium leading-7 text-brand-slate">
                  المباراة الحين
                </span>
                <span className="flex items-center gap-3.5 text-[44px] font-bold leading-[52px]">
                  <TeamDot slot={podium[0]!.slot} size={20} />
                  <span className="akwaan-numeral">{podium[0]!.score}</span>
                  <span aria-hidden className="text-[28px] text-brand-slate">
                    –
                  </span>
                  <span className="akwaan-numeral">{podium[1]!.score}</span>
                  <TeamDot slot={podium[1]!.slot} size={20} />
                </span>
              </div>
            )}
            {continueAction && (
              <div className="flex flex-col items-center gap-3">
                <span className="text-[21px] font-medium leading-7 text-brand-slate">
                  اللي بعده
                </span>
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
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
