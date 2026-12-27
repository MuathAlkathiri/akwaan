"use client";

import {
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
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
import { useAudioLocked } from "./countdown-sound";
import { SoundPrompt } from "./question-reveal-layer";
import { KeyWordTitle, UnderlinedWord } from "./key-word-title";
import {
  CONFETTI_MS,
  DRAW_CONFETTI_MS,
  CrownedMascot,
  EndArt,
  EndConfetti,
  EndDot,
  HolderCharacter,
  TeamNamePill,
  TitleDrawing,
  WorldPlanet,
  endStyles,
  useEndCues,
  useStageElapsed,
  useWorldLooks,
  type EndCue,
} from "./match-end-pieces";
import { NextArrow } from "./stage/drawn-phone";
import stageStyles from "./stage/stage.module.css";
import { BoardBackdropSlotContext } from "./unified-board";
import { MVP_MEDAL_ART } from "../match-end-titles";

/** «ألقابكم» was pressed on this screen, and when, so a reload stays there. */
const askedKey = (sessionId: string) => `akwaan:titles-asked:${sessionId}`;
function readAsked(sessionId: string | undefined): number | undefined {
  if (!sessionId || typeof window === "undefined") return undefined;
  try {
    const stored = window.sessionStorage.getItem(askedKey(sessionId));
    const asked = stored === null ? NaN : Number(stored);
    return Number.isFinite(asked) ? asked : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The end of a preconfigured Match on the room's screen.
 *
 * First the result: each World lands and lifts the two teams, the drums roll,
 * and the crown drops on the winner. Then, when the Match has titles,
 * «ألقابكم» moves the room on to them — one at a time, the MVP last. Nobody
 * pressing moves on by itself after 20 seconds.
 *
 * Every number is the Match's own, and a beat that has not come yet is not on
 * the page at all: not hidden, not named.
 */
export function UnifiedMatchComplete({ actor }: { actor: MatchActor }) {
  const { snapshot } = useLiveSession();
  const elapsed = useStageElapsed() ?? Number.POSITIVE_INFINITY;
  const slot = useContext(BoardBackdropSlotContext);
  const looks = useWorldLooks(actor !== "participant");
  // When the room asked for the titles, on the stage's clock.
  const sessionId = snapshot?.sessionId;
  const storedAsk = useMemo(() => readAsked(sessionId), [sessionId]);
  const [pressedAt, setPressedAt] = useState<number>();
  const titlesAsked = pressedAt ?? storedAsk;
  const askForTitles = () => {
    setPressedAt(elapsed);
    try {
      if (sessionId) {
        window.sessionStorage.setItem(askedKey(sessionId), String(elapsed));
      }
    } catch {
      // Without storage a reload goes back to the result; nothing else changes.
    }
  };
  const match = snapshot?.match;
  const worldCount = match?.unified.occurrences.length ?? 0;
  const timeline = useMemo(() => resultTimeline(worldCount), [worldCount]);
  const titles = match?.titles ?? null;
  const withTitles = hasTitles(titles);
  const titlesFrom = Math.min(
    titlesAsked ?? timeline.titlesAt,
    timeline.titlesAt,
  );
  const onTitles = withTitles && elapsed >= titlesFrom;
  const awardedCount = titles?.awarded.length ?? 0;
  const drawn = !match?.result?.winnerTeamId || match.result.tie;
  const audioLocked = useAudioLocked();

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
    if (drawn) {
      list.push({ id: "draw", at: timeline.crownAt, sound: "draw" });
      list.push({ id: "crowd", at: timeline.crownAt + CROWD_AFTER, sound: "clap" });
    } else {
      list.push({ id: "fanfare", at: timeline.crownAt, sound: "fanfare" });
      list.push({ id: "crowd", at: timeline.crownAt + CROWD_AFTER, sound: "cheer" });
    }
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
        list.push({
          id: "mvp-crowd",
          at: titlesFrom + beats.mvpAt + CROWD_AFTER,
          sound: "clap",
        });
      }
    }
    return list;
  }, [
    worldCount,
    timeline,
    drawn,
    withTitles,
    awardedCount,
    titlesFrom,
    titles?.mvp,
  ]);
  useEndCues(cues, elapsed);

  // Once for the Match, from the host's own screen; a refresh of the end does
  // not count it again.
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

  const tallies = worldTallies(
    match,
    teams.map((team) => team.teamId),
  ).map((tally) => ({
    ...tally,
    look: looks(tally.worldId, tally.worldName),
  }));
  const winnerTeamId =
    match.result && !match.result.tie
      ? (match.result.winnerTeamId ?? undefined)
      : undefined;
  const crowned = elapsed >= timeline.crownAt;
  const beats = titlesTimeline(awardedCount);

  // The page's light follows what is on it, and only as far as it has got.
  const lights: Light[] = [];
  tallies.forEach((tally, index) => {
    if (index === 0 || elapsed >= timeline.worldAt(index)) {
      lights.push({ id: `world-${index}`, glow: tally.look.color });
    }
  });
  if (crowned) {
    lights.push({
      id: "result",
      glow: winnerTeamId
        ? `var(--end-glow-${slotOf(winnerTeamId)})`
        : "var(--end-glow-tie)",
    });
  }
  if (onTitles) {
    lights.push({ id: "titles", glow: "var(--end-glow-titles)" });
    if (titles?.mvp && elapsed - titlesFrom >= beats.mvpAt) {
      lights.push({ id: "mvp", glow: "var(--end-glow-mvp)" });
    }
  }
  const lit = lights.at(-1);

  return (
    <LookStage
      {...(lit ? { glow: lit.glow } : {})}
      data-testid="unified-match-complete"
      data-end-step={onTitles ? "titles" : "result"}
      className={cn(
        "relative isolate flex min-h-[640px] flex-1 flex-col rounded-[28px] font-play",
        endStyles.lights,
      )}
    >
      {slot && createPortal(<EndLights lights={lights} />, slot)}
      {/* A reload locks the page's sound until a tap, here as in a challenge.
          In the top corner: the bottom one is the way on. */}
      {audioLocked && (
        <div className="pointer-events-none absolute start-0 top-0 z-30 h-14 w-60">
          <SoundPrompt />
        </div>
      )}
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
          tallies={tallies}
          {...(winnerTeamId ? { winnerTeamId } : {})}
          won={(teamId) => challengesWon(match, teamId)}
          total={match.unified.board.totalPositionCount}
          elapsed={elapsed}
          withTitles={withTitles}
          onTitles={askForTitles}
        />
      )}
    </LookStage>
  );
}

