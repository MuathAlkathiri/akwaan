"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useShowsQuestion } from "../far/far-view";
import { BidiText } from "@/components/akwaan/bidi-text";
import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { authoredText } from "../authored-text";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useWaitingForNextQuestion } from "../hooks/use-recurring-question-transition";
import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import { ChallengePhoneCount } from "../match/components/stage/challenge-count-screens";
import { PlayerLine } from "../match/components/stage/player-badge";
import { QuestionAnswers } from "../match/components/stage/question-answers";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionMedia as FrameMedia,
  QuestionPicture,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionStamp,
  QuestionTile,
  QuestionTiles,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
  useRivalSlot,
} from "../match/components/stage/question-frame";
import {
  MOVING_XO_CHALLENGE_NAME,
  MOVING_XO_PLACEMENT_MS,
  MOVING_XO_QUESTION_MS,
  keptInPlace,
  movingMarkCell,
  readMovingXoView,
  winningLineOf,
  type MovingXoLastAnswer,
  type MovingXoQuestionView,
} from "../match/moving-xo.presentation";
import { movingXoMoment } from "../match/moving-xo-moment";
import { personPhrase } from "../match/person-phrases";
import type { GameplayRuntimeSnapshot } from "../model";
import { useButtonLines } from "./button-lines";
import { MovingXoBoard } from "./moving-xo-board";
import { QuestionMedia } from "./moving-xo-screen";
import { useMovingXoCopy } from "./moving-xo-copy";
import styles from "./moving-xo-phone.module.css";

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
  // No TV: whoever waits reads the rival's puzzle here too.
  const alone = usePhonesOnly();
  // A far player's phone, with no copy of the TV over it, shows the puzzle too.
  const farShows = useShowsQuestion();
  const copy = useMovingXoCopy();
  const lines = useButtonLines();
  const [picked, setPicked] = useState<string>();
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
    setPicked(undefined);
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
    setPicked(optionId);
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
        <SeamRing
          seconds={Math.max(0, Math.ceil(shownMs / 1000))}
          fraction={Math.min(1, shownMs / limitMs)}
          urgentFrom={5}
        />
      </span>
    ) : null;
  const holderLine = (prefix: string) =>
    !holder ? (
      <span className={styles.holder ?? ""}>{`${prefix} زميلكم`}</span>
    ) : (
      <PlayerLine
        avatarKey={holder.avatarKey}
        slot={slotOf(view.activeTeamId)}
        size={40}
        className={styles.holder ?? ""}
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
              ? copy.won
              : copy.lost(nameOf(view.winningTeamId))
            : view.outcome === "draw"
              ? "تعادل!"
              : "خلصت الألغاز"
        }
        line={
          won
            ? "3 على خط واحد"
            : view.outcome === "draw"
              ? "امتلت اللوحة وما أحد كمّلها"
              : copy.exhausted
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
            copy.yourTurn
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
            ? copy.keptMine
            : copy.keptTheirs
        }
        line={
          ownTeamId === view.activeTeamId ? (
            copy.yourTurn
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
    const choices = view.question.answerMode === "multiple_choice";
    return (
      <QuestionFrame testId="moving-xo-phone-answer">
        <PuzzleStage question={view.question} />
        <QuestionSheet
          timer={timer}
          {...(mayAnswer && !choices
            ? {
                tray: (
                  <QuestionTray>
                    <QuestionButton
                      data-testid="moving-xo-answer-submit"
                      disabled={!answer.trim() || !live || Boolean(sending)}
                      onClick={submitText}
                      note={lines.xoAnswer}
                    >
                      {sending ? "نرسل…" : "أرسل الجواب"}
                    </QuestionButton>
                  </QuestionTray>
                ),
              }
            : {})}
        >
          {!mayAnswer ? (
            <div data-testid="moving-xo-phone-coaching" data-watch-only="true">
              {holderLine("القرار عند")}
            </div>
          ) : choices ? (
            <>
              <QuestionLine>{copy.ask}</QuestionLine>
              <QuestionAnswers
                testId="moving-xo-options"
                answers={view.question.options.map((option) => ({
                  id: option.id,
                  label: authoredText(option.label),
                }))}
                picked={picked}
                disabled={!live || Boolean(sending)}
                onPick={submitOption}
              />
            </>
          ) : (
            <form
              data-testid="moving-xo-answer-form"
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
                  placeholder={copy.placeholder}
                  data-testid="moving-xo-answer-input"
                  className={styles.field}
                />
              </label>
              {sending === "answer" && (
                <span data-testid="moving-xo-answer-pending" className="sr-only">
                  نرسل الجواب
                </span>
              )}
            </form>
          )}
        </QuestionSheet>
      </QuestionFrame>
    );
  }

  if (ownActive && phase === "placement") {
    // The server decides whether the mark about to move may be kept.
    const mayKeep = ghost !== undefined && view.legalCells.includes(ghost);
    return (
      <QuestionFrame testId="moving-xo-phone-place">
        <QuestionStage>
          <QuestionTitle>{copy.right}</QuestionTitle>
          <QuestionTitle main>{copy.where}</QuestionTitle>
        </QuestionStage>
        <QuestionSheet timer={timer}>
          <div className={styles.board}>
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
            <QuestionLine>
              {sending === "placement" ? (
                <span data-testid="moving-xo-placement-pending">
                  {copy.placing}
                </span>
              ) : view.decisivePhase ? (
                copy.decisive
              ) : mayKeep ? (
                copy.keepOrMove
              ) : ghost !== undefined ? (
                copy.moves
              ) : (
                copy.free
              )}
            </QuestionLine>
          ) : (
            <div data-testid="moving-xo-phone-coaching" data-watch-only="true">
              {holderLine("القرار عند")}
            </div>
          )}
        </QuestionSheet>
      </QuestionFrame>
    );
  }

  const board = (
    <MovingXoBoard
      board={view.board}
      teams={teams}
      locked={view.decisivePhase}
      lockedStill={openedLocked.current}
      {...(ghost !== undefined ? { ghostCell: ghost } : {})}
    />
  );
  if (
    (alone || farShows) &&
    !ownActive &&
    phase === "answering" &&
    view.question
  ) {
    return (
      <QuestionFrame testId="moving-xo-phone-waiting">
        <PuzzleStage question={view.question} />
        <QuestionSheet tone="theirs" timer={timer}>
          <div className={styles.beside}>
            <div className={styles.small}>{board}</div>
            <div>
              <QuestionTitle>
                {alone ? (
                  personPhrase("turn", nameOf(view.activeTeamId))
                ) : (
                  <>
                    الدور على <bdi>{nameOf(view.activeTeamId)}</bdi>
                  </>
                )}
              </QuestionTitle>
              <QuestionLine>{copy.think}</QuestionLine>
            </div>
          </div>
        </QuestionSheet>
      </QuestionFrame>
    );
  }

  // The other team, or anyone between turns: the board and whose turn it is.
  return (
    <XoPhoneWait
      testId="moving-xo-phone-waiting"
      title={
        ownActive ? (
          copy.onYou
        ) : (
          <>
            الدور على <bdi>{nameOf(view.activeTeamId)}</bdi>
          </>
        )
      }
      line={ownActive ? copy.preparing : copy.think}
      board={board}
      timer={timer}
      theirs={!ownActive}
    />
  );
}

