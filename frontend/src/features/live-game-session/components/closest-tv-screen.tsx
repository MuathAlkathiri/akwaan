"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { hueColour, HUE_TRACK } from "../closest-colour";
import { UnderlinedWord } from "../match/components/key-word-title";
import { UnderlinedTitle } from "../match/components/underlined-title";
import { AnswerChip } from "../match/components/stage/bomb-dial";
import type { Decider } from "../match/components/stage/decider-highlight";
import { DrawnPhone, SoundBars } from "../match/components/stage/drawn-phone";
import {
  NavigatorCta,
  PlayField,
  PlayTopRow,
  TeamDot,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { useStageGlow } from "../match/components/stage/stage-context";
import { TeamMascot } from "../match/components/stage/team-mascot";
import styles from "../match/components/stage/stage.module.css";
import {
  CLOSEST_COPY,
  closestGapLine,
  closestNearerTitle,
  closestVoiceNextChip,
  closestVoiceNowChip,
  closestVoiceStartsLine,
  type ClosestForm,
  type ClosestMarker,
} from "./closest-view-model";

const STAGE =
  "relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play";

/** «معذه أقرب!», called out, with the line under the closer team's name. */
function WinnerCall({ text, name }: { text: string; name: string }) {
  const at = text.indexOf(name);
  return (
    <span
      data-testid="closest-winner-call"
      className={cn(
        look.call,
        "block",
        text.length > 24
          ? "text-[42px] leading-[60px]"
          : "text-[56px] leading-[72px]",
      )}
    >
      {text.slice(0, at)}
      <UnderlinedWord>
        <bdi>{name}</bdi>
      </UnderlinedWord>
      {text.slice(at + name.length)}
    </span>
  );
}

/** A team's name on a plate of its own colour. */
function TeamPlate({ team }: { team: ClosestTvTeam }) {
  return (
    <span
      className={cn(
        "block max-w-[240px] truncate rounded-full px-5 pb-0.5 text-[22px] font-normal leading-[36px] [font-family:var(--look-title-font)]",
        team.slot === "1"
          ? "bg-team-1-fill text-team-1-fill-foreground"
          : "bg-team-2-fill text-team-2-fill-foreground",
      )}
    >
      <bdi>{team.name}</bdi>
    </span>
  );
}

/** «+1»: the closer team's point, in the colour of a right answer. */
function PointChip() {
  return (
    <strong className="flex-none rounded-full bg-[var(--look-right)] px-3.5 text-[22px] font-extrabold leading-[36px] text-white [font-family:var(--look-number-font)]">
      <bdi dir="ltr">+1</bdi>
    </strong>
  );
}

/** One team on the question's field. */
export interface ClosestTvTeam {
  id: string;
  name: string;
  slot: TeamSlot;
}

export interface ClosestTimer {
  seconds: number;
  fraction: number;
}

/** Whose take a voice turn is: the player, when this screen knows them. */
export interface ClosestVoiceTurnTeam extends ClosestTvTeam {
  person?: { name: string; avatarKey: string | undefined };
}

/** What each team is doing while the question is open. */
export type ClosestTeamDoing =
  | "moving"
  | "locked"
  | "watching"
  | "first"
  | "after"
  | "recording"
  | "listening";

const STATUS: Record<ClosestTeamDoing, (form: ClosestForm) => string> = {
  moving: (form) =>
    form === "hue" ? CLOSEST_COPY.choosingColour : CLOSEST_COPY.moving,
  locked: (form) =>
    form === "hue"
      ? CLOSEST_COPY.lockedColour
      : form === "line"
        ? CLOSEST_COPY.lockedPlace
        : form === "voice"
          ? CLOSEST_COPY.voiceDone
          : CLOSEST_COPY.lockedNumber,
  watching: () => CLOSEST_COPY.watching,
  first: () => CLOSEST_COPY.firstToMimic,
  after: () => CLOSEST_COPY.after,
  recording: () => CLOSEST_COPY.recording,
  listening: () => CLOSEST_COPY.laughing,
};

function phoneOf(
  team: ClosestTvTeam,
  doing: ClosestTeamDoing,
  form: ClosestForm,
  index: number,
) {
  const tilt = index === 0 ? 4 : -4;
  if (doing === "locked")
    return <DrawnPhone slot={team.slot} state="locked" tilt={tilt} />;
  if (doing === "watching")
    return <DrawnPhone slot={team.slot} state="watching" tilt={tilt} />;
  if (doing === "recording")
    return <DrawnPhone slot={team.slot} state="recording" tilt={tilt} />;
  if (doing === "first" || doing === "after" || doing === "listening") {
    return <DrawnPhone slot={team.slot} state="listening" tilt={tilt} />;
  }
  return (
    <DrawnPhone
      slot={team.slot}
      state="pointer"
      tilt={tilt}
      track={form === "hue" ? "hue" : "plain"}
      mark={form === "hue" ? "swatch" : "plain"}
    />
  );
}

/**
 * «مين أقرب» while the question is open, on the room's screen: the question
 * in the top row, the teams at the edges with their phones, and in the middle
 * the timer (a number), the picture (a colour, grey once it has been seen),
 * the timer over the track with its two ends (a place), or the clip with its
 * words (a voice). Nothing on it says where any team has put its pointer.
 */
export function ClosestTvQuestion({
  scope,
  progress,
  form,
  title,
  question = false,
  teams,
  doing,
  timer,
  picture,
  looking = false,
  anchors,
  transcript,
  voiceTurn,
  rayColor,
}: {
  scope?: string;
  progress: { current: number; total: number };
  form: ClosestForm;
  title: string;
  /** The title is the question itself, not a line about the moment. */
  question?: boolean;
  teams: readonly [ClosestTvTeam, ClosestTvTeam];
  doing: readonly [ClosestTeamDoing, ClosestTeamDoing];
  timer?: ClosestTimer;
  /** The question's picture: the colour question's (already grey or in
   * colour), or a number question's own picture. */
  picture?: ReactNode;
  /** The picture is about to be taken away: it has the middle to itself. */
  looking?: boolean;
  anchors?: { left: string; right: string };
  transcript?: string;
  /** Voice: who records now, and who after. Absent while both are judged. */
  voiceTurn?: {
    now: ClosestVoiceTurnTeam;
    next?: ClosestVoiceTurnTeam;
    hearing: boolean;
  };
  rayColor: string;
}) {
  const glow = useStageGlow(rayColor);
  const fieldTeams = teams.map((team, index) => {
    const what = doing[index]!;
    return {
      id: team.id,
      name: team.name,
      slot: team.slot,
      status: STATUS[what](form),
      phone: phoneOf(team, what, form, index),
      raised: what === "moving" || what === "recording" || what === "first",
    } satisfies FieldTeam;
  }) as [FieldTeam, FieldTeam];

  const timerInCentre = !looking && (form === "number" || form === "line");
  let center: ReactNode = null;
  if (looking && picture) {
    center = (
      <div className="flex w-full max-w-[640px] items-center justify-center">
        {picture}
      </div>
    );
  } else if (form === "number" && picture) {
    // A number question that comes with a picture: the picture is part of
    // the question, so it sits in the centre with the clock beside it.
    center = (
      <div className="flex w-full max-w-[640px] items-center justify-center gap-[26px]">
        {timer && (
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="tv-md"
          />
        )}
        <div className="flex min-w-0 flex-1 items-center justify-center">
          {picture}
        </div>
      </div>
    );
  } else if (form === "number" && anchors) {
    // A number between two named references: both are part of the question.
    center = (
      <div className="flex w-full max-w-[640px] flex-col items-center gap-[26px]">
        {timer && (
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="tv-md"
          />
        )}
        <div className="flex w-full justify-between gap-4">
          {[anchors.right, anchors.left].map((label) => (
            <span
              key={label}
              className="rounded-[18px] bg-[var(--look-cream)] px-5 font-question text-[24px] font-bold leading-[52px] text-[color:var(--look-ink)]"
            >
              <bdi>{label}</bdi>
            </span>
          ))}
        </div>
      </div>
    );
  } else if (form === "number" && timer) {
    center = (
      <RingTimer
        seconds={timer.seconds}
        fraction={timer.fraction}
        size="tv-lg"
      />
    );
  } else if (form === "line") {
    center = (
      <div className="flex w-full max-w-[540px] flex-col items-center gap-[26px]">
        {timer && (
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="tv-md"
          />
        )}
        <div className="w-full">
          <span className="block h-[28px] w-full rounded-full bg-[var(--look-cream)]" />
          {anchors && (
            <span
              dir="ltr"
              className="mt-2.5 flex justify-between gap-4 font-play text-[25px] font-bold text-[color:var(--look-on-soft)]"
            >
              <bdi>{anchors.left}</bdi>
              <bdi>{anchors.right}</bdi>
            </span>
          )}
        </div>
      </div>
    );
  } else if (form === "hue") {
    center = picture ? (
      <div className="flex w-full max-w-[540px] items-center justify-center">
        {picture}
      </div>
    ) : null;
  } else if (form === "voice") {
    center = (
      <div className="flex w-full max-w-[556px] flex-col items-center gap-4">
        <div
          className={cn(
            look.light,
            "box-border flex w-full flex-col items-center gap-4 rounded-[26px] bg-[var(--look-cream)] px-7 py-6 text-[color:var(--look-ink)]",
          )}
        >
          <SoundBars
            heights={[22, 38, 56, 30, 64, 44, 26, 52, 34, 60, 28, 46, 20]}
            tone={voiceTurn?.hearing ? "purple" : "dim"}
            height={70}
          />
          {transcript && (
            <p className="m-0 text-center font-question text-[30px] font-bold leading-[44px] [text-wrap:balance]">
              «<bdi>{transcript}</bdi>»
            </p>
          )}
        </div>
        {voiceTurn &&
          (voiceTurn.hearing && !voiceTurn.now.person ? (
            <span className="font-play text-[20px] font-medium text-[color:var(--look-on-soft)]">
              {closestVoiceStartsLine(voiceTurn.now.name)}
            </span>
          ) : (
            <div className="flex max-w-full flex-col items-center gap-3">
              <div className="flex max-w-full flex-wrap items-center justify-center gap-3">
                <VoiceTurnChip team={voiceTurn.now} now />
                {voiceTurn.next && <VoiceTurnChip team={voiceTurn.next} />}
              </div>
              {!voiceTurn.hearing && (
                <span className="font-play text-[18px] font-medium text-[color:var(--look-on-soft)]">
                  {CLOSEST_COPY.bothCount}
                </span>
              )}
            </div>
          ))}
      </div>
    );
  }

  return (
    <LookStage
      glow={glow}
      data-testid="closest-tv-question"
      data-form={form}
      className={STAGE}
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={CLOSEST_COPY.challenge}
        progress={progress}
        title={<UnderlinedTitle text={title} />}
        question={question}
        titleSize={title.length > 48 ? "sm" : "lg"}
        {...(!timerInCentre && timer
          ? {
              end: (
                <RingTimer
                  seconds={timer.seconds}
                  fraction={timer.fraction}
                  size="tv-sm"
                />
              ),
            }
          : {})}
      />
      <PlayField teams={fieldTeams} rayColor={rayColor} center={center} />
    </LookStage>
  );
}

/** «الحين سارة», large and gold with her character; «بعدهم معاذ» beside it. */
function VoiceTurnChip({
  team,
  now = false,
}: {
  team: ClosestVoiceTurnTeam;
  now?: boolean;
}) {
  const name = team.person?.name ?? team.name;
  return (
    <span
      data-testid={now ? "closest-voice-now" : "closest-voice-next"}
      className={cn(
        "box-border flex min-w-0 max-w-full items-center gap-3 rounded-full font-play",
        now
          ? "bg-[var(--look-gold)] text-[32px] font-bold leading-[72px] text-[color:var(--look-ink)]"
          : "bg-[var(--look-surface-3)] text-[22px] font-medium leading-[52px] text-white",
        team.person ? "pe-7 ps-1.5" : "px-5",
      )}
    >
      {team.person ? (
        <PlayerAvatar
          avatarKey={team.person.avatarKey}
          slot={team.slot}
          size={now ? 62 : 42}
          ring={now ? 5 : 3}
        />
      ) : (
        <TeamDot slot={team.slot} size={now ? 20 : 14} />
      )}
      <bdi className="min-w-0 truncate">
        {now ? closestVoiceNowChip(name) : closestVoiceNextChip(name)}
      </bdi>
    </span>
  );
}

/** Where the way on stands after a reveal. */
export interface ClosestNav {
  label: string;
  /** Whose phone moves the room on. */
  person?: Decider;
  onAdvance?: () => void;
  advancing?: boolean;
}

/**
 * The reveal of a number, a colour or a place: one wide track with the
 * range's ends, each team's pointer on it under its name and value (gold for
 * the closer, with «+1»), its character hopping if it won, and the answer
 * under the track. A tie decided by speed says so at the top.
 */
export function ClosestTvReveal({
  scope,
  progress,
  form,
  title,
  question = false,
  teams,
  markers,
  ends,
  answer,
  answerAt,
  formatValue,
  tieLine,
  picture,
  nav,
  rayColor,
}: {
  scope?: string;
  progress: { current: number; total: number };
  form: Exclude<ClosestForm, "voice">;
  title: string;
  /** The title is the question itself, not a line about the moment. */
  question?: boolean;
  teams: readonly ClosestTvTeam[];
  markers: readonly ClosestMarker[];
  ends?: { left: string; right: string };
  /** The answer's chip: a value, a colour swatch, or a place's name. */
  answer?: ReactNode;
  /** 0..1: where the answer is on the track. */
  answerAt: number;
  formatValue: (value: number) => string;
  tieLine?: string;
  /** The picture the question took away, beside the track to be counted. */
  picture?: ReactNode;
  nav?: ClosestNav;
  rayColor: string;
}) {
  const glow = useStageGlow(rayColor);
  const WIDTH = picture ? 520 : 1120;
  const winnerId = markers.find((marker) => marker.winner)?.teamId;
  const winner = teams.find((team) => team.id === winnerId);
  // Two labels that would sit on top of each other are pushed apart; their
  // dots stay where the teams put them.
  const xs = markers.map((marker) => marker.at * WIDTH);
  const apart = teams.some((team) => team.name.length > 14) ? 290 : 250;
  if (xs.length === 2 && Math.abs(xs[0]! - xs[1]!) < apart) {
    const mid = (xs[0]! + xs[1]!) / 2;
    const leftFirst = xs[0]! <= xs[1]!;
    xs[0] = mid + ((leftFirst ? -1 : 1) * apart) / 2;
    xs[1] = mid + ((leftFirst ? 1 : -1) * apart) / 2;
  }
  return (
    <LookStage
      glow={glow}
      data-testid="closest-tv-reveal"
      data-form={form}
      className={STAGE}
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={CLOSEST_COPY.challenge}
        progress={progress}
        title={
          winner ? (
            <WinnerCall
              text={closestNearerTitle(winner.name)}
              name={winner.name}
            />
          ) : (
            <UnderlinedTitle text={title} />
          )
        }
        // The question stays under the call: the answer below needs it.
        {...(winner ? { subtitle: <BidiText>{title}</BidiText> } : {})}
        question={question && !winner}
        titleSize={title.length > 48 ? "sm" : "md"}
        {...(nav ? { end: <NavigatorCta {...nav} /> } : {})}
      />
      <section
        aria-label="الكشف"
        className={cn(
          "relative isolate min-h-[486px] flex-1 overflow-hidden",
          picture && "mx-auto w-full max-w-[1360px]",
        )}
      >
        {picture && (
          <div className="absolute start-0 top-0 flex h-[470px] w-[calc(100%-760px)] items-center justify-center">
            {picture}
          </div>
        )}
        {tieLine && (
          <p
            data-testid="closest-tie"
            className="absolute left-1/2 top-2 z-[5] m-0 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--look-cream)] px-6 font-play text-[22px] font-bold leading-[42px] text-[color:var(--look-ink)]"
          >
            <bdi>{tieLine}</bdi>
          </p>
        )}
        <div
          dir="ltr"
          className={cn(
            "absolute top-0 h-[486px]",
            picture ? "left-[120px]" : "left-1/2",
          )}
          style={{ width: WIDTH, ...(picture ? {} : { marginLeft: -WIDTH / 2 }) }}
        >
          <div
            className="absolute inset-x-0 top-[322px] h-[28px] rounded-full bg-[var(--look-cream)]"
            style={form === "hue" ? { background: HUE_TRACK } : undefined}
          />
          {ends && (
            <>
              <span
                dir="rtl"
                className="absolute left-0 top-[356px] text-[21px] font-bold leading-[30px] text-[color:var(--look-on-soft)]"
              >
                <bdi>{ends.left}</bdi>
              </span>
              <span
                dir="rtl"
                className="absolute right-0 top-[356px] text-[21px] font-bold leading-[30px] text-[color:var(--look-on-soft)]"
              >
                <bdi>{ends.right}</bdi>
              </span>
            </>
          )}
          {markers.map((marker, index) => {
            const team = teams.find(
              (candidate) => candidate.id === marker.teamId,
            );
            if (!team) return null;
            const x = xs[index]!;
            const dotX = marker.at * WIDTH;
            return (
              <div
                key={marker.teamId}
                data-testid={`closest-marker-${marker.teamId}`}
                data-winner={marker.winner}
              >
                <div
                  className={cn(
                    "absolute bottom-[164px] flex -translate-x-1/2 flex-col items-center",
                    // The one further away steps back once there is a winner.
                    winner && !marker.winner && "opacity-60",
                  )}
                  style={{ left: x }}
                >
                  <div
                    dir="rtl"
                    className="mb-1 flex flex-col items-center whitespace-nowrap"
                  >
                    <span className="relative">
                      <TeamPlate team={team} />
                      {marker.winner && (
                        <span className="absolute -end-5 -top-5 z-[1]">
                          <PointChip />
                        </span>
                      )}
                    </span>
                    {form === "hue" ? (
                      <span
                        aria-label="لونهم"
                        role="img"
                        className="my-1.5 box-border block size-[46px] rounded-full border-4 border-[color:var(--look-cream)]"
                        style={{ background: hueColour(marker.value) }}
                      />
                    ) : form === "number" ? (
                      <bdi className="text-[34px] font-extrabold leading-[46px] [font-family:var(--look-number-font)]">
                        {formatValue(marker.value)}
                      </bdi>
                    ) : null}
                    <span className="text-[18px] font-medium leading-[26px] text-[color:var(--look-on-soft)]">
                      {form === "number"
                        ? marker.distance !== null
                          ? closestGapLine(formatValue(marker.distance))
                          : null
                        : marker.winner
                          ? form === "hue"
                            ? CLOSEST_COPY.nearestColour
                            : CLOSEST_COPY.nearest
                          : CLOSEST_COPY.further}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "relative block h-[116px] w-[112px]",
                      marker.winner && styles.hop,
                    )}
                  >
                    <TeamMascot
                      slot={team.slot}
                      {...(marker.winner ? { pose: "cheer" as const } : {})}
                      className="size-full"
                    />
                  </span>
                </div>
                <svg
                  aria-hidden
                  width={WIDTH}
                  height={486}
                  className="pointer-events-none absolute left-0 top-0 overflow-visible"
                >
                  <path
                    d={`M${x} 318L${dotX} 334`}
                    stroke="var(--look-cream)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
                <span
                  className={cn(
                    "absolute top-[316px] z-[2] -ml-5 box-border block size-10 rounded-full border-4 border-[color:var(--look-page)]",
                    team.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
                  )}
                  style={{ left: dotX }}
                />
              </div>
            );
          })}
          {answer && (
            <>
              {/* The gold pin: where the answer is, and its plate under it. */}
              <span
                aria-hidden
                className="absolute top-[312px] z-[3] -ml-[9px] box-border block h-[76px] w-[18px] rounded-full border-4 border-[color:var(--look-page)] bg-[var(--look-gold)]"
                style={{ left: answerAt * WIDTH }}
              />
              <div
                dir="rtl"
                data-testid="closest-answer"
                className="absolute top-[384px] z-[4] -translate-x-1/2"
                style={{
                  left: Math.max(120, Math.min(WIDTH - 120, answerAt * WIDTH)),
                }}
              >
                {answer}
              </div>
            </>
          )}
        </div>
      </section>
    </LookStage>
  );
}

