"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import look from "@/components/look/look.module.css";
import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { UnderlinedWord } from "../match/components/key-word-title";
import { UnderlinedTitle } from "../match/components/underlined-title";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import {
  challengeCountWindow,
  countStartOnDevice,
  type CountStep,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  NavigatorCta,
  PlayField,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { usePlaySound } from "../match/components/stage/play-sound";
import {
  QuestionButton,
  QuestionTray,
} from "../match/components/stage/question-frame";
import { RingTimer } from "../match/components/stage/ring-timer";
import { useStageRayColor } from "../match/components/stage/stage-context";
import { personPhrase } from "../match/person-phrases";
import type { LatLng } from "../match/travel-call-map.geometry";
import {
  readTravelCallView,
  TRAVEL_CALL_ADVANCE_COMMAND,
  TRAVEL_CALL_CHALLENGE_NAME,
  TRAVEL_CALL_CLUE_MS,
  TRAVEL_CALL_LOCK_COMMAND,
  TRAVEL_CALL_MAX_MESSAGES,
  TRAVEL_CALL_PLACE_COMMAND,
  travelCallDescribeTitle,
  travelCallLockLabel,
  travelCallNextMessageLine,
  travelCallPinLabel,
  travelCallPointsLabel,
  travelCallQuestion,
  travelCallRoundMs,
  travelCallScoreLine,
  type TravelCallView,
} from "../match/travel-call.presentation";
import type { MatchActor } from "../match/types";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useLiveSession } from "../hooks/live-session-context";
import { usePhonesOnly } from "../hooks/use-phones-only";
import type { GameplayRuntimeSnapshot, LiveSessionSnapshot } from "../model";
import { STALE_REVISION_CODES } from "../realtime/live-session-socket";
import { navigatorName, readNavigator } from "./closest-view-model";
import { PLAYER_CHARACTERS } from "./player-characters";
import { useButtonLines } from "./button-lines";
import {
  preloadTravelCallMap,
  TravelCallMap,
  type TravelCallMapAnswer,
} from "./travel-call-map";
import {
  TravelCallNext,
  TravelCallPhonePlay,
  TravelCallPhoneReveal,
  TravelCallPhoneWaiting,
  TravelCallHeld,
} from "./travel-call-phone-screen";
import {
  TravelCallReadingPhone,
  TravelCallSoloReveal,
} from "./travel-call-solo-phone";
import { TravelCallTravellerPhone } from "./travel-call-traveller-phone";
import {
  SearchingPhone,
  StandingPhone,
  TravelCallTvMap,
  TravelCallTvMessages,
  TravelCallTvScreen,
  TravelCallTvStories,
  WritingPhone,
} from "./travel-call-tv-screen";

/** Who sends the messages when a team has one player: an Akwaan character. */
const SENDER = PLAYER_CHARACTERS.astronaut!.label;

/** How long a pin that did not arrive waits before it is sent again. */
const RESEND_PIN_MS = 800;

/** How many times a lock goes again before its button is given back. */
const LOCK_RESENDS = 5;

/** One press of the lock button, and everything sent for it. */
interface LockPress {
  commandId: string;
  payload: { roundIndex: number; lat: number; lng: number };
  /** The moment it was pressed in: past it, nothing more is sent. */
  guard: string;
  resends: number;
}

/** The room's screen: a new message, a team's lock, and a place that paid. */
function useTravelCallTvSounds(enabled: boolean, view: TravelCallView) {
  const play = usePlaySound();
  const locked = Object.values(view.teamStatus).filter(
    (team) => team.locked,
  ).length;
  const now = {
    round: view.roundIndex,
    phase: view.phase,
    // A message from رائد, or one more from either traveller.
    clue: Object.values(view.messageCounts).reduce(
      (sum, count) => sum + count,
      view.clueIndex,
    ),
    locked,
  };
  const key = JSON.stringify(now);
  const paid = view.reveal?.teams.some((team) => team.points > 0) ?? false;
  const before = useRef<typeof now>();
  useEffect(() => {
    const last = before.current;
    const next = JSON.parse(key) as typeof now;
    before.current = next;
    // Only what this screen saw happen is heard, never a reopened page.
    if (!enabled || !last) return;
    if (next.phase === "revealed") {
      if (last.phase !== "revealed") play(paid ? "bell" : "timeup");
    } else if (next.phase === "playing") {
      if (
        last.phase !== "playing" ||
        next.round !== last.round ||
        next.clue > last.clue
      ) {
        play("clue");
      } else if (next.locked > last.locked) {
        play("lock");
      }
    }
  }, [enabled, key, paid, play]);
  return useCallback(
    (step: CountStep) => {
      if (enabled) play("count", step);
    },
    [enabled, play],
  );
}

