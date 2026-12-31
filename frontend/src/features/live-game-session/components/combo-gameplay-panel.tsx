"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useShowsQuestion } from "../far/far-view";
import { BidiText } from "@/components/akwaan/bidi-text";
import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import type { AnswerChoice } from "@/features/answer-autocomplete";
import { authoredText } from "../authored-text";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import type { GameplayRuntimeSnapshot } from "../model";
import {
  COMBO_CHALLENGE_NAME,
  COMBO_MODE_KEY,
  comboPromptText,
  readComboView,
  type ComboRunResult,
} from "../match/combo.presentation";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import {
  QuestionTile,
  QuestionTiles,
} from "../match/components/stage/question-frame";
import {
  QuestionAfter,
  QuestionPlain,
} from "../match/components/stage/question-moments";
import { useStageRayColor } from "../match/components/stage/stage-context";
import { useResolutionReveal } from "../match/use-resolution-reveal";
import { navigatorName, readNavigator } from "./closest-view-model";
import {
  ComboAnswerPicker,
  ComboPhoneAnswer,
  ComboPhoneDecide,
  ComboPhoneForced,
  ComboPhoneMoment,
  ComboPhoneTrick,
  ComboPhoneVerdict,
  type ComboPhoneQuestion,
  type ComboTurnLine,
} from "./combo-phone-screen";
import {
  ComboPicture,
  ComboTvPlay,
  comboPointsLabel,
  type ComboPerson,
  type ComboTvMoment,
  type ComboTvTeam,
} from "./combo-tv-screen";
import { useComboCopy } from "./combo-copy";
import type { PhoneNav } from "./ryo-phone-screen";
import { useComboTvSounds } from "./use-combo-tv-sounds";
import { personPhrase } from "../match/person-phrases";

type Sending = "answer" | "cash-out" | "continue" | "force" | undefined;

/** The windows each clock is drawn against; a longer one fills from the most seen. */
const WINDOW_MS = {
  question: 60_000,
  decision: 20_000,
  "break-reveal": 10_000,
} as const;

/** The run's taken questions, from how it ended. */
function clearedOf(run: ComboRunResult): number {
  return run.endedBy === "combo-break" || run.endedBy === "timeout"
    ? Math.max(0, run.questionsAnswered - 1)
    : run.questionsAnswered;
}

function kept(run: ComboRunResult): boolean {
  return run.endedBy === "cash-out" || run.endedBy === "final-question";
}

/**
 * «الكومبو» — the room's screen and every phone.
 *
 * Which of them a viewer gets is not decided here: the server builds a
 * projection per actor, and this only renders what its own projection holds.
 * The playing team gets `isActiveTeam`; the other team's phone with the trick
 * gets `canArmComboBreak` (and `isBreakHolder`), the team that played it gets
 * `ownComboBreakArmed`; the room's screen gets none of them, and sees the
 * trick as still in hand until it is revealed.
 */
