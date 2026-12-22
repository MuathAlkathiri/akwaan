"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { BidiText } from "@/components/akwaan/bidi-text";
import { trackEvent } from "@/lib/analytics";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { teamName } from "../presentation";
import {
  challengesWon,
  hasTitles,
  matchWinnerHeadline,
  resultTimeline,
  titlesTimeline,
  worldTallies,
  type WorldTally,
} from "../match-end";
import type {
  MatchActor,
  MatchTeamStanding,
  MatchTitle,
  MatchTitleHolder,
  MatchTitles,
} from "../types";
import {
  WorldPlanet,
  CrownedMascot,
  EndArt,
  EndConfetti,
  EndDot,
  EndStars,
  HolderAvatar,
  TitleBadge,
  endStyles,
  useEndCues,
  useStageElapsed,
  useWorldLooks,
  type EndCue,
} from "./match-end-pieces";
import { NextArrow } from "./stage/drawn-phone";
import stageStyles from "./stage/stage.module.css";
import { MVP_MEDAL_ART } from "../match-end-titles";

/**
 * The end of a preconfigured Match on the room's screen (batch 7, «EndWin»,
 * «EndTie», «EndTitles»).
 *
 * First the result: each World's tally lands one by one, the drums roll, and
 * the crown drops on the winner. Then, when the Match has titles, «ألقابكم»
 * moves the room on to them — one at a time, the MVP last. Nobody pressing
 * moves on by itself after 20 seconds. Every number is the Match's own; the
 * Worlds are counted from the board's positions.
 */
