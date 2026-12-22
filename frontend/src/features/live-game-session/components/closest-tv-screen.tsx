"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { WorldRays } from "@/components/akwaan/world-rays";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { hueColour, HUE_TRACK } from "../closest-colour";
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
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import styles from "../match/components/stage/stage.module.css";
import {
  CLOSEST_COPY,
  closestGapLine,
  closestVoiceNextChip,
  closestVoiceNowChip,
  closestVoiceStartsLine,
  type ClosestForm,
  type ClosestMarker,
} from "./closest-view-model";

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
  anchors?: { left: string; right: string };
  transcript?: string;
  /** Voice: who records now, and who after. Absent while both are judged. */
  voiceTurn?: { now: ClosestTvTeam; next?: ClosestTvTeam; hearing: boolean };
  rayColor: string;
}) {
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

  const timerInCentre = form === "number" || form === "line";
  let center: ReactNode = null;
  if (form === "number" && picture) {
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
              className="rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 font-question text-[24px] font-bold leading-[52px] shadow-[4px_5px_0_hsl(var(--brand-navy))]"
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
          <span className="block h-[30px] w-full rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white shadow-[4px_5px_0_hsl(var(--brand-navy))]" />
          {anchors && (
            <span
              dir="ltr"
              className="mt-2.5 flex justify-between gap-4 font-play text-[25px] font-bold text-brand-slate"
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
        <div className="box-border flex w-full flex-col items-center gap-4 rounded-[26px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-7 py-6 shadow-[6px_7px_0_hsl(var(--brand-navy))]">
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
          (voiceTurn.hearing ? (
            voiceTurn.now && (
              <span className="font-play text-[20px] font-medium text-brand-slate">
                {closestVoiceStartsLine(voiceTurn.now.name)}
              </span>
            )
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <span className="flex items-center gap-2 rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-4 font-play text-[19px] font-bold leading-10">
                  <TeamDot slot={voiceTurn.now.slot} size={14} />
                  <bdi>{closestVoiceNowChip(voiceTurn.now.name)}</bdi>
                </span>
                {voiceTurn.next && (
                  <span className="flex items-center gap-2 rounded-full border-[2.5px] border-dashed border-brand-dash bg-white px-4 font-play text-[19px] font-medium leading-10">
                    <TeamDot slot={voiceTurn.next.slot} size={14} />
                    <bdi>{closestVoiceNextChip(voiceTurn.next.name)}</bdi>
                  </span>
                )}
              </div>
              <span className="font-play text-[18px] font-medium text-brand-slate">
                {CLOSEST_COPY.bothCount}
              </span>
            </div>
          ))}
      </div>
    );
  }

  return (
    <section
      dir="rtl"
      data-testid="closest-tv-question"
      data-form={form}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={CLOSEST_COPY.challenge}
        progress={progress}
        title={title}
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
    </section>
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
  nav?: ClosestNav;
  rayColor: string;
}) {
  const WIDTH = 1120;
  // Two labels that would sit on top of each other are pushed apart; their
  // dots stay where the teams put them.
  const xs = markers.map((marker) => marker.at * WIDTH);
  if (xs.length === 2 && Math.abs(xs[0]! - xs[1]!) < 250) {
    const mid = (xs[0]! + xs[1]!) / 2;
    const leftFirst = xs[0]! <= xs[1]!;
    xs[0] = mid + (leftFirst ? -125 : 125);
    xs[1] = mid + (leftFirst ? 125 : -125);
  }
  return (
    <section
      dir="rtl"
      data-testid="closest-tv-reveal"
      data-form={form}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={CLOSEST_COPY.challenge}
        progress={progress}
        title={title}
        question={question}
        titleSize={title.length > 48 ? "sm" : "md"}
        {...(nav ? { end: <NavigatorCta {...nav} /> } : {})}
      />
      <section
        aria-label="الكشف"
        className="relative isolate min-h-[470px] flex-1 overflow-hidden border-t-[2.5px] border-[hsl(var(--brand-navy))]"
      >
        <WorldRays color={rayColor} centerY="44%" className="-z-10" />
        {tieLine && (
          <p
            data-testid="closest-tie"
            className="absolute left-1/2 top-5 z-[5] m-0 -translate-x-1/2 whitespace-nowrap rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-6 font-play text-[24px] font-bold leading-[48px] shadow-[4px_5px_0_hsl(var(--brand-navy))]"
          >
            <bdi>{tieLine}</bdi>
          </p>
        )}
        <div
          dir="ltr"
          className="absolute left-1/2 top-0 h-[470px]"
          style={{ width: WIDTH, marginLeft: -WIDTH / 2 }}
        >
          <div
            className="absolute inset-x-0 top-[304px] box-border h-[30px] rounded-full border-[3px] border-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]"
            style={{ background: form === "hue" ? HUE_TRACK : "white" }}
          />
          {ends && (
            <>
              <span
                dir="rtl"
                className="absolute left-0 top-[264px] text-[21px] font-bold leading-[30px] text-brand-slate"
              >
                <bdi>{ends.left}</bdi>
              </span>
              <span
                dir="rtl"
                className="absolute right-0 top-[264px] text-[21px] font-bold leading-[30px] text-brand-slate"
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
                  className="absolute bottom-[184px] flex -translate-x-1/2 flex-col items-center"
                  style={{ left: x }}
                >
                  <div
                    dir="rtl"
                    className="mb-2 flex flex-col items-center gap-1"
                  >
                    <span
                      className={cn(
                        "flex items-center gap-2.5 whitespace-nowrap rounded-[14px] border-[2.5px] border-[hsl(var(--brand-navy))] px-4 text-[22px] font-bold leading-[44px]",
                        marker.winner
                          ? "bg-[hsl(var(--brand-gold))]"
                          : "bg-white",
                      )}
                    >
                      <TeamDot slot={team.slot} size={15} />
                      <bdi className="max-w-[230px] truncate">{team.name}</bdi>
                      {form === "hue" ? (
                        <span
                          aria-label="لونهم"
                          role="img"
                          className="box-border block size-[26px] rounded-full border-[2.5px] border-[hsl(var(--brand-navy))]"
                          style={{ background: hueColour(marker.value) }}
                        />
                      ) : form === "number" ? (
                        <span className="akwaan-numeral ps-1 text-[28px]">
                          {formatValue(marker.value)}
                        </span>
                      ) : null}
                    </span>
                    <span className="flex items-center gap-2.5 whitespace-nowrap text-[19px] font-medium leading-[34px]">
                      {form === "number"
                        ? marker.distance !== null
                          ? closestGapLine(formatValue(marker.distance))
                          : null
                        : marker.winner
                          ? form === "hue"
                            ? CLOSEST_COPY.nearestColour
                            : CLOSEST_COPY.nearest
                          : CLOSEST_COPY.further}
                      {marker.winner && (
                        <strong className="rounded-[10px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-mint px-3 text-[20px] leading-[29px]">
                          <bdi dir="ltr">+1</bdi>
                        </strong>
                      )}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "relative block h-[116px] w-[112px]",
                      marker.winner && styles.hop,
                    )}
                  >
                    <TeamMascot slot={team.slot} className="size-full" />
                  </span>
                </div>
                <svg
                  aria-hidden
                  width={WIDTH}
                  height={470}
                  className="pointer-events-none absolute left-0 top-0 overflow-visible"
                >
                  <path
                    d={`M${x} 288L${dotX} 308`}
                    stroke="hsl(var(--brand-navy))"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
                <span
                  className={cn(
                    "absolute top-[302px] z-[2] -ml-[17px] box-border block size-[34px] rounded-full border-[3px] border-[hsl(var(--brand-navy))]",
                    team.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
                  )}
                  style={{ left: dotX }}
                />
              </div>
            );
          })}
          {answer && (
            <>
              <svg
                aria-hidden
                width={WIDTH}
                height={470}
                className="pointer-events-none absolute left-0 top-0 overflow-visible"
              >
                <path
                  d={`M${answerAt * WIDTH} 340L${answerAt * WIDTH - 12} 358L${answerAt * WIDTH + 12} 358Z`}
                  fill="hsl(var(--brand-navy))"
                />
              </svg>
              <div
                dir="rtl"
                data-testid="closest-answer"
                className="absolute top-[362px] z-[4] -translate-x-1/2"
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
    </section>
  );
}

