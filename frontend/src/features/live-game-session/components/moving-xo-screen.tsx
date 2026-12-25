"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import { authoredText } from "../authored-text";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useWaitingForNextQuestion } from "../hooks/use-recurring-question-transition";
import { UnderlinedWord } from "../match/components/key-word-title";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  challengeCountWindow,
  countStartOnDevice,
  type CountStep,
} from "../match/components/stage/challenge-count";
import { ChallengeTvCount } from "../match/components/stage/challenge-count-screens";
import {
  DrawnPhone,
  OPTION_LETTERS,
} from "../match/components/stage/drawn-phone";
import {
  FieldTurnStatus,
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";
import { RingTimer } from "../match/components/stage/ring-timer";
import {
  useStageGlow,
  useStageRayColor,
} from "../match/components/stage/stage-context";
import { UnderlinedTitle } from "../match/components/underlined-title";
import {
  MOVING_XO_CHALLENGE_NAME,
  MOVING_XO_CONTENT_EXHAUSTED_COPY,
  MOVING_XO_PLACEMENT_MS,
  MOVING_XO_QUESTION_MS,
  forTeam,
  keptInPlace,
  movingMarkCell,
  readMovingXoView,
  winningLineOf,
  type MovingXoQuestionView,
  type MovingXoView,
} from "../match/moving-xo.presentation";
import type { PersonPhraseKind } from "../match/person-phrases";
import {
  movingXoMoment,
  type MovingXoMoment,
} from "../match/moving-xo-moment";
import type { GameplayRuntimeSnapshot } from "../model";
import { MarhalaQuestionAudio } from "./marhala-screen";
import { MovingXoBoard, MovingXoMark, markOf } from "./moving-xo-board";

/** The last stretch of a window that ticks on the room's screen. */
const TICK_FROM_SECONDS = 5;

/**
 * «إكس أو المتحرك»'s sounds on the room's screen: the count, a puzzle
 * opening, a right or a wrong answer (time up when nobody answered), the mark
 * leaving and landing, the tick of the last five seconds, and three in a row.
 * Only changes this screen saw are heard — a screen that loads mid-turn
 * replays nothing. `usePlaySound` is silent anywhere but the stage.
 */
function useMovingXoTvSounds(input: {
  view: MovingXoView;
  moment: MovingXoMoment;
  seconds: number | undefined;
}): { onCountStep: (step: CountStep) => void } {
  const play = usePlaySound();
  const { view, moment, seconds } = input;
  const landing = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      if (landing.current !== undefined) window.clearTimeout(landing.current);
    },
    [],
  );
  const previous = useRef<
    | {
        kind: MovingXoMoment["kind"];
        questionId: string | undefined;
        answerAt: string | undefined;
        moveAt: string | undefined;
        seconds: number | undefined;
        outcome: string | undefined;
      }
    | undefined
  >(undefined);
  useEffect(() => {
    const before = previous.current;
    const now = {
      kind: moment.kind,
      questionId: view.question?.contentItemId,
      answerAt: view.lastAnswer?.resolvedAt,
      moveAt: view.lastMove?.resolvedAt,
      seconds,
      outcome: view.outcome,
    };
    previous.current = now;
    if (!before) return;
    if (
      now.kind === "question" &&
      (before.kind !== "question" || before.questionId !== now.questionId)
    ) {
      play("question");
    }
    if (now.answerAt && now.answerAt !== before.answerAt && view.lastAnswer) {
      play(
        view.lastAnswer.correct
          ? "right"
          : view.lastAnswer.submittedAnswer === ""
            ? "timeup"
            : "wrong",
      );
    }
    if (now.moveAt && now.moveAt !== before.moveAt && view.lastMove) {
      if (view.lastMove.fromCell !== null && !keptInPlace(view.lastMove)) {
        // The old mark lifts off, then lands in its new cell.
        play("pop");
        if (landing.current !== undefined) {
          window.clearTimeout(landing.current);
        }
        landing.current = window.setTimeout(() => play("lock"), 950);
      } else {
        play("lock");
      }
    }
    if (now.outcome === "win" && before.outcome !== "win") play("win");
    const timed = now.kind === "question" || now.kind === "place";
    if (
      timed &&
      before.kind === now.kind &&
      now.seconds !== undefined &&
      before.seconds !== undefined &&
      now.seconds < before.seconds
    ) {
      if (now.seconds > 0 && now.seconds <= TICK_FROM_SECONDS) {
        play("tick", now.seconds % 2);
      } else if (now.seconds === 0 && now.kind === "place") {
        play("timeup");
      }
    }
  }, [
    moment.kind,
    view.question?.contentItemId,
    view.lastAnswer,
    view.lastMove,
    view.outcome,
    seconds,
    play,
  ]);
  const onCountStep = useCallback(
    (step: CountStep) => play("count" as PlaySoundName, step),
    [play],
  );
  return { onCountStep };
}

