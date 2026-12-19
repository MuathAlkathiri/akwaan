"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChallengeFrame } from "../match/components/challenge-frame";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { Button } from "@/components/ui/button";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { ryoDecisionRevealLabel } from "../match/ryo-decision.presentation";
import type { GameplayRuntimeSnapshot } from "../model";
import { MarhalaQuestionAudio } from "./marhala-screen";
import { getMediaUrl } from "@/lib/api/media-url";
import { useRyoAudioReplay } from "../hooks/use-ryo-audio-replay";
import { QuestionVerdict } from "./question-verdict";
import {
  parseRyoItem,
  ryoAfterPhoneCopy,
  ryoAnswered,
  ryoCountWindow,
  ryoDecisionText,
  ryoNavigatorName,
  ryoNavigatorOf,
  ryoPointsOf,
} from "./ryo-view-model";
import {
  RyoTvAfter,
  RyoTvCount,
  RyoTvQuestion,
  ryoTvTeams,
  useRyoRayColor,
  type RyoTvAfterTeam,
} from "./ryo-tv-screen";
import {
  RyoPhoneAfter,
  RyoPhoneChoose,
  RyoPhoneCount,
  RyoPhoneLocked,
  RyoPhoneRead,
  RyoPhoneWaiting,
} from "./ryo-phone-screen";
import { useRyoTvSounds } from "./use-ryo-tv-sounds";
import { personPhrase } from "../match/person-phrases";

/**
 * Every score event the latest resolved item minted, the deciding team's
 * first. A record from before items could carry two has only `scoreEventJson`.
 */
function latestRyoScoreEvents(
  resultsJson: unknown,
): Array<{ teamId: string; delta: number; createdAt: string }> {
  type Event = { teamId: string; delta: number; createdAt: string };
  const valid = (value: unknown): value is Event => {
    const event = value as Record<string, unknown> | null;
    return (
      typeof event?.teamId === "string" &&
      typeof event.delta === "number" &&
      typeof event.createdAt === "string"
    );
  };
  try {
    const results = JSON.parse(String(resultsJson ?? "[]")) as Array<{
      scoreEventJson?: unknown;
      itemScoreEventsJson?: unknown;
    }>;
    const latest = results[results.length - 1];
    if (typeof latest?.itemScoreEventsJson === "string") {
      const listed = JSON.parse(latest.itemScoreEventsJson) as unknown;
      if (Array.isArray(listed)) return listed.filter(valid);
    }
    if (typeof latest?.scoreEventJson !== "string") return [];
    const single = JSON.parse(latest.scoreEventJson) as unknown;
    return valid(single) ? [single] : [];
  } catch {
    return [];
  }
}

/**
 * «إعادة المقطع» — one control, rendered on whichever surface the actor holds.
 *
 * Both teams hear the same clip, so replay belongs to the table rather than to
 * a turn: the server authorises the host or any connected player on either
 * side, and this renders exactly what the server says. The cooldown shown is
 * the server's own, counted down against server time; the button being enabled
 * is never what makes a replay legal.
 */
/**
 * The barrier could not be satisfied, said out loud.
 *
 * Shown on every surface, because a room staring at a loader with no
 * explanation is the failure mode this replaces — but only the host is offered
 * the control, and the server decides that (`canRetry`), not this component.
 *
 * The text names the class of problem and never the asset: these words are on a
 * television in front of both teams, and «تعذّر تحميل umm-kulthum-enta-omri»
 * would hand one of them the answer.
 */
function RyoPresentationFailure({
  reason,
  canRetry,
  busy,
  onRecover,
}: {
  reason: "media-unavailable" | "autoplay-blocked" | "readiness-timeout";
  canRetry: boolean;
  busy: boolean;
  onRecover: () => void;
}) {
  // Autoplay is a different problem with a different fix: the clip is fine, the
  // browser simply will not start it without a gesture — and the button IS the
  // gesture, so the host does not reload anything.
  const blocked = reason === "autoplay-blocked";
  return (
    <div
      className="flex max-w-md flex-col items-center gap-3 text-center"
      role="status"
      data-testid="ryo-presentation-failure"
    >
      <p className="text-lead font-black text-foreground">
        {blocked ? "الصوت متوقف في المتصفح" : "تعذّر تحميل المقطع الصوتي"}
      </p>
      <p className="text-small font-bold text-muted-foreground">
        {blocked
          ? "اضغط لتفعيل الصوت قبل بدء السؤال"
          : "لم يبدأ وقت السؤال — الفريقان لم يخسرا شيئاً"}
      </p>
      {canRetry && (
        <Button
          type="button"
          onClick={onRecover}
          disabled={busy}
          className="font-black"
          data-testid="ryo-presentation-recover"
        >
          {blocked ? "تفعيل الصوت" : "إعادة المحاولة"}
        </Button>
      )}
    </div>
  );
}