/** The answer of a number or a place, as the gold chip under the track. */
export function ClosestAnswerChip({ children }: { children: ReactNode }) {
  return (
    <AnswerChip
      size="md"
      className="whitespace-nowrap text-[40px] leading-[64px]"
    >
      <BidiText>{String(children)}</BidiText>
    </AnswerChip>
  );
}

/** The colour's answer: a white chip holding the picture in its true colour. */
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
      className="box-border flex items-center gap-3 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white p-2 shadow-[5px_6px_0_hsl(var(--brand-purple)),10px_12px_0_hsl(var(--lobby-shadow-2))]"
    >
      {picture ?? (
        <span
          className="block size-16 rounded-full border-[3px] border-[hsl(var(--brand-navy))]"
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
  winner: boolean;
  onPlay?: () => void;
  playing?: boolean;
}

/**
 * The voice reveal: two podium columns, the closer team's gold and taller
 * with its «+1», each with the judge's comment in a bubble beside it.
 */
export function ClosestTvVoiceReveal({
  scope,
  progress,
  title,
  question = false,
  takes,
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
  nav?: ClosestNav;
  rayColor: string;
  /** The hidden player the takes play through. */
  audio?: ReactNode;
}) {
  return (
    <section
      dir="rtl"
      data-testid="closest-tv-reveal"
      data-form="voice"
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      {audio}
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={CLOSEST_COPY.challenge}
        progress={progress}
        title={title}
        question={question}
        titleSize="md"
        {...(nav ? { end: <NavigatorCta {...nav} /> } : {})}
      />
      <section
        aria-label="الكشف"
        className="relative isolate flex min-h-[470px] flex-1 items-end justify-center gap-10 overflow-hidden border-t-[2.5px] border-[hsl(var(--brand-navy))] px-8"
      >
        <WorldRays color={rayColor} centerY="44%" className="-z-10" />
        {takes.map((take, index) => (
          <div
            key={take.team.id}
            data-testid={`closest-voice-take-${take.team.id}`}
            data-winner={take.winner}
            className={cn(
              "flex items-end gap-5",
              index === 1 && "flex-row-reverse",
            )}
          >
            {take.comment && (
              <p className="mb-40 w-[300px] rounded-[22px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-5 py-3.5 text-[19px] font-medium leading-[30px] shadow-[4px_5px_0_hsl(var(--brand-navy))]">
                <BidiText>{take.comment}</BidiText>
              </p>
            )}
            <div className="flex flex-col items-center">
              <span className="flex items-center gap-2 text-[22px] font-bold leading-[34px]">
                <TeamDot slot={take.team.slot} size={15} />
                <bdi className="max-w-[230px] truncate">{take.team.name}</bdi>
              </span>
              {take.winner && (
                <strong className="my-1 rounded-[10px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-mint px-3 text-[20px] leading-[29px]">
                  <bdi dir="ltr">+1</bdi>
                </strong>
              )}
              <span
                className={cn(
                  "relative block h-[116px] w-[112px]",
                  take.winner && styles.hop,
                )}
              >
                <TeamMascot slot={take.team.slot} className="size-full" />
              </span>
              <button
                type="button"
                disabled={!take.onPlay}
                onClick={take.onPlay}
                aria-pressed={take.playing}
                data-testid={`closest-voice-play-${take.team.id}`}
                className={cn(
                  "box-border flex w-[230px] flex-col items-center justify-start rounded-t-[22px] border-[3px] border-b-0 border-[hsl(var(--brand-navy))] pt-4 disabled:cursor-default",
                  take.winner
                    ? "h-[183px] bg-[hsl(var(--brand-gold))]"
                    : "h-[150px] bg-white",
                )}
              >
                <strong className="akwaan-numeral text-[52px] font-bold leading-none">
                  {take.score === null ? (
                    "—"
                  ) : (
                    <bdi dir="ltr">{`${Math.round(take.score)}%`}</bdi>
                  )}
                </strong>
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
        ))}
      </section>
    </section>
  );
}
