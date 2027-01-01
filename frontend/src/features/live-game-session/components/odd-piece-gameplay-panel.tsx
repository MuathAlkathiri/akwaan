"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { getMediaUrl } from "@/lib/api/media-url";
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
import {
  challengeCountWindow,
  countStartOnDevice,
  type CountStep,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useTeamActionHold } from "../hooks/use-team-action-hold";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import type { GameplayRuntimeSnapshot, LiveSessionSnapshot } from "../model";
import type { MatchActor } from "../match/types";
import {
  ODD_PIECE_ADVANCE_COMMAND,
  ODD_PIECE_CHALLENGE_NAME,
  ODD_PIECE_CLAIM_MS,
  ODD_PIECE_SEARCH_MS,
  ODD_PIECE_STEAL_MS,
  forTeam,
  readOddPieceHotspotView,
  type OddPieceHotspotView,
  type OddPiecePoint,
} from "../match/odd-piece.presentation";
import { navigatorName, readNavigator } from "./closest-view-model";
import { RyoPhoneAfter, RyoPhoneWaiting } from "./ryo-phone-screen";
import {
  ODD_REVEAL_PIN_MS,
  ODD_REVEAL_PIN_STEP_MS,
  ODD_REVEAL_RING_MS,
  OddLookCenter,
  OddPlayerStatus,
  OddRevealCenter,
  OddTvScreen,
  OddTvTimer,
} from "./odd-piece-tv-screen";
import {
  NO_ZOOM,
  OddFoundButton,
  OddHolderLine,
  OddPhonePicture,
  OddPhoneScreen,
  type PictureZoom,
} from "./odd-piece-phone-screen";
import { personPhrase } from "../match/person-phrases";

/** The last stretch of any window that ticks. */
const TICK_FROM_SECONDS = 5;
/** The pinch hint under a picture that may be zoomed. */
const ZOOM_HINT = "كبّروا الصورة بإصبعين";
/** A name the top row's largest headline cannot hold on one line. */
const LONG_NAME = 12;

type View = OddPieceHotspotView;

/** The window the clock is counting, for the ring's arc. */
function windowMs(view: View): number {
  if (view.phase === "answering")
    return view.spentAttempts.length ? ODD_PIECE_STEAL_MS : ODD_PIECE_CLAIM_MS;
  return ODD_PIECE_SEARCH_MS;
}

/**
 * «القطعة الدخيلة»'s sounds on the room's screen: the count, the horn when a
 * team says «لقيناها!», a wrong tap, a lapsed window, the last seconds'
 * tick, and the reveal's beat — the piece's ring, then each team's tap as it
 * lands (a miss or a hit), then the win. Only changes this screen saw are
 * heard; phones never sound (`usePlaySound` is silent off the stage).
 */
