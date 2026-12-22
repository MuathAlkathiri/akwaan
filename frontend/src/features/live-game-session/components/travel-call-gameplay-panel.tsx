"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { getMediaUrl } from "@/lib/api/media-url";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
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
  type FieldTeam,
} from "../match/components/stage/play-field";
import { usePlaySound } from "../match/components/stage/play-sound";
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
  TRAVEL_CALL_PLACE_COMMAND,
  travelCallDistanceLine,
  travelCallKm,
  travelCallLockLabel,
  travelCallNextMessageLine,
  travelCallPointsLabel,
  type TravelCallView,
} from "../match/travel-call.presentation";
import type { MatchActor } from "../match/types";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useLiveSession } from "../hooks/live-session-context";
import type { GameplayRuntimeSnapshot, LiveSessionSnapshot } from "../model";
import { STALE_REVISION_CODES } from "../realtime/live-session-socket";
import { navigatorName, readNavigator } from "./closest-view-model";
import { PLAYER_CHARACTERS } from "./player-characters";
import { RyoPhoneWaiting } from "./ryo-phone-screen";
import { preloadTravelCallMap, TravelCallMap } from "./travel-call-map";
import {
  TravelCallButton,
  TravelCallPhonePlay,
  TravelCallPhoneReveal,
  TravelCallStill,
} from "./travel-call-phone-screen";
import {
  SearchingPhone,
  TRAVEL_CALL_PHOTO_ROOM,
  TravelCallTvMessages,
  TravelCallTvPlace,
  TravelCallTvScreen,
} from "./travel-call-tv-screen";

/** Who sends the messages when a team has one player: an Akwaan character. */
const SENDER = PLAYER_CHARACTERS.astronaut!.label;

/** How long a pin that did not arrive waits before it is sent again. */
const RESEND_PIN_MS = 800;

