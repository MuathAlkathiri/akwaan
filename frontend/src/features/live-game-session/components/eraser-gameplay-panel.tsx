"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import look from "@/components/look/look.module.css";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { EraserBoard } from "../eraser/eraser-board";
import { EraserDrawerPhone } from "../eraser/eraser-drawer-phone";
import {
  EraserGuesserPhone,
  WordLetters,
} from "../eraser/eraser-guesser-phone";
import { EraserRivalPhone } from "../eraser/eraser-rival-phone";
import {
  DrawingSide,
  EraserTvPage,
  EraserTvScreen,
  EraserTwoColourName,
  ErasingSide,
} from "../eraser/eraser-tv-screen";
import styles from "../eraser/eraser.module.css";
import {
  useEraserDrawing,
  type EraserDrawing,
} from "../eraser/use-eraser-drawing";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useLiveSession } from "../hooks/live-session-context";
import { UnderlinedWord } from "../match/components/key-word-title";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  challengeCountWindow,
  countStartOnDevice,
  type CountStep,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { DeciderHighlight } from "../match/components/stage/decider-highlight";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionStamp,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import { QuestionNavTray } from "../match/components/stage/question-moments";
import {
  NavigatorCta,
  PlayField,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { usePlaySound } from "../match/components/stage/play-sound";
import { RingTimer } from "../match/components/stage/ring-timer";
import { useStageRayColor } from "../match/components/stage/stage-context";
import { UnderlinedTitle } from "../match/components/underlined-title";
import {
  ERASER_ADVANCE_COMMAND,
  ERASER_BLOCKS_PER_ROUND,
  ERASER_CHALLENGE_NAME,
  ERASER_GUESS_COMMAND,
  ERASER_PICK_COMMAND,
  eraserPointsLabel,
  eraserRoundLine,
  eraserWorthLine,
  readEraserView,
  type EraserView,
} from "../match/eraser.presentation";
import { personPhrase } from "../match/person-phrases";
import type { MatchActor } from "../match/types";
import type { GameplayRuntimeSnapshot, LiveSessionSnapshot } from "../model";
import { navigatorName, readNavigator } from "./closest-view-model";
import { PLAYER_CHARACTERS } from "./player-characters";
import { StandingPhone } from "./travel-call-tv-screen";
import type { PhoneNav } from "./ryo-phone-screen";

/** Who draws when a team has one player: an Akwaan character. */
const CHARACTER = PLAYER_CHARACTERS.astronaut!.label;
const CHOICE_MS = 12_000;

/** The room's screen: the eraser, a «صدّ!», a guess, a letter, and the end. */
function useEraserTvSounds(
  enabled: boolean,
  view: EraserView,
  drawing: EraserDrawing,
) {
  const play = usePlaySound();
  const key = JSON.stringify({
    phase: view.phase,
    round: `${view.roundIndex}:${view.attempt}`,
    guesses: view.guesses.length,
    letters: view.letters.filter((letter) => letter && letter !== " ").length,
  });
  const guessed = Boolean(view.reveal?.guessedBy);
  const before = useRef<string>();
  useEffect(() => {
    const last = before.current && JSON.parse(before.current);
    const next = JSON.parse(key);
    before.current = key;
    // Only what this screen saw happen is heard, never a reopened page.
    if (!enabled || !last) return;
    if (next.phase === "revealed") {
      if (last.phase !== "revealed") play(guessed ? "bell" : "timeup");
    } else if (next.phase === "drawing") {
      if (last.phase !== "drawing") play("draw");
      else if (next.letters > last.letters) play("clue");
      else if (next.guesses > last.guesses) play("pop");
    }
  }, [enabled, key, guessed, play]);
  const { watch } = drawing;
  useEffect(() => {
    if (!enabled) return;
    let swipe = -1;
    return watch(({ applied }) => {
      for (const { op } of applied) {
        if (op[0] === "b") play("lock");
        // One sound a swipe, however many pieces it arrives in.
        else if (op[0] === "e" && op[1] !== swipe) {
          swipe = op[1];
          play("steal");
        }
      }
    });
  }, [enabled, watch, play]);
  return useCallback(
    (step: CountStep) => {
      if (enabled) play("count", step);
    },
    [enabled, play],
  );
}

/**
 * «رسمسح»: one draws, their team guesses, and a rival erases it meanwhile.
 *
 * The word reaches only the drawer's phone and the eraser's, so this draws what
 * it was handed and withholds nothing itself. The drawing travels beside the
 * snapshots, on its own messages (`useEraserDrawing`).
 */
export function EraserGameplayPanel({
  runtime,
  actor,
}: {
  runtime: GameplayRuntimeSnapshot;
  actor?: MatchActor;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const nowMs = useLiveSessionClock();
  const mobile = useMobileSurface();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const phone = actor ? actor === "participant" : mobile;
  const view = useMemo(
    () => readEraserView(runtime.modeState),
    [runtime.modeState],
  );
  const connected = connection === "connected";
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const live = view.phase === "drawing";
  const revealed = view.phase === "revealed";
  const drawing = useEraserDrawing({
    round:
      live || revealed
        ? `${runtime.runtimeId}:${view.roundIndex}:${view.attempt}`
        : undefined,
    atOnce: revealed || (phone && view.role === "drawer"),
  });
  const onCountStep = useEraserTvSounds(!phone, view, drawing);

  // ── The clock ────────────────────────────────────────────────────────────
  const roundMs = view.roundSeconds * 1000;
  const drawingLeftMs = useInteractionDeadline(view.endsAt, !live);
  const choosingLeftMs = useInteractionDeadline(
    view.choosingUntil,
    view.phase !== "choosing",
  );
  const elapsedMs = roundMs - (drawingLeftMs ?? roundMs);
  const leftMs = drawingLeftMs ?? choosingLeftMs;
  const timer =
    leftMs !== undefined
      ? {
          seconds: Math.ceil(leftMs / 1000),
          fraction: Math.min(1, leftMs / (live ? roundMs : CHOICE_MS)),
          ...(live ? {} : { urgentFrom: 4 }),
        }
      : undefined;

  // ── Commands ─────────────────────────────────────────────────────────────
  const [pending, setPending] = useState<string>();
  const moment = `${view.phase}:${view.roundIndex}:${view.attempt}`;
  const [pressedIn, setPressedIn] = useState(moment);
  if (pressedIn !== moment) {
    setPressedIn(moment);
    setPending(undefined);
  }
  const stillHere = (latest: LiveSessionSnapshot) => {
    if (!latest.gameplay) return false;
    const now = readEraserView(latest.gameplay.modeState);
    return `${now.phase}:${now.roundIndex}:${now.attempt}` === moment;
  };
  const send = (
    commandType: string,
    payload: Record<string, number | string>,
    press?: string,
  ) => {
    if (press) {
      if (pending || !connected) return;
      setPending(press);
    }
    try {
      gameplayCommand(
        "gameplay-command",
        { roundId: runtime.activeRound?.id, commandType, payload },
        {
          canResend: stillHere,
          onOutcome: (outcome) => {
            if (press && outcome.status !== "accepted") setPending(undefined);
          },
        },
      );
    } catch {
      // The connection went between the last render and the press.
      if (press) setPending(undefined);
    }
  };
  const advance = () => send(ERASER_ADVANCE_COMMAND, {}, "advance");

  // ── Shared reads ─────────────────────────────────────────────────────────
  const allTeams = snapshot?.teams ?? [];
  const teamName = (teamId?: string | null) =>
    allTeams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, allTeams).slot;
  const person = (id?: string | null) =>
    id ? snapshot?.participants.find((entry) => entry.id === id) : undefined;
  const stageTeamIds = (
    view.teamIds.length === 2 ? view.teamIds : allTeams.map((team) => team.id)
  ).slice(0, 2);
  const scope = runtimeScopeName(runtime);
  const nextLabel =
    view.roundIndex + 1 >= view.roundCount
      ? "شوفوا النتيجة"
      : `الجولة ${view.roundIndex + 2}`;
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
  const drawerLine = personPhrase(
    "drawing",
    view.form === "character"
      ? CHARACTER
      : (person(view.drawerId)?.displayName ?? teamName(view.drawTeamId)),
  );
  const rubberLine = personPhrase(
    "rubber",
    person(view.eraserId)?.displayName ?? teamName(view.eraseTeamId),
  );
  const rivalSlot = slotOf(view.eraseTeamId);
  const { reveal } = view;
  const worth = eraserWorthLine(elapsedMs);

  // ── The count before the first round ─────────────────────────────────────
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const countWindow =
    view.phase === "gathering" && Number.isFinite(serverAnchorMs)
      ? challengeCountWindow({
          visibleFrom: view.visibleFrom,
          serverNowMs:
            serverAnchorMs +
            Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs)),
        })
      : undefined;
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    if (phone) {
      return (
        <ChallengePhoneCount
          title={ERASER_CHALLENGE_NAME}
          startAt={startAt}
          testId="eraser-phone-count"
        />
      );
    }
    return stageTeamIds.length === 2 ? (
      <ChallengeTvCount
        title={ERASER_CHALLENGE_NAME}
        testId="eraser-tv-count"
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
    const clock = timer ? { timer } : {};
    const seam = timer ? { timer: <SeamRing {...timer} /> } : {};
    if (revealed && reveal) {
      const own = ownTeamId ? (reveal.points[ownTeamId] ?? 0) : 0;
      const nav: PhoneNav = can(ERASER_ADVANCE_COMMAND)
        ? {
            kind: "button",
            label: nextLabel,
            onClick: advance,
            busy: !connected || pending === "advance",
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
          : { kind: "none" };
      return (
        <QuestionFrame testId="eraser-phone-reveal">
          <QuestionStage
            className={styles.revealed}
            board={
              <>
                <QuestionTitle main>
                  <BidiText>{reveal.word ?? "وش الرسمة؟"}</BidiText>
                </QuestionTitle>
                <QuestionLine>
                  <BidiText>
                    {eraserRoundLine(reveal, {
                      drawTeam: teamName(reveal.drawTeamId),
                      eraseTeam: teamName(reveal.eraseTeamId),
                    })}
                  </BidiText>
                </QuestionLine>
                <div className={styles.fit}>
                  <EraserBoard
                    drawing={drawing}
                    rivalSlot={slotOf(reveal.eraseTeamId)}
                    label="الرسمة كاملة"
                    reveal
                  />
                </div>
                {own > 0 ? (
                  <QuestionStamp testId="eraser-phone-points">
                    لكم {eraserPointsLabel(own)}
                  </QuestionStamp>
                ) : (
                  <QuestionLine testId="eraser-phone-points">
                    <b>{eraserPointsLabel(0)}</b>
                  </QuestionLine>
                )}
              </>
            }
          />
          {nav.kind !== "none" && (
            <QuestionSheet
              tray={<QuestionNavTray nav={nav} testId="eraser-phone-next" />}
            />
          )}
        </QuestionFrame>
      );
    }
    if (live && view.role === "drawer" && view.word) {
      return (
        <EraserDrawerPhone
          key={`${view.roundIndex}:${view.attempt}`}
          drawing={drawing}
          word={view.word}
          accepted={view.accepted}
          rivalSlot={rivalSlot}
          elapsedMs={elapsedMs}
          {...clock}
        />
      );
    }
    if (live && view.role === "eraser" && view.word) {
      return (
        <EraserRivalPhone
          key={`${view.roundIndex}:${view.attempt}`}
          drawing={drawing}
          word={view.word}
          slot={rivalSlot}
          elapsedMs={elapsedMs}
          {...clock}
        />
      );
    }
    if (live && view.role === "guesser") {
      const mine = view.guesses.flatMap(({ by, text }, index) =>
        by === participantId ? [{ text, key: `${index}:${text}` }] : [],
      );
      const lastWrong = mine[mine.length - 1];
      return (
        <EraserGuesserPhone
          key={`${view.roundIndex}:${view.attempt}`}
          drawing={drawing}
          rivalSlot={rivalSlot}
          letters={view.letters}
          {...(lastWrong ? { lastWrong } : {})}
          elapsedMs={elapsedMs}
          worth={worth}
          holdsGuard={view.holdsGuard}
          connected={connected}
          onGuess={(text) =>
            send(ERASER_GUESS_COMMAND, { roundIndex: view.roundIndex, text })
          }
          {...clock}
        />
      );
    }
    const erases = ownTeamId !== undefined && ownTeamId === view.eraseTeamId;
    if (live) {
      return (
        <QuestionFrame testId="eraser-phone-watch">
          <QuestionStage
            className={styles.watched}
            board={
              <div className={styles.fit}>
                <EraserBoard
                  drawing={drawing}
                  rivalSlot={rivalSlot}
                  label="الرسمة"
                  rubber={drawing.rubber}
                />
              </div>
            }
          />
          <QuestionSheet {...seam} className={styles.watcher ?? ""}>
            <QuestionWaiting
              main
              slot={ownSlot}
              title={<bdi>{erases ? rubberLine : drawerLine}</bdi>}
            >
              <QuestionLine>
                {erases ? "فريقكم يمسح، والكلمة سر" : "تابعوا الرسمة"}
              </QuestionLine>
            </QuestionWaiting>
          </QuestionSheet>
        </QuestionFrame>
      );
    }
    if (view.phase === "choosing" && view.offer.length) {
      return (
        <QuestionFrame testId="eraser-phone-choose">
          <QuestionStage>
            <QuestionPrompt>وش بترسمون؟</QuestionPrompt>
            <QuestionLine>بدون حروف ولا أرقام</QuestionLine>
          </QuestionStage>
          <QuestionSheet
            {...seam}
            tray={
              <QuestionTray>
                {view.offer.map((word, index) => (
                  <QuestionButton
                    key={word}
                    size="tall"
                    data-testid={`eraser-word-${index}`}
                    className={styles.word}
                    disabled={!connected || pending !== undefined}
                    onClick={() =>
                      send(
                        ERASER_PICK_COMMAND,
                        { roundIndex: view.roundIndex, index },
                        "pick",
                      )
                    }
                  >
                    <BidiText>{word}</BidiText>
                  </QuestionButton>
                ))}
              </QuestionTray>
            }
          />
        </QuestionFrame>
      );
    }
    const waiting =
      view.phase !== "choosing"
        ? { title: "عيونكم على الشاشة" }
        : view.eraserId === participantId
          ? {
              title: "الممحاة عندك",
              line: "امسحوا رسمتهم بالإصبع، ومعكم 20 مربع",
            }
          : erases
            ? { title: rubberLine, line: drawerLine }
            : {
                title: drawerLine,
                line: view.holdsGuard
                  ? "خمّنوا، ومعكم صدّة وحدة للممحاة"
                  : "خمّنوا أول ما يبدأ الرسم",
              };
    return (
      <QuestionFrame testId="eraser-phone-waiting">
        <QuestionStage>
          <QuestionCharacter slot={ownSlot} size="lg" pose="stand" />
          <QuestionTitle main>
            <bdi>{waiting.title}</bdi>
          </QuestionTitle>
          {waiting.line && (
            <QuestionLine>
              <bdi>{waiting.line}</bdi>
            </QuestionLine>
          )}
        </QuestionStage>
        {timer && <QuestionSheet {...seam} />}
      </QuestionFrame>
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (stageTeamIds.length !== 2) return null;
  const round = { current: view.roundIndex + 1, total: view.roundCount };
  const field = (
    draw: (
      teamId: string,
      index: number,
    ) => Pick<FieldTeam, "status" | "phone">,
  ) =>
    stageTeamIds.map((teamId, index) => ({
      id: teamId,
      name: teamName(teamId),
      slot: slotOf(teamId),
      ...draw(teamId, index),
    })) as [FieldTeam, FieldTeam];
  const screen = {
    rayColor,
    round,
    ...(scope ? { scope } : {}),
  };

  if (revealed && reveal) {
    const names = {
      drawTeam: teamName(reveal.drawTeamId),
      eraseTeam: teamName(reveal.eraseTeamId),
    };
    return (
      <EraserTvScreen
        {...screen}
        testId="eraser-tv-reveal"
        title={
          reveal.word ? (
            <span className={look.call}>
              <UnderlinedWord>
                <BidiText>{reveal.word}</BidiText>
              </UnderlinedWord>
            </span>
          ) : (
            "الجولة الجاية"
          )
        }
        subtitle={eraserRoundLine(reveal, names)}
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
            {...(can(ERASER_ADVANCE_COMMAND)
              ? { onAdvance: advance, advancing: pending === "advance" }
              : {})}
          />
        }
      >
        <PlayField
          columns
          columnWidth={260}
          rayColor={rayColor}
          center={
            <EraserTvPage>
              <EraserBoard
                drawing={drawing}
                rivalSlot={slotOf(reveal.eraseTeamId)}
                label="الرسمة كاملة"
                reveal
              />
            </EraserTvPage>
          }
          teams={field((teamId, index) => {
            const points = reveal.points[teamId] ?? 0;
            const guesser =
              teamId === reveal.drawTeamId
                ? person(reveal.guessedBy)?.displayName
                : undefined;
            return {
              status: guesser
                ? personPhrase("solved", guesser)
                : teamId === reveal.drawTeamId
                  ? "رسموا"
                  : "مسحوا",
              phone: (
                <StandingPhone
                  slot={slotOf(teamId)}
                  pose={points > 0 ? "cheer" : "sad"}
                >
                  <DrawnPhone
                    slot={slotOf(teamId)}
                    state="points"
                    tilt={index === 0 ? 4 : -4}
                    figure={points > 0 ? `+${points}` : "0"}
                    chipTone={points > 0 ? "mint" : "white"}
                  />
                </StandingPhone>
              ),
            };
          })}
        />
      </EraserTvScreen>
    );
  }

  // Between the count and the drawing: who draws, who erases, or who is awaited.
  if (!live && view.phase !== "choosing" && view.phase !== "gathering")
    return null;
  const known = view.drawTeamId !== undefined && view.phase !== "gathering";
  const drawerPerson = person(view.drawerId);
  const sides = field((teamId) => {
    const draws = teamId === view.drawTeamId;
    return {
      status: known
        ? draws
          ? // A person's name is already said large above the page.
            drawerPerson
            ? "يخمّنون"
            : drawerLine
          : rubberLine
        : "ينتظرون",
      phone: draws ? (
        <DrawingSide
          slot={slotOf(teamId)}
          guesses={view.guesses.map(({ text }) => text)}
          guardUsed={drawing.rival?.guardUsed ?? false}
        />
      ) : (
        <ErasingSide
          slot={slotOf(teamId)}
          left={drawing.rival?.left ?? ERASER_BLOCKS_PER_ROUND}
        />
      ),
    };
  });
  return (
    <EraserTvScreen
      {...screen}
      testId={live ? "eraser-tv-play" : "eraser-tv-ready"}
      title={
        live && view.letters.length ? (
          <WordLetters letters={view.letters} large />
        ) : (
          <UnderlinedTitle
            text={
              live
                ? "وش الرسمة؟"
                : known
                  ? view.restarted
                    ? "نعيد الجولة"
                    : "جهزوا نفسكم"
                  : "ننتظر لاعب يرجع"
            }
          />
        )
      }
      subtitle={
        live
          ? worth
          : known
            ? `${teamName(view.drawTeamId)} يخمّنون، و${teamName(view.eraseTeamId)} يمسحون`
            : "ثواني ونكمل"
      }
      {...(timer
        ? {
            end: (
              <RingTimer
                seconds={timer.seconds}
                fraction={timer.fraction}
                size="tv-sm"
                {...(timer.urgentFrom ? { urgentFrom: timer.urgentFrom } : {})}
              />
            ),
          }
        : {})}
    >
      <PlayField
        columns
        columnWidth={260}
        rayColor={rayColor}
        teams={sides}
        center={
          <EraserTvPage>
            {/* Said large under the header, where the whole room looks. */}
            {known && drawerPerson && (
              <DeciderHighlight
                kind="drawing"
                name={drawerPerson.displayName}
                avatarKey={drawerPerson.avatarKey}
                slot={slotOf(view.drawTeamId)}
              />
            )}
            {live ? (
              <EraserBoard
                drawing={drawing}
                rivalSlot={rivalSlot}
                label="الرسمة"
                rubber={drawing.rubber}
              />
            ) : (
              <EraserTwoColourName
                drawSlot={slotOf(view.drawTeamId)}
                eraseSlot={rivalSlot}
              />
            )}
          </EraserTvPage>
        }
      />
    </EraserTvScreen>
  );
}