function useOddPieceTvSounds(input: {
  enabled: boolean;
  view: View;
  seconds: number | undefined;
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
  const timers = useRef<number[]>([]);
  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
    },
    [],
  );
  const later = useCallback(
    (ms: number, name: PlaySoundName, i?: number) => {
      timers.current.push(window.setTimeout(() => sound(name, i), ms));
    },
    [sound],
  );
  const previous = useRef<
    | {
        picture: number;
        phase: View["phase"];
        spent: number;
        seconds: number | undefined;
        counting: boolean;
      }
    | undefined
  >(undefined);
  const lastSpent = view.spentAttempts.at(-1)?.outcome;
  const pins = view.attempts.filter(
    (attempt) => typeof attempt.x === "number" && typeof attempt.y === "number",
  );
  const hits = pins.map((attempt) => (attempt.correct ? 1 : 0)).join(",");
  const lastAttempt = view.attempts.at(-1)?.outcome;
  const won = view.attempts.some((attempt) => attempt.correct);
  useEffect(() => {
    const before = previous.current;
    const now = {
      picture: view.puzzleIndex,
      phase: view.phase,
      spent: view.spentAttempts.length,
      seconds,
      counting,
    };
    previous.current = now;
    if (!before) return;
    const samePicture = before.picture === now.picture;
    if (now.phase === "answering" && before.phase === "open") sound("horn");
    if (
      samePicture &&
      now.phase === "answering" &&
      now.spent > before.spent
    ) {
      sound(lastSpent === "timeout" ? "timeup" : "wrong");
    }
    if (now.phase === "revealed" && before.phase !== "revealed") {
      // What ended the picture: a lapsed search or window, or the last tap.
      if (before.phase === "open" || lastAttempt === "timeout") sound("timeup");
      else if (lastAttempt === "wrong") sound("wrong");
      later(ODD_REVEAL_RING_MS, "spot");
      const marks = hits ? hits.split(",").map(Number) : [];
      marks.forEach((hit, index) =>
        later(ODD_REVEAL_PIN_MS + index * ODD_REVEAL_PIN_STEP_MS, "tap", hit),
      );
      if (won)
        later(
          ODD_REVEAL_PIN_MS + marks.length * ODD_REVEAL_PIN_STEP_MS,
          "right",
        );
    }
    if (
      (now.phase === "open" || now.phase === "answering") &&
      before.phase === now.phase &&
      samePicture &&
      !now.counting &&
      now.seconds !== undefined &&
      before.seconds !== undefined &&
      now.seconds < before.seconds &&
      now.seconds > 0 &&
      now.seconds <= TICK_FROM_SECONDS
    ) {
      sound("tick", now.seconds % 2);
    }
  }, [
    view.puzzleIndex,
    view.phase,
    view.spentAttempts.length,
    lastSpent,
    lastAttempt,
    hits,
    won,
    seconds,
    counting,
    sound,
    later,
  ]);
  const onCountStep = useCallback(
    (step: CountStep) => sound("count", step),
    [sound],
  );
  return { onCountStep };
}