export function UnifiedMatchComplete({ actor }: { actor: MatchActor }) {
  const { snapshot } = useLiveSession();
  const elapsed = useStageElapsed() ?? Number.POSITIVE_INFINITY;
  // When the room asked for the titles, on the stage's clock.
  const [titlesAsked, setTitlesAsked] = useState<number>();
  const match = snapshot?.match;
  const worldCount = match?.unified.occurrences.length ?? 0;
  const timeline = useMemo(() => resultTimeline(worldCount), [worldCount]);
  const titles = match?.titles ?? null;
  const withTitles = hasTitles(titles);
  const titlesFrom = titlesAsked ?? timeline.titlesAt;
  const onTitles = withTitles && elapsed >= titlesFrom;
  const awardedCount = titles?.awarded.length ?? 0;

  const cues = useMemo<EndCue[]>(() => {
    const list: EndCue[] = [];
    for (let index = 0; index < worldCount; index += 1) {
      list.push({
        id: `world-${index}`,
        at: timeline.worldAt(index),
        sound: "bid",
        i: Math.min(2, index),
      });
    }
    list.push({ id: "roll", at: timeline.rollAt, sound: "roll" });
    list.push({ id: "fanfare", at: timeline.crownAt, sound: "fanfare" });
    if (withTitles) {
      const beats = titlesTimeline(awardedCount);
      for (let index = 0; index < awardedCount; index += 1) {
        list.push({
          id: `title-${index}`,
          at: titlesFrom + beats.titleAt(index),
          sound: "title",
          i: index,
        });
      }
      if (titles?.mvp) {
        list.push({ id: "mvp-roll", at: titlesFrom + beats.mvpRollAt, sound: "roll" });
        list.push({ id: "mvp-fanfare", at: titlesFrom + beats.mvpAt, sound: "fanfare" });
      }
    }
    return list;
  }, [worldCount, timeline, withTitles, awardedCount, titlesFrom, titles?.mvp]);
  useEndCues(cues, elapsed);

  // Once for the Match, from the host's own screen; a refresh of the end does
  // not count it again.
  const sessionId = snapshot?.sessionId;
  const ended = actor === "controller" && Boolean(match);
  useEffect(() => {
    if (!ended || !sessionId) return;
    const key = `akwaan:match-counted:${sessionId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // A storage-denied browser may count twice; the Match is unaffected.
    }
    trackEvent("match_completed");
  }, [ended, sessionId]);

  if (!snapshot || !match) return null;
  const standings: MatchTeamStanding[] =
    match.standings ??
    match.scoring.matchTotals.map((score) => ({
      ...score,
      name: teamName(snapshot, score.teamId),
    }));
  const slotOf = (teamId: string) => teamIdentityOf(teamId, snapshot.teams).slot;
  // The first team on the right, as everywhere in the Match.
  const teams = [...standings]
    .map((team) => ({ ...team, slot: slotOf(team.teamId) }))
    .sort((a, b) => a.slot.localeCompare(b.slot));

  return (
    <div
      data-testid="unified-match-complete"
      data-end-step={onTitles ? "titles" : "result"}
      className="relative flex min-h-0 flex-1 flex-col font-play"
    >
      {onTitles && titles ? (
        <EndTitlesScreen
          actor={actor}
          titles={titles}
          slotOf={slotOf}
          elapsed={elapsed - titlesFrom}
        />
      ) : (
        <EndResultScreen
          actor={actor}
          teams={teams}
          tallies={worldTallies(
            match,
            teams.map((team) => team.teamId),
          )}
          winnerTeamId={
            match.result && !match.result.tie
              ? (match.result.winnerTeamId ?? undefined)
              : undefined
          }
          won={(teamId) => challengesWon(match, teamId)}
          total={match.unified.board.totalPositionCount}
          elapsed={elapsed}
          withTitles={withTitles}
          onTitles={() => setTitlesAsked(elapsed)}
        />
      )}
    </div>
  );
}

type EndTeam = MatchTeamStanding & { slot: TeamSlot };

/** A beat this old is drawn still: the screen came back after it. */
const FRESH_MS = 1500;

/**
 * Shown from its beat on, moving only when the beat is fresh; until then held
 * in place, invisible.
 */
function beat(elapsed: number, at: number, motion: string): string {
  if (elapsed < at) return "invisible";
  return elapsed - at < FRESH_MS ? motion : "";
}

function EndResultScreen({
  actor,
  teams,
  tallies,
  winnerTeamId,
  won,
  total,
  elapsed,
  withTitles,
  onTitles,
}: {
  actor: MatchActor;
  teams: EndTeam[];
  tallies: WorldTally[];
  winnerTeamId?: string;
  won: (teamId: string) => number;
  total: number;
  elapsed: number;
  withTitles: boolean;
  onTitles: () => void;
}) {
  const timeline = resultTimeline(tallies.length);
  const winner = teams.find((team) => team.teamId === winnerTeamId);
  const tie = !winner;
  const crowned = elapsed >= timeline.crownAt;
  const rolling = elapsed >= timeline.rollAt && !crowned;
  const looks = useWorldLooks(actor !== "participant");
  const slotOf = (teamId: string) =>
    teams.find((team) => team.teamId === teamId)?.slot;

  return (
    <div className="relative flex min-h-0 flex-1 text-white">
      <EndStars />
      {crowned && winner && elapsed - timeline.crownAt < 4000 && (
        <EndConfetti slot={winner.slot} />
      )}
      <div className="relative mx-auto box-border flex w-full max-w-[1420px] flex-1 justify-between gap-[18px] px-[30px]">
        {/* How the Match went, World by World. */}
        <div className="flex items-center">
          <section
            aria-label="كيف مشت المباراة"
            className="w-[420px] flex-none"
          >
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {tallies.map((tally, index) => {
                const look = looks(tally.worldId);
                return (
                  <li
                    key={tally.occurrenceIndex}
                    data-testid={`complete-occurrence-${tally.occurrenceIndex}`}
                    className={cn(
                      "box-border rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] px-3.5 pb-3.5 pt-2.5 text-[hsl(var(--brand-navy))]",
                      beat(elapsed, timeline.worldAt(index), endStyles.inn),
                    )}
                    style={{ background: look.color }}
                  >
                    <div className="flex items-center gap-2.5">
                      <WorldPlanet url={look.planet} className="size-[52px] flex-none object-contain" />
                      <strong className="min-w-0 flex-1 truncate text-[22px] leading-8">
                        {tally.worldName}
                      </strong>
                      <span
                        className="flex gap-1.5"
                        data-testid={`complete-world-score-${tally.occurrenceIndex}`}
                      >
                        {teams.map((team) => {
                          const lead = tally.winnerTeamId === team.teamId;
                          return (
                            <strong
                              key={team.teamId}
                              aria-label={`${team.name} ${tally.wins[team.teamId] ?? 0}`}
                              className={cn(
                                "box-border h-[38px] min-w-10 rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] px-2 text-center text-[23px] leading-8",
                                lead
                                  ? cn(
                                      "text-white",
                                      team.slot === "1"
                                        ? "bg-team-1-base"
                                        : "bg-team-2-base",
                                    )
                                  : "bg-white",
                              )}
                            >
                              {tally.wins[team.teamId] ?? 0}
                            </strong>
                          );
                        })}
                      </span>
                    </div>
                    <ul className="m-0 mt-2 grid list-none grid-cols-2 gap-x-2 gap-y-[7px] p-0">
                      {tally.chips.map((chip) => (
                        <li
                          key={chip.positionKey}
                          data-testid={`complete-position-${chip.positionKey}`}
                          className="box-border flex h-9 min-w-0 items-center gap-2 rounded-[11px] border-2 border-[hsl(var(--brand-navy))] bg-white px-[11px] text-[17px] font-medium"
                        >
                          <EndDot
                            {...(chip.winner && chip.winner !== "tie"
                              ? { slot: slotOf(chip.winner) }
                              : {})}
                            split={chip.winner === "tie"}
                            hollow={chip.winner === null}
                          />
                          <span className="min-w-0 truncate">
                            {chip.challengeName}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* The headline and the podiums. */}
        <div className="flex flex-1 flex-col items-center justify-between">
          <div
            className={cn(
              "pt-4 text-center",
              beat(elapsed, timeline.crownAt, endStyles.stamp),
            )}
          >
            <h1
              data-testid="match-end-title"
              className={cn(
                "akwaan-logo-title m-0 whitespace-nowrap leading-[1.4]",
                !winner || winner.name.length <= 12
                  ? "text-[48px]"
                  : winner.name.length <= 16
                    ? "text-[40px]"
                    : "text-[32px]",
              )}
            >
              <BidiText>
                {tie ? "تعادل!" : matchWinnerHeadline(winner!.name)}
              </BidiText>
            </h1>
            <p className="m-0 text-[22px] leading-8 text-[#D9D3F2]">
              {tie
                ? "محد قدر على الثاني، والحسم المباراة الجاية"
                : `أخذوا ${won(winner!.teamId)} تحديات من ${total}`}
            </p>
          </div>
          <div
            className={cn(
              "flex items-end",
              beat(elapsed, timeline.rollAt, endStyles.rise),
            )}
          >
            {teams.map((team) => (
              <Podium
                key={team.teamId}
                team={team}
                tie={tie}
                won={team.teamId === winnerTeamId}
                crowned={crowned}
                rolling={rolling}
                fresh={elapsed - timeline.crownAt < FRESH_MS}
              />
            ))}
          </div>
        </div>

        {/* The way on. */}
        <section
          data-testid="match-complete-actions"
          className="flex w-[270px] flex-none flex-col items-center gap-3.5 self-center text-center"
        >
          {withTitles ? (
            <>
              <span className="text-[21px] leading-[30px]">باقي شي واحد</span>
              <WayOn
                label="ألقابكم"
                testId="match-end-titles-next"
                {...(actor === "controller" ? { onPress: onTitles } : {})}
              />
            </>
          ) : actor === "controller" ? (
            <EndLinks stacked />
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Podium({
  team,
  tie,
  won,
  crowned,
  rolling,
  fresh,
}: {
  team: EndTeam;
  tie: boolean;
  won: boolean;
  crowned: boolean;
  rolling: boolean;
  fresh: boolean;
}) {
  const gold = tie || won;
  const long = team.name.length > 12;
  return (
    <div
      data-testid={`match-end-podium-${team.slot}`}
      data-winner={won ? "true" : "false"}
      className="relative flex w-[232px] flex-none flex-col items-center"
    >
      <CrownedMascot
        slot={team.slot}
        crowned={won && crowned}
        crownClassName={fresh ? endStyles.crown : undefined}
        className={cn(
          "-mb-1.5",
          tie
            ? "h-[151px] w-[140px]"
            : won
              ? "h-[184px] w-[170px]"
              : "h-[138px] w-[128px]",
        )}
      />
      <div
        className={cn(
          "relative box-border flex w-full flex-col items-center rounded-t-[26px] border-4 border-b-0 border-[hsl(var(--brand-navy))] pt-1.5 text-[hsl(var(--brand-navy))]",
          tie ? "h-[236px]" : won ? "h-[268px]" : "h-[212px]",
          rolling && endStyles.wob,
        )}
        // The bar runs on past the foot of the screen: drawn as its own
        // shadow, so the stage's fit never counts it.
        style={
          {
            background: gold ? "#D9B168" : "#FFFFFF",
            boxShadow: `0 44px 0 -4px ${gold ? "#D9B168" : "#FFFFFF"}, 0 40px 0 0 hsl(var(--brand-navy))`,
          } as CSSProperties
        }
      >
        <strong className="akwaan-numeral text-[128px] leading-[142px]">
          {team.displayTotal}
        </strong>
        <span
          className={cn(
            "flex max-w-full items-center gap-2.5 px-3 font-bold",
            long ? "text-[19px] leading-[25px]" : "text-[25px] leading-9",
          )}
        >
          <EndDot slot={team.slot} size={18} />
          <bdi className="line-clamp-2 min-w-0 break-words">{team.name}</bdi>
        </span>
      </div>
    </div>
  );
}

/** The gold way on: a button where this screen may press it, drawn still elsewhere. */
function WayOn({
  label,
  testId,
  onPress,
}: {
  label: string;
  testId: string;
  onPress?: () => void;
}) {
  const pill = cn(
    "box-border flex h-[76px] w-full items-center justify-center gap-3 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[30px] font-bold text-[hsl(var(--brand-navy))] shadow-[0_0_0_5px_rgba(255,255,255,.16)]",
    stageStyles.lit,
  );
  const ring = { "--lit-ring": "hsl(var(--brand-gold) / 0.4)" } as CSSProperties;
  return onPress ? (
    <button
      type="button"
      data-testid={testId}
      onClick={onPress}
      className={cn(pill, "transition-transform hover:-translate-y-0.5")}
      style={ring}
    >
      {label}
      <NextArrow size={28} />
    </button>
  ) : (
    <strong data-testid={testId} className={pill} style={ring}>
      {label}
      <NextArrow size={28} />
    </strong>
  );
}

/** «مباراة جديدة» (the same players follow from their phones) and «الرئيسية». */
function EndLinks({ stacked = false }: { stacked?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-4",
        stacked && "flex-col",
      )}
    >
      <Link
        href="/#worlds"
        data-testid="match-complete-new-match"
        className={cn(
          "box-border inline-flex h-[62px] items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-11 font-play text-[25px] font-bold text-[hsl(var(--brand-navy))] no-underline",
          stageStyles.lit,
        )}
        style={{ "--lit-ring": "hsl(var(--brand-gold) / 0.4)" } as CSSProperties}
      >
        مباراة جديدة
      </Link>
      <Link
        href="/"
        data-testid="match-complete-home"
        className="box-border inline-flex h-[54px] items-center rounded-full border-[2.5px] border-white bg-transparent px-7 font-play text-[20px] font-bold text-white no-underline"
      >
        الرئيسية
      </Link>
    </div>
  );
}

function EndTitlesScreen({
  actor,
  titles,
  slotOf,
  elapsed,
}: {
  actor: MatchActor;
  titles: MatchTitles;
  slotOf: (teamId: string) => TeamSlot;
  elapsed: number;
}) {
  const beats = titlesTimeline(titles.awarded.length);
  const count = titles.awarded.length;
  const columns = !titles.mvp ? 3 : count > 6 ? 3 : 2;
  const compact = count > (titles.mvp ? 6 : 9);
  return (
    <div
      data-testid="match-end-titles"
      className="relative flex min-h-0 flex-1 text-[hsl(var(--brand-navy))]"
    >
      <EndStars />
      <div className="relative mx-auto box-border flex w-full max-w-[1400px] flex-1 flex-col justify-between gap-3 px-[30px] pb-[22px] pt-3.5">
        <h1 className="m-0 text-center text-[46px] font-bold leading-[66px] text-white">
          ألقاب المباراة
        </h1>
        <div className="flex gap-5">
          {titles.mvp && (
            <MvpCard
              holder={titles.mvp.holder}
              statAr={titles.mvp.statAr}
              slot={slotOf(titles.mvp.holder.teamId)}
              elapsed={elapsed}
              at={beats.mvpAt}
            />
          )}
          <ul
            className="m-0 grid min-w-0 flex-1 list-none gap-x-4 gap-y-3 p-0"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {titles.awarded.map((title, index) => (
              <TitleCard
                key={title.key}
                title={title}
                slot={slotOf(title.holder.teamId)}
                elapsed={elapsed}
                at={beats.titleAt(index)}
                compact={compact}
              />
            ))}
          </ul>
        </div>
        {actor === "controller" ? <EndLinks /> : <div aria-hidden className="h-[62px]" />}
      </div>
    </div>
  );
}

function holderName(holder: MatchTitleHolder) {
  return holder.name;
}

function TitleCard({
  title,
  slot,
  elapsed,
  at,
  compact,
}: {
  title: MatchTitle;
  slot: TeamSlot;
  elapsed: number;
  at: number;
  compact: boolean;
}) {
  return (
    <li
      data-testid={`match-title-${title.key}`}
      className={cn(
        "box-border flex min-w-0 items-center gap-[15px] rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 py-[7px]",
        beat(elapsed, at, endStyles.inn),
      )}
    >
      <TitleBadge
        titleKey={title.key}
        modeKey={title.modeKey}
        className={compact ? "size-[78px] p-2.5" : "size-[106px] p-3.5"}
      />
      <span className="min-w-0">
        <strong
          className={cn(
            "block truncate font-bold",
            compact ? "text-[24px] leading-8" : "text-[28px] leading-[41px]",
          )}
        >
          {title.titleAr}
        </strong>
        <span className="my-0.5 flex min-w-0 items-center gap-[9px] text-[22px] font-bold leading-8">
          <HolderAvatar
            holder={title.holder}
            slot={slot}
            size={compact ? 38 : 46}
          />
          <bdi className="min-w-0 truncate">{holderName(title.holder)}</bdi>
        </span>
        <span className="block truncate text-[17px] leading-[25px] text-[#4A5468]">
          <BidiText>{title.statAr}</BidiText>
        </span>
      </span>
    </li>
  );
}

function MvpCard({
  holder,
  statAr,
  slot,
  elapsed,
  at,
}: {
  holder: MatchTitleHolder;
  statAr: string;
  slot: TeamSlot;
  elapsed: number;
  at: number;
}) {
  return (
    <section
      aria-label="MVP"
      data-testid="match-title-mvp"
      className={cn(
        "box-border flex w-[320px] flex-none flex-col items-center justify-center rounded-[34px] border-4 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-5 pb-6 pt-[22px] text-center",
        beat(elapsed, at, endStyles.stamp),
      )}
    >
      <span className="relative mb-1.5 block">
        <HolderAvatar
          holder={holder}
          slot={slot}
          size={176}
          ring={8}
          className="p-3"
        />
        <span className="absolute -left-6 bottom-1.5 block size-[82px]">
          <EndArt art={MVP_MEDAL_ART} />
        </span>
      </span>
      <strong dir="ltr" className="text-[84px] leading-[98px] tracking-[1px]">
        MVP
      </strong>
      <strong className="mt-1 line-clamp-2 max-w-full break-words text-[34px] leading-[46px]">
        <bdi>{holderName(holder)}</bdi>
      </strong>
      <span className="text-[21px] font-medium leading-[31px]">
        <BidiText>{statAr}</BidiText>
      </span>
    </section>
  );
}
