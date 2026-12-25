"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { authoredText } from "../authored-text";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useWaitingForNextQuestion } from "../hooks/use-recurring-question-transition";
import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import { ChallengePhoneCount } from "../match/components/stage/challenge-count-screens";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerLine } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  MOVING_XO_CHALLENGE_NAME,
  MOVING_XO_CONTENT_EXHAUSTED_COPY,
  MOVING_XO_PLACEMENT_MS,
  MOVING_XO_QUESTION_MS,
  keptInPlace,
  movingMarkCell,
  readMovingXoView,
  winningLineOf,
  type MovingXoLastAnswer,
  type MovingXoQuestionView,
} from "../match/moving-xo.presentation";
import { UnderlinedTitle } from "../match/components/underlined-title";
import { movingXoMoment } from "../match/moving-xo-moment";
import { personPhrase } from "../match/person-phrases";
import type { GameplayRuntimeSnapshot } from "../model";
import { Stamp } from "./marhala-phone-screen";
import { MovingXoBoard } from "./moving-xo-board";
import { QuestionMedia } from "./moving-xo-screen";
import styles from "./moving-xo-phone.module.css";
import { PHONE_FIELD, PHONE_GOLD, PHONE_TITLE } from "./phone-look";

const ANSWER_COMMAND = "submit-moving-xo-answer";
const PLACE_COMMAND = "place-moving-xo-mark";

/**
 * «إكس أو المتحرك» on a phone (reference XoPhoneAnswer, XoPhonePlace,
 * XoPhoneWait), under the shared frame's header.
 *
 * The turn holder (captain, or the rotation) answers — one tap on a choice
 * sends it — and, if right, taps a free cell, which places the mark at once.
 * With three marks down, the one about to move may be tapped too: it stays.
 * Teammates see the same screen without the buttons and who is acting. The
 * other team watches the board and thinks about its next move.
 *
 * A wrong answer, or a clock that ran out, hands the turn over on the server
 * at once. Both teams' phones say so first, for as long as the room's screen
 * does (`movingXoMoment`), and only then move on. So do they for a mark kept in
 * place: the board looks the same after it, so only words can tell it happened.
 */
