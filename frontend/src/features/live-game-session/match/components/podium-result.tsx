"use client";

import { useContext, type CSSProperties, type ReactNode } from "react";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { PhoneResult, usePhoneResult } from "./phone-result";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { UnderlinedWord } from "./key-word-title";
import { Confetti, Crown, WinSound } from "./stage/celebration";
import { NextArrow } from "./stage/drawn-phone";
import { TeamDot } from "./stage/play-field";
import { useStageGlow } from "./stage/stage-context";
import { TeamMascot } from "./stage/team-mascot";
import { signedPoint } from "./stage/teams-stage";
import styles from "./stage/stage.module.css";

export interface PodiumTeam {
  id: string;
  name: string;
  slot: TeamSlot;
}

/** The two teams in the Match's own order: the first on the right. */
export function podiumTeams(snapshot: LiveSessionSnapshot): PodiumTeam[] {
  return snapshot.teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, snapshot.teams).slot,
  }));
}

/**
 * A finished challenge on its own full canvas, in the new look: who took it,
 * a list of what happened, the two teams on a podium whose height says who
 * won, and the way on. «من أول نغمة», «المرحلة» and «القطها» fill in the list
 * and each team's number.
 *
 * Read-only and entirely server-sourced.
 */
export function PodiumResult({
  result,
  snapshot,
  sound,
  testId,
  podiumTestId,
  outcome,
  noWinner = {
    title: "تعادل!",
    line: "محد قدر على الثاني، وما فيه نقطة هالمرة",
  },
  listTitle,
  listLabel,
  children,
  total,
  totalTestId,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  /** Cheer for a winner; off for a preview. */
  sound: boolean;
  testId: string;
  podiumTestId: string;
  outcome: string;
  /** What is said when nobody took it. */
  noWinner?: { title: string; line: string };
  listTitle: string;
  listLabel: string;
  children: ReactNode;
  /** The number a team stands on. */
  total: (team: PodiumTeam) => number;
  totalTestId: (team: PodiumTeam) => string;
}) {
  const glow = useStageGlow();
  const phone = usePhoneResult();
  const continueAction = useContext(ChallengeResultActionContext);
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  if (phone) {
    return (
      <PhoneResult
        result={result}
        snapshot={snapshot}
        listTitle={listTitle}
        valueOf={(teamId) => {
          const team = podiumTeams(snapshot).find((one) => one.id === teamId);
          return team ? total(team) : null;
        }}
      >
        {children}
      </PhoneResult>
    );
  }

  return (
    <LookStage
      glow={glow}
      data-testid={testId}
      data-outcome={outcome}
      className="relative isolate flex min-h-[640px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      {sound && winnerId && (
        <CountdownSurfaceProvider surface="stage">
          <WinSound resultId={result.id} />
        </CountdownSurfaceProvider>
      )}
      {winnerId && <Confetti />}

      <header className={cn("px-8 pt-[18px] text-center", styles.fadeUp)}>
        <h1
          className={cn(
            look.call,
            "m-0 break-words text-[66px] leading-[88px]",
          )}
        >
          {winnerName ? (
            <>
              كفو يا{" "}
              <UnderlinedWord tone="inherit">
                <bdi>{winnerName}</bdi>!
              </UnderlinedWord>
            </>
          ) : (
            <UnderlinedWord tone="inherit">{noWinner.title}</UnderlinedWord>
          )}
        </h1>
        <p className="m-0 mt-2.5 text-[22px] font-medium leading-[32px] text-[color:var(--look-on-soft)]">
          {winnerName ? "التحدي لكم، ومعه نقطة في المباراة" : noWinner.line}
        </p>
      </header>

      <div className="mx-auto box-border grid w-full max-w-[1312px] flex-1 grid-cols-[minmax(340px,1fr)_auto_auto] items-end gap-6 px-8 pb-0 pt-5 max-[1199px]:gap-4 max-[1199px]:px-5 max-[1023px]:grid-cols-[minmax(0,1fr)_auto]">
        <section aria-label={listLabel} className="min-w-0 self-center pb-8">
          <h2 className="m-0 mb-3 text-[27px] font-normal leading-9 [font-family:var(--look-title-font)]">
            {listTitle}
          </h2>
          {children}
        </section>

        <div className="flex items-end" data-testid={podiumTestId}>
          {podiumTeams(snapshot).map((team, index) => {
            const won = team.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            return (
              <div
                key={team.id}
                className="flex w-[clamp(190px,17vw,236px)] flex-col items-center max-[1199px]:w-[168px]"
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
                      won
                        ? "size-[184px]"
                        : winnerId
                          ? "size-[136px]"
                          : "size-[160px]",
                    )}
                  >
                    <TeamMascot
                      slot={team.slot}
                      pose={won ? "cheer" : winnerId ? "sad" : "stand"}
                      className="size-full"
                    />
                  </span>
                </div>
                <div
                  className={cn(
                    "box-border flex w-full flex-col items-center gap-1.5 px-3 pb-3 pt-4",
                    won
                      ? "rounded-t-[22px] bg-[var(--look-gold)] text-[color:var(--look-ink)]"
                      : team.slot === "1"
                        ? "bg-team-1-fill text-team-1-fill-foreground"
                        : "bg-team-2-fill text-team-2-fill-foreground",
                    !won &&
                      (index === 0 ? "rounded-tr-[22px]" : "rounded-tl-[22px]"),
                    styles.podiumRise,
                  )}
                  style={{
                    minHeight: height,
                    animationDelay: `${index * 120}ms`,
                  }}
                >
                  <strong
                    data-testid={totalTestId(team)}
                    className={cn(
                      "font-extrabold [font-family:var(--look-number-font)]",
                      won
                        ? "text-[104px] leading-[116px]"
                        : "text-[76px] leading-[88px]",
                    )}
                  >
                    {total(team)}
                  </strong>
                  <strong
                    className={cn(
                      "flex max-w-full items-center gap-2 text-center font-normal [font-family:var(--look-title-font)]",
                      team.name.length > 14
                        ? "text-[22px] leading-[28px]"
                        : "text-[26px] leading-[32px]",
                    )}
                  >
                    <TeamDot slot={team.slot} size={18} />
                    <bdi className="line-clamp-2 min-w-0 break-words">
                      {team.name}
                    </bdi>
                  </strong>
                </div>
              </div>
            );
          })}
        </div>

        {/* A tablet held upright has no third column: the way on goes above. */}
        <div className="flex flex-col items-center gap-3 self-center pb-8 text-center empty:pb-0 max-[1023px]:order-first max-[1023px]:col-span-2">
          {continueAction && (
            <span className="text-[20px] font-medium leading-[26px] text-[color:var(--look-on-soft)]">
              اللي بعده
            </span>
          )}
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
              style={
                {
                  "--lit-ring": "hsl(var(--brand-gold) / 0.45)",
                } as CSSProperties
              }
              className={cn(
                "box-border flex h-[72px] items-center gap-3 whitespace-nowrap rounded-full bg-[var(--look-gold)] px-7 text-[31px] font-normal text-[color:var(--look-ink)] transition-transform [font-family:var(--look-title-font)] hover:-translate-y-0.5 disabled:opacity-60 max-[1199px]:px-5 max-[1199px]:text-[25px]",
                styles.lit,
              )}
            >
              {continueAction.label}
              <NextArrow size={28} />
            </button>
          ) : null}
        </div>
      </div>
    </LookStage>
  );
}

