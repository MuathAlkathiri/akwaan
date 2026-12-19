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
  marhalaPositionOf,
  marhalaPossibleLandings,
  marhalaPromptText,
  marhalaSteps,
  marhalaTileKind,
  readMarhalaView,
  type MarhalaDifficulty,
} from "../match/marhala.presentation";
import type { GameplayRuntimeSnapshot } from "../model";
import {
  marhalaCountWindow,
  marhalaCurrentBeat,
  marhalaDiceLine,
  useMarhalaServerNow,
} from "./marhala-screen";
import {
  MarhalaQuestionAudio,
  MarhalaQuestionImage,
} from "./marhala-question-media";
import {
  MarhalaHolderLine,
  MarhalaPhoneAnswer,
  MarhalaPhoneLevel,
  MarhalaPhoneMoved,
  MarhalaPhoneThrow,
  MarhalaPhoneWait,
  MarhalaTypedAnswer,
} from "./marhala-phone-screen";
import { RyoPhoneWaiting } from "./ryo-phone-screen";
import { personPhrase } from "../match/person-phrases";

const VOICE_NOTE: Partial<Record<string, string>> = {
  listening: "نسمعكم…",
  processing: "لحظة، نفهم اللي قلتوه…",
  "no-speech": "ما سمعنا شي، جربوا مرة ثانية أو اكتبوها.",
  "permission-denied": "المايك مقفل، اكتبوا الإجابة.",
  error: "ما قدرنا نسمع، اكتبوا الإجابة.",
};