/**
 * «إكس أو المتحرك» on the room's screen (reference XoQuestion, XoPlace,
 * XoMove, XoWrong, XoFinal, XoWin), on the charcoal page: the top row (the Scope, the headline, the
 * clock), and the field with each team as a narrow column — its mark, its
 * line, its drawn phone — and the puzzle and the board in the middle.
 *
 * Display only: every press is on a phone.
 */
export function MovingXoScreen({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, snapshotReceivedAtMs } = useLiveSession();
  const nowMs = useLiveSessionClock();
  const rayColor = useStageRayColor();
  const glow = useStageGlow(rayColor);
  const view = readMovingXoView(
    runtime.modeState as unknown as Record<string, unknown>,
  );
  const waitingForNext = useWaitingForNextQuestion();
  const phase = waitingForNext ? "question-pending" : view.phase;
  const terminal = phase === "completed";
  const remainingMs = useInteractionDeadline(
    phase === "answering" || phase === "placement"
      ? view.deadlineAt
      : undefined,
    terminal,
  );

  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    phase === "answering" && serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: view.visibleFrom, serverNowMs })
      : undefined;
  const moment = movingXoMoment({
    view,
    phase,
    serverNowMs,
    counting: Boolean(countWindow),
  });

  // A move already played when this screen opened: it is drawn landed.
  const openedOn = useRef(view.lastMove?.resolvedAt);
  const openedLocked = useRef(view.decisivePhase);

  // Every puzzle this screen has shown, so a wrong answer's beat can keep
  // its picture up after the server has moved on to the next one.
  const seen = useRef(new Map<string, MovingXoQuestionView>());
  useEffect(() => {
    if (view.question) seen.current.set(view.question.contentItemId, view.question);
  }, [view.question]);

  const limitMs =
    phase === "placement" ? MOVING_XO_PLACEMENT_MS : MOVING_XO_QUESTION_MS;
  // Under a beat the window has not started yet: it shows full.
  const shownMs =
    remainingMs !== undefined ? Math.min(limitMs, remainingMs) : undefined;
  const seconds =
    shownMs !== undefined ? Math.max(0, Math.ceil(shownMs / 1000)) : undefined;
  const { onCountStep } = useMovingXoTvSounds({ view, moment, seconds });

  const teams = snapshot?.teams ?? [];
  const stageTeams = teams.slice(0, 2);
  if (stageTeams.length !== 2) return null;
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, teams).slot;
  const nameOf = (teamId?: string | null) =>
    teams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const holder = view.assignedParticipantId
    ? snapshot?.participants.find(
        (person) => person.id === view.assignedParticipantId,
      )
    : undefined;

  if (moment.kind === "count" && countWindow) {
    return (
      <ChallengeTvCount
        title={MOVING_XO_CHALLENGE_NAME}
        testId="moving-xo-tv-count"
        teams={stageTeams.map((team) => ({ id: team.id, slot: slotOf(team.id) }))}
        startAt={countStartOnDevice(
          countWindow,
          serverAnchorMs,
          snapshotReceivedAtMs,
        )}
        rayColor={rayColor}
        onStep={onCountStep}
      />
    );
  }

  const scope = runtimeScopeName(runtime);
  const tilt = (index: number) => (index === 0 ? 4 : -4);
  const fieldTeams = (
    line: (teamId: string, index: number) => {
      status: ReactNode;
      phone: FieldTeam["phone"];
      raised?: boolean;
    },
  ) =>
    stageTeams.map((team, index) => {
      const mark = markOf(team.id, teams);
      const { status, phone, raised } = line(team.id, index);
      return {
        id: team.id,
        name: team.name,
        slot: slotOf(team.id),
        status,
        phone,
        raised: Boolean(raised),
        ...(mark
          ? {
              badge: (
                <MovingXoMark symbol={mark.symbol} slot={mark.slot} size={30} />
              ),
            }
          : {}),
      } satisfies FieldTeam;
    }) as unknown as readonly [FieldTeam, FieldTeam];
  const watching = (teamId: string, index: number) => (
    <DrawnPhone slot={slotOf(teamId)} state="watching" tilt={tilt(index)} />
  );
  const holderStatus = (kind: PersonPhraseKind, teamId: string) =>
    holder ? (
      <FieldTurnStatus
        kind={kind}
        name={holder.displayName}
        avatarKey={holder.avatarKey}
        slot={slotOf(teamId)}
      />
    ) : (
      "يجاوبون"
    );
  const timer =
    seconds !== undefined && shownMs !== undefined ? (
      <span data-testid="moving-xo-timer">
        <RingTimer
          seconds={seconds}
          fraction={Math.min(1, shownMs / limitMs)}
          size="tv-sm"
          urgentFrom={TICK_FROM_SECONDS}
        />
      </span>
    ) : undefined;
  const answerLine = (answer: string) =>
    answer ? (
      <>
        الجواب{" "}
        <strong className="text-[color:var(--look-gold)]">
          <BidiText>{answer}</BidiText>
        </strong>
      </>
    ) : undefined;

  const ghost = movingMarkCell({ ...view, phase });
  const board = (extra: Partial<Parameters<typeof MovingXoBoard>[0]> = {}) => (
    <MovingXoBoard
      board={view.board}
      teams={teams}
      locked={view.decisivePhase}
      lockedStill={openedLocked.current}
      {...extra}
    />
  );

  let title: ReactNode;
  let titleSize: "xl" | "lg" | "md" | "sm" = "xl";
  // The title is the puzzle itself, so it wears the question face.
  let asking = false;
  let subtitle: ReactNode | undefined;
  let end: ReactNode | undefined;
  let center: ReactNode;
  let field: readonly [FieldTeam, FieldTeam];

  switch (moment.kind) {
    case "question": {
      const question = view.question!;
      const prompt = authoredText(question.prompt, "اللغز جاهز");
      title = prompt;
      asking = true;
      titleSize = prompt.length > 70 ? "sm" : "md";
      end = timer;
      center = (
        <XoCentre
          {...(question.media?.assets[0]
            ? { media: <QuestionMedia question={question} /> }
            : {})}
          board={board(ghost !== undefined ? { ghostCell: ghost } : {})}
        />
      );
      const letters = OPTION_LETTERS.slice(
        0,
        Math.min(4, Math.max(2, question.options.length)),
      );
      // Choices that are words, not the picture's letters, are read off the
      // screen by the whole room.
      const labels = question.options.map((option) =>
        authoredText(option.label),
      );
      if (labels.some((label) => label.length > 2)) {
        subtitle = (
          <span
            data-testid="moving-xo-public-options"
            className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-2 font-question"
          >
            {labels.map((label, index) => (
              <span
                key={question.options[index]!.id}
                className="inline-flex items-center gap-2.5 rounded-[14px] bg-[var(--look-cream)] py-1 pe-4 ps-1.5 font-bold text-[color:var(--look-ink)]"
              >
                <b className="size-8 flex-none rounded-[10px] bg-[var(--look-glow)] text-[20px] font-normal leading-8 text-white [font-family:var(--look-title-font)]">
                  {OPTION_LETTERS[index] ?? ""}
                </b>
                <BidiText>{label}</BidiText>
              </span>
            ))}
          </span>
        );
      }
      field = fieldTeams((teamId, index) =>
        teamId === view.activeTeamId
          ? {
              status: holderStatus("turn", teamId),
              phone: (
                <DrawnPhone
                  slot={slotOf(teamId)}
                  state={
                    question.answerMode === "multiple_choice"
                      ? "answering"
                      : "typing"
                  }
                  letters={letters}
                  tilt={tilt(index)}
                />
              ),
              raised: true,
            }
          : { status: "ينتظرون", phone: watching(teamId, index) },
      );
      break;
    }
    case "place": {
      const answer =
        view.lastAnswer?.correct && view.lastAnswer.teamId === view.activeTeamId
          ? view.lastAnswer.correctAnswer
          : "";
      title = <UnderlinedTitle text="صح عليهم! وين يحطونها؟" />;
      titleSize = "lg";
      subtitle = answerLine(answer);
      end = timer;
      const open = view.board.cells.flatMap((owner, cell) =>
        owner ? [] : [cell],
      );
      center = (
        <XoCentre
          board={board({
            goldCells: open,
            ...(ghost !== undefined ? { ghostCell: ghost } : {}),
          })}
        />
      );
      field = fieldTeams((teamId, index) =>
        teamId === view.activeTeamId
          ? {
              status: holderStatus("decision", teamId),
              phone: (
                <DrawnPhone
                  slot={slotOf(teamId)}
                  state="grid"
                  goldCells={open}
                  tilt={tilt(index)}
                />
              ),
              raised: true,
            }
          : { status: "ينتظرون", phone: watching(teamId, index) },
      );
      break;
    }
    case "move": {
      const kept = keptInPlace(moment.move);
      const moved = moment.move.fromCell !== null;
      title = (
        <UnderlinedTitle
          text={
            kept
              ? "ثبّتوا علامتهم!"
              : moved
                ? "نقلوا علامتهم!"
                : "حطوا علامتهم!"
          }
        />
      );
      subtitle = view.decisivePhase
        ? "في الحسم العلامات تثبت وما تنتقل"
        : kept
          ? "بقت مكانها، والمرة الجاية دور العلامة اللي بعدها"
          : "كل فريق له 3 علامات بس، وبعدها ينقلون أقدم وحدة أو يثبّتونها";
      center = (
        <XoCentre
          board={board({
            move: {
              to: moment.move.cell,
              from: moment.move.fromCell,
              still: moment.move.resolvedAt === openedOn.current,
            },
          })}
        />
      );
      field = fieldTeams((teamId, index) =>
        teamId === moment.move.teamId
          ? {
              status: "لعبوا حركتهم",
              phone: (
                <DrawnPhone
                  slot={slotOf(teamId)}
                  state="right"
                  tilt={tilt(index)}
                />
              ),
            }
          : { status: "جاهم الدور", phone: watching(teamId, index) },
      );
      break;
    }
    case "final": {
      title = <UnderlinedTitle text="الحسم!" />;
      subtitle = keptInPlace(moment.move)
        ? "ثبّتوا علامتهم، ومن الحين العلامات ما تنتقل"
        : "من الحين العلامات تثبت وما تنتقل";
      center = <XoCentre board={board()} />;
      field = fieldTeams((teamId, index) => ({
        status: teamId === moment.move.teamId ? "ينتظرون" : "جاهم الدور",
        phone: watching(teamId, index),
      }));
      break;
    }
    case "wrong": {
      const answer = moment.answer;
      const timedOut = answer.submittedAnswer === "";
      const question = answer.contentItemId
        ? (seen.current.get(answer.contentItemId) ??
          (view.question?.contentItemId === answer.contentItemId
            ? view.question
            : undefined))
        : undefined;
      title = (
        <UnderlinedTitle
          text={
            timedOut
              ? "خلص الوقت! راحت عليهم الحركة"
              : "غلط! راحت عليهم الحركة"
          }
        />
      );
      titleSize = "lg";
      subtitle = answerLine(answer.correctAnswer);
      center = (
        <XoCentre
          {...(question?.media?.assets[0]
            ? { media: <QuestionMedia question={question} /> }
            : {})}
          board={board()}
        />
      );
      field = fieldTeams((teamId, index) =>
        teamId === answer.teamId
          ? {
              status: timedOut ? (
                "ما لحقوا"
              ) : (
                <span>
                  {answer.answerMode === "match" ? "قالوا" : "اختاروا"}{" "}
                  <BidiText>{answer.submittedAnswer}</BidiText>
                </span>
              ),
              phone: (
                <DrawnPhone
                  slot={slotOf(teamId)}
                  state="wrong"
                  tilt={tilt(index)}
                />
              ),
            }
          : { status: "جاهم الدور", phone: watching(teamId, index) },
      );
      break;
    }
    case "won": {
      const winner = view.winningTeamId;
      title = <UnderlinedTitle text="3 على خط واحد!" />;
      subtitle = <BidiText>{`التحدي ${forTeam(nameOf(winner))}`}</BidiText>;
      center = (
        <XoCentre board={board({ winningLine: winningLineOf(view.board) })} />
      );
      field = fieldTeams((teamId, index) =>
        teamId === winner
          ? {
              status: "كفو!",
              phone: (
                <DrawnPhone
                  slot={slotOf(teamId)}
                  state="right"
                  tilt={tilt(index)}
                />
              ),
            }
          : { status: "حظ أوفر", phone: watching(teamId, index) },
      );
      break;
    }
    case "draw":
    case "exhausted": {
      title = (
        <UnderlinedTitle
          text={moment.kind === "draw" ? "تعادل!" : "خلصت الألغاز"}
        />
      );
      subtitle =
        moment.kind === "draw"
          ? "امتلت اللوحة وما أحد كمّلها"
          : MOVING_XO_CONTENT_EXHAUSTED_COPY;
      if (moment.kind === "exhausted") titleSize = "lg";
      center = <XoCentre board={board()} />;
      field = fieldTeams((teamId, index) => ({
        status: "ما فيه نقطة",
        phone: watching(teamId, index),
      }));
      break;
    }
    default: {
      title = (
        <>
          الدور على{" "}
          <UnderlinedWord tone="inherit">
            <bdi>{nameOf(view.activeTeamId)}</bdi>
          </UnderlinedWord>
        </>
      );
      subtitle = "نجهّز اللغز الجاي…";
      center = (
        <XoCentre
          board={board(ghost !== undefined ? { ghostCell: ghost } : {})}
        />
      );
      field = fieldTeams((teamId, index) => ({
        status: teamId === view.activeTeamId ? "جاهم الدور" : "ينتظرون",
        phone: watching(teamId, index),
      }));
    }
  }

  return (
    <LookStage
      glow={glow}
      data-testid="moving-xo-screen"
      data-moving-xo-phase={phase}
      data-moment={moment.kind}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={MOVING_XO_CHALLENGE_NAME}
        title={title}
        question={asking}
        titleSize={titleSize}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField columns teams={field} rayColor={rayColor} center={center} />
    </LookStage>
  );
}