export function OddPieceGameplayPanel({
  runtime,
  actor,
}: {
  runtime: GameplayRuntimeSnapshot;
  actor: MatchActor;
}) {
  const {
    snapshot,
    gameplayCommand,
    connection,
    presentationReadySocket,
    snapshotReceivedAtMs,
  } = useLiveSession();
  const nowMs = useLiveSessionClock();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const view = useMemo(
    () => readOddPieceHotspotView(runtime.modeState),
    [runtime.modeState],
  );
  const live = view.phase === "open" || view.phase === "answering";
  const remainingMs = useInteractionDeadline(view.deadlineAt, !live);
  const seconds =
    remainingMs !== undefined && live
      ? Math.max(0, Math.ceil(remainingMs / 1000))
      : undefined;
  const fraction =
    remainingMs !== undefined ? Math.min(1, remainingMs / windowMs(view)) : 0;
  const send = (
    commandType: string,
    payload: Record<string, string | number | boolean | null> = {},
  ) =>
    gameplayCommand("gameplay-command", {
      roundId: runtime.activeRound?.id,
      commandType,
      payload,
    });
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);
  const phone = actor === "participant";
  const connected = connection === "connected";

  // Presentational only: `gameplayCommand` is fire-and-forget, so this closes
  // the double-tap window. Any authoritative move releases it.
  const [sending, setSending] = useState<
    "claim" | "answer" | "advance" | undefined
  >();
  useEffect(() => {
    setSending(undefined);
  }, [
    view.phase,
    view.puzzleIndex,
    view.answerOwnerTeamId,
    view.canClaim,
    view.canAnswer,
    runtime.revision,
  ]);
  // The zoom is the phone's own, and it stays while the screen changes under
  // it (searching → tapping → waiting); a new picture starts unzoomed.
  const [zoom, setZoom] = useState<PictureZoom>(NO_ZOOM);
  useEffect(() => {
    setZoom(NO_ZOOM);
  }, [view.puzzleIndex]);

  // «3، 2، 1، يلا!» before the first picture only, on the server's clock.
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    view.puzzleIndex === 0 && view.phase === "open" && serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: view.visibleFrom, serverNowMs })
      : undefined;
  const { onCountStep } = useOddPieceTvSounds({
    enabled: !phone,
    view,
    seconds,
    counting: Boolean(countWindow),
  });

  // One phone per team presses «لقيناها!» and taps: the captain, or the
  // rotation. A teammate is let in once the holder has gone quiet.
  const mayAct = useTeamActionHold(view.isAssignedActor, view.standInAt);

  // ── Shared reads ─────────────────────────────────────────────────────────
  const allTeams = snapshot?.teams ?? [];
  const teamName = (teamId?: string | null) =>
    allTeams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const slotOf = (teamId?: string | null): TeamSlot =>
    teamIdentityOf(teamId ?? undefined, allTeams).slot;
  const person = (id?: string | null) =>
    id ? snapshot?.participants.find((entry) => entry.id === id) : undefined;
  const stageTeamIds = allTeams
    .filter((team) => team.active !== false)
    .slice(0, 2)
    .map((team) => team.id);
  const scope = runtimeScopeName(runtime);
  const step = `الصورة ${view.puzzleIndex + 1} من ${view.puzzleCount}`;
  const image = view.modifiedImage;
  const reveal = view.reveal;
  const holderOf = (teamId?: string | null) =>
    person(teamId ? view.holders[teamId] : undefined);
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
  const canAdvance = can(ODD_PIECE_ADVANCE_COMMAND) && view.phase === "revealed";
  const isLast = view.puzzleIndex + 1 >= view.puzzleCount;
  const nextLabel = isLast ? "شوفوا النتيجة" : `الصورة ${view.puzzleIndex + 2}`;
  const advance = () => {
    if (sending) return;
    setSending("advance");
    send(ODD_PIECE_ADVANCE_COMMAND);
  };
  const winnerId =
    view.attempts.find((attempt) => attempt.correct)?.teamId ?? null;
  const pieceLine = reveal?.intruderPartLabel
    ? `${reveal.intruderPartLabel} مو من هالسيارة`
    : undefined;

  const reconnectPreparing =
    runtime.presentationSurface?.required === true &&
    runtime.presentationSurface.capability !== "shared";
  const preparing =
    (runtime.modeState as { awaitingPresentation?: boolean })
      .awaitingPresentation === true ||
    view.phase === "preparing" ||
    reconnectPreparing;
  if (preparing) {
    return (
      <HotspotPresentationGate
        runtime={runtime}
        snapshot={snapshot}
        // Stored as an API-relative path; the picture lives on the API.
        imageUrl={
          getMediaUrl(
            image?.media.assets[0]?.url ??
              runtime.presentationSurface?.preloadImageUrl,
          ) || undefined
        }
        phone={phone}
        presentationReadySocket={presentationReadySocket}
      />
    );
  }

  // ── The count before the first picture ───────────────────────────────────
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount
        title={ODD_PIECE_CHALLENGE_NAME}
        startAt={startAt}
        testId="odd-piece-phone-count"
      />
    ) : stageTeamIds.length === 2 ? (
      <ChallengeTvCount
        title={ODD_PIECE_CHALLENGE_NAME}
        testId="odd-piece-tv-count"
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
    if (view.phase === "revealed" && reveal) {
      const ownWon = Boolean(winnerId && winnerId === ownTeamId);
      return (
        <RyoPhoneAfter
          slot={ownSlot}
          delta={ownWon ? 1 : 0}
          title={
            winnerId
              ? ownWon
                ? "لقيتوها!"
                : `${teamName(winnerId)} لقوها!`
              : "محد لقاها!"
          }
          line={pieceLine ?? ""}
          nav={
            canAdvance
              ? {
                  kind: "button",
                  label: nextLabel,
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
        />
      );
    }
    if (!live || !image) {
      return (
        <RyoPhoneWaiting testId="odd-piece-phone-waiting">
          عيونكم على الشاشة
        </RyoPhoneWaiting>
      );
    }
    const holder = person(view.assignedParticipantId) ?? holderOf(ownTeamId);
    const holderName = holder?.displayName ?? "زميلكم";
    const answer = (point: OddPiecePoint) => {
      if (!connected || sending || !view.canAnswer || !mayAct) return;
      setSending("answer");
      send("submit-odd-piece-hotspot", { x: point.x, y: point.y });
    };
    const claim = () => {
      if (!connected || sending || !view.canClaim || !mayAct) return;
      setSending("claim");
      send("claim-odd-piece-hotspot");
    };
    const picture = (tappable: boolean) => (
      <OddPhonePicture
        image={image}
        zoom={zoom}
        onZoom={setZoom}
        className="min-h-0 flex-1"
        {...(tappable ? { onTap: answer } : {})}
      />
    );
    const timer =
      seconds !== undefined
        ? {
            seconds,
            fraction,
            urgentFrom: view.phase === "answering" ? 3 : TICK_FROM_SECONDS,
          }
        : undefined;

    if (view.phase === "open") {
      if (view.canClaim && mayAct) {
        return (
          <OddPhoneScreen
            testId="odd-piece-phone-look"
            {...(timer ? { timer } : {})}
            title={<span className="font-question">{view.prompt}</span>}
            subtitle={step}
            picture={picture(false)}
            pictureClassName="h-[min(31.5dvh,246px)] flex-none"
            hint={ZOOM_HINT}
            footer={
              <>
                <OddFoundButton
                  onPress={claim}
                  disabled={!connected || Boolean(sending)}
                  sending={sending === "claim"}
                />
                <p className="m-0 font-play text-[18px] leading-7 text-brand-slate">
                  بعدها عندكم 5 ثواني تلمسونها
                </p>
              </>
            }
          />
        );
      }
      return (
        <OddPhoneScreen
          testId="odd-piece-phone-mate"
          {...(timer ? { timer } : {})}
          title={<span className="font-question">{view.prompt}</span>}
          subtitle={step}
          picture={picture(false)}
          hint={ZOOM_HINT}
          footer={
            <OddHolderLine
              avatarKey={holder?.avatarKey}
              slot={ownSlot}
              text={`لقيتوها؟ ${personPhrase("touch", holderName)}`}
            />
          }
        />
      );
    }

    // Answering.
    const owner = view.answerOwnerTeamId;
    const stealing = view.spentAttempts.length > 0;
    if (owner && owner === ownTeamId) {
      if (view.canAnswer && mayAct) {
        return (
          <OddPhoneScreen
            testId={stealing ? "odd-piece-phone-steal" : "odd-piece-phone-tap"}
            {...(timer ? { timer } : {})}
            title={stealing ? "غلطوا! المسوها أنتم" : "المسوا القطعة الدخيلة"}
            subtitle={sending === "answer" ? "وصلت لمستكم…" : "أول لمسة هي جوابكم"}
            picture={picture(true)}
            hint={ZOOM_HINT}
          />
        );
      }
      // A teammate: the holder taps; the picture still zooms here.
      return (
        <OddPhoneScreen
          testId="odd-piece-phone-teammate-tap"
          {...(timer ? { timer } : {})}
          title={<bdi>{personPhrase("touch", holderName)}</bdi>}
          subtitle="أول لمسة هي جوابكم"
          picture={picture(false)}
          hint={ZOOM_HINT}
        />
      );
    }
    const ownSpent = view.spentAttempts.find(
      (attempt) => attempt.teamId === ownTeamId,
    );
    if (ownSpent) {
      // This team missed: the other team taps now. Where they touched stays
      // hidden until the reveal, here as everywhere.
      return (
        <OddPhoneScreen
          testId="odd-piece-phone-out"
          title={<bdi>{`الفرصة ${forTeam(teamName(owner))}`}</bdi>}
          subtitle={
            ownSpent.outcome === "timeout"
              ? "خلص وقتكم"
              : "مكان لمستكم ينكشف بعدين"
          }
          picture={picture(false)}
          hint={ZOOM_HINT}
        />
      );
    }
    return (
      <OddPhoneScreen
        testId="odd-piece-phone-wait"
        title={<bdi>{`${teamName(owner)} يقولون لقوها!`}</bdi>}
        subtitle="لو غلطوا تجيكم الفرصة"
        picture={picture(false)}
        hint="دوّروا عليها من الحين"
      />
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (stageTeamIds.length !== 2) return null;
  if (view.phase === "completed") return null;
  const tilt = (index: number) => (index === 0 ? 4 : -4);
  const fieldTeam = (
    teamId: string,
    status: FieldTeam["status"],
    state: Parameters<typeof DrawnPhone>[0]["state"],
    index: number,
  ): FieldTeam => ({
    id: teamId,
    name: teamName(teamId),
    slot: slotOf(teamId),
    status,
    phone: <DrawnPhone slot={slotOf(teamId)} state={state} tilt={tilt(index)} />,
  });
  const pair = (
    make: (teamId: string, index: number) => FieldTeam,
  ): [FieldTeam, FieldTeam] =>
    stageTeamIds.map(make) as [FieldTeam, FieldTeam];
  const headSize = (name: string) =>
    name.length > LONG_NAME ? ("md" as const) : ("xl" as const);
  const timer =
    seconds !== undefined ? (
      <OddTvTimer
        seconds={seconds}
        fraction={fraction}
        urgentFrom={view.phase === "answering" ? 3 : TICK_FROM_SECONDS}
      />
    ) : undefined;
  const holderStatus = (teamId: string) => {
    const holder = holderOf(teamId);
    return holder?.displayName ? (
      <OddPlayerStatus
        avatarKey={holder.avatarKey}
        slot={slotOf(teamId)}
        kind="touch"
        name={holder.displayName}
      />
    ) : (
      "يلمسونها"
    );
  };
  const spentLine = (outcome?: string) =>
    outcome === "timeout" ? "خلص وقتهم" : "لمسوا مكان غلط";

  if (view.phase === "revealed" && reveal && image) {
    const teams = pair((teamId, index) => {
      if (teamId === winnerId)
        return fieldTeam(teamId, "أخذوا نقطة", "right", index);
      if (winnerId) return fieldTeam(teamId, "راحت عليهم", "wrong", index);
      const attempt = view.attempts.find((entry) => entry.teamId === teamId);
      return fieldTeam(
        teamId,
        attempt ? spentLine(attempt.outcome) : "ما لقوها",
        "wrong",
        index,
      );
    });
    const title = winnerId ? `${teamName(winnerId)} لقوها!` : "محد لقاها!";
    return (
      <OddTvScreen
        testId={winnerId ? "odd-piece-tv-reveal" : "odd-piece-tv-none"}
        {...(scope ? { scope } : {})}
        title={title}
        titleSize={winnerId ? headSize(teamName(winnerId)) : "xl"}
        {...(pieceLine ? { subtitle: pieceLine } : {})}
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
          <OddRevealCenter
            modifiedImage={image}
            {...(reveal.originalImage
              ? { originalImage: reveal.originalImage }
              : {})}
            polygon={reveal.hotspot.polygon}
            {...(reveal.hotspot.secondaryPolygon
              ? { secondaryPolygon: reveal.hotspot.secondaryPolygon }
              : {})}
            attempts={view.attempts}
            slotOf={(teamId) => slotOf(teamId)}
          />
        }
      />
    );
  }
  if (!live) return null;

  if (view.phase === "answering" && view.answerOwnerTeamId) {
    const owner = view.answerOwnerTeamId;
    const spent = view.spentAttempts.at(-1);
    if (spent) {
      // The first team missed; the other team taps now.
      const teams = pair((teamId, index) =>
        teamId === owner
          ? fieldTeam(teamId, holderStatus(teamId), "touch", index)
          : fieldTeam(teamId, spentLine(spent.outcome), "wrong", index),
      );
      const ownerName = teamName(owner);
      return (
        <OddTvScreen
          testId="odd-piece-tv-wrong"
          {...(scope ? { scope } : {})}
          title={`${spent.outcome === "timeout" ? "خلص وقتهم!" : "غلط!"} الفرصة ${forTeam(ownerName)}`}
          titleSize={ownerName.length > LONG_NAME ? "md" : "lg"}
          subtitle={
            spent.outcome === "timeout" ? step : "مكان لمستهم ينكشف بعدين"
          }
          {...(timer ? { end: timer } : {})}
          teams={teams}
          rayColor={rayColor}
          center={<OddLookCenter {...(image ? { image } : {})} />}
        />
      );
    }
    const teams = pair((teamId, index) =>
      teamId === owner
        ? fieldTeam(teamId, holderStatus(teamId), "touch", index)
        : fieldTeam(teamId, "ينتظرون غلطتهم", "watching", index),
    );
    return (
      <OddTvScreen
        testId="odd-piece-tv-tap"
        {...(scope ? { scope } : {})}
        title={`${teamName(owner)} يقولون لقوها!`}
        titleSize={headSize(teamName(owner))}
        subtitle={step}
        {...(timer ? { end: timer } : {})}
        teams={teams}
        rayColor={rayColor}
        center={<OddLookCenter {...(image ? { image } : {})} />}
      />
    );
  }

  // Open: both teams look; whoever finds it presses.
  const teams = pair((teamId, index) =>
    fieldTeam(teamId, "اللي يلقاها يضغط", "spot", index),
  );
  return (
    <OddTvScreen
      testId="odd-piece-tv-look"
      {...(scope ? { scope } : {})}
      title={view.prompt}
      question
      subtitle={step}
      {...(timer ? { end: timer } : {})}
      teams={teams}
      rayColor={rayColor}
      center={<OddLookCenter {...(image ? { image } : {})} />}
    />
  );
}

/**
 * Holds the picture until this screen has it, then tells the server so —
 * the search clock starts only once every required screen can show it.
 */
function HotspotPresentationGate({
  runtime,
  snapshot,
  imageUrl,
  phone,
  presentationReadySocket,
}: {
  runtime: GameplayRuntimeSnapshot;
  snapshot?: LiveSessionSnapshot;
  imageUrl?: string;
  phone: boolean;
  presentationReadySocket?: (input: {
    expectedSessionRevision: number;
    expectedRuntimeRevision: number;
    presentationGeneration?: number;
    presentationOutcome?:
      "ready" | "media-unavailable" | "autoplay-blocked" | "retry";
  }) => Promise<void>;
}) {
  const sentRef = useRef<string | null>(null);
  const [error, setError] = useState(false);
  const [loadedUrl, setLoadedUrl] = useState<string>();
  const [refusals, setRefusals] = useState(0);
  const surface = runtime.presentationSurface;
  const key = String(surface?.generation ?? "late");
  const acknowledge = (outcome?: "media-unavailable") => {
    if (!snapshot || !presentationReadySocket || surface?.required !== true)
      return;
    if (sentRef.current === key) return;
    sentRef.current = key;
    void presentationReadySocket({
      expectedSessionRevision: snapshot.revision,
      expectedRuntimeRevision: runtime.revision,
      ...(surface.generation !== undefined
        ? { presentationGeneration: surface.generation }
        : {}),
      ...(outcome ? { presentationOutcome: outcome } : {}),
    }).catch(() => {
      if (sentRef.current !== key) return;
      sentRef.current = null;
      setRefusals((count) => count + 1);
    });
  };
  // A picture loads once, but this screen may have to say so again: it was
  // refused (many phones speak at once), or the others began without it and the
  // server now asks it on its own.
  const acknowledgeRef = useRef(acknowledge);
  acknowledgeRef.current = acknowledge;
  const loaded = loadedUrl !== undefined && loadedUrl === imageUrl;
  const asked = surface?.required === true;
  useEffect(() => {
    if (loaded && asked) acknowledgeRef.current();
  }, [asked, key, loaded, refusals]);
  return (
    <section
      className="mx-auto flex min-h-[calc(55vh/var(--host-zoom,1))] w-full max-w-3xl flex-1 flex-col items-center justify-center gap-4 p-4 text-center font-play"
      dir="rtl"
      data-testid="odd-piece-v2-preparing"
    >
      {imageUrl && !error ? (
        <div className="w-full max-w-2xl overflow-hidden rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-wash">
          <img
            src={imageUrl}
            alt=""
            className="block max-h-[calc(58vh/var(--host-zoom,1))] w-full object-contain"
            onLoad={(event) => {
              const picture = event.currentTarget;
              const decoded = picture.decode
                ? picture.decode()
                : Promise.resolve();
              void decoded
                .catch(() => undefined)
                .finally(() => {
                  window.requestAnimationFrame(() => setLoadedUrl(imageUrl));
                });
            }}
            onError={() => {
              setError(true);
              if (!phone) acknowledge("media-unavailable");
            }}
            data-testid="odd-piece-v2-preload-image"
          />
        </div>
      ) : null}
      <p className="text-[20px] font-bold text-brand-slate">
        {error
          ? "ما قدرنا نحمّل الصورة. نحاول مرة ثانية…"
          : "نجهّز الصورة للكل…"}
      </p>
    </section>
  );
}