interface Light {
  id: string;
  glow: string;
}

/** The page's light, the newest coming up over the one before it. */
function EndLights({ lights }: { lights: Light[] }) {
  return (
    <div
      data-testid="match-end-lights"
      className={cn("absolute inset-0", endStyles.lights)}
    >
      {lights.slice(-2).map((light) => (
        <LookStage
          key={light.id}
          glow={light.glow}
          data-glow={light.glow}
          className={cn("absolute inset-0", endStyles.light)}
        >
          {null}
        </LookStage>
      ))}
    </div>
  );
}

type EndTeam = MatchTeamStanding & { slot: TeamSlot };
type EndWorld = WorldTally & { look: { color: string; planet?: string } };

/** The crowd comes in under the fanfare's last notes, not over its first. */
const CROWD_AFTER = 500;

/** A beat this old is drawn still: the screen came back after it. */
const FRESH_MS = 1500;
/** The best player's card takes this long to reach its place. */
const MVP_FRESH_MS = 2200;

/** A beat's own motion while it is fresh, and none after that. */
function fresh(elapsed: number, at: number, motion: string, ms = FRESH_MS) {
  return elapsed - at < ms ? motion : "";
}

/** A big outlined line with its key word in gold: the winner, the best player. */
function EndCall({ lead, mark }: { lead?: string; mark: string }) {
  const long = mark.length > 16;
  return (
    <h1
      className={cn(
        look.call,
        "m-0 whitespace-nowrap",
        mark.length > 24
          ? "text-[34px] leading-[68px]"
          : long
            ? "text-[44px] leading-[68px]"
            : "text-[56px] leading-[68px]",
      )}
    >
      {lead ? `${lead} ` : null}
      <UnderlinedWord>
        <BidiText>{mark}</BidiText>
      </UnderlinedWord>
    </h1>
  );
}