/** The room's screen: a new message, a team's lock, and a place that paid. */
function useTravelCallTvSounds(enabled: boolean, view: TravelCallView) {
  const play = usePlaySound();
  const locked = Object.values(view.teamStatus).filter(
    (team) => team.locked,
  ).length;
  const now = {
    round: view.roundIndex,
    phase: view.phase,
    clue: view.clueIndex,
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
 * own map. In this form رائد sends three messages, hard to easy, and a team
 * locks once: the earlier, the more it pays.
 *
 * The place, the photo and the other team's pin reach no screen before the
 * reveal, so this panel draws what it is handed and withholds nothing itself.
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
          fraction: Math.min(
            1,
            remainingMs / (TRAVEL_CALL_CLUE_MS * view.clueCount),
          ),
        }
      : undefined;
  const messagesLeft = view.clueCount - 1 - view.clueIndex;
  const nextMessageSeconds =
    remainingMs !== undefined && messagesLeft > 0
      ? Math.max(
          1,
          Math.ceil((remainingMs - messagesLeft * TRAVEL_CALL_CLUE_MS) / 1000),
        )
      : undefined;

  // ── This phone's own pin ─────────────────────────────────────────────────
  const [draft, setDraft] = useState<{ round: number; at: LatLng }>();
  const [pending, setPending] = useState<string>();
  const lockedNow = view.actorTeamId
    ? view.teamStatus[view.actorTeamId]?.locked === true
    : false;
  // The server's next word on the round is what releases a pressed button.
  const guard = `${view.phase}:${view.roundIndex}:${String(lockedNow)}`;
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
    payload: Record<string, number> = {},
    delivery?: Parameters<typeof gameplayCommand>[2],
  ) =>
    gameplayCommand(
      "gameplay-command",
      { roundId: runtime.activeRound?.id, commandType, payload },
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
  const press = (
    name: "lock" | "advance",
    commandType: string,
    payload: Record<string, number>,
  ) => {
    if (pending || !connected) return;
    setPending(name);
    try {
      send(commandType, payload, {
        canResend: stillAt(view.phase, view.roundIndex),
        onOutcome: (outcome) => {
          if (outcome.status !== "accepted") setPending(undefined);
        },
      });
    } catch {
      // The connection went between the last render and the press.
      setPending(undefined);
    }
  };
  const lock = () => {
    if (!ownPin) return;
    press("lock", TRAVEL_CALL_LOCK_COMMAND, {
      roundIndex: view.roundIndex,
      lat: ownPin.lat,
      lng: ownPin.lng,
    });
  };
  const advance = () => press("advance", TRAVEL_CALL_ADVANCE_COMMAND, {});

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
  const answer = reveal ? { lat: reveal.lat, lng: reveal.lng } : undefined;
  const revealPoints =
    reveal && answer
      ? [
          answer,
          ...reveal.teams.flatMap((team) => (team.pin ? [team.pin] : [])),
        ]
      : [];
  const photo = getMediaUrl(reveal?.media?.url) || undefined;
  const title = `وين ${SENDER}؟`;

  // ── The phone ────────────────────────────────────────────────────────────
  if (phone) {
    const ownTeamId =
      view.actorTeamId ?? person(participantId)?.teamId ?? undefined;
    const ownSlot = slotOf(ownTeamId);
    if (reveal && answer) {
      const own = reveal.teams.find((team) => team.teamId === ownTeamId);
      return (
        <TravelCallPhoneReveal
          {...(photo ? { photo } : {})}
          placeName={reveal.placeName}
          country={reveal.country}
          map={
            <TravelCallMap
              mapKey={reveal.mapKey}
              view={{ fit: revealPoints }}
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
          }
          {...(own ? { points: travelCallPointsLabel(own.points) } : {})}
          scored={(own?.points ?? 0) > 0}
          line={
            own
              ? own.pin
                ? travelCallDistanceLine(own)
                : "ما حطّيتوا الدبوس"
              : ""
          }
          foot={
            can(TRAVEL_CALL_ADVANCE_COMMAND) ? (
              <TravelCallButton
                testId="travel-call-phone-next"
                onClick={advance}
                disabled={!connected || pending === "advance"}
              >
                {nextLabel}
              </TravelCallButton>
            ) : navName && navigator ? (
              <TravelCallStill
                person={{
                  slot: slotOf(navigator.teamId),
                  ...(navigatorPerson?.avatarKey
                    ? { avatarKey: navigatorPerson.avatarKey }
                    : {}),
                }}
              >
                {personPhrase("moving", navName)}
              </TravelCallStill>
            ) : null
          }
        />
      );
    }
    if (view.phase !== "playing" || !mapKey || !ownTeamId) {
      return (
        <RyoPhoneWaiting testId="travel-call-phone-waiting">
          عيونكم على الشاشة
        </RyoPhoneWaiting>
      );
    }
    const holder = person(view.roles[ownTeamId]?.holderId);
    const otherTeamId = stageTeamIds.find((id) => id !== ownTeamId);
    const line = lockedNow
      ? otherTeamId && !view.teamStatus[otherTeamId]?.locked
        ? `باقي ${teamName(otherTeamId)}`
        : "ننتظر الكشف"
      : nextMessageSeconds !== undefined
        ? travelCallNextMessageLine(nextMessageSeconds)
        : "هذي آخر رسالة";
    return (
      <TravelCallPhonePlay
        {...(timer ? { timer } : {})}
        title={title}
        line={line}
        sender={SENDER}
        messages={view.clues}
        map={
          <TravelCallMap
            mapKey={mapKey}
            view="phone"
            slot={ownSlot}
            pins={ownPin ? [{ slot: ownSlot, at: ownPin }] : []}
            {...(holds && !pending ? { onPin: place } : {})}
          />
        }
        foot={
          lockedNow ? (
            <TravelCallStill>ثبّتوا المكان</TravelCallStill>
          ) : holds ? (
            <TravelCallButton
              testId="travel-call-lock"
              onClick={lock}
              disabled={!ownPin || !connected || pending === "lock"}
            >
              {travelCallLockLabel(view.clueIndex)}
            </TravelCallButton>
          ) : (
            <TravelCallStill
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
              {personPhrase("pin", holder?.displayName ?? teamName(ownTeamId))}
            </TravelCallStill>
          )
        }
        {...(holds
          ? {
              hint: ownPin
                ? "إذا ثبّته ما تقدر تغيّره"
                : "اسحب إصبعك على الخريطة وحط الدبوس",
              hintFirst: !ownPin,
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
    return (
      <TravelCallTvScreen
        testId="travel-call-tv-reveal"
        {...(scope ? { scope } : {})}
        round={round}
        title={<BidiText>{reveal.placeName}</BidiText>}
        subtitle={<BidiText>{reveal.country}</BidiText>}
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
        teams={field((teamId, index) => {
          const team = reveal.teams.find((entry) => entry.teamId === teamId);
          const points = team?.points ?? 0;
          return {
            status: team?.pin
              ? travelCallDistanceLine(team)
              : "ما حطّوا الدبوس",
            phone: (
              <DrawnPhone
                slot={slotOf(teamId)}
                state="points"
                tilt={tilt(index)}
                figure={points > 0 ? `+${points}` : "0"}
                chipTone={points > 0 ? "mint" : "white"}
              />
            ),
          };
        })}
        rayColor={rayColor}
        center={
          <TravelCallTvPlace
            {...(photo ? { photo } : {})}
            placeName={reveal.placeName}
            map={
              <TravelCallMap
                mapKey={reveal.mapKey}
                view={{
                  fit: revealPoints,
                  ...(photo ? { insetLeft: TRAVEL_CALL_PHOTO_ROOM } : {}),
                }}
                answer={answer}
                pins={reveal.teams.flatMap((team) =>
                  team.pin && team.km !== null
                    ? [
                        {
                          slot: slotOf(team.teamId),
                          at: team.pin,
                          large: true,
                          label: travelCallKm(team.km),
                        },
                      ]
                    : [],
                )}
              />
            }
          />
        }
      />
    );
  }

  if (view.phase !== "playing" || !mapKey) return null;
  return (
    <TravelCallTvScreen
      testId="travel-call-tv-play"
      {...(scope ? { scope } : {})}
      round={round}
      title={title}
      subtitle="اللي يثبّت بدري ياخذ أكثر، بس ما يقدر يغيّر"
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
      teams={field((teamId, index) => {
        const locked = view.teamStatus[teamId]?.locked === true;
        return {
          status: locked ? "ثبّتوا المكان" : "يدوّرون على الخريطة",
          phone: locked ? (
            <DrawnPhone
              slot={slotOf(teamId)}
              state="locked"
              tilt={tilt(index)}
            />
          ) : (
            <SearchingPhone slot={slotOf(teamId)} tilt={tilt(index)} />
          ),
        };
      })}
      rayColor={rayColor}
      center={
        <TravelCallTvMessages
          sender={SENDER}
          messages={view.clues}
          total={view.clueCount}
          map={<TravelCallMap mapKey={mapKey} view="phone" pins={[]} />}
        />
      }
    />
  );
}
