"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { runtimeScopeName } from "../match/components/scope-tab";
import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  NavigatorCta,
  type FieldTeam,
} from "../match/components/stage/play-field";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";
import { useStageRayColor } from "../match/components/stage/stage-context";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import {
  challengeCountWindow,
  countStartOnDevice,
  type CountStep,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import type { GameplayRuntimeSnapshot } from "../model";
import type { MatchActor } from "../match/types";
import {
  LAQATHA_ADVANCE_COMMAND,
  LAQATHA_CLAIM_MS,
  LAQATHA_CLUE_MS,
  readLaqathaView,
  type LaqathaView,
} from "../match/laqatha.presentation";
import { navigatorName, readNavigator } from "./closest-view-model";
import { usePhonesOnly } from "../hooks/use-phones-only";
import {
  QuestionTile,
  QuestionTiles,
} from "../match/components/stage/question-frame";
import {
  QuestionAfter,
  QuestionPlain,
} from "../match/components/stage/question-moments";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LAQATHA_ALONE, useLaqathaCopy } from "./laqatha-copy";
import {
  LaqathaCinema,
  LaqathaClueLadder,
  LaqathaGrabCenter,
  LaqathaPlayerStatus,
  LaqathaRevealCenter,
  LaqathaTimer,
  LaqathaTvScreen,
} from "./laqatha-tv-screen";
import {
  LaqathaPhoneGrab,
  LaqathaPhoneMate,
  LaqathaPhoneOut,
  LaqathaPhoneRival,
  LaqathaPhoneType,
} from "./laqatha-phone-screen";
import { personPhrase } from "../match/person-phrases";

/** The last stretch of the answer window that ticks. */
const TICK_FROM_SECONDS = 5;
/** The last stretch of a clue's ten seconds, drawn red. */
const CLUE_URGENT_SECONDS = 3;

/**
 * «القطها»'s sounds on the room's screen: a new clue, a grab, a right or a
 * wrong answer, and a tick in the grabber's last five seconds. Only changes
 * this screen saw are heard — a screen that loads mid-movie replays nothing.
 * A phone sounds only where it is its game's own screen.
 */
function useLaqathaTvSounds(input: {
  enabled: boolean;
  view: LaqathaView;
  seconds: number | undefined;
  /** The 3-2-1 count before the first movie is on screen. */
  counting: boolean;
}): { onCountStep: (step: CountStep) => void } {
  const play = usePlaySound();
  const { enabled, view, seconds, counting } = input;
  const sound = useCallback(
    (name: PlaySoundName, i?: number) => {
      if (enabled) play(name, i);
    },
    [enabled, play],
  );
  const audioClue = view.clues.some((clue) => clue.modality === "audio");
  const previous = useRef<
    | {
        question: number;
        phase: LaqathaView["phase"];
        clues: number;
        failed: number;
        seconds: number | undefined;
        counting: boolean;
      }
    | undefined
  >(undefined);
  useEffect(() => {
    const before = previous.current;
    const now = {
      question: view.questionIndex,
      phase: view.phase,
      clues: view.revealedClueCount,
      failed: view.failedTeamIds.length,
      seconds,
      counting,
    };
    previous.current = now;
    if (!before) return;
    const sameMovie = before.question === now.question;
    // Clue 1 of the first movie lands when the count ends, not at activation.
    if (now.phase === "revealing" && !now.counting) {
      const fresh =
        before.phase === "preparing" || !sameMovie || before.counting
          ? true
          : now.clues > before.clues;
      if (fresh) sound("clue");
    }
    if (now.phase === "claiming" && before.phase !== "claiming") {
      sound("grab");
    }
    if (sameMovie && now.failed > before.failed) sound("wrong");
    if (now.phase === "resolved" && before.phase !== "resolved") {
      if (view.reveal?.winnerTeamId) sound("right");
    }
    if (
      now.phase === "claiming" &&
      before.phase === "claiming" &&
      !audioClue &&
      now.seconds !== undefined &&
      before.seconds !== undefined &&
      now.seconds < before.seconds &&
      now.seconds > 0 &&
      now.seconds <= TICK_FROM_SECONDS
    ) {
      sound("tick", now.seconds % 2);
    }
  }, [
    view.questionIndex,
    view.phase,
    view.revealedClueCount,
    view.failedTeamIds.length,
    view.reveal?.winnerTeamId,
    seconds,
    audioClue,
    counting,
    sound,
  ]);
  const onCountStep = useCallback(
    (step: CountStep) => sound("count", step),
    [sound],
  );
  return { onCountStep };
}