const TITLE_SIZE = "text-[46px] leading-[68px]";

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
  tallies: EndWorld[];
  winnerTeamId?: string;
  won: (teamId: string) => number;
  total: number;
  elapsed: number;
  withTitles: boolean;
  onTitles: () => void;
}) {
  const timeline = resultTimeline(tallies.length);
  const crowned = elapsed >= timeline.crownAt;
  // Known to this function and used only from the crown on.
  const winner = crowned
    ? teams.find((team) => team.teamId === winnerTeamId)
    : undefined;
  const rolling = elapsed >= timeline.rollAt && !crowned;
  const headline = winner ? matchWinnerHeadline(winner.name) : "تعادل!";
  const gap = headline.indexOf(" ");
  const landed = tallies.filter(
    (_, index) => elapsed >= timeline.worldAt(index),
  );
  // Each team stands on the challenges it took in the Worlds shown so far, and
  // from the crown on, on the Match's own score.
  const standing = teams.map((team) => ({
    team,
    number: crowned
      ? team.displayTotal
      : landed.reduce((sum, tally) => sum + (tally.wins[team.teamId] ?? 0), 0),
  }));
  const top = Math.max(6, ...standing.map((entry) => entry.number));

  return (
    <>
      {crowned &&
        elapsed - timeline.crownAt < (winner ? CONFETTI_MS : DRAW_CONFETTI_MS) && (
          <EndConfetti {...(winner ? { slot: winner.slot } : {})} />
        )}
      <div className="relative mx-auto box-border flex w-full max-w-[1240px] flex-1 flex-col px-4">
        <header
          data-testid="match-end-title"
          className="flex h-[118px] flex-none flex-col items-center justify-end pb-1 text-center"
        >
          {crowned ? (
            <div className={fresh(elapsed, timeline.crownAt, endStyles.stamp)}>
              {gap > 0 ? (
                <EndCall
                  lead={headline.slice(0, gap)}
                  mark={headline.slice(gap + 1)}
                />
              ) : (
                <EndCall mark={headline} />
              )}
              <p className="m-0 mt-2 text-[21px] font-medium leading-[30px] text-[color:var(--look-on-soft)]">
                {winner
                  ? `أخذوا ${won(winner.teamId)} تحديات من ${total}`
                  : "محد قدر على الثاني، والحسم المباراة الجاية"}
              </p>
            </div>
          ) : (
            <div className="pb-[38px]">
              <KeyWordTitle
                text={rolling ? "والمباراة لمين؟" : "مين أخذ المباراة؟"}
                className={TITLE_SIZE}
              />
            </div>
          )}
        </header>

        <div className="flex min-h-0 flex-1 items-stretch justify-between gap-7">
          {/* How the Match went, World by World, and under it the way on. */}
          <div className="flex w-[480px] flex-none flex-col justify-center gap-3 py-3">
            <ul
              aria-label="كيف مشت المباراة"
              className="m-0 flex list-none flex-col gap-3 p-0"
            >
              {tallies.map((tally, index) => (
                <WorldCard
                  key={tally.occurrenceIndex}
                  tally={tally}
                  teams={teams}
                  shown={elapsed >= timeline.worldAt(index)}
                  className={fresh(
                    elapsed,
                    timeline.worldAt(index),
                    endStyles.inn,
                  )}
                />
              ))}
            </ul>
            <section
              data-testid="match-complete-actions"
              className="flex min-h-[72px] items-center justify-start gap-5"
            >
              {crowned &&
                (withTitles ? (
                  <>
                    <WayOn
                      label="ألقابكم"
                      testId="match-end-titles-next"
                      {...(actor === "controller" ? { onPress: onTitles } : {})}
                    />
                    <span className="text-[21px] font-normal leading-[30px] [font-family:var(--look-title-font)]">
                      باقي شي واحد
                    </span>
                  </>
                ) : actor === "controller" ? (
                  <EndLinks />
                ) : null)}
            </section>
          </div>

          {/* The two teams, climbing. The first on the right. */}
          <div className="flex min-w-0 flex-1 items-end justify-center gap-3">
            {standing.map(({ team, number }) => (
              <Podium
                key={team.teamId}
                team={team}
                number={number}
                height={
                  118 +
                  Math.round((110 * Math.max(0, number)) / top) +
                  // One point apart must still be seen from the sofa.
                  (winner?.teamId === team.teamId ? 16 : 0)
                }
                won={winner?.teamId === team.teamId}
                lost={Boolean(winner) && winner?.teamId !== team.teamId}
                drawn={crowned && !winner}
                {...(crowned
                  ? { celebrating: elapsed - timeline.crownAt < CONFETTI_MS }
                  : {})}
                rolling={rolling}
                fresh={elapsed - timeline.crownAt < FRESH_MS}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * One World: its colour, its planet, what each team took in it and who took
 * each challenge. Until it lands its place is kept, empty.
 */
function WorldCard({
  tally,
  teams,
  shown,
  className,
}: {
  tally: EndWorld;
  teams: EndTeam[];
  shown: boolean;
  className?: string;
}) {
  const height = 62 + Math.ceil(tally.chips.length / 2) * 37;
  if (!shown) return <li aria-hidden style={{ height }} />;
  const slotOf = (teamId: string) =>
    teams.find((team) => team.teamId === teamId)?.slot;
  return (
    <li
      data-testid={`complete-occurrence-${tally.occurrenceIndex}`}
      className={cn(
        "box-border flex items-center gap-3 rounded-[24px] px-3",
        endStyles.world,
        className,
      )}
      style={{ height, "--end-world": tally.look.color } as CSSProperties}
    >
      <WorldPlanet
        {...(tally.look.planet ? { url: tally.look.planet } : {})}
        className="size-[88px]"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <strong className="min-w-0 flex-1 truncate text-[25px] font-normal leading-10 [font-family:var(--look-title-font)]">
            {tally.worldName}
          </strong>
          <span
            className="flex flex-none gap-2"
            data-testid={`complete-world-score-${tally.occurrenceIndex}`}
          >
            {teams.map((team) => (
              <strong
                key={team.teamId}
                aria-label={`${team.name} ${tally.wins[team.teamId] ?? 0}`}
                className={cn(
                  "h-[34px] min-w-[38px] rounded-[11px] px-2 text-center text-[22px] font-extrabold leading-[34px] text-white [font-family:var(--look-number-font)]",
                  tally.winnerTeamId !== team.teamId
                    ? "bg-black/25"
                    : cn(
                        "ring-2 ring-white",
                        team.slot === "1"
                          ? "bg-team-1-base"
                          : "bg-team-2-base",
                      ),
                )}
              >
                {tally.wins[team.teamId] ?? 0}
              </strong>
            ))}
          </span>
        </div>
        <ul className="m-0 mt-1.5 grid list-none grid-cols-2 gap-1.5 p-0">
          {tally.chips.map((chip) => (
            <li
              key={chip.positionKey}
              data-testid={`complete-position-${chip.positionKey}`}
              className="box-border flex h-[31px] min-w-0 items-center gap-2 rounded-[10px] bg-[var(--look-cream)] px-2.5 text-[17px] font-bold text-[color:var(--look-ink)]"
            >
              <EndDot
                {...(chip.winner && chip.winner !== "tie"
                  ? { slot: slotOf(chip.winner) }
                  : {})}
                split={chip.winner === "tie"}
                hollow={chip.winner === null}
              />
              <span className="min-w-0 truncate">{chip.challengeName}</span>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

function Podium({
  team,
  number,
  height,
  won,
  lost,
  drawn,
  celebrating = false,
  rolling,
  fresh: justCrowned,
}: {
  team: EndTeam;
  number: number;
  height: number;
  won: boolean;
  lost: boolean;
  /** Nobody took it: both sides cheer, once and lightly. */
  drawn: boolean;
  /** The result is new: the winner is still jumping. */
  celebrating?: boolean;
  rolling: boolean;
  fresh: boolean;
}) {
  return (
    <div
      data-testid={`match-end-podium-${team.slot}`}
      data-winner={won ? "true" : "false"}
      className={cn(
        "relative flex w-[312px] min-w-0 flex-col items-center",
        rolling && endStyles.wob,
      )}
    >
      {won && <span aria-hidden className={endStyles.halo} />}
      <CrownedMascot
        slot={team.slot}
        pose={won || drawn ? "cheer" : lost ? "sad" : "stand"}
        crowned={won}
        {...(justCrowned ? { crownClassName: endStyles.crown } : {})}
        className={cn(
          "-mb-0.5 h-[214px] flex-none",
          celebrating && won && endStyles.jump,
          celebrating && drawn && endStyles.hop,
        )}
      />
      <div
        className={cn(
          "box-border flex w-full flex-none flex-col items-center rounded-t-[26px] px-3 pt-2 text-center",
          endStyles.climb,
          won
            ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
            : team.slot === "1"
              ? "bg-team-1-fill text-team-1-fill-foreground"
              : "bg-team-2-fill text-team-2-fill-foreground",
        )}
        style={{ height }}
      >
        <strong className="text-[60px] font-extrabold leading-[62px] [font-family:var(--look-number-font)]">
          {number}
        </strong>
        <bdi
          className={cn(
            "line-clamp-2 max-w-full break-words font-normal [font-family:var(--look-title-font)]",
            team.name.length > 16
              ? "text-[19px] leading-[22px]"
              : "text-[27px] leading-[38px]",
          )}
        >
          {team.name}
        </bdi>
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
  const className = cn("h-[64px] px-9 text-[29px] [&_svg]:size-[26px]", stageStyles.lit);
  const style = {
    "--lit-ring": "hsl(var(--brand-gold) / 0.35)",
  } as CSSProperties;
  const inside = (
    <>
      {label}
      <NextArrow size={26} />
    </>
  );
  return onPress ? (
    <LookButton
      data-testid={testId}
      onClick={onPress}
      className={className}
      style={style}
    >
      {inside}
    </LookButton>
  ) : (
    <LookButton asChild className={className} style={style}>
      <strong data-testid={testId}>{inside}</strong>
    </LookButton>
  );
}

/** «مباراة جديدة» (the same players follow from their phones) and «الرئيسية». */
function EndLinks() {
  return (
    <div className="flex items-center justify-center gap-4">
      <LookButton
        asChild
        className={cn("h-[60px] px-10 text-[25px]", stageStyles.lit)}
        style={
          { "--lit-ring": "hsl(var(--brand-gold) / 0.35)" } as CSSProperties
        }
      >
        <Link href="/#worlds" data-testid="match-complete-new-match">
          مباراة جديدة
        </Link>
      </LookButton>
      <LookButton
        asChild
        tone="quiet"
        className="h-[60px] bg-white/15 px-8 text-[23px]"
      >
        <Link href="/" data-testid="match-complete-home">
          الرئيسية
        </Link>
      </LookButton>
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
  const count = titles.awarded.length;
  const beats = titlesTimeline(count);
  const mvp = titles.mvp;
  const rolling = mvp && elapsed >= beats.mvpRollAt;
  const mvpShown = mvp && elapsed >= beats.mvpAt;
  const mvpFresh = mvpShown && elapsed - beats.mvpAt < MVP_FRESH_MS;
  // As many columns as keep the wall at three or four rows, never wider than
  // the titles there are.
  const columns = Math.max(
    1,
    Math.min(count, count > 9 ? (mvp ? 3 : 4) : count > 6 || !mvp ? 3 : 2),
  );
  const compact = count > 9 || columns > 3;
  const rows = Math.ceil(count / columns);

  return (
    <>
      {mvpShown && elapsed - beats.mvpAt < CONFETTI_MS && (
        <EndConfetti slot={slotOf(mvp.holder.teamId)} />
      )}
      <div
        data-testid="match-end-titles"
        className="relative mx-auto box-border flex w-full max-w-[1240px] flex-1 flex-col gap-3 px-4 pb-4"
      >
        <header className="flex h-[88px] flex-none items-end justify-center text-center">
          {mvpShown ? (
            <div className={fresh(elapsed, beats.mvpAt, endStyles.stamp)}>
              <EndCall
                lead={mvp.holder.kind === "team" ? "نجوم المباراة" : "نجم المباراة"}
                mark={`${mvp.holder.name}!`}
              />
            </div>
          ) : (
            <KeyWordTitle
              text={rolling ? "ومين نجم المباراة؟" : "ألقاب المباراة"}
              className={TITLE_SIZE}
            />
          )}
        </header>
        <div className="flex min-h-[440px] flex-1 justify-center gap-4 pt-1.5">
          {mvp && (
            <div
              className="flex w-[290px] flex-none"
              style={
                {
                  // From the middle of the wall: half of what stands beside it.
                  "--from-x":
                    count === 0
                      ? "0px"
                      : count === 1
                        ? "calc(-50% - 173px)"
                        : "calc(-50% - 312px)",
                } as CSSProperties
              }
            >
              {mvpShown ? (
                <MvpCard
                  holder={mvp.holder}
                  statAr={mvp.statAr}
                  slot={slotOf(mvp.holder.teamId)}
                  className={mvpFresh ? endStyles.mvpToPlace : ""}
                />
              ) : (
                <EmptyTile
                  gold
                  className={cn("flex-1", rolling && endStyles.wob)}
                />
              )}
            </div>
          )}
          {count > 0 && (
            <ul
              className={cn(
                "m-0 grid min-w-0 flex-1 list-none content-center gap-3 p-0",
                mvpFresh && endStyles.stepBack,
              )}
              style={{
                // One title is one card, not a whole wall.
                ...(count === 1 ? { maxWidth: 620 } : {}),
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                // A row or two of titles stay cards, not empty columns.
                gridAutoRows: rows > 2 ? "minmax(0, 1fr)" : "190px",
                ...(rows > 2 ? { alignContent: "stretch" } : {}),
              }}
            >
              {titles.awarded.map((title, index) => {
                const at = beats.titleAt(index);
                if (elapsed < at) {
                  return (
                    <li key={title.key} aria-hidden className="flex">
                      <EmptyTile className="flex-1" />
                    </li>
                  );
                }
                // From the middle of the wall to this card's own place.
                const across = (index % columns) - (columns - 1) / 2;
                const down = (rows - 1) / 2 - Math.floor(index / columns);
                return (
                  <TitleCard
                    key={title.key}
                    title={title}
                    slot={slotOf(title.holder.teamId)}
                    compact={compact}
                    className={fresh(elapsed, at, endStyles.toPlace)}
                    style={
                      {
                        "--from-x": `calc(${across} * (100% + 12px))`,
                        "--from-y": `calc(${down} * (100% + 12px))`,
                      } as CSSProperties
                    }
                  />
                );
              })}
            </ul>
          )}
        </div>
        {actor === "controller" ? (
          <EndLinks />
        ) : (
          <div aria-hidden className="h-[60px]" />
        )}
      </div>
    </>
  );
}

/** A place on the wall whose title has not been said yet. */
function EmptyTile({
  gold = false,
  className,
}: {
  gold?: boolean;
  className?: string;
}): ReactNode {
  return (
    <span
      aria-hidden
      className={cn(
        "flex items-center justify-center rounded-[24px] text-[44px] [font-family:var(--look-title-font)]",
        gold
          ? "bg-[rgb(239_207_142/0.22)] text-[color:var(--look-gold)]"
          : "bg-white/10 text-white/50",
        className,
      )}
    >
      ؟
    </span>
  );
}

function TitleCard({
  title,
  slot,
  compact,
  className,
  style,
}: {
  title: MatchTitle;
  slot: TeamSlot;
  compact: boolean;
  className?: string;
  style: CSSProperties;
}) {
  return (
    <li
      data-testid={`match-title-${title.key}`}
      className={cn(
        look.light,
        "relative box-border flex min-w-0 items-center rounded-[24px] bg-[var(--look-cream)] text-[color:var(--look-ink)]",
        compact ? "gap-3 px-3 py-1.5" : "gap-4 px-5 py-2",
        className,
      )}
      style={style}
    >
      <TitleDrawing
        titleKey={title.key}
        modeKey={title.modeKey}
        className={compact ? "size-[64px]" : "size-[96px]"}
      />
      <span className="min-w-0 flex-1">
        <strong
          className={cn(
            "block truncate font-normal [font-family:var(--look-title-font)]",
            compact ? "text-[23px] leading-8" : "text-[30px] leading-10",
          )}
        >
          {title.titleAr}
        </strong>
        <span className="flex min-w-0 items-center gap-2">
          <HolderCharacter
            holder={title.holder}
            slot={slot}
            pose="cheer"
            className={compact ? "h-[34px]" : "h-[46px]"}
          />
          <TeamNamePill
            name={title.holder.name}
            slot={slot}
            className={
              compact
                ? "px-3 text-[17px] leading-7"
                : "px-4 text-[21px] leading-[34px]"
            }
          />
        </span>
        <span
          className={cn(
            "block truncate font-medium text-[color:var(--look-on-soft)]",
            compact ? "text-[15px] leading-6" : "text-[18px] leading-7",
          )}
        >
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
  className,
}: {
  holder: MatchTitleHolder;
  statAr: string;
  slot: TeamSlot;
  className?: string;
}) {
  return (
    <section
      aria-label="MVP"
      data-testid="match-title-mvp"
      className={cn(
        "relative box-border flex w-full flex-col items-center justify-center rounded-[28px] bg-[var(--look-gold)] px-4 py-4 text-center text-[color:var(--look-ink)]",
        className,
      )}
    >
      <span className="relative block">
        <HolderCharacter
          holder={holder}
          slot={slot}
          pose="cheer"
          className="h-[196px]"
        />
        <span className="absolute -start-5 bottom-0 block size-[76px]">
          <EndArt art={MVP_MEDAL_ART} />
        </span>
      </span>
      <strong
        dir="ltr"
        className="mt-1 text-[78px] font-normal leading-[84px] [font-family:var(--look-title-font)]"
      >
        MVP
      </strong>
      <TeamNamePill
        name={holder.name}
        slot={slot}
        className="mt-1 max-w-full px-5 text-[25px] leading-[44px]"
      />
      <span className="mt-1.5 text-[19px] font-medium leading-[28px]">
        <BidiText>{statAr}</BidiText>
      </span>
    </section>
  );
}
