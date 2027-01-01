"use client";

import { useContext, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { getMediaUrl } from "@/lib/api/media-url";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { useLiveSession } from "../hooks/live-session-context";
import { authoredText } from "../authored-text";
import { worldRayColor } from "../match/lobby-world-rays";
import {
  ChallengeAbortSlotContext,
  ChallengeRayColorContext,
  useStageGlow,
  useStageRayColor,
} from "../match/components/stage/stage-context";
import { KeyWordTitle } from "../match/components/key-word-title";
import { ChallengeTvCount } from "../match/components/stage/challenge-count-screens";
import {
  DrawnPhone,
  OPTION_LETTERS,
} from "../match/components/stage/drawn-phone";
import { RingTimer } from "../match/components/stage/ring-timer";
import {
  TeamsStage,
  type StageTeam,
} from "../match/components/stage/teams-stage";
import styles from "../match/components/stage/stage.module.css";
import { RYO_STATUS } from "./ryo-round-copy";
import type { RyoItem } from "./ryo-view-model";

// Shared with every challenge on the phone stage; re-exported for the callers
// that already import them from here.
export { ChallengeAbortSlotContext, ChallengeRayColorContext };

/** One of the two teams, as the shared screen draws it. */
export interface RyoTvTeam {
  id: string;
  name: string;
  slot: TeamSlot;
  /** This team's job in the current question. */
  role: "answering" | "opposing";
  /** Whether this team has sent its answer or read (never what it was). */
  locked: boolean;
  /** Who plays this side of the question; the room watches a person. */
  player?: string;
}

export function useRyoRayColor(): string {
  return useStageRayColor();
}

/**
 * The World of the challenge being played, read from the board, and its rays.
 * Host surfaces only: a phone draws no rays.
 */
export function useCurrentChallengeRayColor(enabled: boolean): string {
  const { snapshot } = useLiveSession();
  const worlds = usePlayableWorlds(enabled);
  const match = snapshot?.match;
  const current = match?.currentChallenge;
  const worldId = current
    ? match?.unified.board.positions.find(
        (position) =>
          position.occurrenceIndex === current.occurrenceIndex &&
          position.slotKey === current.slotKey,
      )?.worldId
    : undefined;
  const world = worlds.data?.find((entry) => entry.id === worldId);
  return worldRayColor(world?.slug);
}

/**
 * Hands the current challenge's rays to the screens below. Rendered only
 * where rays are drawn, so a phone never asks for the World catalogue.
 */
export function CurrentChallengeRayColor({
  children,
}: {
  children: React.ReactNode;
}) {
  const color = useCurrentChallengeRayColor(true);
  return (
    <ChallengeRayColorContext.Provider value={color}>
      {children}
    </ChallengeRayColorContext.Provider>
  );
}

/** The row above every RYO screen: the Scope, the challenge, and how far in. */
export function RyoTopRow({
  scope,
  itemNumber,
}: {
  scope?: string;
  itemNumber: number;
}) {
  const abort = useContext(ChallengeAbortSlotContext);
  return (
    <div className="mx-auto box-border flex w-full max-w-[1312px] items-center justify-between gap-4 px-8 pt-4">
      <div className="flex min-w-0 items-center gap-3.5">
        {scope && (
          <span
            data-testid="ryo-scope"
            className="max-w-[420px] truncate rounded-full bg-[color-mix(in_srgb,var(--look-page)_72%,transparent)] px-5 font-play text-[19px] font-bold leading-10 text-white"
          >
            <BidiText>{scope}</BidiText>
          </span>
        )}
        <span className="whitespace-nowrap font-play text-[19px] font-medium text-[color:var(--look-on-soft)]">
          اقرأ خصمك
        </span>
      </div>
      <div className="flex flex-none items-center gap-3">
        <span
          role="img"
          aria-label={`السؤال ${itemNumber} من 3`}
          data-testid="ryo-progress"
          className="flex gap-2"
        >
          {[1, 2, 3].map((index) => (
            <i
              key={index}
              className={cn(
                "h-[9px] w-11 rounded-[9px]",
                index <= itemNumber
                  ? "bg-[var(--look-gold)]"
                  : "bg-[var(--look-track)]",
              )}
            />
          ))}
        </span>
        {abort}
      </div>
    </div>
  );
}

/** count-tv: «3، 2، 1، يلا!» once, before the first question. */
export function RyoTvCount({
  teams,
  startAt,
  rayColor,
  onStep,
}: {
  teams: readonly [RyoTvTeam, RyoTvTeam];
  startAt: number;
  rayColor: string;
  onStep?: (step: 0 | 1 | 2 | 3) => void;
}) {
  return (
    <ChallengeTvCount
      title="اقرأ خصمك"
      testId="ryo-tv-count"
      teams={teams}
      startAt={startAt}
      rayColor={rayColor}
      {...(onStep ? { onStep } : {})}
    />
  );
}

/** question-tv / question-image-tv: the question above, the two teams below. */
export function RyoTvQuestion({
  item,
  itemIndex,
  scope,
  teams,
  seconds,
  fraction,
  rayColor,
  audio,
  clip,
}: {
  item: RyoItem;
  itemIndex: number;
  scope?: string;
  teams: readonly [RyoTvTeam, RyoTvTeam];
  seconds: number | undefined;
  fraction: number;
  rayColor: string;
  /** The audio question's player and replay, exactly as before. */
  audio?: ReactNode;
  /** The video question's player and replay, after its first run. */
  clip?: ReactNode;
}) {
  const glow = useStageGlow(rayColor);
  const prompt = authoredText(item.prompt);
  const options = item.options ?? [];
  const image =
    item.media?.type === "image" && item.media.url ? item.media : undefined;
  const side = Boolean(image || audio || clip);
  const letters = options.length
    ? OPTION_LETTERS.slice(0, Math.min(4, options.length))
    : OPTION_LETTERS.slice(0, 4);
  const longPrompt = prompt.length > 90;

  const stageTeams = teams.map((team, index) => ({
    id: team.id,
    name: team.player ?? team.name,
    slot: team.slot,
    status:
      team.role === "answering"
        ? team.locked
          ? RYO_STATUS.answered
          : RYO_STATUS.answering
        : team.locked
          ? RYO_STATUS.read
          : RYO_STATUS.reading,
    phone: (
      <div
        key={`${item.id}:${team.id}`}
        className={styles.phoneRise}
        style={{ animationDelay: `${120 + index * 110}ms` }}
      >
        <DrawnPhone
          slot={team.slot}
          tilt={index === 0 ? 4 : -4}
          state={
            team.locked ? "locked" : team.role === "answering" ? "answering" : "reading"
          }
          letters={letters}
          style={{ marginTop: team.locked ? 46 : 0 }}
        />
      </div>
    ),
  })) as unknown as readonly [StageTeam, StageTeam];

  return (
    <LookStage
      glow={glow}
      data-testid="ryo-tv-question"
      data-layout={side ? "media" : "text"}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px]"
    >
      <RyoTopRow {...(scope ? { scope } : {})} itemNumber={Math.min(3, itemIndex + 1)} />
      {side ? (
        <div
          key={item.id}
          className={cn(
            "mx-auto box-border grid w-full max-w-[1240px] flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-9 px-8 pb-[22px] pt-3",
            styles.fadeUp,
          )}
        >
          <div className="flex flex-col gap-[18px]">
            <div data-testid="ryo-tv-prompt">
              <KeyWordTitle
                text={prompt}
                className={
                  longPrompt
                    ? "text-[34px] leading-[48px]"
                    : "text-[46px] leading-[64px]"
                }
              />
            </div>
            {options.length > 0 && (
              <OptionsList options={options} columns={2} size="md" />
            )}
          </div>
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getMediaUrl(image.url)}
              alt={authoredText(image.altText, "صورة السؤال")}
              data-testid="ryo-tv-image"
              className="box-border block h-[236px] w-auto max-w-[520px] rounded-[22px] bg-[var(--look-cream)] object-contain p-1.5"
            />
          ) : clip ? (
            clip
          ) : (
            <div
              data-testid="ryo-tv-audio"
              className={cn(
                look.light,
                "box-border flex w-[440px] max-w-[520px] flex-col items-stretch gap-3 rounded-[22px] bg-[var(--look-cream)] p-4 text-[color:var(--look-ink)]",
              )}
            >
              {audio}
            </div>
          )}
        </div>
      ) : (
        <>
          <div
            key={item.id}
            className={cn(
              "mx-auto box-border flex w-full max-w-[1180px] flex-1 items-center justify-center px-8 pb-3.5 pt-2",
              styles.fadeUp,
            )}
          >
            <div data-testid="ryo-tv-prompt" className="text-center">
              <KeyWordTitle
                text={prompt}
                className={
                  longPrompt
                    ? "text-[40px] leading-[56px]"
                    : prompt.length > 45
                      ? "text-[50px] leading-[68px]"
                      : "text-[58px] leading-[78px]"
                }
              />
            </div>
          </div>
          {options.length > 0 && (
            <div className="mx-auto mb-6 box-border w-full max-w-[1240px] px-8">
              <OptionsList
                options={options}
                columns={Math.min(4, options.length)}
                size="lg"
              />
            </div>
          )}
        </>
      )}
      <TeamsStage
        teams={stageTeams}
        rayColor={rayColor}
        center={
          seconds !== undefined ? (
            <RingTimer
              key={item.id}
              size="tv"
              seconds={seconds}
              fraction={fraction}
              entering
              className="-mt-2.5"
            />
          ) : (
            <span className="block w-[148px]" />
          )
        }
      />
    </LookStage>
  );
}