export function MovingXoPhonePanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const nowMs = useLiveSessionClock();
  const participantId = useMobileParticipantId();
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState<"answer" | "placement">();
  const answerInput = useRef<HTMLInputElement>(null);
  const view = useMemo(
    () =>
      readMovingXoView(runtime.modeState as unknown as Record<string, unknown>),
    [runtime.modeState],
  );
  // A move already played when this phone opened: it is drawn landed.
  const openedOn = useRef(view.lastMove?.resolvedAt);
  const openedLocked = useRef(view.decisivePhase);
  const waitingForNext = useWaitingForNextQuestion();
  const phase = waitingForNext ? "question-pending" : view.phase;
  const terminal = phase === "completed";
  const remainingMs = useInteractionDeadline(
    phase === "answering" || phase === "placement"
      ? view.deadlineAt
      : undefined,
    terminal,
  );
  const teams = snapshot?.teams ?? [];
  const can = (command: string) =>
    runtime.availableActions.includes(`mode:${command}`);
  const me = snapshot?.participants.find(
    (person) => person.id === participantId,
  );
  const ownTeamId = me?.teamId ?? undefined;
  // The server offers the turn's commands only to the active team's phones.
  const ownActive =
    can(ANSWER_COMMAND) ||
    can(PLACE_COMMAND) ||
    (Boolean(ownTeamId) && ownTeamId === view.activeTeamId);
  // The server offers the commands to the whole active team; of those phones,
  // only the one holding the turn acts. The rest see the same screen, locked.
  const mayAnswer =
    phase === "answering" && can(ANSWER_COMMAND) && view.isAssignedActor;
  const mayPlace =
    phase === "placement" && can(PLACE_COMMAND) && view.isAssignedActor;
  const holder = snapshot?.participants.find(
    (person) => person.id === view.assignedParticipantId,
  );
  const live = connection === "connected";

  // «3، 2، 1، يلا!» before the first puzzle, on the server's clock.
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    phase === "answering" && serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: view.visibleFrom, serverNowMs })
      : undefined;
  // The same beat the room's screen draws, so both change together.
  const moment = movingXoMoment({
    view,
    phase,
    serverNowMs,
    counting: Boolean(countWindow),
  });
  const missed = moment.kind === "wrong" ? moment.answer : undefined;
  const kept =
    (moment.kind === "move" || moment.kind === "final") &&
    keptInPlace(moment.move)
      ? moment.move
      : undefined;
  const typing =
    mayAnswer && !missed && !kept && view.question?.answerMode === "match";

  // Pending feedback is local only. Any authoritative move releases it.
  useEffect(() => {
    setSending(undefined);
    setAnswer("");
  }, [
    runtime.runtimeId,
    runtime.revision,
    phase,
    view.question?.contentItemId,
  ]);
  useEffect(() => {
    if (typing) answerInput.current?.focus();
  }, [typing, view.question?.contentItemId]);

  const send = (
    commandType: string,
    payload: Record<string, string | number | boolean | null>,
  ) =>
    gameplayCommand("gameplay-command", {
      roundId: runtime.activeRound?.id,
      commandType,
      payload: {
        ...payload,
        // Proves this phone still holds the turn it was handed.
        ...(view.ownAssignmentSequence !== undefined
          ? { assignmentSequence: view.ownAssignmentSequence }
          : {}),
      },
    });
  const submitText = () => {
    if (!mayAnswer || !live || sending || !answer.trim()) return;
    setSending("answer");
    send(ANSWER_COMMAND, { answer: answer.trim() });
  };
  const submitOption = (optionId: string) => {
    if (!mayAnswer || !live || sending) return;
    setSending("answer");
    send(ANSWER_COMMAND, { optionId });
  };
  // One tap is the move: no confirm step in a ten-second window.
  const place = (cell: number) => {
    if (!mayPlace || !live || sending || !view.legalCells.includes(cell))
      return;
    setSending("placement");
    send(PLACE_COMMAND, { cell });
  };

  if (countWindow) {
    return (
      <ChallengePhoneCount
        title={MOVING_XO_CHALLENGE_NAME}
        startAt={countStartOnDevice(
          countWindow,
          serverAnchorMs,
          snapshotReceivedAtMs,
        )}
        testId="moving-xo-phone-count"
      />
    );
  }

  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, teams).slot;
  const nameOf = (teamId?: string | null) =>
    teams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const ghost = movingMarkCell({ ...view, phase });
  const limitMs =
    phase === "placement" ? MOVING_XO_PLACEMENT_MS : MOVING_XO_QUESTION_MS;
  const shownMs =
    remainingMs !== undefined ? Math.min(limitMs, remainingMs) : undefined;
  const timer =
    shownMs !== undefined ? (
      <span data-testid="moving-xo-timer" className="contents">
      <RingTimer
        seconds={Math.max(0, Math.ceil(shownMs / 1000))}
        fraction={Math.min(1, shownMs / limitMs)}
        size="phone-sm"
        urgentFrom={5}
      />
      </span>
    ) : null;
  const holderLine = (prefix: string) =>
    !holder ? (
      <span className="font-play text-[20px] font-bold">{`${prefix} زميلكم`}</span>
    ) : (
      <PlayerLine
        avatarKey={holder.avatarKey}
        slot={slotOf(view.activeTeamId)}
        size={40}
        className="font-play text-[20px] font-bold"
      >
        <bdi>{`${prefix} ${holder.displayName}`}</bdi>
      </PlayerLine>
    );

  if (terminal) {
    const won = view.outcome === "win";
    return (
      <XoPhoneWait
        testId="moving-xo-phone-terminal"
        title={
          won
            ? view.winningTeamId === ownTeamId
              ? "فزتوا!"
              : `فاز ${nameOf(view.winningTeamId)}`
            : view.outcome === "draw"
              ? "تعادل!"
              : "خلصت الألغاز"
        }
        line={
          won
            ? "3 على خط واحد"
            : view.outcome === "draw"
              ? "امتلت اللوحة وما أحد كمّلها"
              : MOVING_XO_CONTENT_EXHAUSTED_COPY
        }
        board={
          <MovingXoBoard
            board={view.board}
            teams={teams}
            locked={view.decisivePhase}
            lockedStill={openedLocked.current}
            winningLine={won ? winningLineOf(view.board) : []}
          />
        }
      />
    );
  }

  if (missed) {
    return ownTeamId === missed.teamId ? (
      <XoPhoneWrong answer={missed} nextTeamName={nameOf(view.activeTeamId)} />
    ) : (
      <XoPhoneHanded
        answer={missed}
        teamName={nameOf(missed.teamId)}
        slot={slotOf(ownTeamId ?? view.activeTeamId)}
        title={
          ownTeamId ? (
            "جاكم الدور"
          ) : (
            <bdi>{personPhrase("turn", nameOf(view.activeTeamId))}</bdi>
          )
        }
      />
    );
  }

  if (kept) {
    return (
      <XoPhoneWait
        testId="moving-xo-phone-kept"
        title={
          ownTeamId === kept.teamId
            ? "علامتكم ثابتة مكانها!"
            : "ثبّتوا علامتهم!"
        }
        line={
          ownTeamId === view.activeTeamId ? (
            "جاكم الدور"
          ) : (
            <bdi>{personPhrase("turn", nameOf(view.activeTeamId))}</bdi>
          )
        }
        board={
          <MovingXoBoard
            board={view.board}
            teams={teams}
            locked={view.decisivePhase}
            lockedStill={openedLocked.current}
            move={{
              to: kept.cell,
              from: kept.fromCell,
              still: kept.resolvedAt === openedOn.current,
            }}
          />
        }
      />
    );
  }

  if (ownActive && phase === "answering" && view.question) {
    return (
      <XoPhoneAnswer
        question={view.question}
        timer={timer}
        actions={
          mayAnswer ? (
            view.question.answerMode === "multiple_choice" ? (
              <div
                data-testid="moving-xo-options"
                className="grid w-full grid-cols-2 gap-x-3.5 gap-y-[min(1.8dvh,14px)]"
              >
                {view.question.options.map((option) => {
                  const label = authoredText(option.label);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      data-testid={`moving-xo-option-${option.id}`}
                      disabled={!live || Boolean(sending)}
                      onClick={() => submitOption(option.id)}
                      className={cn(
                        "box-border h-[clamp(48px,10.8dvh,84px)] min-w-0 rounded-[22px] bg-[var(--look-lavender-soft)] px-2 font-question font-bold leading-tight text-[color:var(--look-ink)] transition-[transform,background-color] active:scale-[0.98] active:bg-[var(--look-gold)] disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100",
                        label.length <= 3
                          ? "text-[36px]"
                          : label.length <= 14
                            ? "text-[22px]"
                            : "text-[18px]",
                      )}
                    >
                      <BidiText>{label}</BidiText>
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                data-testid="moving-xo-answer-form"
                className="flex w-full flex-col gap-[min(1.8dvh,14px)]"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitText();
                }}
              >
                <label>
                  <span className="sr-only">الإجابة</span>
                  <input
                    ref={answerInput}
                    type="text"
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    autoComplete="off"
                    enterKeyHint="send"
                    placeholder="اكتب جوابكم"
                    data-testid="moving-xo-answer-input"
                    className={cn(PHONE_FIELD, "h-[clamp(48px,9.2dvh,72px)] text-[23px]")}
                  />
                </label>
                <button
                  type="submit"
                  data-testid="moving-xo-answer-submit"
                  disabled={!answer.trim() || !live || Boolean(sending)}
                  className={cn(PHONE_GOLD, "h-[clamp(48px,9.7dvh,76px)] text-[28px]")}
                >
                  {sending ? "نرسل…" : "أرسل الجواب"}
                </button>
                {sending === "answer" && (
                  <span data-testid="moving-xo-answer-pending" className="sr-only">
                    نرسل جوابكم
                  </span>
                )}
              </form>
            )
          ) : (
            <div data-testid="moving-xo-phone-coaching" data-watch-only="true">
              {holderLine("القرار عند")}
            </div>
          )
        }
      />
    );
  }

  if (ownActive && phase === "placement") {
    // The server decides whether the mark about to move may be kept.
    const mayKeep = ghost !== undefined && view.legalCells.includes(ghost);
    return (
      <PhoneFrameBody className={styles.frame}>
        <XoPhoneTop timer={timer} title="صح عليكم!" big />
        <main
          data-testid="moving-xo-phone-place"
          className={cn(
            styles.place,
            "box-border flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1.8dvh,14px)] text-center",
          )}
        >
          <h1 className={cn(PHONE_TITLE, "my-auto text-[33px] leading-[46px]")}>
            <UnderlinedTitle text="وين تحطونها؟" />
          </h1>
          <div
            className={cn(
              styles.board,
              "h-[min(47.3dvh,354px)] w-[354px] max-w-full",
            )}
          >
            <MovingXoBoard
              board={view.board}
              teams={teams}
              tile="lavender"
              locked={view.decisivePhase}
              lockedStill={openedLocked.current}
              goldCells={view.legalCells.length ? view.legalCells : openCells(view.board.cells)}
              {...(ghost !== undefined ? { ghostCell: ghost } : {})}
              label={
                mayKeep
                  ? "لوحة إكس أو، مربع فاضي أو العلامة القديمة مكانها"
                  : "لوحة إكس أو، اضغط على مكان فاضي"
              }
              {...(mayPlace
                ? { onPlace: place, disabled: !live || Boolean(sending) }
                : {})}
            />
          </div>
          {mayPlace ? (
            <p className="m-0 mt-auto pt-[min(1.8dvh,14px)] font-play text-[19px] leading-[30px] text-[color:var(--look-on-soft)] [text-wrap:balance]">
              {sending === "placement"
                ? <span data-testid="moving-xo-placement-pending">نحط علامتكم…</span>
                : view.decisivePhase
                  ? "اضغطوا على مكان فاضي، وعلامتكم تثبت فيه"
                  : mayKeep
                    ? "حطوها في مربع فاضي، أو ثبّتوها مكانها"
                    : ghost !== undefined
                      ? "اضغطوا على مكان فاضي، وعلامتكم القديمة تنتقل له"
                      : "اضغطوا على مكان فاضي"}
            </p>
          ) : (
            <div
              data-testid="moving-xo-phone-coaching"
              data-watch-only="true"
              className="mt-auto pt-[min(1.8dvh,14px)]"
            >
              {holderLine("القرار عند")}
            </div>
          )}
        </main>
      </PhoneFrameBody>
    );
  }

  // The other team, or anyone between turns: the board and whose turn it is.
  return (
    <XoPhoneWait
      testId="moving-xo-phone-waiting"
      title={
        ownActive ? (
          "الدور عليكم"
        ) : (
          <>
            الدور على <bdi>{nameOf(view.activeTeamId)}</bdi>
          </>
        )
      }
      line={ownActive ? "نجهّز لغزكم…" : "فكروا في حركتكم الجاية"}
      board={
        <MovingXoBoard
          board={view.board}
          teams={teams}
          locked={view.decisivePhase}
          lockedStill={openedLocked.current}
          {...(ghost !== undefined ? { ghostCell: ghost } : {})}
        />
      }
    />
  );
}

