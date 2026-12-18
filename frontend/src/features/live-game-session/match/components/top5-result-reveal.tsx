"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { WorldRays } from "@/components/akwaan/world-rays";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useStageRayColor } from "./stage/stage-context";
import { ChallengeResultActionContext } from "./challenge-result-banner";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import {
  CrossIcon,
  NextArrow,
  PhoneGlyph,
  TickIcon,
} from "./stage/drawn-phone";
import { PlayTopRow, TeamDot } from "./stage/play-field";
import { usePlaySound } from "./stage/play-sound";
import { TeamMascot } from "./stage/team-mascot";
import stageStyles from "./stage/stage.module.css";
import { Confetti, Crown } from "./ryo-result-recap";
import { teamName } from "../presentation";
import { pickerTvLine, readPicker } from "../next-pick";
import {
  SlippedTag,
  Top5BigCard,
} from "../../components/top5-tv-screen";
import {
  TOP5_COPY,
  top5RevealLine,
  top5RevealSentence,
} from "../../components/top5-view-model";
import styles from "../../components/top5.module.css";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";

/**
 * How long one card stays face up before the next is turned.
 *
 * Named so the pace can be tuned in one place. The reveal is suspense, not
 * information: every value it walks through was already decided and persisted
 * by the server, so changing this number cannot change a result.
 */
export const TOP5_REVEAL_STEP_MS = 2400;
/** When the verdict stamp lands after a card turns (the stamp's delay). */
const VERDICT_SOUND_MS = 450;

export interface Top5ResultDetails {
  title?: string;
  rankingBasis?: string;
  sourceLabel?: string;
  entries: Array<{
    id: string;
    label: string;
    rank: number | null;
    /** «71 هدف»; older records have none. */
    valueLabel?: string;
  }>;
  ownership: Array<{
    entryId: string;
    ownerTeamId: string;
    /** Deal order, from 0. Absent on a record written before it was kept. */
    turn?: number;
    /** The team that decided. It differs from the owner when the card was given. */
    actingTeamId?: string;
    action?: string;
    resolutionReason?: string;
  }>;
  top5Counts: Record<string, number>;
  trapCounts: Record<string, number>;
  /** Ten ids, each once, minted server side. Never generated here. */
  revealOrder: string[];
  winnerTeamId: string | null;
}

export function parseTop5Details(
  details: Record<string, unknown> | undefined,
): Top5ResultDetails | undefined {
  if (!details) return undefined;
  const candidate = details as Partial<Top5ResultDetails>;
  if (
    !Array.isArray(candidate.entries) ||
    !Array.isArray(candidate.ownership) ||
    !Array.isArray(candidate.revealOrder) ||
    !candidate.top5Counts
  ) {
    return undefined;
  }
  return {
    ...candidate,
    entries: candidate.entries,
    ownership: candidate.ownership,
    revealOrder: candidate.revealOrder,
    top5Counts: candidate.top5Counts,
    trapCounts: candidate.trapCounts ?? {},
    winnerTeamId: candidate.winnerTeamId ?? null,
  };
}

interface DealtCard {
  id: string;
  label: string;
  rank: number | null;
  valueLabel?: string;
  cardNumber: number;
  ownerTeamId: string;
  actingTeamId: string;
  given: boolean;
}

/**
 * The end of «أفضل 5»: the cards turned over one at a time in the order they
 * were dealt — each with its figure, whether it really is in the top 5, whose
 * it is and whether it was slipped to them — with each team's count running,
 * and then the result: where the real five ended up, the podium, the way on.
 *
 * Nothing here decides anything. The owner, the rank and the winner are the
 * server's record; this component only chooses when to show them.
 */
