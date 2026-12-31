"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useStageGlow, useStageRayColor } from "./stage/stage-context";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { DrawnPhone } from "./stage/drawn-phone";
import {
  PlayField,
  PlayTopRow,
  TeamDot,
  type FieldTeam,
} from "./stage/play-field";
import { usePlaySound } from "./stage/play-sound";
import stageStyles from "./stage/stage.module.css";
import { PhoneResultAction, usePhoneResult } from "./phone-result";
import { PodiumResult } from "./podium-result";
import { teamName } from "../presentation";
import { NextPickerHighlight } from "./next-picker-highlight";
import {
  SlippedTag,
  TOP5_ROW,
  TOP5_ROW_FILLED,
  Top5BigCard,
  Top5Holder,
} from "../../components/top5-tv-screen";
import {
  TOP5_COPY,
  top5RevealLine,
  top5RevealSentence,
  top5RevealSentenceAlone,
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
  /** It came by itself, the other team being full. */
  autoPlaced: boolean;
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
  const glow = useStageGlow(rayColor);
  const continueAction = useContext(ChallengeResultActionContext);
  const phoneResult = usePhoneResult();
  const phone = Boolean(phoneResult);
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
            autoPlaced: record.resolutionReason === "auto-placed",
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
        className="rounded-[18px] bg-[var(--look-cream)] p-4 text-body font-bold text-[color:var(--look-ink)]"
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

  const turnedSound = turned
    ? { turned: { id: turned.id, right: turned.rank !== null } }
    : {};
  const sounds = sound && paced && !phone && (
    <CountdownSurfaceProvider surface="stage">
      <Top5RevealSounds
        resultId={result.id}
        {...turnedSound}
        win={finished && Boolean(winnerId)}
      />
    </CountdownSurfaceProvider>
  );

  if (finished) {
    return (
      <>
        {sounds}
        <Top5ResultPodium
          result={result}
          details={details}
          dealt={dealt}
          snapshot={snapshot}
          winnerId={winnerId}
        />
      </>
    );
  }

  const scope = snapshot.gameplay?.scope?.name?.trim();
  const title = details.title || TOP5_COPY.name;
  // Whose card is up; before the first turns, whose it will be.
  const holding = turned ?? dealt[0];
  const holderSlot = holding
    ? teamIdentityOf(holding.ownerTeamId, snapshot.teams).slot
    : undefined;
  if (phone) {
    return (
      <>
        {/* With no TV the phone turns the cards; its result page cheers. */}
        {sound && paced && phoneResult?.fresh && (
          <Top5RevealSounds resultId={result.id} {...turnedSound} win={false} />
        )}
        <PhoneReveal
          title={title}
          teams={teams}
          dealt={dealt}
          turned={turned}
          revealedCount={revealedCount}
          snapshot={snapshot}
          paced={paced}
          glow={glow}
        />
      </>
    );
  }
  const fieldTeams = teams.map((team, index): FieldTeam => {
    const slot = teamIdentityOf(team.id, snapshot.teams).slot;
    const cards = dealt.filter((card) => card.ownerTeamId === team.id);
    const points = cards.filter(
      (card) => card.rank !== null && card.cardNumber <= revealedCount,
    ).length;
    return {
      id: team.id,
      name: team.name,
      slot,
      status: (
        <strong
          role="img"
          aria-label={String(points)}
          data-testid={`top5-live-count-${team.id}`}
          data-count={points}
          className="mt-1 block h-[54px] min-w-[62px] rounded-[16px] bg-[var(--look-gold)] px-3.5 text-center text-[36px] font-extrabold leading-[54px] text-[color:var(--look-ink)] [font-family:var(--look-number-font)]"
        >
          {points}
        </strong>
      ),
      phone: (
        <DrawnPhone slot={slot} state="watching" tilt={index === 0 ? 4 : -4} />
      ),
      top: (
        <TeamCards
          team={team}
          slot={slot}
          cards={cards}
          revealedCount={revealedCount}
          paced={paced}
        />
      ),
      ...(slot === holderSlot
        ? { mascot: <span aria-hidden className="block h-[34px]" /> }
        : {}),
    };
  });

  return (
    <LookStage
      glow={glow}
      data-testid="top5-result-reveal"
      data-phase="reveal"
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      {sounds}
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={TOP5_COPY.name}
        title={title}
        question
        titleSize={title.length > 48 ? "sm" : "md"}
        sideWidth={256}
        subtitle={
          turned ? (
            <span data-testid="top5-reveal-sentence">
              <BidiText>
                {top5RevealSentence({
                  actingTeamName: teamName(snapshot, turned.actingTeamId),
                  ownerTeamName: teamName(snapshot, turned.ownerTeamId),
                  given: turned.given,
                  inTop5: turned.rank !== null,
                  autoPlaced: turned.autoPlaced,
                })}
              </BidiText>
            </span>
          ) : (
            // The row keeps its height, so the field does not jump.
            <span aria-hidden>&nbsp;</span>
          )
        }
        end={
          <span className="flex flex-col items-end gap-2">
            <span
              data-testid="top5-reveal-step"
              className="whitespace-nowrap text-[20px] font-bold leading-7 text-[color:var(--look-on)]"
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
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--look-surface-3)] px-4 text-[16px] font-bold text-[color:var(--look-on)] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
              >
                {continueAction.label}
              </button>
            )}
          </span>
        }
      />
      {fieldTeams.length === 2 && (
        <PlayField
          label="الكشف"
          rayColor={rayColor}
          teams={fieldTeams as [FieldTeam, FieldTeam]}
          center={
            <div className="flex size-full min-h-0 flex-col items-center justify-end px-3">
              <div className="relative z-[1] -mb-5 flex w-full flex-none flex-col items-center [perspective:900px]">
                {turned ? (
                  <Top5BigCard
                    key={turned.id}
                    label={turned.label}
                    size="reveal"
                    {...(turned.valueLabel ? { value: turned.valueLabel } : {})}
                    testId="top5-reveal-card"
                    className={cn("pb-10", paced && styles.flip)}
                  />
                ) : (
                  <Top5BigCard label="؟" size="reveal" className="pb-10" />
                )}
                {turned && (
                  <span className="relative -mt-7">
                    <Verdict card={turned} paced={paced} />
                  </span>
                )}
              </div>
              {holderSlot && (
                <Top5Holder
                  slot={holderSlot}
                  pose={turned && turned.rank === null ? "sad" : "cheer"}
                />
              )}
            </div>
          }
        />
      )}
    </LookStage>
  );
}