/** The answer of a number or a place, as the gold chip under the track. */
export function ClosestAnswerChip({ children }: { children: ReactNode }) {
  return (
    <AnswerChip
      size="md"
      className="whitespace-nowrap text-[40px] leading-[60px]"
    >
      <BidiText>{String(children)}</BidiText>
    </AnswerChip>
  );
}

/** The colour's answer: a gold plate holding the picture in its true colour. */
export function ClosestColourChip({
  colour,
  picture,
}: {
  colour: number;
  picture?: ReactNode;
}) {
  return (
    <span
      data-testid="closest-correct-colour"
      className="box-border flex items-center gap-3 rounded-[20px] bg-[var(--look-gold)] p-2"
    >
      {picture ?? (
        <span
          className="box-border block size-16 rounded-full border-4 border-white"
          style={{ background: hueColour(colour) }}
        />
      )}
    </span>
  );
}

/** One team's take on the voice reveal. */
export interface ClosestVoiceTake {
  team: ClosestTvTeam;
  /** 0..100, or null when the team sent nothing. */
  score: number | null;
  comment?: string;
  /** Its words and score are out; false while the room has yet to hear it. */
  scored: boolean;
  winner: boolean;
  onPlay?: () => void;
  playing?: boolean;
}

/** A stand at 0%, tall enough for its number and the take's bars. */
const STAND_LOW_PX = 120;
/** What 100% adds to it. */
const STAND_RISE_PX = 185;
const STAND_RISE_MS = 1_400;