function openCells(cells: ReadonlyArray<string | null>): number[] {
  return cells.flatMap((owner, cell) => (owner ? [] : [cell]));
}

/** The row under the header: the clock and what it is for. */
function XoPhoneTop({
  timer,
  title,
  big = false,
}: {
  timer: ReactNode;
  title: string;
  big?: boolean;
}) {
  return (
    <div className="flex items-center gap-3.5 px-[18px] pt-1">
      {timer}
      <strong
        className={cn(
          "min-w-0 flex-1",
          big
            ? cn(PHONE_TITLE, "text-[30px] leading-[42px]")
            : "font-play text-[21px] font-bold leading-[32px]",
        )}
      >
        {title}
      </strong>
    </div>
  );
}

/** XoPhoneAnswer: the clock, the puzzle, and the choices (or who answers). */
function XoPhoneAnswer({
  question,
  timer,
  actions,
}: {
  question: MovingXoQuestionView;
  timer: ReactNode;
  actions: ReactNode;
}) {
  const image = question.media?.type === "image" && question.media.assets[0];
  return (
    <PhoneFrameBody className={styles.frame}>
      <XoPhoneTop timer={timer} title="جاوبوا صح والعبوا حركتكم" />
      <main
        data-testid="moving-xo-phone-answer"
        className={cn(
          styles.answer,
          "box-border flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1.8dvh,14px)]",
        )}
      >
        {question.media && question.media.type !== "none" && (
          <div className={cn(styles.media, "flex min-h-0 justify-center")}>
            <QuestionMedia
              question={question}
              {...(image
                ? {
                    className:
                      cn(
                      styles.picture,
                      "box-border block size-[min(40dvh,312px)] rounded-[24px] bg-white object-contain p-2",
                    ),
                  }
                : {})}
            />
          </div>
        )}
        <h1
          data-testid="moving-xo-prompt"
          className="my-auto py-[min(1dvh,8px)] text-center font-question text-[22px] font-bold leading-[34px] [text-wrap:balance]"
        >
          <BidiText>{authoredText(question.prompt, "اللغز جاهز")}</BidiText>
        </h1>
        <div className={cn(styles.press, "flex w-full justify-center")}>
          {actions}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/** «الجواب ج», the word the room's screen uses. */
function RightAnswer({ answer }: { answer: string }) {
  return (
    <>
      الجواب{" "}
      <strong className="text-[color:var(--look-ink)]">
        <BidiText>{answer}</BidiText>
      </strong>
    </>
  );
}

/**
 * The team that missed: «غلط!» (or the clock), what was sent, the right
 * answer, and whose turn it is now. No board: that is what a right answer
 * opens.
 */
function XoPhoneWrong({
  answer,
  nextTeamName,
}: {
  answer: MovingXoLastAnswer;
  nextTeamName: string;
}) {
  const timedOut = answer.submittedAnswer === "";
  return (
    <PhoneFrameBody>
      <main
        data-testid="moving-xo-phone-wrong"
        data-timed-out={timedOut || undefined}
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(2.6dvh,20px)] overflow-hidden px-[18px] pb-[min(3.8dvh,30px)] pt-[min(1.5dvh,12px)] text-center"
      >
        <Stamp tone="coral" size={44}>
          {timedOut ? "خلص الوقت!" : "غلط!"}
        </Stamp>
        <h1 className="m-0 mt-[min(1.3dvh,10px)] max-w-full break-words font-play text-[30px] font-bold leading-[44px] [text-wrap:balance]">
          {timedOut ? (
            "ما وصلنا جوابكم"
          ) : (
            <>
              {answer.answerMode === "match" ? "قلتوا" : "اخترتوا"}{" "}
              <BidiText>{answer.submittedAnswer}</BidiText>
            </>
          )}
        </h1>
        {answer.correctAnswer && (
          <p className="m-0 max-w-full break-words font-play text-[24px] leading-[36px] text-[color:var(--look-on-soft)]">
            <RightAnswer answer={answer.correctAnswer} />
          </p>
        )}
        <p className="m-0 font-play text-[20px] leading-[31px] text-[color:var(--look-on-soft)]">
          <bdi>{personPhrase("turn", nextTeamName)}</bdi>
        </p>
      </main>
    </PhoneFrameBody>
  );
}

/** The other team, for the same beat: they missed, and the turn is here. */
function XoPhoneHanded({
  answer,
  teamName,
  slot,
  title,
}: {
  answer: MovingXoLastAnswer;
  teamName: string;
  slot: TeamSlot;
  title: ReactNode;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="moving-xo-phone-handed"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.8dvh,14px)] px-[18px] pb-[min(3.8dvh,30px)] pt-[min(1.5dvh,12px)] text-center"
      >
        <span className="block h-[min(16.7dvh,130px)] w-[120px]">
          <TeamMascot slot={slot} className="size-full" />
        </span>
        <h1 className={cn(PHONE_TITLE, "max-w-full text-[36px] leading-[50px]")}>
          {title}
        </h1>
        <p className="m-0 font-play text-[20px] leading-[31px] text-[color:var(--look-on-soft)]">
          <bdi>
            {answer.submittedAnswer === ""
              ? `${teamName} خلص وقتهم`
              : `${teamName} غلطوا`}
          </bdi>
        </p>
        {answer.correctAnswer && (
          <p className="m-0 max-w-full break-words font-play text-[20px] leading-[31px] text-[color:var(--look-on-soft)]">
            <RightAnswer answer={answer.correctAnswer} />
          </p>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** XoPhoneWait: lavender, whose turn it is, and the board. */
function XoPhoneWait({
  title,
  line,
  board,
  testId,
}: {
  title: ReactNode;
  line: ReactNode;
  board: ReactNode;
  testId: string;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid={testId}
        className={cn(
          styles.wait,
          "box-border flex flex-1 flex-col items-center justify-center px-[18px] pb-[min(3.8dvh,30px)] pt-[min(1.5dvh,12px)] text-center",
        )}
      >
        <h1 className={cn(PHONE_TITLE, "text-[34px] leading-[47px]")}>
          {title}
        </h1>
        <span className="mb-[min(3.3dvh,26px)] mt-1 font-play text-[20px] leading-[31px] text-[color:var(--look-on-soft)] [text-wrap:balance]">
          {line}
        </span>
        <div
          className={cn(
            styles.board,
            "h-[min(38.7dvh,300px)] w-[300px] max-w-full",
          )}
        >
          {board}
        </div>
      </main>
    </PhoneFrameBody>
  );
}
