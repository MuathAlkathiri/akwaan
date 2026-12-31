"use client";

import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { runtimeScopeName } from "../match/components/scope-tab";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import type { FieldTeam } from "../match/components/stage/play-field";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";
import { useStageRayColor } from "../match/components/stage/stage-context";
import {
  challengeCountWindow,
  countStartOnDevice,
  type ChallengeCountWindow,
  type CountStep,
} from "../match/components/stage/challenge-count";
import { ChallengeTvCount } from "../match/components/stage/challenge-count-screens";
import {
  MarhalaBoard,
  type MarhalaTokenMotion,
} from "../match/components/marhala-board";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { usePrefersReducedMotion } from "../hooks/use-marhala-turn-replay";
import { useWaitingForNextQuestion } from "../hooks/use-recurring-question-transition";
import {
  MARHALA_BANDS,
  MARHALA_CHALLENGE_NAME,
  MARHALA_DIFFICULTY_MS,
  MARHALA_FINISH_POSITION,
  MARHALA_QUESTION_MS,
  MARHALA_ROLL_MS,
  marhalaBeatAt,
  marhalaBeatPosition,
  marhalaPositionOf,
  marhalaPossibleLandings,
  marhalaPromptText,
  marhalaSteps,
  marhalaTileKind,
  readMarhalaView,
  type MarhalaBeat,
  type MarhalaView,
} from "../match/marhala.presentation";
import type { GameplayRuntimeSnapshot } from "../model";
import { UnderlinedTitle } from "../match/components/underlined-title";
import {
  MarhalaBoardCenter,
  MarhalaLevelChips,
  MarhalaOptionsRow,
  MarhalaPlayerStatus,
  MarhalaTimer,
  MarhalaTvScreen,
} from "./marhala-tv-screen";
import {
  MarhalaQuestionAudio,
  MarhalaQuestionImage,
} from "./marhala-question-media";

export { MarhalaQuestionAudio, MarhalaQuestionImage };

/** «النرد 1 أو 2» / «النرد 2 إلى 4». */
export function marhalaDiceLine(range: { min: number; max: number }): string {
  if (range.max - range.min === 1) return `النرد ${range.min} أو ${range.max}`;
  if (range.max === range.min) return `النرد ${range.min}`;
  return `النرد ${range.min} إلى ${range.max}`;
}

/** The stations a level could reach from here, and what each one does. */
export function marhalaLevelStations(
  position: number,
  range: { min: number; max: number },
) {
  return marhalaPossibleLandings(position, range).map((station) => {
    const kind = marhalaTileKind(station);
    return {
      position: station,
      kind:
        kind === "boost"
          ? "up"
          : kind === "trap"
            ? "down"
            : kind === "finish"
              ? "finish"
              : "plain",
    } as const;
  });
}

/**
 * The server's clock now, from the snapshot's timestamp and how long ago it
 * arrived: the one clock the count and a turn's narration are read on, so
 * every screen is on the same beat.
 */
export function useMarhalaServerNow(): {
  serverNowMs: number | undefined;
  anchorMs: number;
  receivedAtMs: number | undefined;
} {
  const { snapshot, snapshotReceivedAtMs } = useLiveSession();
  const nowMs = useLiveSessionClock();
  const anchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(anchorMs)
    ? anchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  return { serverNowMs, anchorMs, receivedAtMs: snapshotReceivedAtMs };
}

/** «3، 2، 1، يلا!» before the first choice of the race, on the server's clock. */
export function marhalaCountWindow(
  view: MarhalaView,
  serverNowMs: number | undefined,
): ChallengeCountWindow | undefined {
  if (
    view.phase !== "difficulty-choice" ||
    view.lastTurn ||
    !view.visibleFrom ||
    serverNowMs === undefined
  )
    return undefined;
  return challengeCountWindow({ visibleFrom: view.visibleFrom, serverNowMs });
}

/** The narration of the last resolved turn, if it is still running. */
export function marhalaCurrentBeat(
  view: MarhalaView,
  serverNowMs: number | undefined,
): MarhalaBeat | undefined {
  const turn = view.lastTurn;
  if (!turn?.resolvedAt || serverNowMs === undefined) return undefined;
  return marhalaBeatAt(turn, serverNowMs - Date.parse(turn.resolvedAt));
}