/**
 * «رسالة من المسافر» — both teams look for the same place at once, each on its
 * own map. One player in each writes to their team from a photo; where a team has
 * one player, رائد writes to both instead, three messages from hard to easy, and
 * the earlier a team locks the more it pays.
 *
 * The place and the other team's pin and words reach no screen before the
 * reveal, and the photo only the two travellers' phones, so this panel draws
 * what it is handed and withholds nothing itself.
 */
export function TravelCallGameplayPanel({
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
    () => readTravelCallView(runtime.modeState),
    [runtime.modeState],
  );
  const connected = connection === "connected";
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const onCountStep = useTravelCallTvSounds(!phone, view);

  const { mapKey } = view;
  useEffect(() => {
    if (mapKey) preloadTravelCallMap(mapKey);
  }, [mapKey]);

  // ── The clock ────────────────────────────────────────────────────────────
  const remainingMs = useInteractionDeadline(
    view.endsAt,
    view.phase !== "playing",
  );
  const timer =
    remainingMs !== undefined
      ? {
          seconds: Math.ceil(remainingMs / 1000),
          fraction: Math.min(1, remainingMs / travelCallRoundMs(view)),
        }
      : undefined;
  const messagesLeft = view.clueCount - 1 - view.clueIndex;
  const buttonLines = useButtonLines();
  const noTv = Boolean(usePhonesOnly());
  const nextMessageSeconds =
    remainingMs !== undefined && messagesLeft > 0
      ? Math.max(
          1,
          Math.ceil((remainingMs - messagesLeft * TRAVEL_CALL_CLUE_MS) / 1000),
        )
      : undefined;

  // ── This phone's own pin ─────────────────────────────────────────────────
  const [draft, setDraft] = useState<{ round: number; at: LatLng }>();
  /** The pin the server says it has, and the revision that shows it. */
  const [received, setReceived] = useState<{
    draft: NonNullable<typeof draft>;
    revision: number;
  }>();
  if (received && runtime.revision >= received.revision) {
    // From here the server's pin is the one to show: a teammate may have held
    // the map and moved it while this phone was away.
    setReceived(undefined);
    if (draft === received.draft) setDraft(undefined);
  }
  const [pending, setPending] = useState<string>();
  const lockedNow = view.actorTeamId
    ? view.teamStatus[view.actorTeamId]?.locked === true
    : false;
  // The server's next word on the round is what releases a pressed button.
  const guard = `${view.phase}:${view.roundIndex}:${String(lockedNow)}:${String(view.isMapHolder)}`;
  const [guardedAt, setGuardedAt] = useState(guard);
  if (guardedAt !== guard) {
    setGuardedAt(guard);
    setPending(undefined);
  }
  const holds =
    view.phase === "playing" &&
    view.isMapHolder &&
    !lockedNow &&
    can(TRAVEL_CALL_LOCK_COMMAND);
  const ownPin =
    holds && draft?.round === view.roundIndex ? draft.at : view.ownPin;

  const send = (
    commandType: string,
    payload: Record<string, number | string> = {},
    delivery?: Parameters<typeof gameplayCommand>[2],
    commandId?: string,
  ) =>
    gameplayCommand(
      "gameplay-command",
      {
        roundId: runtime.activeRound?.id,
        commandType,
        payload,
        ...(commandId ? { commandId } : {}),
      },
      delivery,
    );
  /** Whether the room is still where it was when this phone was pressed. */
  const stillAt =
    (phase: TravelCallView["phase"], roundIndex: number) =>
    (latest: LiveSessionSnapshot) => {
      if (!latest.gameplay) return false;
      const now = readTravelCallView(latest.gameplay.modeState);
      return now.phase === phase && now.roundIndex === roundIndex;
    };
  const advance = () => {
    if (pending || !connected) return;
    setPending("advance");
    try {
      send(
        TRAVEL_CALL_ADVANCE_COMMAND,
        {},
        {
          canResend: stillAt(view.phase, view.roundIndex),
          onOutcome: (outcome) => {
            if (outcome.status !== "accepted") setPending(undefined);
          },
        },
      );
    } catch {
      // The connection went between the last render and the press.
      setPending(undefined);
    }
  };

  // A lock is one press, however many times it has to be sent: the same place,
  // under the same id, for as long as this phone is where it was pressed. The
  // button stays down until the server has it, refuses it, or this gives up.
  const lockPress = useRef<LockPress>();
  const lockTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(lockTimer.current), []);
  useEffect(() => {
    if (lockPress.current?.guard === guard) return;
    lockPress.current = undefined;
    window.clearTimeout(lockTimer.current);
  }, [guard]);
  const deliverLock = useRef<(pressed: LockPress) => void>();
  deliverLock.current = (pressed) => {
    const giveBack = () => {
      if (lockPress.current !== pressed) return;
      lockPress.current = undefined;
      setPending(undefined);
    };
    const again = () => {
      if (lockPress.current !== pressed) return;
      if (pressed.resends >= LOCK_RESENDS) return giveBack();
      pressed.resends += 1;
      window.clearTimeout(lockTimer.current);
      lockTimer.current = window.setTimeout(() => {
        if (lockPress.current === pressed) deliverLock.current?.(pressed);
      }, RESEND_PIN_MS);
    };
    const open = stillAt("playing", pressed.payload.roundIndex);
    try {
      send(
        TRAVEL_CALL_LOCK_COMMAND,
        pressed.payload,
        {
          canResend: (latest) => {
            if (!open(latest)) return false;
            const now = readTravelCallView(latest.gameplay!.modeState);
            return (
              now.isMapHolder &&
              now.teamStatus[now.actorTeamId ?? ""]?.locked !== true
            );
          },
          onOutcome: (outcome) => {
            if (outcome.status === "accepted") return;
            if (outcome.status === "unknown") return again();
            if (outcome.status === "rejected") {
              // Its own answer was lost: the team is locked, as was asked.
              if (outcome.code === "TRAVEL_CALL_ALREADY_LOCKED") return;
              if (STALE_REVISION_CODES.includes(outcome.code)) return again();
            }
            giveBack();
          },
        },
        pressed.commandId,
      );
    } catch {
      // No connection: at the press that is said at once, later it may be back.
      if (pressed.resends === 0) giveBack();
      else again();
    }
  };
  const lock = () => {
    if (!ownPin || pending || !connected) return;
    setPending("lock");
    const pressed: LockPress = {
      commandId: crypto.randomUUID(),
      payload: {
        roundIndex: view.roundIndex,
        lat: ownPin.lat,
        lng: ownPin.lng,
      },
      guard,
      resends: 0,
    };
    lockPress.current = pressed;
    deliverLock.current?.(pressed);
  };

  // A pin on this screen is a pin the team is counting on: time may run out
  // with no lock. So each one is sent until the server has it or refuses it,
  // through a dropped connection too.
  const place = (at: LatLng) => setDraft({ round: view.roundIndex, at });
  const latestDraft = useRef(draft);
  const sentDraft = useRef<typeof draft>();
  const [resend, setResend] = useState(0);
  const resendTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(resendTimer.current), []);
  const deliver = useRef<(moved: NonNullable<typeof draft>) => void>();
  deliver.current = (moved) => {
    const again = () => {
      if (sentDraft.current !== moved) return;
      window.clearTimeout(resendTimer.current);
      resendTimer.current = window.setTimeout(() => {
        if (sentDraft.current !== moved) return;
        sentDraft.current = undefined;
        setResend((count) => count + 1);
      }, RESEND_PIN_MS);
    };
    const open = stillAt("playing", moved.round);
    try {
      send(
        TRAVEL_CALL_PLACE_COMMAND,
        { roundIndex: moved.round, ...moved.at },
        {
          // A place already moved again is not worth sending twice.
          canResend: (latest) => latestDraft.current === moved && open(latest),
          onOutcome: (outcome) => {
            if (
              outcome.status === "accepted" &&
              outcome.runtimeRevision !== undefined
            ) {
              setReceived({ draft: moved, revision: outcome.runtimeRevision });
            }
            if (
              outcome.status === "unknown" ||
              (outcome.status === "rejected" &&
                STALE_REVISION_CODES.includes(outcome.code))
            ) {
              again();
            }
          },
        },
      );
    } catch {
      again();
    }
  };
  const { roundIndex } = view;
  useEffect(() => {
    latestDraft.current = draft;
    if (!draft || draft.round !== roundIndex || sentDraft.current === draft)
      return;
    if (!holds || pending || !connected) return;
    sentDraft.current = draft;
    deliver.current?.(draft);
  }, [draft, roundIndex, holds, pending, connected, resend]);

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
      ? view.solo
        ? "النتيجة"
        : "شوفوا النتيجة"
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
          title={TRAVEL_CALL_CHALLENGE_NAME}
          startAt={startAt}
          testId="travel-call-phone-count"
        />
      );
    }
    return stageTeamIds.length === 2 ? (
      <ChallengeTvCount
        title={TRAVEL_CALL_CHALLENGE_NAME}
        testId="travel-call-tv-count"
        teams={stageTeamIds.map((id) => ({ id, slot: slotOf(id) }))}
        startAt={startAt}
        rayColor={rayColor}
        onStep={onCountStep}
      />
    ) : null;
  }

  const reveal = view.phase === "revealed" ? view.reveal : undefined;
  const country = view.answer === "country";
  const answer: TravelCallMapAnswer | undefined =
    reveal?.countryIso3 && country
      ? { country: reveal.countryIso3 }
      : reveal?.lat !== undefined && reveal.lng !== undefined
        ? { lat: reveal.lat, lng: reveal.lng }
        : undefined;
  const photoUrl = getMediaUrl(reveal?.media?.url);
  // A country's photo is of one sight in it, and the table will ask which.
  const photo =
    reveal && photoUrl
      ? {
          src: photoUrl,
          alt: reveal.sight ?? reveal.placeName,
          ...(reveal.sight ? { caption: `في الصورة: ${reveal.sight}` } : {}),
        }
      : undefined;
  const travelling = view.form === "traveller";
  /** Each team has its own traveller, so a screen for both names neither. */
  const question = travelCallQuestion(
    view.answer,
    travelling ? "المسافر" : SENDER,
  );
  const travellerName = (teamId?: string | null) =>
    person(view.roles[teamId ?? ""]?.travellerId)?.displayName;

  // ── The phone ────────────────────────────────────────────────────────────
  if (phone) {
    const ownTeamId =
      view.actorTeamId ?? person(participantId)?.teamId ?? undefined;
    const ownSlot = slotOf(ownTeamId);
    if (reveal && answer) {
      const own = reveal.teams.find((team) => team.teamId === ownTeamId);
      const next = can(TRAVEL_CALL_ADVANCE_COMMAND) ? (
        <TravelCallNext
          onClick={advance}
          disabled={!connected || pending === "advance"}
        >
          {nextLabel}
        </TravelCallNext>
      ) : navName && navigator ? (
        <TravelCallHeld
          person={{
            slot: slotOf(navigator.teamId),
            ...(navigatorPerson?.avatarKey
              ? { avatarKey: navigatorPerson.avatarKey }
              : {}),
          }}
        >
          {personPhrase("moving", navName)}
        </TravelCallHeld>
      ) : null;
      const map = (
        <TravelCallMap
          night
          mapKey={reveal.mapKey}
          view="result"
          answer={answer}
          pins={reveal.teams.flatMap((team) =>
            team.pin
              ? [
                  {
                    slot: slotOf(team.teamId),
                    at: team.pin,
                    large: team === own,
                  },
                ]
              : [],
          )}
        />
      );
      const under = country ? photo?.caption : reveal.country;
      // With no TV this phone is where both sides' pins are told.
      if (view.solo || noTv) {
        return (
          <TravelCallSoloReveal
            {...(photo ? { photo } : {})}
            placeName={reveal.placeName}
            {...(under ? { under } : {})}
            answer={view.answer}
            described={reveal.form === "describe"}
            map={map}
            sides={[...reveal.teams]
              .sort((a, b) => Number(b === own) - Number(a === own))
              .map((round) => ({
                slot: slotOf(round.teamId),
                name: teamName(round.teamId),
                round,
              }))}
            tray={next}
          />
        );
      }
      return (
        <TravelCallPhoneReveal
          {...(photo ? { photo } : {})}
          placeName={reveal.placeName}
          {...(under ? { under } : {})}
          map={map}
          {...(own ? { points: travelCallPointsLabel(own.points) } : {})}
          scored={(own?.points ?? 0) > 0}
          line={
            own
              ? own.pin
                ? travelCallScoreLine(own, "لكم", view.answer)
                : "ما حطّيتوا الدبوس"
              : ""
          }
          tray={next}
        />
      );
    }
    const otherTeamId = stageTeamIds.find((id) => id !== ownTeamId);
    if (view.phase === "reading") {
      return <TravelCallReadingPhone messages={view.messages} />;
    }
    if (
      view.isTraveller &&
      view.traveller &&
      (view.phase === "briefing" || view.phase === "playing")
    ) {
      const travellerPhoto =
        getMediaUrl(view.traveller.media?.url) || undefined;
      return (
        <TravelCallTravellerPhone
          key={view.roundIndex}
          question={view.solo ? travelCallDescribeTitle(view.answer) : question}
          {...(view.solo
            ? { solo: { waitingFor: teamName(otherTeamId) } }
            : {})}
          traveller={view.traveller}
          {...(travellerPhoto ? { photo: travellerPhoto } : {})}
          messages={view.messages}
          {...(timer ? { timer } : {})}
          phase={view.phase}
          locked={lockedNow}
          connected={connected}
          revision={runtime.revision}
          onCommand={(commandType, payload, onOutcome, commandId) =>
            send(
              commandType,
              { roundIndex: view.roundIndex, ...payload },
              { canResend: stillAt(view.phase, view.roundIndex), onOutcome },
              commandId,
            )
          }
        />
      );
    }
    if (view.phase === "playing" && view.hasSeenPhoto) {
      return (
        <TravelCallPhoneWaiting
          title={question}
          line="شفت الصورة، والباقي على فريقك"
        />
      );
    }
    if (view.phase !== "playing" || !mapKey || !ownTeamId) {
      return (
        <TravelCallPhoneWaiting
          {...(view.phase === "briefing"
            ? { title: question, line: "ثواني وتوصلكم أول رسالة" }
            : { title: noTv ? "ثواني ونبدأ" : "عيونكم على الشاشة" })}
        />
      );
    }
    const sender = travelling
      ? (travellerName(ownTeamId) ?? "المسافر")
      : SENDER;
    const holder = person(view.roles[ownTeamId]?.holderId);
    const rival =
      otherTeamId && !view.teamStatus[otherTeamId]?.locked
        ? otherTeamId
        : undefined;
    const line = lockedNow
      ? view.solo
        ? "تثبّت دبوسك"
        : "ثبّتوا المكان"
      : travelling
        ? holds
          ? "حرّك الدبوس على الخريطة"
          : "اتفقوا على المكان"
        : view.turned && view.clueIndex === 0
          ? "رائد ما قدر يقرأ الوصف، فهو اللي بيوصف"
          : nextMessageSeconds !== undefined
            ? travelCallNextMessageLine(nextMessageSeconds)
            : "هذي آخر رسالة";
    return (
      <TravelCallPhonePlay
        {...(timer ? { timer } : {})}
        title={travelCallQuestion(view.answer, sender)}
        line={line}
        sender={sender}
        messages={travelling ? view.messages : view.clues}
        empty="ننتظر أول رسالة"
        map={
          <TravelCallMap
            night
            mapKey={mapKey}
            view="phone"
            slot={ownSlot}
            pins={ownPin ? [{ slot: ownSlot, at: ownPin }] : []}
            {...(holds && !pending ? { onPin: place } : {})}
          />
        }
        {...(lockedNow
          ? {
              locked: rival
                ? { rival: slotOf(rival), title: `باقي ${teamName(rival)}` }
                : { title: "ننتظر الكشف" },
            }
          : {
              tray: holds ? (
                <QuestionTray>
                  <QuestionButton
                    data-testid="travel-call-lock"
                    onClick={lock}
                    disabled={!ownPin || !connected || pending === "lock"}
                    note={
                      travelling || messagesLeft === 0
                        ? buttonLines.travelLock
                        : buttonLines.travelLockEarly
                    }
                  >
                    {travelling
                      ? "ثبّت المكان"
                      : travelCallLockLabel(view.clueIndex)}
                  </QuestionButton>
                </QuestionTray>
              ) : (
                <TravelCallHeld
                  {...(holder
                    ? {
                        person: {
                          slot: ownSlot,
                          ...(holder.avatarKey
                            ? { avatarKey: holder.avatarKey }
                            : {}),
                        },
                      }
                    : {})}
                >
                  {personPhrase(
                    "pin",
                    holder?.displayName ?? teamName(ownTeamId),
                  )}
                </TravelCallHeld>
              ),
            })}
        {...(holds && !ownPin
          ? {
              hint: country
                ? "اسحب إصبعك، وأي مكان داخل الدولة صح"
                : "اسحب إصبعك على الخريطة وحط الدبوس",
            }
          : {})}
      />
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (stageTeamIds.length !== 2) return null;
  const round = { current: view.roundIndex + 1, total: view.roundCount };
  const tilt = (index: number) => (index === 0 ? 4 : -4);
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

  if (reveal && answer) {
    const place = (
      <TravelCallTvMap
        map={
          <TravelCallMap
            night
            mapKey={reveal.mapKey}
            view="result"
            answer={answer}
            {...(photo ? { photo } : {})}
            pins={reveal.teams.flatMap((team) =>
              team.pin && team.km !== null
                ? [
                    {
                      slot: slotOf(team.teamId),
                      at: team.pin,
                      large: true,
                      label: travelCallPinLabel(team.km, view.answer),
                    },
                  ]
                : [],
            )}
          />
        }
      />
    );
    return (
      <TravelCallTvScreen
        testId="travel-call-tv-reveal"
        rayColor={rayColor}
        {...(scope ? { scope } : {})}
        round={round}
        title={
          <span className={look.call}>
            <UnderlinedWord>
              <BidiText>{reveal.placeName}</BidiText>
            </UnderlinedWord>
          </span>
        }
        {...(country
          ? {}
          : { subtitle: <BidiText>{reveal.country}</BidiText> })}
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
            {...(can(TRAVEL_CALL_ADVANCE_COMMAND)
              ? { onAdvance: advance, advancing: pending === "advance" }
              : {})}
          />
        }
      >
        {reveal.form === "traveller" ? (
          <TravelCallTvStories
            center={place}
            stories={stageTeamIds.map((teamId) => {
              const team = reveal.teams.find(
                (entry) => entry.teamId === teamId,
              );
              return {
                id: teamId,
                name: teamName(teamId),
                slot: slotOf(teamId),
                points: team?.points ?? 0,
                line: team?.pin
                  ? travelCallScoreLine(team, "لهم", view.answer)
                  : "ما حطّوا الدبوس",
                author: `رسائل ${person(team?.travellerId)?.displayName ?? "المسافر"}`,
                messages: team?.messages ?? [],
                ...(team?.lastBlocked
                  ? { blocked: team.lastBlocked.text }
                  : {}),
              };
            })}
          />
        ) : (
          <PlayField
            columns
            rayColor={rayColor}
            center={place}
            teams={field((teamId, index) => {
              const team = reveal.teams.find(
                (entry) => entry.teamId === teamId,
              );
              const points = team?.points ?? 0;
              return {
                status: team?.pin
                  ? travelCallScoreLine(team, "لهم", view.answer)
                  : "ما حطّوا الدبوس",
                phone: (
                  <StandingPhone
                    slot={slotOf(teamId)}
                    pose={points > 0 ? "cheer" : "sad"}
                  >
                    <DrawnPhone
                      slot={slotOf(teamId)}
                      state="points"
                      tilt={tilt(index)}
                      figure={points > 0 ? `+${points}` : "0"}
                      chipTone={points > 0 ? "mint" : "white"}
                    />
                  </StandingPhone>
                ),
              };
            })}
          />
        )}
      </TravelCallTvScreen>
    );
  }

  // The count is over and somebody the round needs is not here yet.
  const awaited = view.phase === "gathering" && !view.visibleFrom;
  const open = view.phase === "playing";
  if (!mapKey || !(open || view.phase === "briefing" || awaited)) return null;
  const writing = travelling && !awaited;
  return (
    <TravelCallTvScreen
      testId={awaited ? "travel-call-tv-awaited" : "travel-call-tv-play"}
      rayColor={rayColor}
      {...(scope ? { scope } : {})}
      round={round}
      title={<UnderlinedTitle text={awaited ? "ننتظر لاعب يرجع" : question} />}
      subtitle={
        awaited
          ? "ثواني ونكمل"
          : writing
            ? country
              ? "كل مسافر يكتب لفريقه، وأي مكان داخل الدولة صح"
              : "كل مسافر يكتب لفريقه، والفريق يدوّر مكانه"
            : country
              ? "أي مكان داخل الدولة صح، واللي يثبّت بدري ياخذ أكثر"
              : "اللي يثبّت بدري ياخذ أكثر، بس ما يقدر يغيّر"
      }
      {...(timer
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
    >
      <PlayField
        columns
        rayColor={rayColor}
        teams={field((teamId, index) => {
          const slot = slotOf(teamId);
          if (view.teamStatus[teamId]?.locked) {
            return {
              status: "ثبّتوا المكان",
              phone: (
                <StandingPhone slot={slot}>
                  <DrawnPhone slot={slot} state="locked" tilt={tilt(index)} />
                </StandingPhone>
              ),
            };
          }
          if (writing) {
            const sent = view.messageCounts[teamId] ?? 0;
            return {
              status:
                sent >= TRAVEL_CALL_MAX_MESSAGES
                  ? "وصلت كل الرسائل"
                  : personPhrase(
                      "writing",
                      travellerName(teamId) ?? teamName(teamId),
                    ),
              phone: (
                <StandingPhone slot={slot}>
                  <WritingPhone slot={slot} tilt={tilt(index)} sent={sent} />
                </StandingPhone>
              ),
            };
          }
          return {
            status: awaited ? "ينتظرون" : "يدوّرون على الخريطة",
            phone: (
              <StandingPhone slot={slot}>
                <SearchingPhone slot={slot} tilt={tilt(index)} />
              </StandingPhone>
            ),
          };
        })}
        center={
          writing || awaited ? (
            <TravelCallTvMap
              map={<TravelCallMap night mapKey={mapKey} view="tv" pins={[]} />}
            />
          ) : (
            <TravelCallTvMessages
              sender={SENDER}
              messages={view.clues}
              total={view.clueCount}
              map={
                <TravelCallMap night mapKey={mapKey} view="phone" pins={[]} />
              }
            />
          )
        }
      />
    </TravelCallTvScreen>
  );
}