/** The puzzle (if it has a picture or a clip) beside the board. */
function XoCentre({ media, board }: { media?: ReactNode; board: ReactNode }) {
  return (
    <div
      data-testid="moving-xo-centre"
      className="flex h-full w-full min-w-0 items-stretch justify-center gap-[22px]"
    >
      {media && (
        <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center pb-[22px] pt-4">
          {media}
        </div>
      )}
      <div className="relative my-4 min-w-0 flex-1">{board}</div>
    </div>
  );
}

/** A puzzle's picture in its card, or its clip; nothing for a text puzzle. */
export function QuestionMedia({
  question,
  className,
}: {
  question: MovingXoQuestionView;
  className?: string;
}) {
  const asset = question.media?.assets[0];
  if (!asset) return null;
  const src = getMediaUrl(asset.url);
  if (question.media?.type === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={asset.altText ?? "صورة اللغز"}
        data-testid="moving-xo-question-image"
        className={
          className ??
          "box-border block max-h-full max-w-full rounded-[28px] bg-[var(--look-cream)] object-contain p-3"
        }
      />
    );
  }
  if (question.media?.type === "audio") {
    return <MarhalaQuestionAudio url={asset.url} />;
  }
  if (question.media?.type === "video") {
    return (
      <video
        controls
        playsInline
        src={src}
        className="max-h-full max-w-full rounded-[24px] bg-black"
        data-testid="moving-xo-question-video"
      />
    );
  }
  return null;
}