/** The verdict stamped on a turned card. */
function Verdict({
  card,
  paced,
  className,
}: {
  card: DealtCard;
  paced: boolean;
  className?: string;
}) {
  return (
    <strong
      key={card.id}
      data-testid="top5-reveal-verdict"
      data-in-top5={card.rank !== null ? "true" : "false"}
      className={cn(
        "inline-block -rotate-[5deg] whitespace-nowrap rounded-[18px] px-7 pb-1 pt-2 text-[32px] font-normal leading-[46px] text-white [font-family:var(--look-title-font)]",
        card.rank !== null
          ? "bg-[var(--look-right)]"
          : "bg-[var(--look-wrong)]",
        paced && styles.stamp,
        className,
      )}
    >
      {card.rank !== null ? TOP5_COPY.inTop5(card.rank) : TOP5_COPY.outTop5}
    </strong>
  );
}

/** The same reveal in one hand: the card, its verdict and the two counts. */
function PhoneReveal({
  title,
  teams,
  dealt,
  turned,
  revealedCount,
  snapshot,
  paced,
  glow,
}: {
  title: string;
  teams: LiveSessionSnapshot["teams"];
  dealt: DealtCard[];
  turned: DealtCard | undefined;
  revealedCount: number;
  snapshot: LiveSessionSnapshot;
  paced: boolean;
  glow: string | undefined;
}) {
  const total = dealt.length;
  return (
    <LookStage
      glow={glow}
      data-testid="top5-result-reveal"
      data-phase="reveal"
      className="box-border flex min-h-0 flex-1 flex-col gap-[clamp(6px,1.6dvh,14px)] overflow-hidden px-[18px] pb-[clamp(10px,2.4dvh,20px)] pt-1 text-center font-play"
    >
      <h1 className="m-0 flex-none font-question text-[clamp(19px,3dvh,23px)] font-bold leading-[1.45] [text-wrap:balance]">
        <BidiText>{title}</BidiText>
      </h1>
      <span
        data-testid="top5-reveal-step"
        className="flex-none text-[17px] font-bold leading-6 text-[color:var(--look-on-soft)]"
      >
        {top5RevealLine(Math.max(1, Math.min(revealedCount, total)), total)}
      </span>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <Top5BigCard
          key={turned?.id ?? "first"}
          label={turned?.label ?? "؟"}
          size="phone"
          {...(turned?.valueLabel ? { value: turned.valueLabel } : {})}
          {...(turned ? { testId: "top5-reveal-card" } : {})}
          {...(turned && paced ? { className: styles.flip } : {})}
        />
        {/* The rows keep their height, so nothing jumps as a card turns. */}
        <span className="mt-2 block min-h-[46px] flex-none">
          {turned && (
            <Verdict
              card={turned}
              paced={paced}
              className="px-5 text-[24px] leading-[36px]"
            />
          )}
        </span>
        <p
          data-testid="top5-reveal-sentence"
          className="m-0 mt-1 min-h-[28px] flex-none text-[18px] font-medium leading-7"
        >
          {turned && (
            <BidiText>
              {top5RevealSentenceAlone({
                acting: teamName(snapshot, turned.actingTeamId),
                owner: teamName(snapshot, turned.ownerTeamId),
                given: turned.given,
                inTop5: turned.rank !== null,
                autoPlaced: turned.autoPlaced,
              })}
            </BidiText>
          )}
        </p>
      </div>
      <div className="flex flex-none gap-2.5">
        {teams.map((team) => (
          <span
            key={team.id}
            className="box-border flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[18px] bg-[var(--look-gold)] px-3.5 py-1 text-[color:var(--look-ink)]"
          >
            <span className="flex min-w-0 items-center gap-2 text-[17px] font-bold">
              <TeamDot
                slot={teamIdentityOf(team.id, snapshot.teams).slot}
                size={14}
              />
              <bdi className="truncate">{team.name}</bdi>
            </span>
            <strong
              data-testid={`top5-live-count-${team.id}`}
              className="text-[28px] font-extrabold leading-10 [font-family:var(--look-number-font)]"
            >
              {
                dealt.filter(
                  (card) =>
                    card.ownerTeamId === team.id &&
                    card.rank !== null &&
                    card.cardNumber <= revealedCount,
                ).length
              }
            </strong>
          </span>
        ))}
      </div>
      <PhoneResultAction />
    </LookStage>
  );
}