/** A resolved turn as the board draws it: who moves, where, and how. */
export function marhalaBeatOnBoard(view: MarhalaView, beat: MarhalaBeat) {
  const mover = beat.turn.teamId;
  const at = marhalaBeatPosition(beat);
  const motion: MarhalaTokenMotion | undefined =
    beat.kind === "hop"
      ? "hop"
      : beat.kind === "effect"
        ? beat.tile === "boost"
          ? "ladder"
          : "slide"
        : undefined;
  const steps =
    beat.kind === "hop"
      ? beat.step
      : beat.kind === "effect" || beat.kind === "settled"
        ? Math.max(0, beat.base - beat.from)
        : undefined;
  const from = beat.kind === "miss" ? 0 : beat.from;
  return {
    positions: at === undefined ? view.positions : { ...view.positions, [mover]: at },
    movingTeamId: mover,
    ...(motion ? { motion } : {}),
    ...(steps !== undefined
      ? { trail: Array.from({ length: steps + 1 }, (_u, i) => from + i) }
      : {}),
    ...(beat.kind === "effect"
      ? { route: { from: beat.base, to: beat.to } }
      : {}),
  };
}

/**
 * «المرحلة»'s sounds on the room's screen: the count, a new question, the
 * verdict, the dice, a hop per station (`i` = the step), the ladder and the
 * slide. Only changes this screen saw are heard. A phone sounds them only in a
 * game with no TV (`usePlaySound`).
 */
export function useMarhalaTvSounds(input: {
  enabled: boolean;
  view: MarhalaView;
  beat: MarhalaBeat | undefined;
}): { onCountStep: (step: CountStep) => void } {
  const play = usePlaySound();
  const { enabled, view, beat } = input;
  const sound = useCallback(
    (name: PlaySoundName, i?: number) => {
      if (enabled) play(name, i);
    },
    [enabled, play],
  );
  const beatKey = beat
    ? `${beat.turn.turnNumber}:${beat.kind}:${beat.kind === "hop" ? beat.step : ""}`
    : "";
  const questionKey =
    view.phase === "question" ? `${view.turnNumber}:question` : "";
  const previous = useRef<{ beat: string; question: string } | undefined>(
    undefined,
  );
  useEffect(() => {
    const before = previous.current;
    previous.current = { beat: beatKey, question: questionKey };
    if (!before) return;
    if (questionKey && questionKey !== before.question) sound("question");
    if (!beat || beatKey === before.beat) return;
    if (beat.kind === "miss") {
      sound(beat.turn.resolvedBy === "timeout" ? "timeup" : "wrong");
    } else if (beat.kind === "dice") {
      sound("right");
      sound("dice");
    } else if (beat.kind === "hop") {
      sound("hop", beat.step - 1);
    } else if (beat.kind === "effect") {
      sound(beat.tile === "boost" ? "climb" : "slide");
    }
  }, [beatKey, questionKey, beat, sound]);
  const onCountStep = useCallback(
    (step: CountStep) => sound("count", step),
    [sound],
  );
  return { onCountStep };
}

/**
 * "المرحلة" on the shared screen (batch 5): the board between the two teams,
 * the level choice, the question with its four choices across the top, and
 * the narration of each turn — the dice, a hop per station, the ladder or the
 * slide. Display only: every decision is a phone's.
 *
 * Everything is read from the projection and the server's clock: positions,
 * whose turn it is, the prompt, the clock, and the committed record of the last
 * turn, narrated from the moment it resolved. Nothing is predicted.
 */
