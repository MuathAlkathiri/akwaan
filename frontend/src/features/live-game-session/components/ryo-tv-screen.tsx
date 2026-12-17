"use client";

import { createContext, useContext, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { getMediaUrl } from "@/lib/api/media-url";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { useLiveSession } from "../hooks/live-session-context";
import { authoredText } from "../authored-text";
import { worldRayColor } from "../match/lobby-world-rays";
import { CountdownSoundToggle } from "../match/components/challenge-countdown";
import { ChallengeCount } from "../match/components/stage/challenge-count";
import {
  DrawnPhone,
  NextArrow,
  OPTION_LETTERS,
  PhoneGlyph,
  type DrawnPhoneResult,
} from "../match/components/stage/drawn-phone";
import { RingTimer } from "../match/components/stage/ring-timer";
import {
  PointChip,
  TeamsStage,
  type StageTeam,
} from "../match/components/stage/teams-stage";
import { WorldRays } from "@/components/akwaan/world-rays";
import styles from "../match/components/stage/stage.module.css";
import type { RyoItem, RyoPoints } from "./ryo-view-model";

/**
 * The shared screen's way back to the board, lent to the challenge so it sits
 * in the challenge's own top row instead of under its stage.
 */
export const ChallengeAbortSlotContext = createContext<ReactNode>(null);

/** One of the two teams, as the shared screen draws it. */
export interface RyoTvTeam {
  id: string;
  name: string;
  slot: TeamSlot;
  /** This team's job in the current question. */
  role: "answering" | "opposing";
  /** Whether this team has sent its answer or read (never what it was). */
  locked: boolean;
}

/**
 * The World's ray colour for the challenge on screen, lent by the stage that
 * knows the World (`UnifiedChallengeStage`). Anywhere else — the explainer, a
 * test — the default lavender.
 */
export const ChallengeRayColorContext = createContext<string | undefined>(
  undefined,
);

export function useRyoRayColor(): string {
  return useContext(ChallengeRayColorContext) ?? worldRayColor(undefined);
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
function RyoTopRow({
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
            className="max-w-[420px] truncate rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-lobby-card-1 px-5 font-play text-[19px] font-bold leading-10 text-white shadow-[4px_5px_0_hsl(var(--brand-navy))]"
          >
            <BidiText>{scope}</BidiText>
          </span>
        )}
        <span className="whitespace-nowrap font-play text-[19px] font-medium text-brand-slate">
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
                "h-[9px] w-11 rounded-[9px] border-2 border-[hsl(var(--brand-navy))]",
                index <= itemNumber ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
              )}
            />
          ))}
        </span>
        <CountdownSoundToggle />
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
  const abort = useContext(ChallengeAbortSlotContext);
  return (
    <div
      data-testid="ryo-tv-count"
      className="relative isolate flex min-h-[635px] flex-1 flex-col items-center overflow-hidden rounded-[28px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white"
    >
      <WorldRays color={rayColor} centerY="44%" className="-z-10" />
      <div className="absolute end-4 top-4 flex items-center gap-3">
        <CountdownSoundToggle />
        {abort}
      </div>
      <h1 className="mt-[26px] font-play text-[34px] font-bold leading-[46px] text-[hsl(var(--brand-navy))]">
        اقرأ خصمك
      </h1>
      <div className="absolute left-1/2 top-[116px] -translate-x-1/2">
        <ChallengeCount startAt={startAt} size="tv" {...(onStep ? { onStep } : {})} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex h-[300px] max-w-[1060px] justify-between">
        {teams.map((team, index) => (
          <div
            key={team.id}
            className={cn("-mb-[110px] self-end", styles.countRise)}
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <DrawnPhone slot={team.slot} state="waiting" tilt={index === 0 ? 6 : -6} />
          </div>
        ))}
      </div>
    </div>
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
}) {
  const prompt = authoredText(item.prompt);
  const options = item.answerMode === "multiple_choice" ? (item.options ?? []) : [];
  const image =
    item.media?.type === "image" && item.media.url ? item.media : undefined;
  const side = Boolean(image || audio);
  const letters = options.length
    ? OPTION_LETTERS.slice(0, Math.min(4, options.length))
    : OPTION_LETTERS.slice(0, 4);
  const longPrompt = prompt.length > 90;

  const stageTeams = teams.map((team, index) => ({
    id: team.id,
    name: team.name,
    slot: team.slot,
    status: team.locked
      ? "اختاروا"
      : team.role === "answering"
        ? "يختارون..."
        : "يقرونهم...",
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
    <div
      data-testid="ryo-tv-question"
      data-layout={side ? "media" : "text"}
      className="flex min-h-[635px] flex-1 flex-col"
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
            <h1
              data-testid="ryo-tv-prompt"
              className={cn(
                "m-0 font-play font-bold text-[hsl(var(--brand-navy))] [text-wrap:balance]",
                longPrompt ? "text-[32px] leading-[46px]" : "text-[38px] leading-[56px]",
              )}
            >
              <BidiText>{prompt}</BidiText>
            </h1>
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
              className="box-border block h-[236px] w-auto max-w-[520px] rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-white object-contain shadow-[5px_6px_0_hsl(var(--brand-navy))]"
            />
          ) : (
            <div
              data-testid="ryo-tv-audio"
              className="flex w-[440px] max-w-[520px] flex-col items-stretch gap-3"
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
            <h1
              data-testid="ryo-tv-prompt"
              className={cn(
                "m-0 text-center font-play font-bold text-[hsl(var(--brand-navy))] [text-wrap:balance]",
                longPrompt ? "text-[36px] leading-[50px]" : "text-[44px] leading-[60px]",
              )}
            >
              <BidiText>{prompt}</BidiText>
            </h1>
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
    </div>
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
            "box-border flex min-w-0 items-center rounded-2xl border-[2.5px] border-lobby-line bg-brand-lavender py-1.5 font-play font-bold text-[hsl(var(--brand-navy))]",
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
              "flex-none rounded-[11px] bg-lobby-card-2 text-center text-white",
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

/** One team's side of after-tv. */
export interface RyoTvAfterTeam extends RyoTvTeam {
  delta: number;
  result: DrawnPhoneResult;
}

/** after-tv: the answer, each team's choice and point, and the way on. */
export function RyoTvAfter({
  item,
  itemIndex,
  scope,
  correctAnswer,
  teams,
  rayColor,
  lastItem,
  navigatorLine,
  navigatorSlot,
  onAdvance,
  advancing,
}: {
  item?: RyoItem;
  itemIndex: number;
  scope?: string;
  correctAnswer: string;
  teams: readonly [RyoTvAfterTeam, RyoTvAfterTeam];
  rayColor: string;
  lastItem: boolean;
  /** «كابتن … ينقلنا», from the server's navigator; absent when nobody is. */
  navigatorLine?: string;
  navigatorSlot?: TeamSlot;
  /** Present only where the server lets this screen move the room on. */
  onAdvance?: () => void;
  advancing?: boolean;
}) {
  const label = lastItem ? "شوفوا النتيجة" : `السؤال ${itemIndex + 2}`;
  const stageTeams = teams.map((team, index) => ({
    id: team.id,
    name: team.name,
    slot: team.slot,
    status: <PointChip delta={team.delta} size="lg" />,
    phone: (
      <div
        key={team.id}
        className={cn(styles.resultRise, team.delta < 0 && styles.shake)}
        style={{ animationDelay: `${index * 110}ms` }}
      >
        <DrawnPhone
          slot={team.slot}
          tilt={index === 0 ? 4 : -4}
          state="result"
          result={team.result}
          style={{ marginTop: 20 }}
        />
      </div>
    ),
  })) as unknown as readonly [StageTeam, StageTeam];

  const buttonClass =
    "box-border flex h-[76px] items-center gap-3.5 whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-[26px] font-play text-[31px] font-bold text-[hsl(var(--brand-navy))]";

  return (
    <div data-testid="ryo-tv-after" className="flex min-h-[635px] flex-1 flex-col">
      <RyoTopRow {...(scope ? { scope } : {})} itemNumber={Math.min(3, itemIndex + 1)} />
      <div className="mx-auto box-border flex w-full max-w-[1180px] flex-1 flex-col items-center justify-center gap-3.5 px-8 pb-[18px] pt-1.5">
        {item && (
          <p className="m-0 line-clamp-2 text-center font-play text-[22px] font-medium leading-[34px] text-brand-slate">
            <BidiText>{authoredText(item.prompt)}</BidiText>
          </p>
        )}
        <h1
          data-testid="ryo-tv-answer"
          className={cn(
            "m-0 max-w-full break-words rounded-[22px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-14 pb-5 pt-0.5 text-center font-play font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-purple)),10px_12px_0_hsl(var(--lobby-shadow-2))] [overflow-wrap:anywhere]",
            correctAnswer.length > 28
              ? "text-[44px] leading-[62px]"
              : "text-[64px] leading-[84px]",
            styles.answerIn,
          )}
        >
          <BidiText>{correctAnswer}</BidiText>
        </h1>
      </div>
      <TeamsStage
        teams={stageTeams}
        rayColor={rayColor}
        center={
          <div className="-mt-3.5 flex w-[226px] flex-none flex-col items-center gap-3 text-center">
            <span className="font-play text-[20px] font-medium leading-[26px] text-brand-slate">
              اللي بعده
            </span>
            {onAdvance ? (
              <button
                type="button"
                data-testid="ryo-tv-next"
                disabled={advancing}
                onClick={onAdvance}
                className={cn(
                  buttonClass,
                  "-mt-1.5 transition-transform hover:-translate-y-0.5 disabled:opacity-60",
                  styles.lit,
                )}
                style={{ "--lit-ring": "hsl(var(--brand-gold) / 0.45)" } as React.CSSProperties}
              >
                {label}
                <NextArrow size={32} />
              </button>
            ) : (
              <strong
                data-testid="ryo-tv-next"
                className={cn(buttonClass, "-mt-1.5", styles.lit)}
                style={{ "--lit-ring": "hsl(var(--brand-gold) / 0.45)" } as React.CSSProperties}
              >
                {label}
                <NextArrow size={32} />
              </strong>
            )}
            {navigatorLine && (
              <span
                data-testid="ryo-tv-navigator"
                className="flex max-w-[300px] items-center gap-[9px] font-play text-[20px] font-bold leading-[30px] text-[hsl(var(--brand-navy))]"
              >
                {navigatorSlot && <PhoneGlyph slot={navigatorSlot} />}
                <bdi className="line-clamp-2">{navigatorLine}</bdi>
              </span>
            )}
          </div>
        }
      />
    </div>
  );
}

/** The two drawn phones' teams in stage order, from the round's two ids. */
export function ryoTvTeams(
  teams: ReadonlyArray<{ id: string; name: string }>,
  roles: { answeringTeamId: string; opposingTeamId: string },
  locks: { answer: boolean; decision: boolean },
): readonly [RyoTvTeam, RyoTvTeam] {
  const pair = [0, 1].map((index) => {
    const team = teams[index];
    const id = team?.id ?? (index === 0 ? roles.answeringTeamId : roles.opposingTeamId);
    const answering = id === roles.answeringTeamId;
    return {
      id,
      name: team?.name ?? "الفريق",
      slot: (index === 0 ? "1" : "2") as TeamSlot,
      role: answering ? ("answering" as const) : ("opposing" as const),
      locked: answering ? locks.answer : locks.decision,
    };
  });
  return [pair[0]!, pair[1]!];
}

/** The point chips' source: a team's delta, 0 when the record has none. */
export function pointsFor(points: RyoPoints, teamId: string): number {
  return points[teamId] ?? 0;
}