/** How tall a stand is for a score; no score stays as low as 0%. */
export function voiceStandHeight(score: number | null): number {
  const share = Math.min(100, Math.max(0, score ?? 0)) / 100;
  return Math.round(STAND_LOW_PX + STAND_RISE_PX * share);
}

/**
 * A score counting up from 0 once it is out, so its stand rises with it. At
 * once where the page was opened after that moment, or motion is not wanted.
 */
function useRisingScore(score: number | null, out: boolean): number | null {
  const [value, setValue] = useState(out ? score : 0);
  const risen = useRef(out);
  useEffect(() => {
    if (!out) {
      risen.current = false;
      setValue(0);
      return;
    }
    const moves =
      !risen.current &&
      score !== null &&
      window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches;
    if (!moves) {
      risen.current = true;
      setValue(score);
      return;
    }
    const startedAt = performance.now();
    let frame = 0;
    const settle = () => {
      cancelAnimationFrame(frame);
      risen.current = true;
      setValue(score);
    };
    const tick = () => {
      const share = Math.min(1, (performance.now() - startedAt) / STAND_RISE_MS);
      if (share >= 1) return settle();
      setValue(score * (1 - (1 - share) ** 3));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // A hidden page gets no frames; the number must still be right.
    const last = setTimeout(settle, STAND_RISE_MS + 200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(last);
    };
  }, [out, score]);
  return value;
}

/**
 * The voice reveal: two podium columns, each as tall as its score, with
 * the judge's comment in a bubble beside it. Staged, it opens on the clip over
 * two low stands; after a team's take its own rises to its percentage, and only
 * at the end is the closer one gold with its «+1».
 */
export function ClosestTvVoiceReveal({
  scope,
  progress,
  title,
  question = false,
  takes,
  original,
  nav,
  rayColor,
  audio,
}: {
  scope?: string;
  progress: { current: number; total: number };
  title: string;
  /** The title is the question itself, not a line about the moment. */
  question?: boolean;
  takes: readonly [ClosestVoiceTake, ClosestVoiceTake];
  /** The clip they imitated, while the room hears it again. */
  original?: { playing: boolean; transcript?: string };
  nav?: ClosestNav;
  rayColor: string;
  /** The hidden player the takes play through. */
  audio?: ReactNode;
}) {
  const glow = useStageGlow(rayColor);
  const winner = takes.find((take) => take.winner)?.team;
  return (
    <LookStage
      glow={glow}
      data-testid="closest-tv-reveal"
      data-form="voice"
      className={STAGE}
    >
      {audio}
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={CLOSEST_COPY.challenge}
        progress={progress}
        title={
          winner && title.includes(winner.name) ? (
            <WinnerCall text={title} name={winner.name} />
          ) : (
            <UnderlinedTitle text={title} />
          )
        }
        question={question}
        titleSize="md"
        {...(nav ? { end: <NavigatorCta {...nav} /> } : {})}
      />
      <section
        aria-label="الكشف"
        className="relative isolate flex min-h-[470px] flex-1 items-end justify-center gap-2.5 overflow-hidden px-8"
      >
        {original && (
          <div
            data-testid="closest-voice-original"
            className={cn(
              look.light,
              "absolute left-1/2 top-1 z-[1] box-border flex max-w-[760px] -translate-x-1/2 items-center gap-6 rounded-[26px] bg-[var(--look-cream)] px-7 py-3 text-[color:var(--look-ink)]",
            )}
          >
            <SoundBars
              heights={[22, 38, 56, 30, 48, 26, 40, 20]}
              tone={original.playing ? "purple" : "dim"}
              height={60}
            />
            {original.transcript && (
              <p className="m-0 text-center font-question text-[26px] font-bold leading-[38px] [text-wrap:balance]">
                «<bdi>{original.transcript}</bdi>»
              </p>
            )}
          </div>
        )}
        {takes.map((take, index) => (
          <VoiceStand key={take.team.id} take={take} mirrored={index === 1} />
        ))}
      </section>
    </LookStage>
  );
}

/** One team's stand: its character on top, its number in it. */
function VoiceStand({
  take,
  mirrored,
}: {
  take: ClosestVoiceTake;
  mirrored: boolean;
}) {
  const rising = useRisingScore(take.score, take.scored);
  return (
    <div
      data-testid={`closest-voice-take-${take.team.id}`}
      data-winner={take.winner}
      className={cn(
        "flex items-end gap-5",
        mirrored && "flex-row-reverse",
      )}
    >
      {/* Its room is kept from the start, so nothing jumps when it comes. */}
      {take.comment && !take.scored && (
        <span aria-hidden className="block w-[320px]" />
      )}
      {take.comment && take.scored && (
        <p className="mb-24 w-[320px] rounded-[22px] bg-[var(--look-cream)] px-6 py-4 text-center text-[20px] font-bold leading-[31px] text-[color:var(--look-ink)] [text-wrap:balance]">
          <BidiText>{take.comment}</BidiText>
        </p>
      )}
      <div className="flex flex-col items-center">
        <span className="mb-2 flex items-center gap-2">
          <TeamPlate team={take.team} />
          {take.winner && <PointChip />}
        </span>
        <span
          className={cn(
            "relative block h-[116px] w-[112px]",
            take.winner && styles.hop,
          )}
        >
          <TeamMascot
            slot={take.team.slot}
            {...(take.winner ? { pose: "cheer" as const } : {})}
            className="size-full"
          />
        </span>
        <button
          type="button"
          disabled={!take.onPlay}
          onClick={take.onPlay}
          aria-pressed={take.playing}
          {...(take.scored ? {} : { "aria-label": take.team.name })}
          data-testid={`closest-voice-play-${take.team.id}`}
          style={{ height: voiceStandHeight(rising) }}
          className={cn(
            "box-border flex w-[230px] flex-col items-center justify-start rounded-t-[26px] pt-4 transition-colors duration-500 disabled:cursor-default motion-reduce:transition-none",
            take.winner
              ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
              : take.team.slot === "1"
                ? "bg-team-1-fill text-team-1-fill-foreground"
                : "bg-team-2-fill text-team-2-fill-foreground",
          )}
        >
          {take.scored ? (
            <strong className="akwaan-numeral text-[56px] font-extrabold leading-none [font-family:var(--look-number-font)]">
              {take.score === null ? (
                "—"
              ) : (
                <bdi dir="ltr">{`${Math.round(rising ?? 0)}%`}</bdi>
              )}
            </strong>
          ) : (
            take.playing && (
              <SoundBars
                heights={[28, 48, 66, 38, 56, 26]}
                tone="light"
                height={76}
                width={10}
                className="mt-4"
              />
            )
          )}
          {take.onPlay && (
            <SoundBars
              heights={[12, 20, 28, 16, 24, 10]}
              tone={take.playing ? "live" : "dim"}
              height={34}
              width={7}
              className="mt-3"
            />
          )}
        </button>
      </div>
    </div>
  );
}