function OptionsList({
  options,
  columns,
  size,
}: {
  options: NonNullable<RyoItem["options"]>;
  columns: number;
  size: "md" | "lg";
}) {
  return (
    <ol
      aria-label="الاختيارات"
      data-testid="ryo-tv-options"
      className="m-0 grid list-none gap-4 p-0"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {options.map((option, index) => {
        // A long option («فأس ليفياثان (Leviathan Axe)») wraps onto a second
        // line at a smaller size; it is never cut short.
        const long = authoredText(option.label).length > (columns > 2 ? 16 : 24);
        return (
        <li
          key={option.id}
          className={cn(
            look.light,
            "box-border flex min-w-0 items-center rounded-[20px] bg-[var(--look-cream)] py-1.5 font-question font-bold text-[color:var(--look-ink)]",
            size === "lg"
              ? "min-h-[68px] gap-4 pe-3 ps-5"
              : "min-h-[62px] gap-3.5 pe-3 ps-[18px]",
            long
              ? "text-[20px] leading-[26px]"
              : size === "lg"
                ? "text-[27px] leading-[34px]"
                : "text-[25px] leading-[32px]",
          )}
        >
          <span
            className={cn(
              "flex-none rounded-[11px] bg-[var(--look-glow)] text-center text-white",
              size === "lg"
                ? "size-[42px] text-[24px] leading-10"
                : "size-10 text-[23px] leading-[38px]",
            )}
          >
            {OPTION_LETTERS[index] ?? index + 1}
          </span>
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <BidiText>{authoredText(option.label)}</BidiText>
          </span>
        </li>
        );
      })}
    </ol>
  );
}

/** The two drawn phones' teams in stage order, from the round's two ids. */
export function ryoTvTeams(
  teams: ReadonlyArray<{ id: string; name: string }>,
  roles: { answeringTeamId: string; opposingTeamId: string },
  locks: { answer: boolean; decision: boolean },
  players: { answerer?: string; reader?: string } = {},
): readonly [RyoTvTeam, RyoTvTeam] {
  const pair = [0, 1].map((index) => {
    const team = teams[index];
    const id = team?.id ?? (index === 0 ? roles.answeringTeamId : roles.opposingTeamId);
    const answering = id === roles.answeringTeamId;
    const player = answering ? players.answerer : players.reader;
    return {
      id,
      name: team?.name ?? "الفريق",
      slot: (index === 0 ? "1" : "2") as TeamSlot,
      role: answering ? ("answering" as const) : ("opposing" as const),
      locked: answering ? locks.answer : locks.decision,
      ...(player ? { player } : {}),
    };
  });
  return [pair[0]!, pair[1]!];
}