function openCells(cells: ReadonlyArray<string | null>): number[] {
  return cells.flatMap((owner, cell) => (owner ? [] : [cell]));
}

/** The puzzle: its picture whole, and what is asked. */
function PuzzleStage({ question }: { question: MovingXoQuestionView }) {
  const media = question.media;
  const image = media?.type === "image" ? media.assets[0] : undefined;
  return (
    <QuestionStage
      {...(image
        ? {
            picture: (
              <QuestionPicture
                url={getMediaUrl(image.url) ?? image.url}
                alt={image.altText ?? "صورة اللغز"}
                testId="moving-xo-question-image"
              />
            ),
          }
        : media && media.type !== "none"
          ? {
              picture: (
                <FrameMedia>
                  <QuestionMedia question={question} />
                </FrameMedia>
              ),
            }
          : {})}
    >
      <QuestionPrompt testId="moving-xo-prompt">
        {authoredText(question.prompt, "اللغز جاهز")}
      </QuestionPrompt>
    </QuestionStage>
  );
}

/**
 * The side that missed: «غلط!» (or the clock), what was sent, the right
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
  const copy = useMovingXoCopy();
  const rival = useRivalSlot();
  const timedOut = answer.submittedAnswer === "";
  const sent = answer.answerMode === "match" ? copy.said : copy.picked;
  return (
    <QuestionFrame
      testId="moving-xo-phone-wrong"
      data-timed-out={timedOut ? "true" : undefined}
    >
      <QuestionStage>
        <QuestionStamp tone="wrong">
          {timedOut ? "خلص الوقت!" : "غلط!"}
        </QuestionStamp>
        <QuestionTitle main>
          {timedOut ? (
            copy.noAnswer
          ) : (
            <>
              {sent} <BidiText>{answer.submittedAnswer}</BidiText>
            </>
          )}
        </QuestionTitle>
        <RightAnswer answer={answer} />
      </QuestionStage>
      <QuestionSheet tone="theirs">
        <QuestionWaiting
          slot={rival}
          title={<bdi>{personPhrase("turn", nextTeamName)}</bdi>}
        />
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** «الجواب ج», the word the room's screen uses. */
function RightAnswer({ answer }: { answer: MovingXoLastAnswer }) {
  if (!answer.correctAnswer) return null;
  return (
    <div className={styles.right}>
      <QuestionTiles single>
        <QuestionTile label={<>الجواب </>} gold>
          <BidiText>{answer.correctAnswer}</BidiText>
        </QuestionTile>
      </QuestionTiles>
    </div>
  );
}

/** The other side, for the same beat: they missed, and the turn is here. */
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
  const copy = useMovingXoCopy();
  return (
    <QuestionFrame testId="moving-xo-phone-handed">
      <QuestionStage>
        <QuestionCharacter slot={slot} size="lg" pose="cheer" />
        <QuestionTitle main>{title}</QuestionTitle>
        <QuestionLine>
          <bdi>
            {answer.submittedAnswer === ""
              ? copy.theyRanOut(teamName)
              : copy.theyMissed(teamName)}
          </bdi>
        </QuestionLine>
        <RightAnswer answer={answer} />
      </QuestionStage>
    </QuestionFrame>
  );
}

/** The board on the stage, and whose turn it is under it. */
function XoPhoneWait({
  title,
  line,
  board,
  timer,
  theirs = false,
  testId,
}: {
  title: ReactNode;
  line: ReactNode;
  board: ReactNode;
  timer?: ReactNode;
  /** The rival is the one playing. */
  theirs?: boolean;
  testId: string;
}) {
  return (
    <QuestionFrame testId={testId}>
      <QuestionStage>
        <div className={styles.board}>{board}</div>
      </QuestionStage>
      <QuestionSheet
        tone={theirs ? "theirs" : "mine"}
        {...(timer ? { timer } : {})}
      >
        <QuestionTitle main>{title}</QuestionTitle>
        <QuestionLine>{line}</QuestionLine>
      </QuestionSheet>
    </QuestionFrame>
  );
}