/** One line of the list: what it was, who took it, and what it was worth. */
export function PodiumResultRow({
  index,
  testId,
  title,
  children,
  points,
}: {
  index: number;
  testId: string;
  title: ReactNode;
  children: ReactNode;
  /** Absent when nobody took it: «محد». */
  points?: number;
}) {
  return (
    <li
      data-testid={testId}
      className={cn(
        "box-border flex max-w-[460px] items-center gap-4 rounded-[20px] bg-[var(--look-cream)] px-4 py-2.5 text-[color:var(--look-ink)]",
        styles.resultRise,
      )}
      style={{ animationDelay: `${180 + index * 120}ms` }}
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-[var(--look-glow)] text-[22px] font-extrabold text-white [font-family:var(--look-number-font)]">
        {index + 1}
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block truncate text-[20px] font-bold leading-7">
          {title}
        </strong>
        <span className="flex items-center gap-1.5 text-[16px] font-medium leading-6 text-brand-slate">
          {children}
        </span>
      </span>
      {points === undefined ? (
        <span className="flex-none rounded-[10px] bg-[var(--look-lavender-soft)] px-3 text-[17px] font-bold leading-[30px] text-brand-slate">
          محد
        </span>
      ) : (
        <strong className="flex-none rounded-[10px] bg-[var(--look-right)] px-3 text-[20px] font-extrabold leading-[32px] text-white [font-family:var(--look-number-font)]">
          <bdi dir="ltr">{signedPoint(points)}</bdi>
        </strong>
      )}
    </li>
  );
}

/** «الفريق الأول من 4 ثواني»: a team and how it took the line. */
export function PodiumResultTeam({
  slot,
  name,
  children,
}: {
  slot: TeamSlot;
  name: string;
  children: ReactNode;
}) {
  return (
    <>
      <TeamDot slot={slot} size={14} />
      <bdi className="min-w-0 truncate">{name}</bdi>
      <span className="flex-none whitespace-nowrap">{children}</span>
    </>
  );
}