function RyoReplayButton({
  onRequest,
  disabled,
  cooldownMs,
  compact = false,
}: {
  onRequest: () => void;
  disabled: boolean;
  cooldownMs: number;
  compact?: boolean;
}) {
  const waiting = cooldownMs > 0;
  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? "default" : "sm"}
      onClick={onRequest}
      disabled={disabled}
      data-testid="ryo-replay-button"
      aria-label="إعادة تشغيل المقطع الصوتي للجميع"
      className={cn("font-bold", compact && "w-full")}
    >
      {waiting
        ? `إعادة المقطع (${Math.ceil(cooldownMs / 1000)})`
        : "إعادة المقطع"}
    </Button>
  );
}

/**
 * The item as the runtime republishes it — which is as the author wrote it. The
 * text fields are localized objects, not strings; typing them as strings is what
 * crashed this panel the first time a read-your-opponent challenge could start.
 *
 * `media` is already the server-narrowed safe shape (an explicit `type`, never
 * inferred from the URL) — the projection strips storage path/filename/mimetype
 * before it ever reaches this client.
 */
/**
 * How long the shared screen waits for a clip before reporting ready anyway.
 *
 * Shorter than the server's own `PRESENTATION_ACTIVATION_TIMEOUT_SECONDS`, so
 * the ordinary slow-network case is resolved by the surface that knows why it
 * is slow, and the server's bound stays what it is for: a surface that has
 * stopped answering at all. A question whose clip never loads still opens —
 * with a full window and a visible playback error — rather than hanging the
 * table.
 */
export const RYO_AUDIO_READY_TIMEOUT_MS = Number(
  process.env.NEXT_PUBLIC_RYO_AUDIO_READY_TIMEOUT_MS ?? 8000,
);