/**
 * "المرحلة" on a player's phone (batch 5) — a controller, not a small board.
 *
 * The turn holder (the captain, or whoever the rotation reached) gets the
 * level choice, the question — a tap on a choice sends it at once — and, after
 * a right answer, «ارموا النرد». Teammates see the same screens without the
 * controls; the other team watches the TV. While the room's screen narrates a
 * resolved turn, the phones show where it left their team.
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
  const [answer, setAnswer] = useState("");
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
  const live = connection === "connected";
  const waitingForNext = useWaitingForNextQuestion();
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const holdsTurn = view.isActiveTeam && view.isAssignedActor;

  // Any authoritative move releases the guard and clears a typed answer.
  useEffect(() => {
    setAnswer("");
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
  const waitFor = (teamId: string) => (
    <MarhalaPhoneWait
      slot={slotOf(teamId)}
      title={<bdi>{personPhrase("turn", teamName(teamId))}</bdi>}
      position={ownPosition}
      remaining={remainingFor(ownPosition)}
    />
  );

  // ── The count before the first choice ────────────────────────────────────
  if (countWindow) {
    return (
      <ChallengePhoneCount
        title={MARHALA_CHALLENGE_NAME}
        startAt={countStartOnDevice(countWindow, anchorMs, receivedAtMs)}
        testId="marhala-phone-count"
      />
    );
  }

  if (view.phase === "completed") {
    return (
      <RyoPhoneWaiting testId="marhala-phone-completed">
        النتيجة على الشاشة
      </RyoPhoneWaiting>
    );
  }

  // ── A resolved turn, while the room's screen narrates it ─────────────────
  if (beat) {
    const turn = beat.turn;
    if (turn.teamId !== ownTeamId) {
      return beat.kind === "miss" ? (
        <MarhalaPhoneWait
          slot={slotOf(ownTeamId)}
          title="جاكم الدور"
          line={<bdi>{`${teamName(turn.teamId)} غلطوا`}</bdi>}
          position={ownPosition}
          remaining={remainingFor(ownPosition)}
          testId="marhala-phone-next"
        />
      ) : (
        waitFor(turn.teamId)
      );
    }
    if (beat.kind === "miss") {
      const timedOut =
        turn.resolvedBy === "timeout" &&
        !turn.submittedOptionId &&
        !turn.submittedAnswer;
      return (
        <MarhalaPhoneMoved
          kind="miss"
          title={timedOut ? "خلص الوقت" : "ما تتحركون"}
          line={
            turn.correctAnswer ? (
              <>
                الجواب <bdi>{turn.correctAnswer}</bdi>
              </>
            ) : (
              "الدور راح للفريق الثاني"
            )
          }
          testId="marhala-phone-wrong"
        />
      );
    }
    if (beat.kind === "dice" || beat.kind === "hop") {
      return (
        <MarhalaPhoneThrow
          range={view.movementRanges[turn.difficulty]}
          rolled={turn.movement ?? 0}
          sending={false}
          disabled
          reducedMotion={reducedMotion}
        />
      );
    }
    const to = beat.to;
    const remaining = remainingFor(to);
    if (to >= MARHALA_FINISH_POSITION) {
      return (
        <MarhalaPhoneMoved
          kind="finish"
          to={to}
          title="وصلتوا النهاية!"
          line="التحدي لكم"
          testId="marhala-phone-up"
        />
      );
    }
    if (to > beat.base) {
      return (
        <MarhalaPhoneMoved
          kind="up"
          from={beat.base}
          to={to}
          title={`صرتوا على ${to}`}
          line={`باقي لكم ${marhalaSteps(remaining)}`}
          testId="marhala-phone-up"
        />
      );
    }
    if (to < beat.base) {
      return (
        <MarhalaPhoneMoved
          kind="down"
          from={beat.base}
          to={to}
          title={`رجعتوا لـ ${to}`}
          line={`باقي لكم ${marhalaSteps(remaining)}`}
          testId="marhala-phone-down"
        />
      );
    }
    return (
      <MarhalaPhoneMoved
        kind="plain"
        to={to}
        title={`صرتوا على ${to}`}
        line={`باقي لكم ${marhalaSteps(remaining)}`}
      />
    );
  }

  // ── The other team's turn ────────────────────────────────────────────────
  if (!view.isActiveTeam || !ownTeamId) return waitFor(view.activeTeamId);

  const holderLine = (text: string) => (
    <MarhalaHolderLine
      avatarKey={holder?.avatarKey}
      slot={slotOf(ownTeamId)}
      text={text}
    />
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
    const timer = timerOf(MARHALA_DIFFICULTY_MS);
    return (
      <MarhalaPhoneLevel
        {...(timer ? { timer } : {})}
        position={ownPosition}
        remaining={remainingFor(ownPosition)}
        levels={MARHALA_BANDS.map((band) => {
          const range = view.movementRanges[band.difficulty] ?? band;
          return {
            difficulty: band.difficulty,
            label: band.label,
            dice: marhalaDiceLine(range),
            available: view.availableDifficulties.includes(band.difficulty),
            stations: marhalaPossibleLandings(ownPosition, range).map(
              (position) => {
                const kind = marhalaTileKind(position);
                return {
                  position,
                  kind:
                    kind === "boost" ? "up" : kind === "trap" ? "down" : "plain",
                } as const;
              },
            ),
          };
        })}
        {...(mayChoose ? { onChoose: choose } : {})}
        disabled={!live || Boolean(sending)}
        {...(!mayChoose
          ? { holderLine: holderLine(personPhrase("decision", holderName)) }
          : {})}
      />
    );
  }

  if (waitingForNext && view.phase === "question") {
    return (
      <RyoPhoneWaiting testId="marhala-phone-next-question">
        السؤال الجاي بعد لحظة…
      </RyoPhoneWaiting>
    );
  }

  if (view.phase === "question-pending") {
    return (
      <RyoPhoneWaiting testId="marhala-phone-pending">
        نجهّز السؤال…
      </RyoPhoneWaiting>
    );
  }

  if (view.phase === "rolling") {
    const mayRoll = can("roll-marhala-dice") && holdsTurn;
    const pending = view.pendingTurn;
    const difficulty = pending?.difficulty ?? view.selectedDifficulty ?? "medium";
    return (
      <MarhalaPhoneThrow
        range={view.movementRanges[difficulty]}
        {...(mayRoll
          ? {
              onThrow: () => {
                if (!live || sending) return;
                setSending("roll");
                send("roll-marhala-dice");
              },
            }
          : { holderLine: holderLine(personPhrase("dice", holderName)) })}
        sending={sending === "roll"}
        disabled={!live || Boolean(sending)}
        reducedMotion={reducedMotion}
      />
    );
  }

  // The question.
  if (mayAnswer && sending === "answer") {
    return (
      <MarhalaPhoneWait
        slot={slotOf(ownTeamId)}
        title="وصلت إجابتكم"
        position={ownPosition}
        remaining={remainingFor(ownPosition)}
        testId="marhala-phone-submitted"
      />
    );
  }
  const difficulty = view.selectedDifficulty;
  const timer = timerOf(MARHALA_QUESTION_MS);
  const media = view.media;
  const mediaNode =
    media?.type === "image" && media.url ? (
      <MarhalaQuestionImage url={media.url} altText={media.altText} />
    ) : media?.type === "audio" && media.url ? (
      <MarhalaQuestionAudio url={media.url} />
    ) : undefined;
  const pick = (optionId: string) => {
    if (!live || sending || !mayAnswer) return;
    setSending("answer");
    send("submit-marhala-answer", { optionId });
  };
  const submitTyped = () => {
    if (!answer.trim() || !live || !mayAnswer || sending) return;
    setSending("answer");
    send("submit-marhala-answer", { answer: answer.trim() });
    setAnswer("");
  };
  return (
    <MarhalaPhoneAnswer
      {...(timer ? { timer } : {})}
      levelLabel={
        difficulty ? `سؤال ${MARHALA_DIFFICULTY_LABEL[difficulty]}` : "السؤال"
      }
      line={
        mayAnswer ? "جاوبوا صح وارموا النرد" : holderLine(personPhrase("turn", holderName))
      }
      prompt={marhalaPromptText(view)}
      {...(mediaNode ? { media: mediaNode } : {})}
      {...(options ? { options } : {})}
      {...(mayAnswer ? { onPick: pick } : {})}
      disabled={!live || Boolean(sending)}
      {...(!options && mayAnswer
        ? {
            typed: (
              <MarhalaTypedAnswer
                value={answer}
                onChange={setAnswer}
                onSubmit={submitTyped}
                disabled={!live || Boolean(sending)}
                inputRef={answerInput}
                {...(voiceAllowed && voice.state !== "unsupported"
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
                        ...(VOICE_NOTE[voice.state]
                          ? { note: VOICE_NOTE[voice.state] }
                          : {}),
                      },
                    }
                  : {})}
              />
            ),
          }
        : {})}
    />
  );
}