export function LaqathaGameplayPanel({
  runtime,
  actor,
}: {
  runtime: GameplayRuntimeSnapshot;
  actor: MatchActor;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const nowMs = useLiveSessionClock();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const view = useMemo(
    () => readLaqathaView(runtime.modeState),
    [runtime.modeState],
  );
  const [answer, setAnswer] = useState("");
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const live = view.phase === "revealing" || view.phase === "claiming";
  const remainingMs = useInteractionDeadline(view.deadlineAt, !live);
  const seconds =
    remainingMs !== undefined && live
      ? Math.max(0, Math.ceil(remainingMs / 1000))
      : undefined;
  const send = (
    commandType: string,
    payload: Record<string, string | number | boolean | null> = {},
  ) =>
    gameplayCommand("gameplay-command", {
      roundId: runtime.activeRound?.id,
      commandType,
      payload,
    });
  // Presentational only, as in every other controller: `gameplayCommand` is
  // fire-and-forget, so this closes the double-tap window. It never decides who
  // won the claim — an authoritative snapshot does, and the effect below is what
  // makes a losing phone converge instead of sitting on a stale "pending".
  const [sending, setSending] = useState<
    "claim" | "answer" | "advance" | undefined
  >();

  const phone = actor === "participant";
  // No TV: this phone also shows, and sounds, what the room would have.
  const alone = Boolean(usePhonesOnly()) && phone;
  const copy = useLaqathaCopy();
  const connected = connection === "connected";
  // «3، 2، 1، يلا!» before the first movie only, on the server's clock.
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    view.questionIndex === 0 &&
    view.phase === "revealing" &&
    serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: view.visibleFrom, serverNowMs })
      : undefined;
  const { onCountStep } = useLaqathaTvSounds({
    enabled: !phone || alone,
    view,
    seconds,
    counting: Boolean(countWindow),
  });
  // Any authoritative move releases the guard: the phase changing, a new movie,
  // the claim landing with someone (possibly the opponent), or the right to act
  // being withdrawn.
  useEffect(() => {
    setSending(undefined);
  }, [
    view.phase,
    view.questionIndex,
    view.claimOwnerTeamId,
    view.canClaim,
    view.canSubmit,
    runtime.revision,
  ]);

  useEffect(() => {
    setAnswer("");
  }, [view.questionIndex]);

  const claim = () => {
    if (sending) return;
    setSending("claim");
    send("claim-laqatha");
  };
  const submit = () => {
    if (sending || !answer.trim()) return;
    setSending("answer");
    send("submit-laqatha", { answer: answer.trim() });
    setAnswer("");
  };
  const advance = () => {
    if (sending) return;
    setSending("advance");
    send(LAQATHA_ADVANCE_COMMAND);
  };

  // ── Shared reads ─────────────────────────────────────────────────────────
  const allTeams = snapshot?.teams ?? [];
  const teamName = (teamId?: string | null) =>
    allTeams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, allTeams).slot;
  const person = (id?: string | null) =>
    id ? snapshot?.participants.find((entry) => entry.id === id) : undefined;
  const teamIds = (
    (() => {
      try {
        const raw = runtime.modeState.teamIdsJson;
        return typeof raw === "string" ? (JSON.parse(raw) as string[]) : [];
      } catch {
        return [];
      }
    })() as string[]
  ).slice(0, 2);
  const stageTeamIds =
    teamIds.length === 2 ? teamIds : allTeams.slice(0, 2).map((t) => t.id);
  const scope = runtimeScopeName(runtime);
  const subtitle = `الفيلم ${view.questionIndex + 1} من ${view.questionCount}`;
  const claimant = person(view.claimOwnerParticipantId);
  const claimantName = claimant?.displayName ?? teamName(view.claimOwnerTeamId);
  const timerFraction =
    remainingMs !== undefined
      ? Math.min(
          1,
          remainingMs /
            (view.phase === "claiming" ? LAQATHA_CLAIM_MS : LAQATHA_CLUE_MS),
        )
      : 0;
  const navigator = readNavigator(
    (runtime as { navigator?: unknown }).navigator,
  );
  const navigatorPerson = person(navigator?.participantId);
  const navName = navigator
    ? navigatorName(navigator, {
        teamName: teamName(navigator.teamId),
        displayName: navigatorPerson?.displayName,
      })
    : undefined;
  const canAdvance = can(LAQATHA_ADVANCE_COMMAND) && view.phase === "resolved";
  const isLast = view.questionIndex + 1 >= view.questionCount;
  const nextLabel = isLast
    ? "شوفوا النتيجة"
    : `الفيلم ${view.questionIndex + 2}`;
  const reveal = view.reveal;

  // ── The count before the first movie ─────────────────────────────────────
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount
        title="القطها"
        startAt={startAt}
        testId="laqatha-phone-count"
        {...(alone ? { onStep: onCountStep } : {})}
      />
    ) : stageTeamIds.length === 2 ? (
      <ChallengeTvCount
        title="القطها"
        testId="laqatha-tv-count"
        teams={stageTeamIds.map((id) => ({ id, slot: slotOf(id) }))}
        startAt={startAt}
        rayColor={rayColor}
        onStep={onCountStep}
      />
    ) : null;
  }

  // ── The phone ────────────────────────────────────────────────────────────
  if (phone) {
    const ownTeamId =
      view.actorTeamId ?? person(participantId)?.teamId ?? undefined;
    const ownSlot = slotOf(ownTeamId);
    const rivalId = stageTeamIds.find((id) => id !== ownTeamId);
    const clock =
      alone && seconds !== undefined
        ? { seconds, fraction: timerFraction }
        : undefined;
    if (view.phase === "resolved" && reveal) {
      const won = reveal.winnerTeamId;
      const delta = won && won === ownTeamId ? (reveal.points[won] ?? 0) : 0;
      const wrote = (id?: string) => (id && reveal.answers?.[id]) || undefined;
      const mine = wrote(ownTeamId);
      const theirs = wrote(rivalId);
      return (
        <QuestionAfter
          slot={ownSlot}
          delta={delta}
          title={
            won
              ? copy.known(won === ownTeamId, reveal.solvedAtClue ?? "")
              : "محد عرفه!"
          }
          {...(alone ? {} : { line: reveal.title })}
          nav={
            canAdvance
              ? {
                  kind: "button",
                  label: isLast ? copy.result : nextLabel,
                  onClick: advance,
                  busy: sending === "advance",
                }
              : navName && navigator
                ? {
                    kind: "line",
                    text: personPhrase("moving", navName),
                    slot: slotOf(navigator.teamId),
                    ...(navigatorPerson?.avatarKey
                      ? { avatarKey: navigatorPerson.avatarKey }
                      : {}),
                  }
                : { kind: "none" }
          }
        >
          {alone ? (
            <>
              <QuestionTiles single>
                <QuestionTile
                  label={LAQATHA_ALONE.answer}
                  gold
                  testId="laqatha-phone-film"
                >
                  <BidiText>{reveal.title}</BidiText>
                </QuestionTile>
              </QuestionTiles>
              {(mine || theirs) && (
                <QuestionTiles single={!mine || !theirs}>
                  {mine && (
                    <QuestionTile label={LAQATHA_ALONE.mine}>
                      <BidiText>{mine}</BidiText>
                    </QuestionTile>
                  )}
                  {theirs && (
                    <QuestionTile label={LAQATHA_ALONE.theirs}>
                      <BidiText>{theirs}</BidiText>
                    </QuestionTile>
                  )}
                </QuestionTiles>
              )}
            </>
          ) : undefined}
        </QuestionAfter>
      );
    }
    if (view.phase === "revealing" || view.phase === "claiming") {
      if (view.attemptUsed) {
        return (
          <LaqathaPhoneOut
            slot={slotOf(rivalId)}
            line={isLast ? copy.outLast : copy.outUntil(view.questionIndex + 2)}
            {...(alone ? { clues: view.clues, clock } : {})}
          />
        );
      }
      if (view.phase === "revealing") {
        if (view.canClaim && can("claim-laqatha")) {
          const rivalOut = Boolean(
            rivalId && view.failedTeamIds.includes(rivalId),
          );
          return (
            <LaqathaPhoneGrab
              reward={view.currentReward}
              onGrab={claim}
              disabled={!connected || Boolean(sending)}
              sending={sending === "claim"}
              last={rivalOut}
              {...(alone
                ? {
                    clues: view.clues,
                    clock,
                    ...(rivalOut
                      ? {
                          rivalMissed: LAQATHA_ALONE.rivalMissed(
                            view.failedAnswers[rivalId!],
                          ),
                        }
                      : {}),
                  }
                : {})}
            />
          );
        }
        return (
          <QuestionPlain testId="laqatha-claim-blocked">
            {alone ? "لحظة…" : "عيونكم على الشاشة"}
          </QuestionPlain>
        );
      }
      // Claiming.
      if (view.canSubmit && can("submit-laqatha")) {
        return (
          <LaqathaPhoneType
            clock={
              seconds !== undefined
                ? { seconds, fraction: timerFraction }
                : undefined
            }
            reward={view.currentReward}
            answer={answer}
            onAnswer={setAnswer}
            onSubmit={submit}
            disabled={!connected || Boolean(sending)}
            sending={sending === "answer"}
          />
        );
      }
      if (view.claimOwnerTeamId && view.claimOwnerTeamId === ownTeamId) {
        // A teammate: the grabber types, the rest watch who.
        return (
          <LaqathaPhoneMate
            avatarKey={claimant?.avatarKey}
            slot={ownSlot}
            title={personPhrase("writing", claimantName)}
            reward={view.currentReward}
          />
        );
      }
      return (
        <LaqathaPhoneRival
          slot={slotOf(view.claimOwnerTeamId)}
          title={<bdi>{copy.grabbed(teamName(view.claimOwnerTeamId))}</bdi>}
          line={copy.back}
          {...(alone ? { reward: view.currentReward, clock } : {})}
        />
      );
    }
    return (
      <QuestionPlain testId="laqatha-phone-waiting">
        {alone ? "لحظة…" : "عيونكم على الشاشة"}
      </QuestionPlain>
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (stageTeamIds.length !== 2) return null;
  if (view.phase === "preparing" || view.phase === "completed") {
    return null;
  }
  const failedAnswerLine = (teamId: string) => {
    const wrote = view.failedAnswers[teamId] ?? reveal?.answers?.[teamId];
    return wrote ? (
      <span>
        كتبوا <bdi>{wrote}</bdi>
      </span>
    ) : (
      "ما لحقوا"
    );
  };
  const fieldTeam = (
    teamId: string,
    status: FieldTeam["status"],
    phone: FieldTeam["phone"],
    raised = false,
  ): FieldTeam => ({
    id: teamId,
    name: teamName(teamId),
    slot: slotOf(teamId),
    status,
    phone,
    raised,
  });
  const tilt = (index: number) => (index === 0 ? 4 : -4);

  if (view.phase === "resolved" && reveal) {
    const winnerId = reveal.winnerTeamId;
    const failed = reveal.failedTeamIds ?? [];
    const teams = stageTeamIds.map((teamId, index) => {
      const slot = slotOf(teamId);
      if (teamId === winnerId) {
        return fieldTeam(
          teamId,
          "جابوها",
          <DrawnPhone slot={slot} state="right" tilt={tilt(index)} />,
        );
      }
      if (failed.includes(teamId)) {
        return fieldTeam(
          teamId,
          failedAnswerLine(teamId),
          <DrawnPhone slot={slot} state="wrong" tilt={tilt(index)} />,
        );
      }
      return fieldTeam(
        teamId,
        winnerId ? "راحت عليهم" : "ما لقطوها",
        <DrawnPhone slot={slot} state="watching" tilt={tilt(index)} />,
      );
    }) as [FieldTeam, FieldTeam];
    const seenUpTo = winnerId
      ? (reveal.solvedAtClue ?? view.revealedClueCount)
      : view.revealedClueCount;
    const unseen = (reveal.clues ?? [])
      .filter((clue) => clue.order > seenUpTo && clue.text?.ar)
      .map((clue) => clue.text!.ar)
      .slice(0, 2);
    return (
      <LaqathaTvScreen
        testId="laqatha-tv-reveal"
        {...(scope ? { scope } : {})}
        title={
          winnerId
            ? `عرفوه من الدليل ${reveal.solvedAtClue ?? ""}!`
            : "محد عرفه!"
        }
        titleSize="lg"
        subtitle={subtitle}
        end={
          <NavigatorCta
            label={nextLabel}
            {...(navName && navigator
              ? {
                  person: {
                    kind: "moving" as const,
                    name: navName,
                    avatarKey: navigatorPerson?.avatarKey,
                    slot: slotOf(navigator.teamId),
                  },
                }
              : {})}
            {...(canAdvance
              ? { onAdvance: advance, advancing: sending === "advance" }
              : {})}
          />
        }
        teams={teams}
        rayColor={rayColor}
        center={
          <LaqathaCinema>
            <LaqathaRevealCenter
              title={reveal.title}
              {...(winnerId
                ? {
                    winner: {
                      name: teamName(winnerId),
                      slot: slotOf(winnerId),
                      points: reveal.points[winnerId] ?? 0,
                    },
                  }
                : {})}
              lines={unseen}
            />
          </LaqathaCinema>
        }
      />
    );
  }
  if (view.phase === "resolved") return null;

  const timer =
    seconds !== undefined ? (
      <LaqathaTimer
        seconds={seconds}
        fraction={timerFraction}
        label={view.phase === "claiming" ? "وقت الجواب" : "الدليل الجاي"}
        urgentFrom={
          view.phase === "claiming" ? TICK_FROM_SECONDS : CLUE_URGENT_SECONDS
        }
      />
    ) : undefined;

  if (view.phase === "claiming" && view.claimOwnerTeamId) {
    const owner = view.claimOwnerTeamId;
    const ownerSlot = slotOf(owner);
    const teams = stageTeamIds.map((teamId, index) => {
      const slot = slotOf(teamId);
      if (teamId === owner) {
        return fieldTeam(
          teamId,
          <LaqathaPlayerStatus
            avatarKey={claimant?.avatarKey}
            slot={slot}
            kind="writing"
            name={claimantName}
          />,
          <DrawnPhone slot={slot} state="typing" tilt={tilt(index)} />,
          true,
        );
      }
      return fieldTeam(
        teamId,
        view.failedTeamIds.includes(teamId)
          ? failedAnswerLine(teamId)
          : "ينتظرون",
        <DrawnPhone
          slot={slot}
          state={view.failedTeamIds.includes(teamId) ? "wrong" : "watching"}
          tilt={tilt(index)}
        />,
      );
    }) as [FieldTeam, FieldTeam];
    return (
      <LaqathaTvScreen
        testId="laqatha-tv-grab"
        {...(scope ? { scope } : {})}
        title={`${teamName(owner)} يجاوبون`}
        subtitle={subtitle}
        {...(timer ? { end: timer } : {})}
        teams={teams}
        rayColor={rayColor}
        center={
          // No clue on this screen while a team types: the server sends none.
          <LaqathaCinema closed>
            <LaqathaGrabCenter
              line={personPhrase("grab", claimantName)}
              avatarKey={claimant?.avatarKey}
              slot={ownerSlot}
              reward={view.currentReward}
            />
          </LaqathaCinema>
        }
      />
    );
  }

  // Revealing: the clues fall; anyone who knows grabs.
  const failedTeam = view.failedTeamIds.find((teamId) =>
    stageTeamIds.includes(teamId),
  );
  const stillIn = stageTeamIds.find((teamId) => teamId !== failedTeam);
  const teams = stageTeamIds.map((teamId, index) => {
    const slot = slotOf(teamId);
    if (view.failedTeamIds.includes(teamId)) {
      return fieldTeam(
        teamId,
        failedAnswerLine(teamId),
        <DrawnPhone slot={slot} state="wrong" tilt={tilt(index)} />,
      );
    }
    return fieldTeam(
      teamId,
      "اللي يعرفه يلقطها",
      <DrawnPhone slot={slot} state="grab" tilt={tilt(index)} />,
      true,
    );
  }) as [FieldTeam, FieldTeam];
  return (
    <LaqathaTvScreen
      testId="laqatha-tv-clues"
      {...(scope ? { scope } : {})}
      title={
        failedTeam && stillIn
          ? `غلط! باقي ${teamName(stillIn)}`
          : "وش اسم الفيلم؟"
      }
      question={!(failedTeam && stillIn)}
      subtitle={
        failedTeam ? `${teamName(failedTeam)} طلعوا من هالفيلم` : subtitle
      }
      {...(timer ? { end: timer } : {})}
      teams={teams}
      rayColor={rayColor}
      center={
        <LaqathaCinema>
          <LaqathaClueLadder clues={view.clues} />
        </LaqathaCinema>
      }
    />
  );
}
