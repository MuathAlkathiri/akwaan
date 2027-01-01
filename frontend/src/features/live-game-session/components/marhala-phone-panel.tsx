"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { usePrefersReducedMotion } from "../hooks/use-marhala-turn-replay";
import { useVoiceInput } from "../hooks/use-voice-input";
import { useWaitingForNextQuestion } from "../hooks/use-recurring-question-transition";
import { voiceInputPolicy } from "../hooks/voice-eligibility";
import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import { countStartOnDevice } from "../match/components/stage/challenge-count";
import { ChallengePhoneCount } from "../match/components/stage/challenge-count-screens";
import {
  MARHALA_BANDS,
  MARHALA_CHALLENGE_NAME,
  MARHALA_DIFFICULTY_LABEL,
  MARHALA_DIFFICULTY_MS,
  MARHALA_FINISH_POSITION,
  MARHALA_QUESTION_MS,
  MARHALA_ROLL_MS,
  marhalaPositionOf,
  marhalaPromptText,
  readMarhalaView,
  type MarhalaDifficulty,
} from "../match/marhala.presentation";
import type { GameplayRuntimeSnapshot } from "../model";
import {
  marhalaCountWindow,
  marhalaCurrentBeat,
  marhalaBeatOnBoard,
  marhalaLevelStations,
  marhalaPromptTextOf,
  useMarhalaServerNow,
  useMarhalaTvSounds,
} from "./marhala-screen";
import { MarhalaBoard } from "../match/components/marhala-board";
import {
  QuestionLine,
  QuestionTitle,
} from "../match/components/stage/question-frame";
import { QuestionPlain } from "../match/components/stage/question-moments";
import { PlayerLine } from "../match/components/stage/player-badge";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { personPhrase } from "../match/person-phrases";
import { raceLevelLine, useOnePlayer } from "./button-lines";
import { MARHALA_RIVAL, marhalaRange, useMarhalaCopy } from "./marhala-copy";
import {
  MarhalaPhoneAsk,
  MarhalaPhoneChoose,
  MarhalaPhoneHanded,
  MarhalaPhoneLanded,
  MarhalaPhoneMissed,
  MarhalaPhoneRoll,
  MarhalaPhoneSent,
  MarhalaPhoneWatch,
} from "./marhala-phone-question";
import styles from "./marhala-phone.module.css";

/**
 * "المرحلة" on a player's phone (batch 5) — a controller, not a small board.
 *
 * The turn holder (the captain, or whoever the rotation reached) gets the
 * level choice, the question — a tap on a choice sends it at once — and, after
 * a right answer, «ارموا النرد». Teammates see the same screens without the
 * controls; the other team watches the TV. While the room's screen narrates a
 * resolved turn, the phones show where it left their team.
 *
 * In a game with no TV (`usePhonesOnly`) each phone also has what the room
 * would see: the board, the question while the other side answers it, the right
 * answer after it, and the other side's move.
 *
 * Authorization is the server's: a control exists only when this actor's own
 * `availableActions` holds the command and the projection says this phone
 * holds the turn.
 */
export function MarhalaPhonePanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  // One stable root for every state; `contents` keeps it out of the layout.
  const phase = runtime.modeState.phase;
  return (
    <div
      data-testid="marhala-phone"
      data-marhala-phase={typeof phase === "string" ? phase : undefined}
      className="contents"
    >
      <MarhalaPhonePanelBody runtime={runtime} />
    </div>
  );
}