/** Right or wrong, at the head of a turned card's row. */
function RowMark({ right }: { right: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={22}
      height={22}
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={right ? "M5 12.5l4.5 4.5L19 7.5" : "M6 6l12 12M18 6L6 18"} />
    </svg>
  );
}

/** One team's cards down its side, each coloured as it is turned. */
function TeamCards({
  team,
  slot,
  cards,
  revealedCount,
  paced,
}: {
  team: { id: string; name: string };
  slot: TeamSlot;
  cards: DealtCard[];
  revealedCount: number;
  paced: boolean;
}) {
  // A challenge without the five places can leave ten with one team.
  const twoAbreast = cards.length > 5;
  return (
    <ul
      aria-label={`بطاقات ${team.name}`}
      data-testid={`top5-team-column-${team.id}`}
      className={cn(
        "absolute inset-x-0 top-3.5 z-[1] m-0 grid list-none gap-1.5 p-0",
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
              TOP5_ROW,
              twoAbreast && "gap-1.5 px-2.5 text-[19px]",
              !revealed
                ? TOP5_ROW_FILLED
                : inTop5
                  ? "bg-[var(--look-right)] text-white"
                  : "bg-[var(--look-wrong)] text-white",
              latest && "ring-[3px] ring-[color:var(--look-gold)]",
              latest &&
                (inTop5 ? stageStyles.resultRise : "animate-reveal-shake"),
            )}
          >
            <span className="flex w-[22px] flex-none justify-center">
              {revealed ? (
                <RowMark right={inTop5} />
              ) : (
                <span className="text-brand-slate">؟</span>
              )}
            </span>
            <strong className="min-w-0 flex-1 truncate font-normal">
              <bdi>{card.label}</bdi>
            </strong>
            {card.given && (
              <SlippedTag
                from={slot === "1" ? "2" : "1"}
                size={twoAbreast ? 20 : 27}
              />
            )}
          </li>
        );
      })}
    </ul>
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
  result,
  details,
  dealt,
  snapshot,
  winnerId,
}: {
  result: MatchChallengeResult;
  details: Top5ResultDetails;
  dealt: DealtCard[];
  snapshot: LiveSessionSnapshot;
  winnerId: string | null | undefined;
}) {
  const phone = Boolean(usePhoneResult());
  const ranked = dealt
    .filter((card) => card.rank !== null)
    .sort((left, right) => (left.rank ?? 0) - (right.rank ?? 0));
  return (
    <div
      data-testid="top5-result-reveal"
      data-phase="result"
      className="flex min-h-0 flex-1 flex-col"
    >
      {!phone && <NextPickerHighlight snapshot={snapshot} />}
      {/* The cheer is the reveal's own, once for the whole result. */}
      <PodiumResult
        result={{ ...result, winnerTeamId: winnerId ?? null }}
        snapshot={snapshot}
        sound={false}
        testId="top5-winner"
        podiumTestId="top5-podium"
        outcome={winnerId ? "win" : "tie"}
        listTitle={TOP5_COPY.resultList}
        listLabel={TOP5_COPY.resultList}
        total={(team) => details.top5Counts[team.id] ?? 0}
        totalTestId={(team) => `top5-podium-count-${team.slot}`}
      >
        <ol
          data-testid="top5-result-list"
          className="m-0 flex max-w-[440px] list-none flex-col gap-2.5 p-0"
        >
          {ranked.map((card, index) => (
            <li
              key={card.id}
              data-testid={`top5-result-rank-${card.rank}`}
              className={cn(
                "box-border flex h-[54px] items-center gap-3 rounded-[16px] bg-[var(--look-cream)] pl-4 pr-2.5 text-[color:var(--look-ink)]",
                stageStyles.resultRise,
              )}
              style={{ animationDelay: `${180 + index * 120}ms` }}
            >
              <span className="flex size-9 flex-none items-center justify-center rounded-[11px] bg-[var(--look-glow)] text-[20px] font-extrabold text-white [font-family:var(--look-number-font)]">
                {card.rank}
              </span>
              <strong className="min-w-0 flex-1 truncate text-[23px] font-normal leading-8 [font-family:var(--look-title-font)]">
                <bdi>{card.label}</bdi>
              </strong>
              {card.valueLabel && (
                <span className="flex-none text-[16px] font-medium leading-6 text-brand-slate">
                  <BidiText>{card.valueLabel}</BidiText>
                </span>
              )}
              <span
                role="img"
                aria-label={`عند ${teamName(snapshot, card.ownerTeamId)}`}
                className="flex flex-none"
              >
                <TeamDot
                  slot={teamIdentityOf(card.ownerTeamId, snapshot.teams).slot}
                  size={22}
                />
              </span>
            </li>
          ))}
        </ol>
      </PodiumResult>
    </div>
  );
}