export function RyoGameplayPanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const {
    snapshot,
    gameplayCommand,
    connection,
    presentationReadySocket,
    connectionEpoch,
    snapshotReceivedAtMs,
  } = useLiveSession();
  const [number, setNumber] = useState("");
  // This phone's own decision, echoed back after it locks in. It is the local
  // player's own choice — never the opponent's — so showing it leaks nothing.
  const [myDecision, setMyDecision] = useState<string>();
  const [sending, setSending] = useState(false);
  const round = runtime.activeRound;
  const interaction = round?.interaction;
  const prompt = interaction?.prompt;
  const item = parseRyoItem(prompt?.payload.itemJson);
  const role = String(prompt?.payload.actorRole ?? "spectator");
  const terminal = Boolean(
    interaction &&
    ["resolved", "cancelled", "expired"].includes(interaction.status),
  );
  // Fair-start multi-surface shell: while the first RYO item is waiting for every
  // surface (shared screen, answerer, decider) to mount, the server exposes only
  // this phone's capability — no question, options, target or Steal/Trust state.
  // This surface acknowledges over the socket (bound to this connection) so the
  // server counts it toward activation. Re-acknowledges on the next authoritative
  // snapshot while still awaiting; once activated, `awaiting` clears.
  const awaiting =
    (runtime.modeState as { awaitingPresentation?: boolean } | undefined)
      ?.awaitingPresentation === true;
  const ackedRef = useRef<string | null>(null);
  const inFlightRef = useRef<string | null>(null);
  // The clip this surface is being asked to be ready for, present only on the
  // shared screen and only while a presentation is held.
  const preloadAudioUrl = runtime.presentationSurface?.preloadAudioUrl;
  // Readiness that actually means something — and, since M3.1, readiness that
  // can come back **negative**.
  //
  // Acknowledging on mount would anchor the window before the clip had loaded a
  // byte. But acknowledging on `error` or on a timeout, as M3 did, is worse than
  // that: it reports success for a clip that will never play, and the question
  // then burns its blind window in silence. So this produces a verdict, and only
  // one of its three values releases the barrier.
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const [audioVerdict, setAudioVerdict] = useState<{
    url: string;
    verdict: "ready" | "media-unavailable" | "autoplay-blocked";
  } | null>(null);
  const verdict =
    preloadAudioUrl && audioVerdict?.url === preloadAudioUrl
      ? audioVerdict.verdict
      : undefined;
  const audioGateOpen = !preloadAudioUrl || verdict === "ready";

  /**
   * Prove the clip can actually be *heard*, not merely that it downloaded.
   *
   * `canplaythrough` says the bytes are there and decodable. It says nothing
   * about whether this browser will let them out of the speakers: an autoplay
   * policy refuses `play()` long after the media is perfectly ready, and a
   * question that silently eats its own timer behind that refusal looks
   * identical to a question nobody could answer.
   *
   * The probe plays at **zero volume rather than muted** on purpose. Browsers
   * grant muted autoplay freely, so a muted probe would report success for
   * exactly the case it exists to catch; `volume = 0` is inaudible to the room
   * while still being, to the policy, ordinary audible playback.
   */
  const probePlayable = useCallback(async (): Promise<
    "ready" | "media-unavailable" | "autoplay-blocked"
  > => {
    const element = preloadRef.current;
    if (!element) return "media-unavailable";
    const restore = element.volume;
    try {
      element.volume = 0;
      await element.play();
      element.pause();
      element.currentTime = 0;
      return "ready";
    } catch (error) {
      // `NotAllowedError` is the policy refusing; anything else is the asset.
      return (error as { name?: string })?.name === "NotAllowedError"
        ? "autoplay-blocked"
        : "media-unavailable";
    } finally {
      try {
        element.volume = restore;
      } catch {
        /* element gone */
      }
    }
  }, []);

  const settleAudio = useCallback(
    async (url: string, outcome?: "media-unavailable") => {
      if (outcome) {
        setAudioVerdict({ url, verdict: outcome });
        return;
      }
      setAudioVerdict({ url, verdict: await probePlayable() });
    },
    [probePlayable],
  );

  useEffect(() => {
    if (!preloadAudioUrl) return;
    setAudioVerdict(null);
    // Bounded, and deliberately shorter than the server's own timeout so the
    // surface that knows *why* it is slow is the one that reports it. A stall
    // is a failure now, not a silent pass: the clock does not start on a clip
    // that never arrived.
    const timer = setTimeout(
      () => void settleAudio(preloadAudioUrl, "media-unavailable"),
      RYO_AUDIO_READY_TIMEOUT_MS,
    );
    return () => clearTimeout(timer);
  }, [preloadAudioUrl, settleAudio]);
  const failure = runtime.presentationSurface?.failure;
  const [recovering, setRecovering] = useState(false);
  // A ref, not the state above. Three presses inside one tick do not re-render
  // between themselves, so a state flag is still `false` for the second — and
  // a double-tapped retry would open three generations, each invalidating the
  // last, leaving the room acknowledging a barrier that keeps moving.
  const recoveringRef = useRef(false);
  useEffect(() => {
    recoveringRef.current = false;
    setRecovering(false);
  }, [runtime.revision]);

  /**
   * The host's way out of a failed barrier, and it is two different things.
   *
   * Autoplay blocked: the clip is fine and the browser is waiting for a
   * gesture. This click **is** the gesture, so the right move is to probe again
   * right here — if sound is now permitted the surface simply reports ready and
   * the question starts, with no server round trip to reopen anything.
   *
   * Anything else: the asset did not arrive. Ask the server to reopen the
   * barrier, which issues a fresh generation and makes every surface say so
   * again — readiness recorded against the generation that failed must not be
   * allowed to satisfy the retry.
   */
  const recoverPresentation = useCallback(() => {
    if (!snapshot || !presentationReadySocket || recoveringRef.current) return;
    recoveringRef.current = true;
    setRecovering(true);
    const generation = runtime.presentationSurface?.generation;
    const send = (
      outcome: "ready" | "media-unavailable" | "autoplay-blocked" | "retry",
    ) =>
      presentationReadySocket({
        expectedSessionRevision: snapshot.revision,
        expectedRuntimeRevision: runtime.revision,
        ...(generation !== undefined
          ? { presentationGeneration: generation }
          : {}),
        presentationOutcome: outcome,
      }).catch(() => {
        // A refused recovery leaves the failure standing, which is the honest
        // outcome: the host can press again.
        recoveringRef.current = false;
        setRecovering(false);
      });

    if (failure?.reason === "autoplay-blocked") {
      void probePlayable().then((next) => {
        if (preloadAudioUrl)
          setAudioVerdict({ url: preloadAudioUrl, verdict: next });
        void send(next === "ready" ? "ready" : next);
      });
      return;
    }
    void send("retry");
  }, [
    snapshot,
    presentationReadySocket,
    runtime,
    failure,
    probePlayable,
    preloadAudioUrl,
  ]);

  useEffect(() => {
    if (!awaiting || !runtime || !snapshot || !presentationReadySocket) return;
    // Three outcomes reach the server, not one. A surface that cannot present
    // says so explicitly; the server records it and leaves the barrier up,
    // which is what keeps the gameplay clock stopped. Still probing means say
    // nothing yet.
    const outcome = preloadAudioUrl
      ? verdict === undefined
        ? undefined
        : verdict === "ready"
          ? "ready"
          : verdict
      : "ready";
    if (outcome === undefined) return;
    if (!audioGateOpen && runtime.presentationSurface?.failure) return;
    // Recurring fair-start: echo the server-projected generation, with a SEMANTIC
    // identity (generation + capability + socket connection epoch) so an ordinary
    // revision bump does not re-acknowledge, a reconnect (new epoch) does, and a
    // success for one generation never suppresses the next. Initial fair-start has
    // no generation and keeps its existing revision-keyed identity.
    const generation = runtime.presentationSurface?.generation;
    const capability = runtime.presentationSurface?.capability;
    // The outcome is part of the identity: a surface that reported a failure
    // and then recovered must be able to say so, and `ready` must not be
    // suppressed by a `media-unavailable` already sent for the same generation.
    const key =
      generation !== undefined
        ? `${runtime.mode.key}:gen${generation}:${capability ?? "single"}:conn${
            connectionEpoch ?? 0
          }:${outcome}`
        : `${runtime.mode.key}:${runtime.revision}:initial:${outcome}`;
    if (ackedRef.current === key || inFlightRef.current === key) return;
    inFlightRef.current = key;
    presentationReadySocket({
      expectedSessionRevision: snapshot.revision,
      expectedRuntimeRevision: runtime.revision,
      ...(generation !== undefined
        ? { presentationGeneration: generation }
        : {}),
      presentationOutcome: outcome,
    })
      .then(() => {
        ackedRef.current = key;
      })
      .catch(() => {
        // Not accepted: leave the key unpinned so a later snapshot retries.
      })
      .finally(() => {
        if (inFlightRef.current === key) inFlightRef.current = null;
      });
  }, [
    awaiting,
    runtime,
    snapshot,
    presentationReadySocket,
    connectionEpoch,
    audioGateOpen,
    preloadAudioUrl,
    verdict,
  ]);
  const remainingMs = useInteractionDeadline(prompt?.deadlineAt, terminal);
  // Which *side* has locked in, from the server's redacted projection: it publishes
  // that a submission exists and its kind, never the choice inside it. `kind`
  // follows from the two roles the screen already shows, so this leaks nothing —
  // and it is what lets both teams watch each other commit.
  const submissions = interaction?.submissions ?? [];
  const answerLocked = submissions.some(
    (submission) => submission.payload.kind === "answer",
  );
  const decisionLocked = submissions.some(
    (submission) => submission.payload.kind === "decision",
  );
  const alreadySubmitted =
    role === "answering"
      ? answerLocked
      : role === "opposing"
        ? decisionLocked
        : false;
  // The server names one authoritative answerer and one authoritative
  // Trust/Steal decision-maker per item. Submission authorisation alone is
  // team-wide, so without this every teammate would be offered a button the
  // server would then refuse.
  //
  // The server answers this per actor and against the live runtime, so a
  // disconnect handoff moves the controls with the assignment.
  const isAssignedActor = prompt?.payload.isAssignedActor === true;
  const canSubmit =
    runtime.availableActions.includes("submission:create") &&
    isAssignedActor &&
    !alreadySubmitted &&
    connection === "connected";
  const phone = useMobileSurface();
  const deciderName = (participantId: unknown) =>
    snapshot?.participants.find((person) => person.id === participantId)
      ?.displayName ?? "";
  const assignedName = deciderName(
    role === "answering"
      ? prompt?.payload.answererParticipantId
      : prompt?.payload.deciderParticipantId,
  );
  const itemIndex = Number(runtime.modeState.currentItemIndex ?? 0);
  // The clip exists for this item. The URL does not travel to a phone — only
  // the shared screen plays it — so presence, not address, is what gates the
  // control here.
  const hasAudio = item?.media?.type === "audio";
  const replay = useRyoAudioReplay(runtime, {
    hasAudio: Boolean(hasAudio),
    itemIndex,
    eligiblePhase:
      String(round?.modeState.phase ?? "") === "collecting" && !terminal,
  });
  const [replaySending, setReplaySending] = useState(false);
  // The guard is a ref, not the state above. Two taps inside one tick — an
  // impatient finger, or a stuck touch event — do not re-render between
  // themselves, so a state flag is still `false` for the second and the server
  // receives both. The ref closes synchronously; the state is only what renders.
  const replaySendingRef = useRef(false);
  const requestReplay = () => {
    if (!replay.canRequest || replaySendingRef.current) return;
    // Presentational only, exactly as every other controller does it: this
    // closes the double-tap window between the press and the next authoritative
    // snapshot. It never decides whether the replay happened — the server does,
    // and a refusal simply leaves the next snapshot unchanged.
    replaySendingRef.current = true;
    setReplaySending(true);
    gameplayCommand("gameplay-command", {
      roundId: round?.id,
      commandType: "request-ryo-replay",
      payload: { itemIndex },
    });
  };
  // Any authoritative movement releases the local guard, so a refused request
  // cannot leave the button stuck.
  useEffect(() => {
    replaySendingRef.current = false;
    setReplaySending(false);
  }, [runtime.revision, itemIndex]);
  const answeringTeamId = String(round?.modeState.answeringTeamId ?? "");
  const opposingTeamId = String(round?.modeState.opposingTeamId ?? "");
  const team = (id: string) =>
    snapshot?.teams.find((candidate) => candidate.id === id)?.name ?? "الفريق";
  useEffect(() => {
    setSending(false);
  }, [interaction?.id, interaction?.status, submissions.length, itemIndex]);
  useEffect(() => {
    setNumber("");
    setMyDecision(undefined);
  }, [interaction?.id, itemIndex]);

  const submit = (payload: Record<string, string | number>) => {
    if (!canSubmit || sending) return;
    setSending(true);
    gameplayCommand("interaction-submit", { roundId: round?.id, payload });
  };


  // ── Where the question stands, on the server's clock ──────────────────────
  //
  // The first question opens behind a one-time count. The server says when the
  // question becomes visible (`visibleFrom`); the count is the RYO_COUNTDOWN_MS
  // before it. Every screen derives both from the server's time, so a screen
  // that reloads mid-count joins it where it is.
  const nowMs = useLiveSessionClock();
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : nowMs;
  const visibleFromMs = prompt?.visibleFrom
    ? Date.parse(prompt.visibleFrom)
    : undefined;
  const liveCount =
    interaction && !terminal && !awaiting
      ? ryoCountWindow({
          itemIndex,
          visibleFrom: prompt?.visibleFrom,
          serverNowMs,
        })
      : undefined;
  // Once a question has opened, its count never comes back: a later snapshot
  // whose clock offset lands a few milliseconds earlier must not flash «يلا!»
  // over the question again.
  const countOverFor = useRef<string | undefined>(undefined);
  if (
    interaction?.id &&
    !liveCount &&
    visibleFromMs !== undefined &&
    Number.isFinite(visibleFromMs) &&
    serverNowMs >= visibleFromMs
  ) {
    countOverFor.current = interaction.id;
  }
  const count =
    liveCount && countOverFor.current !== interaction?.id ? liveCount : undefined;
  // Answer controls stay hidden until the question is visible: the server
  // refuses an early answer (`RYO_ITEM_NOT_STARTED`), and the count is not a
  // head start.
  const questionStarted =
    visibleFromMs === undefined ||
    !Number.isFinite(visibleFromMs) ||
    serverNowMs >= visibleFromMs;
  const canAct = canSubmit && questionStarted && !count;
  const seconds =
    remainingMs !== undefined && Number.isFinite(remainingMs)
      ? Math.ceil(remainingMs / 1000)
      : undefined;
  const windowMs =
    prompt?.deadlineAt && visibleFromMs !== undefined
      ? Date.parse(prompt.deadlineAt) - visibleFromMs
      : undefined;
  const fraction =
    remainingMs !== undefined && windowMs && windowMs > 0
      ? Math.min(1, remainingMs / windowMs)
      : 1;

  const teams = snapshot?.teams ?? [];
  const answeringIdentity = teamIdentityOf(answeringTeamId, teams);

  // The server holds a resolved item on its reveal (`between_items`) until
  // whoever it names moves the room on, or the hold runs out. Who may cut it
  // short is the server's call (`mode:advance-ryo-item`), not this screen's.
  const [advancing, setAdvancing] = useState(false);
  // A ref for the same reason replay uses one: two taps inside one tick do not
  // re-render between themselves. The server refuses a second advance anyway.
  const advancingRef = useRef(false);
  useEffect(() => {
    advancingRef.current = false;
    setAdvancing(false);
  }, [runtime.revision]);
  const canAdvance =
    runtime.availableActions.includes("mode:advance-ryo-item") &&
    runtime.modeState.phase === "between_items";
  const advance = () => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    setAdvancing(true);
    gameplayCommand("gameplay-command", {
      roundId: round?.id,
      commandType: "advance-ryo-item",
      payload: {},
    });
  };

  const outcomePayload = interaction?.outcome?.payload as
    | Record<string, unknown>
    | undefined;
  const outcomeAnsweringId = String(
    outcomePayload?.answeringTeamId ?? answeringTeamId,
  );
  const outcomeOpposingId = String(
    outcomePayload?.opposingTeamId ?? opposingTeamId,
  );
  const points = ryoPointsOf(
    outcomePayload,
    { answeringTeamId: outcomeAnsweringId, opposingTeamId: outcomeOpposingId },
    latestRyoScoreEvents(runtime.modeState.resultsJson),
  );
  const outcomeItemIndex = Number(outcomePayload?.itemIndex ?? itemIndex);
  const lastItem = outcomeItemIndex >= 2;
  const navigator = ryoNavigatorOf(runtime);
  const personName = (id: string) =>
    snapshot?.participants.find((person) => person.id === id)?.displayName ??
    "";
  const navigatorName = navigator
    ? ryoNavigatorName(navigator, { team, person: personName })
    : undefined;
  const navigatorAvatarKey = navigator
    ? snapshot?.participants.find((person) => person.id === navigator.participantId)
        ?.avatarKey
    : undefined;

  const audioItem = item?.media?.type === "audio";
  const rayColor = useRyoRayColor();
  const { onCountStep } = useRyoTvSounds({
    enabled: !phone,
    interactionId: interaction?.id,
    questionVisible: Boolean(item) && !count && !outcomePayload && !awaiting,
    visibleFromMs,
    serverNowMs,
    answerLocked,
    decisionLocked,
    seconds,
    collecting:
      !terminal &&
      !outcomePayload &&
      String(round?.modeState.phase ?? "collecting") === "collecting",
    audioItem,
    outcome:
      outcomePayload && interaction
        ? {
            interactionId: interaction.id,
            correct: outcomePayload.correct === true,
          }
        : undefined,
  });

  // This phone's own team: from the participant it is, or from its role.
  const myParticipantId = useMobileParticipantId();
  const me = snapshot?.participants.find(
    (person) => person.id === myParticipantId,
  );
  const myTeamId =
    me?.teamId ??
    (role === "answering"
      ? answeringTeamId
      : role === "opposing"
        ? opposingTeamId
        : undefined);
  const [myPick, setMyPick] = useState<string>();
  useEffect(() => {
    setMyPick(undefined);
  }, [interaction?.id, itemIndex]);

  if (awaiting) {
    return (
      <ChallengeFrame
        {...(phone ? {} : { eyebrow: "اقرأ خصمك" })}
        compact={phone}
        // Named by the server. Hardcoding "1 من 3" was right while only the
        // first item could be held; an audio item 2 or 3 holds too now.
        title={`السؤال ${runtime.presentationSurface?.itemOrdinal ?? 1} من 3`}
        progressValue={
          ((runtime.presentationSurface?.itemOrdinal ?? 1) - 1) * (100 / 3)
        }
        className={
          phone ? "flex min-h-0 flex-1 flex-col" : "mx-auto w-full max-w-6xl"
        }
      >
        <div
          className="grid place-items-center gap-4 py-16"
          data-testid="ryo-preparing"
        >
          {failure ? (
            <RyoPresentationFailure
              reason={failure.reason}
              canRetry={failure.canRetry}
              busy={recovering}
              onRecover={recoverPresentation}
            />
          ) : (
            <AkwaanLoader
              label={preloadAudioUrl ? "نحمّل المقطع…" : "نجهّز التحدي…"}
            />
          )}
          {/* The whole point of the barrier: buffer the clip BEFORE the clock
              starts. Nothing is played here and nothing is shown — the element
              exists to load, and then to be *probed*, because bytes arriving is
              not the same as sound coming out. It stays mounted through a
              failure so the host's retry has something to re-probe. */}
          {preloadAudioUrl && (
            <audio
              ref={preloadRef}
              data-testid="ryo-audio-preload"
              src={getMediaUrl(preloadAudioUrl)}
              preload="auto"
              className="hidden"
              onCanPlayThrough={() => void settleAudio(preloadAudioUrl)}
              onError={() =>
                void settleAudio(preloadAudioUrl, "media-unavailable")
              }
            />
          )}
        </div>
      </ChallengeFrame>
    );
  }

  const scope = item ? runtimeScopeName(runtime) : undefined;
  // On this device's own clock, which the count redraws against between the
  // session's ticks.
  // Fixed per snapshot (server start minus this snapshot's clock offset), not
  // re-read from the quarter-second session tick, which would let the start
  // drift between ticks and the face step back.
  const countStartAt = count
    ? Number.isFinite(serverAnchorMs) && snapshotReceivedAtMs !== undefined
      ? count.startServerMs - (serverAnchorMs - snapshotReceivedAtMs)
      : Date.now() - count.elapsedMs
    : undefined;

  // ── The phone ─────────────────────────────────────────────────────────────
  if (phone) {
    const completed = runtime.modeState.phase === "completed";
    const replayControl =
      audioItem && questionStarted && !count ? (
        <div className="shrink-0" data-testid="ryo-phone-replay">
          <RyoReplayButton
            compact
            onRequest={requestReplay}
            disabled={!replay.canRequest || replaySending}
            cooldownMs={replay.cooldownMs}
          />
        </div>
      ) : undefined;

    let body: React.ReactNode;
    if (outcomePayload) {
      const side: "answering" | "opposing" | "none" =
        myTeamId === outcomeAnsweringId
          ? "answering"
          : myTeamId === outcomeOpposingId
            ? "opposing"
            : "none";
      const copy = ryoAfterPhoneCopy({
        side,
        delta: myTeamId ? (points[myTeamId] ?? 0) : 0,
        correct: outcomePayload.correct === true,
        answered: ryoAnswered(outcomePayload),
        decision: String(outcomePayload.decision ?? ""),
        decisionSubmitted: outcomePayload.decisionSubmitted !== false,
        correctAnswer: String(outcomePayload.correctAnswer ?? ""),
        answeringName: team(outcomeAnsweringId),
        opposingName: team(outcomeOpposingId),
      });
      const mySlot = teamIdentityOf(myTeamId ?? outcomeAnsweringId, teams).slot;
      const navSlot = teamIdentityOf(
        navigator?.teamId ?? outcomeAnsweringId,
        teams,
      ).slot;
      const whereTo = lastItem ? "للنتيجة" : "للسؤال اللي بعده";
      body = (
        <RyoPhoneAfter
          slot={mySlot}
          delta={copy.delta}
          title={copy.title}
          line={copy.line}
          verdict={
            runtime.currentContentItemId ? (
              <QuestionVerdict
                contentItemId={runtime.currentContentItemId}
                variant="ryo"
              />
            ) : undefined
          }
          nav={
            canAdvance
              ? {
                  kind: "button",
                  label: lastItem ? "شوفوا النتيجة" : "السؤال اللي بعده",
                  onClick: advance,
                  busy: advancing,
                }
              : navigatorName && runtime.modeState.phase === "between_items"
                ? {
                    kind: "line",
                    text: `${personPhrase("moving", navigatorName)} ${whereTo}`,
                    slot: navSlot,
                    ...(navigatorAvatarKey ? { avatarKey: navigatorAvatarKey } : {}),
                  }
                : { kind: "none" }
          }
        />
      );
    } else if (completed) {
      body = (
        <RyoPhoneWaiting testId="ryo-phone-complete">
          انتهى التحدي — تابعوا النتيجة على الشاشة
        </RyoPhoneWaiting>
      );
    } else if (count && countStartAt !== undefined) {
      body = <RyoPhoneCount startAt={countStartAt} />;
    } else if (!item || !questionStarted) {
      body = (
        <RyoPhoneWaiting testId="ryo-phone-between-items">
          جارٍ تجهيز السؤال التالي…
        </RyoPhoneWaiting>
      );
    } else if (alreadySubmitted) {
      const otherLocked = role === "answering" ? decisionLocked : answerLocked;
      const otherId = role === "answering" ? opposingTeamId : answeringTeamId;
      body = (
        <RyoPhoneLocked
          pick={sending ? "جارٍ تثبيت اختيارك…" : (myPick ?? "وصل اختياركم")}
          {...(!otherLocked
            ? {
                otherTeam: {
                  name: team(otherId),
                  slot: teamIdentityOf(otherId, teams).slot,
                  verb: role === "answering" ? "للحين يقرونكم" : "للحين يختارون",
                },
              }
            : {})}
        />
      );
    } else if (role === "answering" || role === "opposing") {
      const common = {
        item,
        ...(seconds !== undefined ? { seconds } : {}),
        fraction,
        canAct,
        ...(!isAssignedActor && assignedName
          ? { holderName: assignedName }
          : {}),
        sending,
        ...(replayControl ? { replay: replayControl } : {}),
      };
      body =
        role === "answering" ? (
          <RyoPhoneChoose
            {...common}
            onPick={(optionId, label) => {
              setMyPick(label);
              submit({ kind: "answer", mode: "multiple_choice", optionId });
            }}
            number={number}
            setNumber={setNumber}
            onSendNumber={() => {
              if (!number.trim() || !Number.isFinite(Number(number))) return;
              setMyPick(number.trim());
              submit({ kind: "answer", mode: "closest", value: Number(number) });
            }}
          />
        ) : (
          <RyoPhoneRead
            {...common}
            answeringName={team(answeringTeamId)}
            answeringSlot={answeringIdentity.slot}
            onDecide={(decision) => {
              setMyDecision(decision);
              setMyPick(ryoDecisionRevealLabel(decision));
              submit({ kind: "decision", decision });
            }}
          />
        );
    } else {
      body = (
        <RyoPhoneWaiting testId="ryo-phone-waiting">
          ننتظر اختيارات الفريقين…
        </RyoPhoneWaiting>
      );
    }
    return (
      <div
        className="flex min-h-0 flex-1 flex-col"
        data-testid="ryo-phone-controller"
        data-my-decision={myDecision}
      >
        {body}
      </div>
    );
  }

  // ── The shared screen ─────────────────────────────────────────────────────
  const stageTeams = ryoTvTeams(
    teams,
    { answeringTeamId, opposingTeamId },
    { answer: answerLocked, decision: decisionLocked },
  );

  if (count && countStartAt !== undefined) {
    return (
      <div className="flex min-h-0 flex-1 flex-col" data-testid="ryo-tv">
        <RyoTvCount
          teams={stageTeams}
          startAt={countStartAt}
          rayColor={rayColor}
          onStep={onCountStep}
        />
      </div>
    );
  }

  if (outcomePayload) {
    const correct = outcomePayload.correct === true;
    const answered = ryoAnswered(outcomePayload);
    const decisionSubmitted = outcomePayload.decisionSubmitted !== false;
    const selected =
      typeof outcomePayload.selectedAnswer === "string" ||
      typeof outcomePayload.selectedAnswer === "number"
        ? String(outcomePayload.selectedAnswer)
        : "";
    const afterTeams = ryoTvTeams(
      teams,
      {
        answeringTeamId: outcomeAnsweringId,
        opposingTeamId: outcomeOpposingId,
      },
      { answer: true, decision: true },
    ).map((entry) => {
      const delta = points[entry.id] ?? 0;
      const answering = entry.id === outcomeAnsweringId;
      return {
        ...entry,
        delta,
        result: answering
          ? {
              tone: correct ? "right" : "wrong",
              label: "اختاروا",
              value: answered && selected ? selected : "ما جاوبوا",
            }
          : {
              tone: delta > 0 ? "right" : "wrong",
              label: "قالوا",
              value: ryoDecisionText(
                outcomePayload.decision,
                decisionSubmitted,
              ),
            },
      } as RyoTvAfterTeam;
    }) as unknown as readonly [RyoTvAfterTeam, RyoTvAfterTeam];
    return (
      <div className="flex min-h-0 flex-1 flex-col" data-testid="ryo-tv">
        <RyoTvAfter
          {...(item ? { item } : {})}
          itemIndex={outcomeItemIndex}
          {...(scope ? { scope } : {})}
          correctAnswer={String(outcomePayload.correctAnswer ?? "")}
          teams={afterTeams}
          rayColor={rayColor}
          lastItem={lastItem}
          {...(navigatorName
            ? {
                navigator: {
                  kind: "moving" as const,
                  name: navigatorName,
                  slot: teamIdentityOf(navigator?.teamId, teams).slot,
                  avatarKey: navigatorAvatarKey,
                },
              }
            : {})}
          {...(canAdvance ? { onAdvance: advance, advancing } : {})}
        />
      </div>
    );
  }

  if (!item || !questionStarted) {
    return (
      <div
        className="flex min-h-[420px] flex-1 items-center justify-center"
        data-testid="ryo-tv"
      >
        <AkwaanLoader label="جارٍ تجهيز السؤال التالي…" />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="ryo-tv">
      <RyoTvQuestion
        item={item}
        itemIndex={itemIndex}
        {...(scope ? { scope } : {})}
        teams={stageTeams}
        seconds={seconds}
        fraction={fraction}
        rayColor={rayColor}
        {...(audioItem && item.media?.url
          ? {
              audio: (
                <>
                  <MarhalaQuestionAudio
                    url={item.media.url}
                    replaySignal={replay.signal}
                    // The window is the authority on playback too: a clip still
                    // running after the deadline is talking over the reveal.
                    stopped={terminal || remainingMs === 0}
                  />
                  {runtime.availableActions.includes(
                    "mode:request-ryo-replay",
                  ) && (
                    <RyoReplayButton
                      onRequest={requestReplay}
                      disabled={!replay.canRequest || replaySending}
                      cooldownMs={replay.cooldownMs}
                    />
                  )}
                </>
              ),
            }
          : {})}
      />
    </div>
  );
}
