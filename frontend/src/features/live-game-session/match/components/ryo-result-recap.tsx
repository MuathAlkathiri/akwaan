"use client";

import { useContext, type CSSProperties } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { teamName } from "../presentation";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { PhoneResult, usePhoneResult } from "./phone-result";
import {
  ryoAnswered,
  ryoDecisionText,
  ryoNoPoints,
  ryoPointsOf,
} from "../../components/ryo-view-model";
import {
  ryoReadWasRight,
  ryoRoundOutcome,
} from "../../components/ryo-round-copy";
import { CrossIcon, NextArrow, TickIcon } from "./stage/drawn-phone";
import { Confetti, Crown, WinSound } from "./stage/celebration";
import { UnderlinedWord } from "./key-word-title";
import { TeamDot } from "./stage/play-field";
import { useStageGlow } from "./stage/stage-context";
import { TeamMascot } from "./stage/team-mascot";
import { signedPoint } from "./stage/teams-stage";
import styles from "./stage/stage.module.css";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";

// Moved to the stage folder; the recaps that import them from here still do.
export { Confetti, Crown, WinSound };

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
  /** Whether the reading team decided at all. */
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

/** A small tick or cross beside what a team did. */
function Mark({ right }: { right: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex size-5 flex-none items-center justify-center rounded-full text-[color:var(--look-ink)]",
        right ? "bg-sem-success" : "bg-sem-error",
      )}
    >
      {right ? <TickIcon size={12} /> : <CrossIcon size={11} />}
    </span>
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
  const glow = useStageGlow();
  const phone = Boolean(usePhoneResult());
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

  const list = (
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
              const outcome = ryoRoundOutcome(
                item as unknown as Record<string, unknown>,
              );
              const readRight = ryoReadWasRight(outcome);
              // Nobody was read when nobody answered.
              const read = outcome.answered && outcome.read !== null;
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
                    "box-border flex items-center rounded-[20px] bg-[var(--look-cream)] py-2.5 text-[color:var(--look-ink)]",
                    phone ? "gap-2.5 px-2.5" : "gap-4 px-4",
                    styles.resultRise,
                  )}
                  style={{ animationDelay: `${180 + index * 120}ms` }}
                >
                  <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-[var(--look-glow)] text-[22px] font-extrabold text-white [font-family:var(--look-number-font)]">
                    {index + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <strong
                      className={cn(
                        "text-[20px] font-bold leading-7",
                        phone ? "break-words" : "truncate",
                      )}
                    >
                      <BidiText>{String(item.correctAnswer ?? "—")}</BidiText>
                    </strong>
                    <span className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[16px] font-medium leading-6 text-brand-slate">
                      <span
                        className="inline-flex items-center gap-1.5 whitespace-nowrap"
                        data-testid={`ryo-result-answer-${index}`}
                      >
                        <TeamDot slot={answeringSlot} size={14} />
                        <span className="sr-only">
                          {teamName(snapshot, item.answeringTeamId)}
                        </span>
                        {answered ? (
                          <>
                            {phone
                              ? item.correct
                                ? "الجواب صح"
                                : "الجواب غلط"
                              : item.correct
                                ? "جاوبوا صح"
                                : "جاوبوا غلط"}
                            {!phone && <Mark right={item.correct === true} />}
                          </>
                        ) : (
                          phone ? "بدون جواب" : "ما جاوبوا"
                        )}
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 whitespace-nowrap"
                        data-testid={`ryo-result-read-${index}`}
                        data-right={read ? readRight : undefined}
                      >
                        <TeamDot slot={opposingSlot} size={14} />
                        <span className="sr-only">
                          {teamName(snapshot, item.opposingTeamId)}
                        </span>
                        {phone
                          ? item.decisionSubmitted === false
                            ? "بدون توقّع"
                            : "التوقّع: "
                          : read && (readRight ? "قروهم: " : "ما قروهم: ")}
                        {(!phone || item.decisionSubmitted !== false) &&
                          ryoDecisionText(
                            item.decision,
                            item.decisionSubmitted,
                          )}
                        {read && !phone && <Mark right={readRight} />}
                      </span>
                    </span>
                  </div>
                  <span
                    // Two points stack, so the decisions beside them never wrap.
                    className="flex flex-none flex-col items-end gap-1"
                    data-testid={`ryo-result-points-${index}`}
                  >
                    {ryoNoPoints(points) || earned.length === 0 ? (
                      <span className="rounded-[10px] bg-[var(--look-lavender-soft)] px-3 text-[17px] font-bold leading-[30px] text-brand-slate">
                        محد
                      </span>
                    ) : (
                      earned.map(([teamId, delta]) => (
                        <span
                          key={teamId}
                          data-delta={delta}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-[10px] px-2.5 text-[18px] font-extrabold leading-[30px] text-white [font-family:var(--look-number-font)]",
                            delta > 0
                              ? "bg-[var(--look-right)]"
                              : "bg-[var(--look-wrong)]",
                          )}
                        >
                          <TeamDot
                            slot={teamIdentityOf(teamId, teams).slot}
                            size={12}
                          />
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
  );
  if (phone) {
    return (
      <PhoneResult
        result={result}
        snapshot={snapshot}
        listTitle="مين أخذها؟"
        valueOf={(teamId) => (
          <bdi dir="ltr">{details?.mechanicTotals?.[teamId] ?? 0}</bdi>
        )}
      >
        {list}
      </PhoneResult>
    );
  }

  return (
    <LookStage
      glow={glow}
      data-testid="ryo-result-recap"
      data-outcome={winnerId ? "win" : "tie"}
      className="relative isolate flex min-h-[640px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      {sound && winnerId && (
        <CountdownSurfaceProvider surface="stage">
          <WinSound resultId={result.id} />
        </CountdownSurfaceProvider>
      )}
      {winnerId && <Confetti />}

      <header
        data-testid="ryo-result-winner"
        className={cn("px-8 pt-[18px] text-center", styles.fadeUp)}
      >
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
            <UnderlinedWord tone="inherit">تعادل!</UnderlinedWord>
          )}
        </h1>
        <p
          data-testid="ryo-match-point"
          className="m-0 mt-2.5 text-[22px] font-medium leading-[32px] text-[color:var(--look-on-soft)]"
        >
          {winnerName
            ? "التحدي لكم، ومعه نقطة في المباراة"
            : "محد قدر على الثاني، وما فيه نقطة هالمرة"}
        </p>
      </header>

      <div className="mx-auto box-border grid w-full max-w-[1312px] flex-1 grid-cols-[minmax(300px,1fr)_auto_auto] items-end gap-7 px-8 pb-0 pt-5 max-[1199px]:gap-4 max-[1199px]:px-5 max-[1023px]:grid-cols-[minmax(0,1fr)_auto]">
        <section aria-label="مين أخذها؟" className="self-center pb-8">
          <h2 className="m-0 mb-3 text-[27px] font-normal leading-9 [font-family:var(--look-title-font)]">
            مين أخذها؟
          </h2>
          {list}
        </section>

        <div className="flex items-end" data-testid="ryo-podium">
          {podium.map((team, index) => {
            const won = team.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            const total = details?.mechanicTotals?.[team.id];
            return (
              <div
                key={team.id}
                className="flex w-[clamp(190px,17vw,236px)] max-[1199px]:w-[168px] flex-col items-center"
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
                  style={{ minHeight: height, animationDelay: `${index * 120}ms` }}
                >
                  {typeof total === "number" && (
                    // The challenge total, plain like the reference: no plus
                    // sign, the true minus when a team ends below zero.
                    <strong
                      data-testid={`ryo-mechanic-total-${team.slot}`}
                      className={cn(
                        "font-extrabold [font-family:var(--look-number-font)]",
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
              onClick={continueAction.inert ? undefined : continueAction.onClick}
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
                "box-border flex h-[72px] items-center gap-3 whitespace-nowrap rounded-full bg-[var(--look-gold)] px-7 text-[31px] font-normal text-[color:var(--look-ink)] transition-transform max-[1199px]:px-5 max-[1199px]:text-[25px] [font-family:var(--look-title-font)] hover:-translate-y-0.5 disabled:opacity-60",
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