export function MarhalaScreen({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  // One stable root for every state; `contents` keeps it out of the layout.
  const phase = runtime.modeState.phase;
  return (
    <div
      data-testid="marhala-screen"
      data-marhala-phase={typeof phase === "string" ? phase : undefined}
      className="contents"
    >
      <MarhalaScreenBody runtime={runtime} />
    </div>
  );
}

function MarhalaScreenBody({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot } = useLiveSession();
  const rayColor = useStageRayColor();
  const reducedMotion = usePrefersReducedMotion();
  const view = useMemo(
    () => readMarhalaView(runtime.modeState),
    [runtime.modeState],
  );
  const { serverNowMs, anchorMs, receivedAtMs } = useMarhalaServerNow();
  const countWindow = marhalaCountWindow(view, serverNowMs);
  const beat = countWindow ? undefined : marhalaCurrentBeat(view, serverNowMs);
  const remainingMs = useInteractionDeadline(
    view.deadlineAt,
    view.phase === "completed",
  );
  const { onCountStep } = useMarhalaTvSounds({ enabled: true, view, beat });
  // Between two questions only the question waits: the board stays up and
  // nothing answerable survives into the gap.
  const waitingForNext = useWaitingForNextQuestion();

  const allTeams = snapshot?.teams ?? [];
  const teamName = (teamId?: string | null) =>
    allTeams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, allTeams).slot;
  const person = (id?: string | null) =>
    id ? snapshot?.participants.find((entry) => entry.id === id) : undefined;
  const stageTeamIds = (
    view.teamIds.length >= 2 ? view.teamIds : allTeams.map((team) => team.id)
  ).slice(0, 2);
  const scope = runtimeScopeName(runtime);

  if (countWindow) {
    const startAt = countStartOnDevice(countWindow, anchorMs, receivedAtMs);
    return stageTeamIds.length === 2 ? (
      <ChallengeTvCount
        title={MARHALA_CHALLENGE_NAME}
        testId="marhala-tv-count"
        teams={stageTeamIds.map((id) => ({ id, slot: slotOf(id) }))}
        startAt={startAt}
        rayColor={rayColor}
        onStep={onCountStep}
      />
    ) : null;
  }
  if (stageTeamIds.length !== 2 || view.phase === "completed") return null;

  const tilt = (index: number) => (index === 0 ? 4 : -4);
  const holder = person(view.assignedParticipantId);
  const holderName = holder?.displayName ?? teamName(view.activeTeamId);
  const boardTeams = stageTeamIds.map((id) => ({ id, slot: slotOf(id) }));

  // ── A resolved turn, narrated ─────────────────────────────────────────────
  if (beat) {
    const turn = beat.turn;
    const mover = turn.teamId;
    const reveal = view.revealQuestion;
    const answer = turn.correctAnswer;
    const options = reveal?.options;
    const fieldTeam = (
      teamId: string,
      status: FieldTeam["status"],
      phone: FieldTeam["phone"],
    ): FieldTeam => ({
      id: teamId,
      name: teamName(teamId),
      slot: slotOf(teamId),
      status,
      phone,
      raised: teamId === mover,
    });
    const movement = turn.movement ?? 0;
    const finished =
      (beat.kind === "settled" || beat.kind === "effect") &&
      beat.to >= MARHALA_FINISH_POSITION;
    let title: string;
    let question = false;
    let subtitle: ReactNode | undefined;
    let moverStatus: string;
    let moverPhone: ReactNode;
    const moverSlot = slotOf(mover);
    const moverIndex = stageTeamIds.indexOf(mover);
    if (beat.kind === "miss") {
      const prompt = marhalaPromptTextOf(reveal);
      title = prompt ?? "غلطوا!";
      question = prompt !== undefined;
      subtitle =
        options || !answer ? undefined : (
          <>
            الجواب{" "}
            <strong className="text-white">
              <bdi>{answer}</bdi>
            </strong>
          </>
        );
      moverStatus =
        turn.resolvedBy === "timeout" && !turn.submittedOptionId && !turn.submittedAnswer
          ? "خلص وقتهم، ما يتحركون"
          : "غلطوا، ما يتحركون";
      moverPhone = (
        <DrawnPhone slot={moverSlot} state="wrong" tilt={tilt(moverIndex)} />
      );
    } else {
      const to = beat.kind === "effect" || beat.kind === "settled" ? beat.to : beat.base;
      const remaining = Math.max(0, MARHALA_FINISH_POSITION - to);
      const lit = beat.kind === "effect" || (beat.kind === "settled" && beat.to !== beat.base);
      const up = lit && to > beat.base;
      const down = lit && to < beat.base;
      if (finished) {
        title = "وصلوا النهاية!";
        subtitle = `طلع لهم ${movement}`;
        moverStatus = "وصلوا!";
      } else if (up) {
        title = `قفزة! طلعوا لـ ${to}`;
        subtitle = `باقي لهم ${marhalaSteps(remaining)} للنهاية`;
        moverStatus = remaining <= 6 ? "قريبين!" : `طلعوا لـ ${to}`;
      } else if (down) {
        title = `زحلقة! نزلوا لـ ${to}`;
        subtitle = `طلع لهم ${movement} ووقفوا على ${beat.base}`;
        moverStatus = `نزلوا ${marhalaSteps(beat.base - to)}`;
      } else {
        title = `صح عليهم! طلع لهم ${movement}`;
        subtitle = answer ? (
          <>
            الجواب{" "}
            <strong className="text-white">
              <bdi>{answer}</bdi>
            </strong>
          </>
        ) : undefined;
        moverStatus = `يتحركون ${marhalaSteps(movement)}`;
      }
      moverPhone = up ? (
        <DrawnPhone slot={moverSlot} state="right" tilt={tilt(moverIndex)} />
      ) : (
        <DrawnPhone
          slot={moverSlot}
          state="dice"
          figure={movement}
          tilt={tilt(moverIndex)}
        />
      );
    }
    const teams = stageTeamIds.map((teamId, index) =>
      teamId === mover
        ? fieldTeam(teamId, moverStatus, moverPhone)
        : fieldTeam(
            teamId,
            finished ? "ما لحقوا" : "جاهم الدور",
            <DrawnPhone
              slot={slotOf(teamId)}
              state="watching"
              tilt={tilt(index)}
            />,
          ),
    ) as [FieldTeam, FieldTeam];
    const media =
      beat.kind === "miss" && reveal?.media?.type === "image" && reveal.media.url ? (
        <MarhalaQuestionImage url={reveal.media.url} altText={reveal.media.altText} />
      ) : undefined;
    return (
      <MarhalaTvScreen
        testId={beat.kind === "miss" ? "marhala-tv-wrong" : "marhala-tv-move"}
        {...(scope ? { scope } : {})}
        title={question ? title : <UnderlinedTitle text={title} />}
        question={question}
        titleSize={beat.kind === "miss" ? (title.length > 40 ? "sm" : "md") : "xl"}
        {...(subtitle ? { subtitle } : {})}
        {...(beat.kind === "miss" && options
          ? {
              options: (
                <MarhalaOptionsRow
                  options={options}
                  {...(turn.correctOptionId ? { correctId: turn.correctOptionId } : {})}
                  {...(turn.submittedOptionId ? { chosenId: turn.submittedOptionId } : {})}
                />
              ),
            }
          : {})}
        teams={teams}
        rayColor={rayColor}
        center={
          <MarhalaBoardCenter
            media={media}
            {...(beat.kind === "dice" ? { die: movement } : {})}
            board={
              <MarhalaBoard
                teams={boardTeams}
                {...marhalaBeatOnBoard(view, beat)}
                reducedMotion={reducedMotion}
              />
            }
          />
        }
      />
    );
  }

  // ── The turn in play ──────────────────────────────────────────────────────
  const active = view.activeTeamId;
  const window =
    view.phase === "question"
      ? MARHALA_QUESTION_MS
      : view.phase === "rolling"
        ? MARHALA_ROLL_MS
        : MARHALA_DIFFICULTY_MS;
  const seconds =
    remainingMs !== undefined &&
    view.phase !== "question-pending" &&
    !waitingForNext
      ? Math.max(0, Math.min(Math.ceil(remainingMs / 1000), window / 1000))
      : undefined;
  const timer =
    seconds !== undefined ? (
      <MarhalaTimer
        seconds={seconds}
        fraction={Math.min(1, (remainingMs ?? 0) / window)}
        urgentFrom={view.phase === "rolling" ? 2 : view.phase === "question" ? 10 : 5}
      />
    ) : undefined;
  const options = view.phase === "question" ? view.questionOptions : undefined;
  const activePhone = (index: number): ReactNode => {
    const slot = slotOf(active);
    if (view.phase === "difficulty-choice")
      return <DrawnPhone slot={slot} state="levels" tilt={tilt(index)} />;
    if (view.phase === "question")
      return options ? (
        <DrawnPhone
          slot={slot}
          state="answering"
          letters={["أ", "ب", "ج", "د"].slice(0, options.length)}
          tilt={tilt(index)}
        />
      ) : (
        <DrawnPhone slot={slot} state="typing" tilt={tilt(index)} />
      );
    if (view.phase === "rolling")
      return <DrawnPhone slot={slot} state="right" tilt={tilt(index)} />;
    return <DrawnPhone slot={slot} state="waiting" tilt={tilt(index)} />;
  };
  const activeStatus =
    view.phase === "difficulty-choice" ? (
      <MarhalaPlayerStatus
        avatarKey={holder?.avatarKey}
        slot={slotOf(active)}
        kind="decision"
        name={holderName}
      />
    ) : view.phase === "rolling" ? (
      holder ? (
        <MarhalaPlayerStatus
          avatarKey={holder.avatarKey}
          slot={slotOf(active)}
          kind="dice"
          name={holderName}
        />
      ) : (
        "يرمون النرد"
      )
    ) : (
      <MarhalaPlayerStatus
        avatarKey={holder?.avatarKey}
        slot={slotOf(active)}
        kind="turn"
        name={holderName}
      />
    );
  const teams = stageTeamIds.map((teamId, index) => ({
    id: teamId,
    name: teamName(teamId),
    slot: slotOf(teamId),
    status: teamId === active ? activeStatus : "ينتظرون",
    phone:
      teamId === active ? (
        activePhone(index)
      ) : (
        <DrawnPhone slot={slotOf(teamId)} state="watching" tilt={tilt(index)} />
      ),
    raised: teamId === active,
  })) as [FieldTeam, FieldTeam];
  const media = view.phase === "question" ? view.media : undefined;
  const mediaNode =
    media?.type === "image" && media.url ? (
      <MarhalaQuestionImage url={media.url} altText={media.altText} />
    ) : media?.type === "audio" && media.url ? (
      <MarhalaQuestionAudio url={media.url} />
    ) : undefined;
  const board = (
    <MarhalaBoard
      teams={boardTeams}
      positions={view.positions}
      activeTeamId={active}
      candidates={
        view.phase === "question" || view.phase === "rolling"
          ? view.possibleLandings
          : []
      }
      reducedMotion={reducedMotion}
    />
  );
  const ownPosition = marhalaPositionOf(view, active);

  if (view.phase === "difficulty-choice") {
    return (
      <MarhalaTvScreen
        testId="marhala-tv-level"
        {...(scope ? { scope } : {})}
        title={<UnderlinedTitle text="وش تختارون؟" tone="gold" />}
        options={
          <MarhalaLevelChips
            levels={MARHALA_BANDS.map((band) => {
              const range = view.movementRanges[band.difficulty] ?? band;
              return {
                label: band.label,
                dice: marhalaDiceLine(range),
                available: view.availableDifficulties.includes(band.difficulty),
                stations: marhalaLevelStations(ownPosition, range),
              };
            })}
          />
        }
        {...(timer ? { end: timer } : {})}
        teams={teams}
        rayColor={rayColor}
        center={<MarhalaBoardCenter board={board} />}
      />
    );
  }
  if (view.phase === "rolling") {
    const pending = view.pendingTurn;
    return (
      <MarhalaTvScreen
        testId="marhala-tv-roll"
        {...(scope ? { scope } : {})}
        title={<UnderlinedTitle text="صح عليهم!" />}
        titleSize="xl"
        {...(pending?.correctAnswer
          ? {
              subtitle: (
                <>
                  الجواب{" "}
                  <strong className="text-white">
                    <bdi>{pending.correctAnswer}</bdi>
                  </strong>
                </>
              ),
            }
          : {})}
        {...(timer ? { end: timer } : {})}
        teams={teams}
        rayColor={rayColor}
        center={<MarhalaBoardCenter board={board} />}
      />
    );
  }
  if (view.phase === "question-pending" || (waitingForNext && view.phase === "question")) {
    return (
      <MarhalaTvScreen
        testId={waitingForNext ? "marhala-next-question" : "marhala-tv-pending"}
        {...(scope ? { scope } : {})}
        title={
          <UnderlinedTitle
            text={waitingForNext ? "السؤال الجاي بعد لحظة…" : "نجهّز السؤال…"}
          />
        }
        subtitle={`${teamName(active)} على ${ownPosition}`}
        teams={teams}
        rayColor={rayColor}
        center={<MarhalaBoardCenter board={board} />}
      />
    );
  }
  const prompt = marhalaPromptText(view);
  return (
    <MarhalaTvScreen
      testId={mediaNode ? "marhala-tv-image" : "marhala-tv-question"}
      {...(scope ? { scope } : {})}
      title={prompt}
      question
      titleSize={prompt.length > 48 ? "sm" : prompt.length > 28 ? "md" : "lg"}
      {...(timer ? { end: timer } : {})}
      {...(options ? { options: <MarhalaOptionsRow options={options} /> } : {})}
      teams={teams}
      rayColor={rayColor}
      center={<MarhalaBoardCenter board={board} media={mediaNode} />}
    />
  );
}

export function marhalaPromptTextOf(
  reveal: MarhalaView["revealQuestion"],
): string | undefined {
  const prompt = reveal?.prompt as unknown;
  if (typeof prompt === "string") return prompt;
  if (prompt && typeof prompt === "object" && "ar" in prompt) {
    const ar = (prompt as { ar?: unknown }).ar;
    return typeof ar === "string" && ar ? ar : undefined;
  }
  return undefined;
}