export function Top5ResultReveal({
  result,
  snapshot,
  stepMs = TOP5_REVEAL_STEP_MS,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  /** Overridable so a test does not have to wait for every card. */
  stepMs?: number;
  /** The room's sounds; off for a preview. */
  sound?: boolean;
}) {
  const rayColor = useStageRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const details = useMemo(
    () => parseTop5Details(result.details),
    [result.details],
  );
  // Counted per result, so a second Top 5 in the same Match replays from
  // its first card without a frame of the previous one's count.
  const [progress, setProgress] = useState({ id: result.id, count: 0 });
  const revealedCount = progress.id === result.id ? progress.count : 0;

  // The cards in the order they were dealt. A record without a turn keeps the
  // position the server listed it in, which is the same order.
  const dealt = useMemo<DealtCard[]>(() => {
    if (!details) return [];
    const entryById = new Map(
      details.entries.map((entry) => [entry.id, entry]),
    );
    return details.ownership
      .map((record, index) => ({ record, order: record.turn ?? index }))
      .sort((left, right) => left.order - right.order)
      .flatMap(({ record }, index) => {
        const entry = entryById.get(record.entryId);
        if (!entry) return [];
        const actingTeamId = record.actingTeamId ?? record.ownerTeamId;
        return [
          {
            id: entry.id,
            label: entry.label,
            rank: entry.rank,
            ...(entry.valueLabel ? { valueLabel: entry.valueLabel } : {}),
            cardNumber: index + 1,
            ownerTeamId: record.ownerTeamId,
            actingTeamId,
            // Given, when the team that decided is not the team that holds it.
            given: actingTeamId !== record.ownerTeamId,
          },
        ];
      });
  }, [details]);

  const total = dealt.length;
  // One step past the last card: the result.
  const end = total + 1;
  const resultId = result.id;
  useEffect(() => {
    if (revealedCount >= end) return;
    const timer = setTimeout(
      () => setProgress({ id: resultId, count: revealedCount + 1 }),
      stepMs,
    );
    return () => clearTimeout(timer);
  }, [resultId, revealedCount, end, stepMs]);

  if (!details) {
    return (
      <p
        role="alert"
        data-testid="top5-result-unreadable"
        className="rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-coral-tint p-4 text-body font-bold text-[hsl(var(--brand-navy))]"
      >
        ما قدرنا نعرض تفاصيل نتيجة أفضل 5.
      </p>
    );
  }

  // A preview with no step turns every card at once: a picture of the
  // result, not a reveal, so it neither sounds nor moves.
  const paced = stepMs > 0;
  const finished = revealedCount >= end;
  const turned =
    revealedCount > 0 && revealedCount <= total
      ? dealt[revealedCount - 1]
      : undefined;
  const teams = snapshot.teams.filter((team) => team.active !== false).slice(0, 2);
  const winnerId = result.tie ? null : (details.winnerTeamId ?? result.winnerTeamId);

  const sounds = sound && paced && (
    <CountdownSurfaceProvider surface="stage">
      <Top5RevealSounds
        resultId={result.id}
        {...(turned
          ? { turned: { id: turned.id, right: turned.rank !== null } }
          : {})}
        win={finished && Boolean(winnerId)}
      />
    </CountdownSurfaceProvider>
  );

  if (finished) {
    return (
      <>
        {sounds}
        <Top5ResultPodium
          details={details}
          dealt={dealt}
          snapshot={snapshot}
          winnerId={winnerId}
          rayColor={rayColor}
        />
      </>
    );
  }

  const scope = snapshot.gameplay?.scope?.name?.trim();
  const title = details.title || TOP5_COPY.name;
  const columns = teams.map((team) => {
    const cards = dealt.filter((card) => card.ownerTeamId === team.id);
    const points = cards.filter(
      (card) => card.rank !== null && card.cardNumber <= revealedCount,
    ).length;
    return { team, cards, points };
  });

  return (
    <div
      data-testid="top5-result-reveal"
      data-phase="reveal"
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      {sounds}
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={TOP5_COPY.name}
        title={title}
        titleSize={title.length > 48 ? "sm" : "md"}
        sideWidth={256}
        end={
          <span className="flex flex-col items-end gap-2">
            <span
              data-testid="top5-reveal-step"
              className="whitespace-nowrap text-[20px] font-bold leading-7"
            >
              {top5RevealLine(Math.max(1, Math.min(revealedCount, total)), total)}
            </span>
            {continueAction && (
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
                className="inline-flex h-10 items-center gap-1.5 rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-4 text-[16px] font-bold transition-transform hover:-translate-y-0.5 disabled:opacity-60"
              >
                {continueAction.label}
              </button>
            )}
          </span>
        }
      />
      <section
        aria-label="الكشف"
        className="relative isolate min-h-0 flex-1 overflow-hidden border-t-[2.5px] border-[hsl(var(--brand-navy))]"
      >
        <WorldRays color={rayColor} centerY="44%" className="-z-10" />
        <div className="absolute inset-0 mx-auto box-border flex max-w-[1400px] gap-5 px-7">
          {columns[0] && (
            <TeamColumn
              {...columns[0]}
              slot={teamIdentityOf(columns[0].team.id, snapshot.teams).slot}
              revealedCount={revealedCount}
              paced={paced}
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center">
            <div className="relative box-border flex w-full flex-col items-center pl-2.5 pr-[26px] [perspective:900px]">
              {turned ? (
                <Top5BigCard
                  key={turned.id}
                  label={turned.label}
                  size="reveal"
                  {...(turned.valueLabel ? { value: turned.valueLabel } : {})}
                  testId="top5-reveal-card"
                  className={paced ? styles.flip : undefined}
                />
              ) : (
                <Top5BigCard label="؟" size="reveal" />
              )}
              {turned && (
                <span className="relative z-[2] -mt-6">
                  <strong
                    key={turned.id}
                    data-testid="top5-reveal-verdict"
                    data-in-top5={turned.rank !== null ? "true" : "false"}
                    className={cn(
                      "inline-block -rotate-[5deg] whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] px-[26px] pb-2 pt-0.5 font-play text-[28px] font-bold leading-[50px] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                      turned.rank !== null ? "bg-sem-success" : "bg-sem-error",
                      paced && styles.stamp,
                    )}
                  >
                    {turned.rank !== null
                      ? TOP5_COPY.inTop5(turned.rank)
                      : TOP5_COPY.outTop5}
                  </strong>
                </span>
              )}
            </div>
            {turned && (
              <span
                data-testid="top5-reveal-sentence"
                className="mt-[26px] text-center text-[24px] font-bold leading-9 [text-wrap:balance]"
              >
                <BidiText>
                  {top5RevealSentence({
                    actingTeamName: teamName(snapshot, turned.actingTeamId),
                    ownerTeamName: teamName(snapshot, turned.ownerTeamId),
                    given: turned.given,
                    inTop5: turned.rank !== null,
                  })}
                </BidiText>
              </span>
            )}
          </div>
          {columns[1] && (
            <TeamColumn
              {...columns[1]}
              slot={teamIdentityOf(columns[1].team.id, snapshot.teams).slot}
              revealedCount={revealedCount}
              paced={paced}
            />
          )}
        </div>
      </section>
    </div>
  );
}

/** One team's side of the reveal: its character, name, running count, cards. */
function TeamColumn({
  team,
  slot,
  cards,
  points,
  revealedCount,
  paced,
}: {
  team: { id: string; name: string };
  slot: TeamSlot;
  cards: DealtCard[];
  points: number;
  revealedCount: number;
  paced: boolean;
}) {
  const twoAbreast = cards.length > 5;
  return (
    <section
      data-testid={`top5-team-column-${team.id}`}
      className="w-[350px] flex-none self-center"
    >
      <div className="mb-3 flex items-end gap-3">
        <span className="block h-20 w-[78px] flex-none">
          <TeamMascot slot={slot} className="size-full" />
        </span>
        <strong className="min-w-0 flex-1 truncate pb-2 text-[23px] font-bold leading-8">
          <bdi>{team.name}</bdi>
        </strong>
        <strong
          role="img"
          aria-label={String(points)}
          data-testid={`top5-live-count-${team.id}`}
          data-count={points}
          className="box-border h-[62px] min-w-[66px] flex-none rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-3.5 text-center font-play text-[38px] font-bold leading-[56px] shadow-[4px_5px_0_hsl(var(--brand-navy))]"
        >
          {points}
        </strong>
      </div>
      <ul
        className={cn(
          "m-0 grid list-none gap-2 p-0",
          twoAbreast ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {cards.map((card) => {
          const revealed = card.cardNumber <= revealedCount;
          const latest = paced && card.cardNumber === revealedCount;
          const inTop5 = card.rank !== null;
          return (
            <li
              key={card.id}
              data-testid={`top5-field-${card.id}`}
              data-revealed={revealed ? "true" : "false"}
              data-in-top5={revealed ? String(inTop5) : ""}
              data-owner-team={card.ownerTeamId}
              data-given={card.given ? "true" : "false"}
              className={cn(
                "box-border flex h-[46px] min-w-0 items-center gap-2 rounded-[13px] px-2.5",
                revealed
                  ? cn(
                      "border-[3px] border-[hsl(var(--brand-navy))]",
                      inTop5 ? "bg-sem-success" : "bg-sem-error",
                    )
                  : "border-2 border-dashed border-[#B9B2D9] bg-white",
                latest && "shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                latest &&
                  (inTop5
                    ? stageStyles.resultRise
                    : "animate-reveal-shake"),
              )}
            >
              <span className="flex flex-none">
                {!revealed ? (
                  <span className="w-5 text-center font-bold text-[#B9B2D9]">
                    ؟
                  </span>
                ) : inTop5 ? (
                  <TickIcon size={22} />
                ) : (
                  <CrossIcon size={20} />
                )}
              </span>
              <strong className="min-w-0 flex-1 truncate text-[18px] font-bold leading-[30px]">
                <bdi>{card.label}</bdi>
              </strong>
              {card.given && (
                <SlippedTag
                  className={cn(
                    "px-2 text-[14px] leading-[22px]",
                    twoAbreast && "hidden",
                  )}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Each card's verdict as its stamp lands, and the cheer for the winner. */
function Top5RevealSounds({
  resultId,
  turned,
  win,
}: {
  resultId: string;
  turned?: { id: string; right: boolean };
  win: boolean;
}) {
  const play = usePlaySound();
  const sounded = useRef(new Set<string>());
  const turnedId = turned?.id;
  const right = turned?.right;
  useEffect(() => {
    if (!turnedId || right === undefined) return;
    const key = `${resultId}:${turnedId}`;
    if (sounded.current.has(key)) return;
    sounded.current.add(key);
    const timer = window.setTimeout(
      () => play(right ? "right" : "wrong"),
      VERDICT_SOUND_MS,
    );
    return () => window.clearTimeout(timer);
  }, [resultId, turnedId, right, play]);
  useEffect(() => {
    if (!win) return;
    const key = `${resultId}:win`;
    if (sounded.current.has(key)) return;
    sounded.current.add(key);
    play("win");
  }, [resultId, win, play]);
  return null;
}

/**
 * The finished «أفضل 5»: who took it, where each of the real five ended up,
 * the two teams on a podium whose height says who won (with how many of the
 * five each holds), and the way on.
 */
function Top5ResultPodium({
  details,
  dealt,
  snapshot,
  winnerId,
  rayColor,
}: {
  details: Top5ResultDetails;
  dealt: DealtCard[];
  snapshot: LiveSessionSnapshot;
  winnerId: string | null | undefined;
  rayColor: string;
}) {
  const continueAction = useContext(ChallengeResultActionContext);
  const teams = snapshot.teams.filter((team) => team.active !== false).slice(0, 2);
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  const ranked = dealt
    .filter((card) => card.rank !== null)
    .sort((left, right) => (left.rank ?? 0) - (right.rank ?? 0));
  const match = snapshot.match;
  const board = match?.unified?.board;
  const isFinal = board
    ? board.completedPositionCount >= board.totalPositionCount
    : false;
  const picker = readPicker(match);
  const pickerPerson = picker
    ? snapshot.participants.find((person) => person.id === picker.participantId)
    : undefined;
  const pickerLine =
    picker && !isFinal
      ? pickerTvLine({
          isCaptain: picker.isCaptain,
          teamName: teamName(snapshot, picker.teamId),
          ...(pickerPerson ? { personName: pickerPerson.displayName } : {}),
        })
      : undefined;
  const nextLabel = continueAction?.label ?? (isFinal ? "إنهاء المباراة" : "التحدي الجاي");
  const pill =
    "box-border flex h-[72px] items-center gap-3.5 whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-7 font-play text-[28px] font-bold text-[hsl(var(--brand-navy))]";

  return (
    <div
      data-testid="top5-result-reveal"
      data-phase="result"
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <WorldRays color={rayColor} centerY="62%" className="-z-10" />
      {winnerId && <Confetti />}
      <header
        data-testid="top5-winner"
        className={cn("px-6 pt-[18px] text-center", stageStyles.fadeUp)}
      >
        <h1 className="m-0 break-words text-[clamp(44px,4.4vw,62px)] font-bold leading-[1.3]">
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

      <div className="relative mx-auto box-border flex w-full max-w-[1340px] flex-1 gap-8 px-8">
        <section aria-label={TOP5_COPY.resultList} className="min-w-0 flex-1 basis-0 self-center">
          <h2 className="m-0 mb-3 text-[22px] font-bold leading-8">
            {TOP5_COPY.resultList}
          </h2>
          <ol
            data-testid="top5-result-list"
            className="m-0 flex max-w-[380px] list-none flex-col gap-[9px] p-0"
          >
            {ranked.map((card, index) => (
              <li
                key={card.id}
                data-testid={`top5-result-rank-${card.rank}`}
                className={cn(
                  "box-border flex h-[50px] items-center gap-3 rounded-[15px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white pl-3.5 pr-3",
                  stageStyles.resultRise,
                )}
                style={{ animationDelay: `${180 + index * 120}ms` }}
              >
                <span className="h-8 w-8 flex-none rounded-[9px] bg-lobby-card-2 text-center text-[19px] font-bold leading-[31px] text-white">
                  {card.rank}
                </span>
                <strong className="min-w-0 flex-1 truncate text-[19px] font-bold leading-7">
                  <bdi>{card.label}</bdi>
                </strong>
                <span
                  role="img"
                  aria-label={`عند ${teamName(snapshot, card.ownerTeamId)}`}
                  className="flex flex-none"
                >
                  <TeamDot
                    slot={teamIdentityOf(card.ownerTeamId, snapshot.teams).slot}
                    size={20}
                  />
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-none items-end self-end" data-testid="top5-podium">
          {teams.map((team, index) => {
            const slot = teamIdentityOf(team.id, snapshot.teams).slot;
            const won = team.id === winnerId;
            const count = details.top5Counts[team.id] ?? 0;
            return (
              <div
                key={team.id}
                className="flex w-[236px] flex-col items-center justify-end"
                data-testid={`top5-podium-${slot}`}
                data-winner={won ? "true" : "false"}
              >
                <span
                  className={cn(
                    "relative -mb-2.5 block",
                    won ? "size-[184px]" : winnerId ? "size-[136px]" : "size-[160px]",
                  )}
                >
                  <TeamMascot slot={slot} className="size-full" />
                  {won && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute left-1/2 top-[-34px] -ml-[38px]",
                        stageStyles.crownDrop,
                      )}
                    >
                      <Crown />
                    </span>
                  )}
                </span>
                <div
                  className={cn(
                    "relative box-border flex w-full flex-col items-center border-[3px] border-b-0 border-[hsl(var(--brand-navy))] pt-2.5",
                    won ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
                    won
                      ? "rounded-t-[22px]"
                      : index === 0
                        ? "rounded-tr-[22px] border-l-0"
                        : "rounded-tl-[22px] border-r-0",
                    stageStyles.podiumRise,
                  )}
                  style={{
                    height: winnerId ? (won ? 236 : 158) : 190,
                    animationDelay: `${index * 120}ms`,
                  }}
                >
                  <strong
                    data-testid={`top5-podium-count-${slot}`}
                    className={cn(
                      "font-bold",
                      won
                        ? "text-[104px] leading-[116px]"
                        : "text-[76px] leading-[88px]",
                    )}
                  >
                    {count}
                  </strong>
                  <span className="flex max-w-full items-center gap-2.5 px-2 text-[25px] font-bold leading-9">
                    <TeamDot slot={slot} size={18} />
                    <bdi className="truncate">{team.name}</bdi>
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
                  pill,
                  stageStyles.lit,
                  "transition-transform hover:-translate-y-0.5 disabled:opacity-60",
                )}
                style={{ "--lit-ring": "hsl(var(--brand-gold) / 0.45)" } as React.CSSProperties}
              >
                {nextLabel}
                <NextArrow size={28} />
              </button>
            ) : (
              <strong
                data-testid="challenge-result-next"
                className={cn(pill, stageStyles.lit)}
                style={{ "--lit-ring": "hsl(var(--brand-gold) / 0.45)" } as React.CSSProperties}
              >
                {nextLabel}
                <NextArrow size={28} />
              </strong>
            )}
            {pickerLine && picker && (
              <span
                data-testid="challenge-result-picker"
                className="flex items-center gap-[9px] whitespace-nowrap text-[21px] font-bold leading-[30px]"
              >
                <PhoneGlyph slot={teamIdentityOf(picker.teamId, snapshot.teams).slot} />
                <bdi>{pickerLine}</bdi>
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