function MarhalaPhonePanelBody({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { gameplayCommand, connection, snapshot } = useLiveSession();
  const participantId = useMobileParticipantId();
  const reducedMotion = usePrefersReducedMotion();
  const alone = Boolean(usePhonesOnly());
  const one = useOnePlayer();
  const copy = useMarhalaCopy();
  const [answer, setAnswer] = useState("");
  const [picked, setPicked] = useState<string>();
  const [sending, setSending] = useState<
    "choice" | "answer" | "roll" | undefined
  >();
  const answerInput = useRef<HTMLInputElement>(null);
  const view = useMemo(
    () => readMarhalaView(runtime.modeState),
    [runtime.modeState],
  );
  const round = runtime.activeRound;
  const remainingMs = useInteractionDeadline(
    view.deadlineAt,
    view.phase === "completed",
  );
  const { serverNowMs, anchorMs, receivedAtMs } = useMarhalaServerNow();
  const countWindow = marhalaCountWindow(view, serverNowMs);
  const beat = countWindow ? undefined : marhalaCurrentBeat(view, serverNowMs);
  const { onCountStep } = useMarhalaTvSounds({ enabled: alone, view, beat });
  const live = connection === "connected";
  const waitingForNext = useWaitingForNextQuestion();
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const holdsTurn = view.isActiveTeam && view.isAssignedActor;

  // Any authoritative move releases the guard and clears a typed answer.
  useEffect(() => {
    setAnswer("");
    setPicked(undefined);
    setSending(undefined);
  }, [runtime.runtimeId, round?.id, view.turnNumber, view.phase]);
  // A command the server refused moves nothing, so nothing above releases
  // the guard: let the phone try again after a few seconds.
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => setSending(undefined), 5_000);
    return () => clearTimeout(timer);
  }, [sending]);

  const options = view.questionOptions;
  const voiceAllowed =
    voiceInputPolicy(runtime.mode.key) === "transcript" && !options;
  const mayAnswer = can("submit-marhala-answer") && holdsTurn;
  const voice = useVoiceInput({
    enabled:
      voiceAllowed &&
      mayAnswer &&
      view.phase === "question" &&
      !beat &&
      !sending,
    connection,
    lifecycleKey: `${runtime.runtimeId}:${round?.id ?? ""}:${view.turnNumber}:${view.phase}`,
    onFinalTranscript: (text) => {
      setAnswer(text);
      answerInput.current?.focus();
    },
  });

  const send = (
    commandType: string,
    payload: Record<string, string | number | boolean | null> = {},
  ) =>
    gameplayCommand("gameplay-command", {
      roundId: round?.id,
      commandType,
      payload: {
        ...payload,
        // Proves this phone still holds the turn it was handed.
        ...(view.ownAssignmentSequence !== undefined
          ? { assignmentSequence: view.ownAssignmentSequence }
          : {}),
      },
    });

  const allTeams = snapshot?.teams ?? [];
  const teamName = (teamId?: string | null) =>
    allTeams.find((team) => team.id === teamId)?.name ?? "الفريق الثاني";
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, allTeams).slot;
  const ownTeamId =
    view.actorTeamId ??
    snapshot?.participants.find((entry) => entry.id === participantId)
      ?.teamId ??
    undefined;
  const holder = snapshot?.participants.find(
    (entry) => entry.id === view.assignedParticipantId,
  );
  const holderName = holder?.displayName ?? "زميلكم";
  const ownPosition = marhalaPositionOf(view, ownTeamId ?? "");
  const remainingFor = (position: number) =>
    Math.max(0, MARHALA_FINISH_POSITION - position);
  const timerOf = (windowMs: number) =>
    remainingMs !== undefined
      ? {
          seconds: Math.max(
            0,
            Math.min(Math.ceil(remainingMs / 1000), windowMs / 1000),
          ),
          fraction: Math.min(1, remainingMs / windowMs),
        }
      : undefined;
  const position = (
    <QuestionLine testId="marhala-phone-position">
      {copy.standing(ownPosition)}، باقي {remainingFor(ownPosition)} للنهاية
    </QuestionLine>
  );
  const teamIds = (
    view.teamIds.length >= 2 ? view.teamIds : allTeams.map((team) => team.id)
  ).slice(0, 2);
  const board = alone ? (
    <div className={styles.board}>
      <MarhalaBoard
        teams={teamIds.map((id) => ({ id, slot: slotOf(id) }))}
        {...(beat
          ? marhalaBeatOnBoard(view, beat)
          : {
              positions: view.positions,
              activeTeamId: view.activeTeamId,
              candidates: view.phase === "rolling" ? view.possibleLandings : [],
            })}
        reducedMotion={reducedMotion}
      />
    </div>
  ) : undefined;
  const mediaOf = (media: typeof view.media) => (media ? { media } : {});

  // ── The count before the first choice ────────────────────────────────────
  if (countWindow) {
    return (
      <ChallengePhoneCount
        title={MARHALA_CHALLENGE_NAME}
        startAt={countStartOnDevice(countWindow, anchorMs, receivedAtMs)}
        testId="marhala-phone-count"
        onStep={onCountStep}
      />
    );
  }

  if (view.phase === "completed") {
    return (
      <QuestionPlain testId="marhala-phone-completed">
        {alone ? "نحسب النتيجة..." : "النتيجة على الشاشة"}
      </QuestionPlain>
    );
  }

  const turnOf = (teamId: string) => (
    <bdi>{personPhrase("turn", teamName(teamId))}</bdi>
  );
  const watch = (
    teamId: string,
    more: Pick<
      Parameters<typeof MarhalaPhoneWatch>[0],
      "clock" | "question"
    > = {},
  ) => (
    <MarhalaPhoneWatch
      slot={slotOf(teamId)}
      title={turnOf(teamId)}
      position={position}
      board={board}
      {...more}
    />
  );

  // ── A resolved turn, while the room's screen narrates it ─────────────────
  if (beat) {
    const turn = beat.turn;
    const mine = turn.teamId === ownTeamId;
    // Only a phone with no TV is told what the room would read.
    if (!mine && !alone && beat.kind !== "miss") return watch(turn.teamId);
    const reveal = alone ? view.revealQuestion : undefined;
    const asked = marhalaPromptTextOf(reveal);
    const question = asked
      ? { question: { prompt: asked, ...mediaOf(reveal?.media) } }
      : {};
    if (beat.kind === "miss") {
      const timedOut =
        turn.resolvedBy === "timeout" &&
        !turn.submittedOptionId &&
        !turn.submittedAnswer;
      if (!mine) {
        const name = teamName(turn.teamId);
        return (
          <MarhalaPhoneHanded
            line={
              alone && timedOut ? copy.theyRanOut(name) : copy.theyMissed(name)
            }
            position={position}
            {...(alone ? { answer: turn.correctAnswer } : {})}
            {...question}
          />
        );
      }
      const said =
        reveal?.options?.find((option) => option.id === turn.submittedOptionId)
          ?.label ??
        turn.submittedAnswer ??
        undefined;
      return (
        <MarhalaPhoneMissed
          title={timedOut ? "خلص الوقت" : copy.stay}
          answer={turn.correctAnswer}
          {...question}
          {...(alone ? { picked: said, next: turnOf(view.activeTeamId) } : {})}
        />
      );
    }
    if (beat.kind === "dice" || beat.kind === "hop") {
      const rolled = turn.movement ?? 0;
      return (
        <MarhalaPhoneRoll
          mine={mine}
          title={mine ? copy.right : MARHALA_RIVAL.right}
          range={mine ? copy.rolled(rolled) : MARHALA_RIVAL.rolled(rolled)}
          shown={rolled}
          rolled={rolled}
          board={board}
          {...(alone ? { answer: turn.correctAnswer } : {})}
        />
      );
    }
    const to = beat.to;
    const left = remainingFor(to);
    const kind =
      to >= MARHALA_FINISH_POSITION
        ? "finish"
        : to > beat.base
          ? "up"
          : to < beat.base
            ? "down"
            : "plain";
    const done = kind === "finish";
    const landed = mine
      ? {
          title: done
            ? copy.finish
            : kind === "down"
              ? copy.back(to)
              : copy.at(to),
          line: done ? copy.finishLine : copy.left(left),
          stamp: done ? copy.arrived : copy.right,
        }
      : {
          title: done ? MARHALA_RIVAL.finish : MARHALA_RIVAL.at(to),
          line: done ? copy.standing(ownPosition) : MARHALA_RIVAL.left(left),
          stamp: MARHALA_RIVAL.right,
        };
    return (
      <MarhalaPhoneLanded
        mine={mine}
        kind={kind}
        {...landed}
        to={to}
        {...(kind === "up" || kind === "down" ? { from: beat.base } : {})}
        board={board}
        testId={
          !mine
            ? "marhala-phone-rival"
            : kind === "plain"
              ? "marhala-phone-moved"
              : kind === "down"
                ? "marhala-phone-down"
                : "marhala-phone-up"
        }
      />
    );
  }

  const clock = waitingForNext
    ? undefined
    : view.phase === "question"
      ? timerOf(MARHALA_QUESTION_MS)
      : view.phase === "rolling"
        ? timerOf(MARHALA_ROLL_MS)
        : view.phase === "difficulty-choice"
          ? timerOf(MARHALA_DIFFICULTY_MS)
          : undefined;
  const pending = view.pendingTurn;
  const rollRange =
    view.movementRanges[
      pending?.difficulty ?? view.selectedDifficulty ?? "medium"
    ];
  const rollAnswer = alone ? { answer: pending?.correctAnswer } : {};

  // ── The other team's turn ────────────────────────────────────────────────
  if (!view.isActiveTeam || !ownTeamId) {
    if (!alone) return watch(view.activeTeamId);
    if (view.phase === "rolling") {
      return (
        <MarhalaPhoneRoll
          mine={false}
          title={MARHALA_RIVAL.right}
          range={personPhrase("dice", teamName(view.activeTeamId))}
          shown={rollRange.max}
          board={board}
          clock={clock}
          {...rollAnswer}
        />
      );
    }
    return watch(view.activeTeamId, {
      clock,
      ...(view.phase === "question" && !waitingForNext
        ? {
            question: {
              prompt: marhalaPromptText(view),
              ...mediaOf(view.media),
              options: view.questionOptions,
            },
          }
        : {}),
    });
  }

  const holderLine = (text: string, testId = "marhala-phone-decides") => (
    <div data-testid={testId} className={styles.holder}>
      <PlayerLine avatarKey={holder?.avatarKey} slot={slotOf(ownTeamId)}>
        {text}
      </PlayerLine>
    </div>
  );

  if (view.phase === "difficulty-choice") {
    const mayChoose = can("choose-marhala-difficulty") && holdsTurn;
    const choose = (difficulty: string) => {
      if (!live || sending) return;
      setSending("choice");
      send("choose-marhala-difficulty", {
        difficulty: difficulty as MarhalaDifficulty,
      });
    };
    return (
      <MarhalaPhoneChoose
        clock={clock}
        position={position}
        board={board}
        levels={MARHALA_BANDS.map((band) => {
          const range = view.movementRanges[band.difficulty] ?? band;
          return {
            difficulty: band.difficulty,
            label: band.label,
            line: raceLevelLine(one, marhalaRange(range)),
            available: view.availableDifficulties.includes(band.difficulty),
            stations: marhalaLevelStations(ownPosition, range),
          };
        })}
        {...(mayChoose
          ? { onChoose: choose }
          : { holder: holderLine(personPhrase("decision", holderName)) })}
        disabled={!live || Boolean(sending)}
      />
    );
  }

  if (waitingForNext && view.phase === "question") {
    return (
      <QuestionPlain testId="marhala-phone-next-question">
        السؤال الجاي بعد لحظة…
      </QuestionPlain>
    );
  }

  if (view.phase === "question-pending") {
    return (
      <QuestionPlain testId="marhala-phone-pending">
        نجهّز السؤال…
      </QuestionPlain>
    );
  }

  if (view.phase === "rolling") {
    const mayRoll = can("roll-marhala-dice") && holdsTurn;
    return (
      <MarhalaPhoneRoll
        mine
        title={copy.right}
        range={copy.range(marhalaRange(rollRange))}
        shown={rollRange.max}
        board={board}
        clock={clock}
        {...rollAnswer}
        {...(mayRoll
          ? {
              onThrow: () => {
                if (!live || sending) return;
                setSending("roll");
                send("roll-marhala-dice");
              },
            }
          : {
              holder: holderLine(
                personPhrase("dice", holderName),
                "marhala-roll-holder",
              ),
            })}
        sending={sending === "roll"}
        disabled={!live || Boolean(sending)}
      />
    );
  }

  // The question. With no TV to look at, the sent answer stays where it is.
  if (mayAnswer && sending === "answer" && !alone) {
    return <MarhalaPhoneSent position={position} />;
  }
  const difficulty = view.selectedDifficulty;
  const level = difficulty
    ? `سؤال ${MARHALA_DIFFICULTY_LABEL[difficulty]}`
    : "السؤال";
  const pick = (optionId: string) => {
    if (!live || sending || !mayAnswer) return;
    setPicked(optionId);
    setSending("answer");
    send("submit-marhala-answer", { optionId });
  };
  const submitTyped = () => {
    if (!answer.trim() || !live || !mayAnswer || sending) return;
    setSending("answer");
    send("submit-marhala-answer", { answer: answer.trim() });
    if (!alone) setAnswer("");
  };
  const voiceNote: Partial<Record<string, string>> = {
    listening: copy.listening,
    processing: copy.understanding,
    "no-speech": copy.silence,
    "permission-denied": copy.micBlocked,
    error: copy.micFailed,
  };
  return (
    <MarhalaPhoneAsk
      clock={clock}
      line={
        mayAnswer ? (
          copy.ask(level)
        ) : (
          <>
            <QuestionTitle>{level}</QuestionTitle>
            {holderLine(personPhrase("turn", holderName))}
          </>
        )
      }
      prompt={marhalaPromptText(view)}
      {...mediaOf(view.media)}
      options={options}
      picked={picked}
      onPick={pick}
      disabled={!live || Boolean(sending) || !mayAnswer}
      typed={
        !options && mayAnswer
          ? {
              value: answer,
              onChange: setAnswer,
              onSubmit: submitTyped,
              sending: sending === "answer",
              inputRef: answerInput,
              ...(voiceAllowed && voice.state !== "unsupported"
                ? {
                    voice: {
                      state: voice.state,
                      disabled:
                        !live ||
                        Boolean(sending) ||
                        voice.state === "processing" ||
                        voice.state === "permission-denied",
                      onToggle: () =>
                        voice.state === "listening"
                          ? voice.stop("idle")
                          : voice.start(),
                      note: voiceNote[voice.state],
                    },
                  }
                : {}),
            }
          : undefined
      }
    />
  );
}