export function ComboGameplayPanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const participantId = useMobileParticipantId();
  const phone = useMobileSurface();
  // No TV: the phones also show the question to both, and its answer.
  const alone = usePhonesOnly();
  // A far player's phone, with no copy of the TV over it, shows the question too.
  const farShows = useShowsQuestion();
  const copy = useComboCopy();
  const rayColor = useStageRayColor();
  const nowMs = useLiveSessionClock();
  const round = runtime.activeRound;
  const view = useMemo(
    () => readComboView(runtime.modeState),
    [runtime.modeState],
  );
  const [answer, setAnswer] = useState("");
  const [chosen, setChosen] = useState<AnswerChoice>();
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState<Sending>();

  // The question last seen open, for the beat after it: by then the state may
  // hold the next run's first question.
  const asked = useRef<ComboPhoneQuestion>();

  // The consequence the runtime already entered waits behind the shared
  // answer beat. Only what is on screen waits; the state itself never does.
  const revealing = useResolutionReveal({
    resolvedAt: view.lastQuestionReveal?.resolvedAt ?? null,
    modeKey: COMBO_MODE_KEY,
  });
  const remainingMs = useInteractionDeadline(
    view.deadlineAt,
    view.phase === "completed",
  );
  const live = connection === "connected";
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);

  // One panel serves eight questions over two runs: a typed answer never
  // survives into the next question.
  useEffect(() => {
    setAnswer("");
    setChosen(undefined);
    setTyping(false);
    setSending(undefined);
  }, [
    runtime.runtimeId,
    round?.id,
    view.runIndex,
    view.questionNumber,
    view.phase,
  ]);

  const send = useCallback(
    (
      commandType: string,
      payload: Record<string, string | number | boolean | null> = {},
    ) =>
      gameplayCommand("gameplay-command", {
        roundId: round?.id,
        commandType,
        payload: {
          ...payload,
          // The question's holder proves it still holds it. Never on the
          // trick or the hand-over, which are not the question's.
          ...(commandType !== "arm-combo-break" &&
          commandType !== "advance-combo-run" &&
          view.ownAssignmentSequence !== undefined
            ? { assignmentSequence: view.ownAssignmentSequence }
            : {}),
        },
      }),
    [gameplayCommand, round?.id, view.ownAssignmentSequence],
  );

  // ── People and teams ─────────────────────────────────────────────────────
  const allTeams = snapshot?.teams ?? [];
  const teamName = (id: string | undefined) =>
    allTeams.find((team) => team.id === id)?.name ?? "الفريق";
  const slotOf = (id: string | undefined): TeamSlot =>
    teamIdentityOf(id ?? "", allTeams).slot;
  const personOf = (id: string | undefined): ComboPerson | undefined => {
    const person = id
      ? snapshot?.participants.find((entry) => entry.id === id)
      : undefined;
    return person
      ? { name: person.displayName, avatarKey: person.avatarKey }
      : undefined;
  };
  const holder = personOf(view.assignedParticipantId);
  const ownTeamId =
    view.actorTeamId ??
    snapshot?.participants.find((person) => person.id === participantId)
      ?.teamId ??
    "";

  // ── Clocks ───────────────────────────────────────────────────────────────
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    view.phase === "question" &&
    view.runIndex === 0 &&
    view.questionNumber === 1 &&
    serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: view.visibleFrom, serverNowMs })
      : undefined;
  const clockKey = `${view.phase}:${view.runIndex}:${view.questionNumber}`;
  const longest = useRef<{ key: string; ms: number }>({ key: "", ms: 0 });
  const defaultWindow =
    view.phase in WINDOW_MS
      ? WINDOW_MS[view.phase as keyof typeof WINDOW_MS]
      : 0;
  if (longest.current.key !== clockKey) {
    longest.current = { key: clockKey, ms: defaultWindow };
  }
  if (remainingMs !== undefined && remainingMs > longest.current.ms) {
    longest.current.ms = remainingMs;
  }
  const windowMs = longest.current.ms;
  const clockShown =
    !countWindow &&
    !revealing &&
    remainingMs !== undefined &&
    (view.phase === "question" ||
      view.phase === "decision" ||
      view.phase === "break-reveal");
  const timer =
    clockShown && remainingMs !== undefined
      ? {
          seconds: Math.max(0, Math.ceil(remainingMs / 1000)),
          fraction: windowMs > 0 ? Math.min(1, remainingMs / windowMs) : 0,
        }
      : undefined;

  // ── The run that just ended, and the way on ──────────────────────────────
  const lastRun =
    view.phase === "run-complete" || view.phase === "completed"
      ? view.runResults[view.runResults.length - 1]
      : undefined;
  const navigator = readNavigator(
    (runtime as { navigator?: unknown }).navigator,
  );
  const navPerson = navigator
    ? snapshot?.participants.find(
        (person) => person.id === navigator.participantId,
      )
    : undefined;
  const navName = navigator
    ? navigatorName(navigator, {
        teamName: teamName(navigator.teamId),
        displayName: navPerson?.displayName,
      })
    : undefined;
  const canAdvance =
    view.phase === "run-complete" && can("advance-combo-run") && live;
  const [advancing, setAdvancing] = useState(false);
  useEffect(() => setAdvancing(false), [runtime.revision]);
  const advance = () => {
    if (advancing) return;
    setAdvancing(true);
    send("advance-combo-run");
  };

  const sounds = useComboTvSounds({
    enabled: !phone,
    questionKey:
      view.phase === "question" && !countWindow
        ? `${view.runIndex}:${view.questionNumber}`
        : undefined,
    clockKey:
      timer && (view.phase === "question" || view.phase === "decision")
        ? clockKey
        : undefined,
    seconds: timer?.seconds,
    verdict: view.lastQuestionReveal
      ? {
          at: view.lastQuestionReveal.resolvedAt,
          correct: view.lastQuestionReveal.correct,
        }
      : undefined,
    bankedKey:
      lastRun && kept(lastRun) && !revealing
        ? String(lastRun.runIndex)
        : undefined,
    trapKey:
      view.phase === "break-reveal" && !revealing
        ? `${view.runIndex}:${view.questionNumber}`
        : undefined,
  });

  // ── Actions ──────────────────────────────────────────────────────────────
  const picking = Boolean(view.answerChoices);
  const ready = picking ? Boolean(chosen) : Boolean(answer.trim());
  const submit = () => {
    if (!ready || !live || sending) return;
    setSending("answer");
    send(
      "submit-combo-answer",
      picking && chosen ? { answerKey: chosen.key } : { answer: answer.trim() },
    );
  };
  const act = (kind: Exclude<Sending, undefined>, commandType: string) => {
    if (!live || sending) return;
    setSending(kind);
    send(commandType);
  };

  const scope = runtimeScopeName(runtime);
  const prompt = comboPromptText(view);
  const pictureUrl = view.media ? getMediaUrl(view.media.url) : undefined;
  const pictureAlt = authoredText(view.media?.altText, "صورة السؤال");
  const startAt = countWindow
    ? countStartOnDevice(countWindow, serverAnchorMs, snapshotReceivedAtMs)
    : 0;

  // ══ The room's screen ═══════════════════════════════════════════════════
  if (!phone) {
    const order =
      allTeams.length >= 2 ? allTeams.map((team) => team.id) : view.teamIds;
    const tvTeams: ComboTvTeam[] = order.slice(0, 2).map((id) => ({
      id,
      name: teamName(id),
      slot: slotOf(id),
    }));
    if (tvTeams.length !== 2) return null;
    const pair = tvTeams as [ComboTvTeam, ComboTvTeam];
    if (countWindow) {
      return (
        <ChallengeTvCount
          title={COMBO_CHALLENGE_NAME}
          testId="combo-tv-count"
          teams={pair}
          startAt={startAt}
          rayColor={rayColor}
          onStep={sounds.onCountStep}
        />
      );
    }
    const playingTeamId = lastRun ? lastRun.teamId : view.activeTeamId;
    const otherId = pair.find((team) => team.id !== playingTeamId)?.id;
    let moment: ComboTvMoment;
    let cleared: number;
    let stake = view.unbankedPoints;
    if (revealing || view.phase === "question") {
      moment = { kind: "question", forced: view.forcedQuestion };
      cleared = Math.max(0, view.questionNumber - 1);
      if (revealing && view.lastQuestionReveal) {
        cleared = Math.max(0, view.lastQuestionReveal.questionIndex);
      }
    } else if (view.phase === "decision") {
      moment = {
        kind: "decide",
        answer: view.lastQuestionReveal?.correctAnswer ?? "",
      };
      cleared = view.questionNumber;
    } else if (view.phase === "break-reveal") {
      moment = {
        kind: "trap",
        byName: teamName(view.breakRevealedByTeamId ?? otherId),
      };
      cleared = view.questionNumber;
    } else if (lastRun && kept(lastRun)) {
      moment = { kind: "bank" };
      cleared = clearedOf(lastRun);
      stake = lastRun.bankedPoints;
    } else {
      moment = {
        kind: "fall",
        answer: view.lastQuestionReveal?.correctAnswer ?? "",
      };
      cleared = lastRun ? clearedOf(lastRun) : 0;
      stake = 0;
    }
    const nav =
      view.phase === "run-complete" && !revealing
        ? {
            label: "الجولة الثانية",
            ...(navName
              ? {
                  person: {
                    kind: "start" as const,
                    name: navName,
                    avatarKey: navPerson?.avatarKey,
                    slot: slotOf(navigator?.teamId),
                  },
                }
              : {}),
            ...(canAdvance ? { onAdvance: advance, advancing } : {}),
          }
        : undefined;
    const screen = (
      <ComboTvPlay
        {...(scope ? { scope } : {})}
        moment={moment}
        prompt={prompt}
        questionNumber={view.questionNumber}
        questionsPerRun={view.questionsPerRun}
        cleared={cleared}
        stake={stake}
        {...(revealing && view.lastQuestionReveal?.correct === false
          ? { floors: cleared }
          : {})}
        {...(timer && view.phase !== "break-reveal" ? { timer } : {})}
        {...(pictureUrl && view.phase === "question"
          ? { picture: <ComboPicture url={pictureUrl} alt={pictureAlt} /> }
          : {})}
        teams={pair}
        activeTeamId={playingTeamId}
        otherHasTrick={otherId ? view.charges[otherId] === "available" : false}
        {...(holder && (view.phase === "question" || view.phase === "decision")
          ? { holder }
          : {})}
        {...(nav ? { nav } : {})}
        rayColor={rayColor}
      />
    );
    // One wrapper through the beat and after it, so the tower the room saw
    // standing is the one that comes down.
    return (
      <div
        {...(revealing ? { "data-testid": "combo-reveal-hold" } : {})}
        className="flex min-h-0 flex-1 flex-col"
      >
        {screen}
      </div>
    );
  }

  // ══ A phone ═════════════════════════════════════════════════════════════
  const ownSlot = slotOf(ownTeamId);
  const activeName = teamName(view.activeTeamId);
  const playing = view.isActiveTeam;
  const watchLine = (text: string, person?: ComboPerson): ComboTurnLine => ({
    text,
    slot: ownSlot,
    ...(person ? { person } : {}),
  });
  const holds = view.isAssignedActor;

  if (countWindow) {
    return (
      <ChallengePhoneCount
        title={COMBO_CHALLENGE_NAME}
        startAt={startAt}
        testId="combo-phone-count"
      />
    );
  }
  const question: ComboPhoneQuestion = {
    prompt,
    ...(pictureUrl ? { picture: { src: pictureUrl, alt: pictureAlt } } : {}),
  };
  if (view.phase === "question") asked.current = question;
  const lastAnswer = view.lastQuestionReveal;
  if (revealing) {
    const about =
      asked.current ??
      // Opened mid-beat: a run that goes on still holds the question it asked.
      (view.phase === "decision" || view.phase === "break-reveal"
        ? question
        : undefined);
    // Only the side that was asked, or a phone with no TV to look at, saw it.
    const seen = alone || farShows || lastAnswer?.teamId === ownTeamId;
    return lastAnswer ? (
      <ComboPhoneVerdict
        {...(about && seen ? { question: about } : {})}
        correct={lastAnswer.correct}
        submitted={lastAnswer.submittedAnswer ?? ""}
        answer={lastAnswer.correctAnswer}
        mine={lastAnswer.teamId === ownTeamId}
      />
    ) : (
      <QuestionPlain testId="combo-phone-hold">عيونكم على الشاشة</QuestionPlain>
    );
  }

  const shell = (child: ReactNode) => (
    <div
      data-testid="combo-phone-controller"
      className="flex min-h-0 flex-1 flex-col"
    >
      {child}
    </div>
  );

  if (view.phase === "question") {
    if (playing) {
      const watch =
        holds && can("submit-combo-answer")
          ? undefined
          : watchLine(
              holder ? personPhrase("turn", holder.name) : "الدور على زميلكم",
              holder,
            );
      return shell(
        <ComboPhoneAnswer
          key={`${view.runIndex}:${view.questionNumber}`}
          {...(timer ? { timer } : {})}
          stake={view.unbankedPoints}
          {...question}
          forced={view.forcedQuestion}
          {...(view.answerChoices
            ? {
                picker: (
                  <ComboAnswerPicker
                    choices={view.answerChoices}
                    selected={chosen}
                    onSelect={setChosen}
                    onTypingChange={setTyping}
                    disabled={!live || Boolean(sending)}
                  />
                ),
              }
            : { textAnswer: { value: answer, onChange: setAnswer } })}
          ready={ready && live}
          sending={Boolean(sending)}
          onSubmit={submit}
          typing={typing}
          {...(watch ? { watch } : {})}
        />,
      );
    }
    // The other team: its trick, on the phone that holds it.
    const mayArm = view.canArmComboBreak && can("arm-combo-break");
    const trick = view.ownComboBreakArmed
      ? "armed"
      : view.canArmComboBreak
        ? "ready"
        : "spent";
    const trickHolder = personOf(view.breakHolderParticipantId);
    const trickWatch =
      trick === "ready" && !mayArm
        ? watchLine(
            trickHolder
              ? `التوريطة عند ${trickHolder.name}`
              : "التوريطة عند زميلكم",
            trickHolder,
          )
        : undefined;
    return shell(
      <ComboPhoneTrick
        {...(timer ? { timer } : {})}
        slot={ownSlot}
        activeTeamName={activeName}
        stake={view.unbankedPoints}
        state={trick}
        sending={sending === "force" || !live}
        onArm={() => act("force", "arm-combo-break")}
        {...(alone || farShows ? { question } : {})}
        {...(trickWatch ? { watch: trickWatch } : {})}
      />,
    );
  }

  if (view.phase === "decision") {
    if (playing) {
      const mayDecide = holds && can("cash-out-combo");
      return shell(
        <ComboPhoneDecide
          {...(timer ? { timer } : {})}
          stake={view.unbankedPoints}
          sending={Boolean(sending) || !live}
          onCashOut={() => act("cash-out", "cash-out-combo")}
          onContinue={() => act("continue", "continue-combo")}
          {...(mayDecide
            ? {}
            : {
                watch: watchLine(
                  holder ? personPhrase("decision", holder.name) : "القرار عند زميلكم",
                  holder,
                ),
              })}
        />,
      );
    }
    return shell(
      <ComboPhoneMoment
        testId="combo-phone-opponent-run"
        slot={ownSlot}
        title={copy.deciding(activeName)}
        {...(alone
          ? { points: view.unbankedPoints }
          : { line: copy.stopOrGo })}
        {...(timer ? { timer } : {})}
      />,
    );
  }

  if (view.phase === "break-reveal") {
    const byName = teamName(view.breakRevealedByTeamId);
    if (playing) {
      const mayOpen = holds && can("continue-combo");
      return shell(
        <ComboPhoneForced
          {...(timer ? { timer } : {})}
          byName={byName}
          sending={Boolean(sending) || !live}
          onOpen={() => act("continue", "continue-combo")}
          {...(mayOpen
            ? {}
            : {
                watch: watchLine(
                  holder ? personPhrase("turn", holder.name) : "الدور على زميلكم",
                  holder,
                ),
              })}
        />,
      );
    }
    return shell(
      <ComboPhoneMoment
        testId="combo-phone-trick-revealed"
        slot={ownSlot}
        stamp={copy.armed}
        title={copy.trickOut(activeName)}
        line={copy.trickOutLine}
      />,
    );
  }

  if (view.phase === "run-complete" && lastRun) {
    const keptLine = copy.kept(comboPointsLabel(lastRun.bankedPoints));
    const navLine = navName ? personPhrase("start", navName) : undefined;
    const nav: PhoneNav = canAdvance
      ? {
          kind: "button",
          label: "الجولة الثانية",
          onClick: advance,
          busy: advancing,
        }
      : navLine
        ? {
            kind: "line",
            text: navLine,
            slot: slotOf(navigator?.teamId),
            ...(navPerson?.avatarKey ? { avatarKey: navPerson.avatarKey } : {}),
          }
        : { kind: "none" };
    // With a TV the answer stands on it, over the fallen tower.
    const missed = alone && !kept(lastRun) && lastAnswer && (
      <QuestionTiles single>
        <QuestionTile label="الجواب" gold testId="combo-phone-right-answer">
          <BidiText>{lastAnswer.correctAnswer}</BidiText>
        </QuestionTile>
      </QuestionTiles>
    );
    if (ownTeamId === lastRun.teamId) {
      return shell(
        <QuestionAfter
          slot={ownSlot}
          delta={lastRun.bankedPoints}
          title={kept(lastRun) ? keptLine : "طاح الكومبو!"}
          line={
            kept(lastRun)
              ? copy.safe
              : lastRun.brokenByTeamId
                ? copy.brokenBy(teamName(lastRun.brokenByTeamId))
                : "راح الرصيد كله"
          }
          nav={nav}
        >
          {missed}
        </QuestionAfter>,
      );
    }
    return shell(
      <ComboPhoneMoment
        testId="combo-phone-run-result"
        slot={ownSlot}
        title={copy.yourTurn}
        line={`${teamName(lastRun.teamId)}: ${
          !kept(lastRun)
            ? "طاح الكومبو!"
            : alone
              ? comboPointsLabel(lastRun.bankedPoints)
              : keptLine
        }`}
        nav={nav}
      >
        {missed}
      </ComboPhoneMoment>,
    );
  }

  return (
    <QuestionPlain testId="combo-phone-complete">
      {alone ? "نحسب النتيجة..." : "عيونكم على الشاشة"}
    </QuestionPlain>
  );
}
