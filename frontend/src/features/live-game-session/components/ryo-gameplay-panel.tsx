"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChallengeFrame } from "../match/components/challenge-frame";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { teamIdentityOf } from "@/lib/team-identity";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { Button } from "@/components/ui/button";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { useShowsQuestion } from "../far/far-view";
import {
  QuestionButton,
  QuestionPicture,
  QuestionTile,
  QuestionTiles,
} from "../match/components/stage/question-frame";
import {
  QuestionAfter,
  QuestionPlain,
} from "../match/components/stage/question-moments";
import { authoredText } from "../authored-text";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import type { RyoDecision } from "../match/ryo-decision.presentation";
import { useRyoChoice } from "../hooks/use-ryo-choice";
import type { GameplayRuntimeSnapshot } from "../model";
import { MarhalaQuestionAudio } from "./marhala-screen";
import { getMediaUrl } from "@/lib/api/media-url";
import { useRyoAudioReplay } from "../hooks/use-ryo-audio-replay";
import { QuestionVerdict } from "./question-verdict";
import { useRyoClip } from "../hooks/use-ryo-clip";
import { RyoClipPanel, RyoClipSlot, RyoTvClip } from "./ryo-clip";
import {
  parseRyoItem,
  ryoClipStartMs,
  ryoCountWindow,
  ryoNavigatorName,
  ryoNavigatorOf,
  ryoPointsOf,
} from "./ryo-view-model";
import {
  RyoTvCount,
  RyoTvQuestion,
  ryoTvTeams,
  useRyoRayColor,
} from "./ryo-tv-screen";
import { RyoTvConfrontation, RyoTvReveal } from "./ryo-round-tv";
import {
  RyoPhoneCount,
} from "./ryo-phone-screen";
import {
  RyoActPhone,
  RyoAnswerPhone,
  RyoConfrontPhone,
  RyoReadPhone,
  RyoRevealWaitPhone,
} from "./ryo-round-phone";
import {
  isRyoRead,
  isRyoSecret,
  otherRyoRead,
  ryoAfter,
  ryoAfterAlone,
  ryoBeatReached,
  ryoEarned,
  ryoEnding,
  ryoRevealNotes,
  ryoRoundOutcome,
  ryoSecretStamp,
  type RyoSecret,
} from "./ryo-round-copy";
import { usePhoneSounds } from "../match/components/stage/phone-sound";
import { useRyoTvSounds } from "./use-ryo-tv-sounds";
import { personNameOf, personPhrase } from "../match/person-phrases";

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
  video,
  onRecover,
}: {
  reason: "media-unavailable" | "autoplay-blocked" | "readiness-timeout";
  canRetry: boolean;
  busy: boolean;
  video: boolean;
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
      <p className="m-0 text-h3 font-normal text-[color:var(--look-on)] [font-family:var(--look-title-font)]">
        {blocked
          ? "الصوت متوقف في المتصفح"
          : video
            ? "تعذّر تحميل المقطع"
            : "تعذّر تحميل المقطع الصوتي"}
      </p>
      <p className="m-0 text-body font-bold text-[color:var(--look-on-soft)]">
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
}: {
  onRequest: () => void;
  disabled: boolean;
  cooldownMs: number;
}) {
  const waiting = cooldownMs > 0;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onRequest}
      disabled={disabled}
      data-testid="ryo-replay-button"
      aria-label="إعادة تشغيل المقطع للجميع"
      className="font-bold"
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

/** The confrontation's length, for the ring only; its end is the server's. */
const RYO_CONFRONTATION_MS = 8_000;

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
    ryoChoice,
  } = useLiveSession();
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
  const preloadVideoUrl = runtime.presentationSurface?.preloadVideoUrl;
  const preloadUrl =
    runtime.presentationSurface?.preloadAudioUrl ?? preloadVideoUrl;
  // Readiness that actually means something — and, since M3.1, readiness that
  // can come back **negative**.
  //
  // Acknowledging on mount would anchor the window before the clip had loaded a
  // byte. But acknowledging on `error` or on a timeout, as M3 did, is worse than
  // that: it reports success for a clip that will never play, and the question
  // then burns its blind window in silence. So this produces a verdict, and only
  // one of its three values releases the barrier.
  const preloadRef = useRef<HTMLMediaElement | null>(null);
  const [audioVerdict, setAudioVerdict] = useState<{
    url: string;
    verdict: "ready" | "media-unavailable" | "autoplay-blocked";
  } | null>(null);
  // Counts the host's retries, each of which loads the clip afresh.
  const [loadAttempt, setLoadAttempt] = useState(0);
  const verdict =
    preloadUrl && audioVerdict?.url === preloadUrl
      ? audioVerdict.verdict
      : undefined;
  const audioGateOpen = !preloadUrl || verdict === "ready";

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
    if (!preloadUrl) return;
    setAudioVerdict(null);
    // Bounded, and deliberately shorter than the server's own timeout so the
    // surface that knows *why* it is slow is the one that reports it. A stall
    // is a failure now, not a silent pass: the clock does not start on a clip
    // that never arrived.
    const timer = setTimeout(
      // A verdict already in stands: a clip that arrived has not stalled just
      // because the phones are still on their way.
      () =>
        setAudioVerdict((current) =>
          current?.url === preloadUrl
            ? current
            : { url: preloadUrl, verdict: "media-unavailable" },
        ),
      RYO_AUDIO_READY_TIMEOUT_MS,
    );
    return () => clearTimeout(timer);
  }, [preloadUrl, loadAttempt]);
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
        if (preloadUrl)
          setAudioVerdict({ url: preloadUrl, verdict: next });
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
    preloadUrl,
  ]);

  useEffect(() => {
    if (!awaiting || !runtime || !snapshot || !presentationReadySocket) return;
    // Three outcomes reach the server, not one. A surface that cannot present
    // says so explicitly; the server records it and leaves the barrier up,
    // which is what keeps the gameplay clock stopped. Still probing means say
    // nothing yet.
    const outcome = preloadUrl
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
    preloadUrl,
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
  // No TV: this phone also shows what the room would have read there.
  const phonesOnly = usePhonesOnly();
  // One player a side: that player is spoken to alone.
  const alone = phonesOnly?.onePlayerASide ? phonesOnly : undefined;
  // A far player's own phone shows it too, in the words of a team.
  const farShows = useShowsQuestion();
  const showsQuestion = Boolean(phonesOnly) || farShows;
  const itemIndex = Number(runtime.modeState.currentItemIndex ?? 0);
  // The clip exists for this item. The URL does not travel to a phone — only
  // the shared screen plays it — so presence, not address, is what gates the
  // control here.
  const hasClip =
    item?.media?.type === "audio" || item?.media?.type === "video";
  const replay = useRyoAudioReplay(runtime, {
    hasAudio: hasClip,
    itemIndex,
    eligiblePhase:
      String(round?.modeState.phase ?? "") === "collecting" && !terminal,
  });
  const confronting = runtime.modeState.phase === "confronting";
  const confrontationRead = isRyoRead(runtime.modeState.confrontationRead)
    ? runtime.modeState.confrontationRead
    : undefined;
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
    // Only this phone's own side landing ends its send; the opponent's does not.
  }, [interaction?.id, interaction?.status, alreadySubmitted, itemIndex]);

  const command = (commandType: string, payload: Record<string, string> = {}) =>
    gameplayCommand("gameplay-command", {
      roundId: round?.id,
      commandType,
      payload,
    });
  const submit = (payload: Record<string, string>) => {
    if (!canSubmit || sending) return;
    setSending(true);
    gameplayCommand("interaction-submit", { roundId: round?.id, payload });
  };
  // A send that never came back must not leave the page dead.
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => setSending(false), 5_000);
    return () => clearTimeout(timer);
  }, [sending]);

  // This player's own picks. Neither is news to anybody: an answer that is not
  // sent yet still counts when the minute runs out, and a read may change until
  // the confrontation without the room ever knowing.
  const own = runtime.ryoOwnChoice;
  const pickOpen =
    phone &&
    isAssignedActor &&
    connection === "connected" &&
    Boolean(ryoChoice) &&
    interaction?.status === "open" &&
    !confronting;
  const choiceId = `${interaction?.id ?? ""}:${role}:${isAssignedActor}`;
  const answerPick = useRyoChoice<string>({
    id: choiceId,
    stored: role === "answering" ? own?.optionId : undefined,
    save: pickOpen && role === "answering" && !answerLocked,
    send: async (optionId) =>
      ryoChoice?.({ itemIndex, optionId }) ?? { ok: false, code: "NO_ANSWER" },
  });
  const readPick = useRyoChoice<RyoDecision>({
    id: choiceId,
    stored: role === "opposing" ? own?.decision : undefined,
    // The first read goes out as an ordinary submission, because that there is
    // one is public; only what follows it is private.
    save: pickOpen && role === "opposing" && decisionLocked,
    send: async (decision) =>
      ryoChoice?.({ itemIndex, decision }) ?? { ok: false, code: "NO_ANSWER" },
  });
  const sendAnswer = (secret: RyoSecret) => {
    if (!answerPick.value) return;
    submit({
      kind: "answer",
      mode: "multiple_choice",
      optionId: answerPick.value,
      secret,
    });
  };

  // One press of the confrontation at a time, released by the server's next
  // word or, if none comes, shortly after.
  const [pressing, setPressing] = useState(false);
  const pressingRef = useRef(false);
  const release = useCallback(() => {
    pressingRef.current = false;
    setPressing(false);
  }, []);
  useEffect(release, [runtime.revision, release]);
  useEffect(() => {
    if (!pressing) return;
    const timer = setTimeout(release, 1_500);
    return () => clearTimeout(timer);
  }, [pressing, release]);
  const press = (commandType: string, payload?: Record<string, string>) => {
    if (pressingRef.current) return;
    pressingRef.current = true;
    setPressing(true);
    command(commandType, payload);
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
  // A video clip runs between the count and the question.
  const clipStartMs = ryoClipStartMs(item, visibleFromMs);
  const countEndMs = clipStartMs ?? visibleFromMs;
  const liveCount =
    interaction && !terminal && !awaiting
      ? ryoCountWindow({
          itemIndex,
          visibleFrom:
            clipStartMs === undefined
              ? prompt?.visibleFrom
              : new Date(clipStartMs).toISOString(),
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
    countEndMs !== undefined &&
    Number.isFinite(countEndMs) &&
    serverNowMs >= countEndMs
  ) {
    countOverFor.current = interaction.id;
  }
  const count =
    liveCount && countOverFor.current !== interaction?.id ? liveCount : undefined;
  // Answer controls stay hidden until the question is visible: the server
  // refuses an early answer (`RYO_ITEM_NOT_STARTED`), and the count is not a
  // head start.
  // Held once it opens, for the count's reason: the clip must not come back.
  const openedFor = useRef<string | undefined>(undefined);
  const questionStarted =
    visibleFromMs === undefined ||
    !Number.isFinite(visibleFromMs) ||
    serverNowMs >= visibleFromMs ||
    (interaction !== undefined && openedFor.current === interaction.id);
  if (questionStarted && !awaiting) openedFor.current = interaction?.id;
  /** The clip has the screen; the question is not up yet. */
  const clipStage =
    clipStartMs !== undefined &&
    !awaiting &&
    !terminal &&
    !count &&
    !questionStarted;
  const clip = useRyoClip({
    url: phone
      ? undefined
      : (preloadVideoUrl ??
        (item?.media?.type === "video" ? item.media.url : undefined)),
    itemKey: interaction?.id,
    startMs: clipStartMs,
    serverNowMs,
    running:
      clipStage && clipStartMs !== undefined && serverNowMs >= clipStartMs,
    replayable:
      clipStartMs !== undefined &&
      !awaiting &&
      !terminal &&
      !confronting &&
      questionStarted &&
      remainingMs !== 0,
    replaySignal: replay.signal,
  });
  // The barrier's verdict on the clip, from the element that loaded it. One
  // probe per load: rewinding after it makes a browser announce arrival again.
  const clipElement = clip.element;
  useEffect(() => {
    if (!awaiting || !preloadUrl) return;
    if (preloadVideoUrl) preloadRef.current = clipElement;
    const element = preloadRef.current;
    if (!element) return;
    let probed = false;
    const onArrived = () => {
      if (probed) return;
      probed = true;
      void settleAudio(preloadUrl);
    };
    const onBroken = () => void settleAudio(preloadUrl, "media-unavailable");
    element.addEventListener("canplaythrough", onArrived);
    element.addEventListener("error", onBroken);
    if (element.error) onBroken();
    else if (element.readyState >= 4) onArrived();
    return () => {
      element.removeEventListener("canplaythrough", onArrived);
      element.removeEventListener("error", onBroken);
    };
  }, [
    awaiting,
    preloadUrl,
    preloadVideoUrl,
    clipElement,
    settleAudio,
    loadAttempt,
  ]);
  const canAct = canSubmit && questionStarted && !count;
  // The first read is sent as soon as it is picked, and again if a send was
  // lost: a gold button must never stand for a read the server does not have.
  const firstRead =
    role === "opposing" && !decisionLocked && canAct && remainingMs !== 0
      ? readPick.value
      : undefined;
  const submitRef = useRef(submit);
  submitRef.current = submit;
  useEffect(() => {
    if (!firstRead || sending) return;
    submitRef.current({ kind: "decision", decision: firstRead });
  }, [firstRead, sending]);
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
  // Who the room watches: the two people of this question, by name.
  const playerOf = (participantId: unknown, teamId: string) => ({
    name: personNameOf({
      displayName: personName(String(participantId ?? "")) || undefined,
      teamName: team(teamId),
    }),
    slot: teamIdentityOf(teamId, snapshot?.teams ?? []).slot,
  });
  const answerer = playerOf(
    outcomePayload?.answererParticipantId ??
      prompt?.payload.answererParticipantId,
    outcomeAnsweringId,
  );
  const reader = playerOf(
    outcomePayload?.deciderParticipantId ?? prompt?.payload.deciderParticipantId,
    outcomeOpposingId,
  );
  const outcome = outcomePayload ? ryoRoundOutcome(outcomePayload) : undefined;
  const reached = (beat: Parameters<typeof ryoBeatReached>[0]) =>
    ryoBeatReached(beat, outcomePayload?.resolvedAt, serverNowMs);
  const confrontationMs = Math.max(
    0,
    Date.parse(String(runtime.modeState.confrontationEndsAt ?? "")) -
      serverNowMs || 0,
  );
  const confrontation =
    confronting && confrontationRead && !outcomePayload
      ? {
          read: confrontationRead,
          seconds: Math.ceil(confrontationMs / 1000),
          fraction: Math.min(1, confrontationMs / RYO_CONFRONTATION_MS),
        }
      : undefined;
  const navigatorName = navigator
    ? ryoNavigatorName(navigator, { team, person: personName })
    : undefined;
  const navigatorAvatarKey = navigator
    ? snapshot?.participants.find((person) => person.id === navigator.participantId)
        ?.avatarKey
    : undefined;

  const audioItem = item?.media?.type === "audio";
  const videoItem = clipStartMs !== undefined;
  const rayColor = useRyoRayColor();
  // No TV: this phone sounds what it shows, so its own choice and clock, and
  // the verdict it is told all at once.
  const phoneSounds = usePhoneSounds();
  const readsHere = phonesOnly?.me.teamId === opposingTeamId;
  const { onCountStep } = useRyoTvSounds({
    enabled: !phone || phoneSounds,
    interactionId: interaction?.id,
    questionVisible:
      Boolean(item) && !count && !clipStage && !outcomePayload && !awaiting,
    visibleFromMs,
    serverNowMs,
    answerLocked: answerLocked && !(phoneSounds && readsHere),
    decisionLocked: decisionLocked && (!phoneSounds || readsHere),
    seconds,
    collecting:
      !(phoneSounds && !readsHere && answerLocked) &&
      !terminal &&
      !outcomePayload &&
      String(round?.modeState.phase ?? "collecting") === "collecting",
    audioItem: audioItem || videoItem,
    outcome:
      outcomePayload && interaction && reached("answer")
        ? {
            interactionId: interaction.id,
            correct: outcomePayload.correct === true,
          }
        : undefined,
    stamp: confrontation
      ? phoneSounds && !readsHere
        ? undefined
        : `read:${confrontation.read}`
      : outcomePayload && !phoneSounds
        ? reached("secret")
          ? "secret"
          : reached("call")
            ? "call"
            : undefined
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
              video={preloadVideoUrl !== undefined}
              onRecover={() => {
                // A clip that did not arrive has to be asked for again, or the
                // reopened barrier would only hear the old verdict.
                if (preloadUrl && failure.reason !== "autoplay-blocked") {
                  if (preloadVideoUrl) clip.reload();
                  else preloadRef.current?.load();
                  setLoadAttempt((attempt) => attempt + 1);
                }
                recoverPresentation();
              }}
            />
          ) : (
            <AkwaanLoader
              label={preloadUrl ? "نحمّل المقطع…" : "نجهّز التحدي…"}
            />
          )}
          {/* The whole point of the barrier: buffer the clip BEFORE the clock
              starts. Nothing is played here and nothing is shown — the element
              exists to load, and then to be *probed*, because bytes arriving is
              not the same as sound coming out. It stays mounted through a
              failure so the host's retry has something to re-probe. */}
          {preloadVideoUrl ? (
            <RyoClipSlot element={clip.element} className="hidden" />
          ) : preloadUrl ? (
            <audio
              ref={preloadRef}
              data-testid="ryo-audio-preload"
              src={getMediaUrl(preloadUrl)}
              preload="auto"
              className="hidden"
            />
          ) : null}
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
      hasClip && questionStarted && !count ? (
        <div className="grid" data-testid="ryo-phone-replay">
          <QuestionButton
            tone="white"
            onClick={requestReplay}
            disabled={!replay.canRequest || replaySending}
            data-testid="ryo-replay-button"
            aria-label="إعادة تشغيل المقطع للجميع"
            className="!min-h-[48px] !text-[19px]"
          >
            {replay.cooldownMs > 0
              ? `إعادة المقطع (${Math.ceil(replay.cooldownMs / 1000)})`
              : "إعادة المقطع"}
          </QuestionButton>
        </div>
      ) : undefined;

    let body: React.ReactNode;
    const mySlotNow = teamIdentityOf(myTeamId ?? answeringTeamId, teams).slot;
    const picture =
      showsQuestion && item?.media?.type === "image" && item.media.url ? (
        <QuestionPicture
          url={getMediaUrl(item.media.url)}
          // A description can name what the question asks.
          alt={
            (farShows ? "" : authoredText(item.media.altText)) || "صورة السؤال"
          }
          testId="ryo-phone-image"
        />
      ) : undefined;
    // With no screen telling the story, the phone waits only for its suspense.
    if (outcome && !reached(phonesOnly ? "answer" : "phones")) {
      body = <RyoRevealWaitPhone slot={mySlotNow} />;
    } else if (outcomePayload && outcome) {
      const side: "answering" | "opposing" | "none" =
        myTeamId === outcomeAnsweringId
          ? "answering"
          : myTeamId === outcomeOpposingId
            ? "opposing"
            : "none";
      const delta = myTeamId ? (points[myTeamId] ?? 0) : 0;
      const navSlot = teamIdentityOf(
        navigator?.teamId ?? outcomeAnsweringId,
        teams,
      ).slot;
      const whereTo = lastItem ? "للنتيجة" : "للسؤال اللي بعده";
      const deltas = {
        reader: points[outcomeOpposingId] ?? 0,
        answerer: points[outcomeAnsweringId] ?? 0,
      };
      const toldAlone =
        phonesOnly && side !== "none"
          ? ryoAfterAlone({
              team: !alone,
              mine: side === "answering" ? "answerer" : "reader",
              outcome,
              selectedAnswer:
                outcome.answered && outcomePayload.selectedAnswer != null
                  ? String(outcomePayload.selectedAnswer)
                  : undefined,
              correctAnswer: String(outcomePayload.correctAnswer ?? ""),
              deltas,
              names: { reader: reader.name, answerer: answerer.name },
            })
          : undefined;
      body = (
        <QuestionAfter
          slot={mySlotNow}
          delta={delta}
          {...(toldAlone
            ? {
                title: toldAlone.title,
                ...(toldAlone.line ? { line: toldAlone.line } : {}),
                children: (
                  <QuestionTiles>
                    {toldAlone.rows.map((row) => (
                      <QuestionTile
                        key={row.label}
                        label={row.label}
                        gold={row.right === true}
                      >
                        <bdi>{row.value}</bdi>
                      </QuestionTile>
                    ))}
                  </QuestionTiles>
                ),
              }
            : ryoAfter({
                side,
                outcome,
                correctAnswer: String(outcomePayload.correctAnswer ?? ""),
                deltas,
                teams: {
                  reader: team(outcomeOpposingId),
                  answerer: team(outcomeAnsweringId),
                },
              }))}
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
                  label: !lastItem
                    ? "السؤال اللي بعده"
                    : alone
                      ? "شوف النتيجة"
                      : "شوفوا النتيجة",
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
        <QuestionPlain testId="ryo-phone-complete">
          {phonesOnly ? "لحظة…" : "انتهى التحدي — تابعوا النتيجة على الشاشة"}
        </QuestionPlain>
      );
    } else if (count && countStartAt !== undefined) {
      body = <RyoPhoneCount startAt={countStartAt} onStep={onCountStep} />;
    } else if (clipStage) {
      body = (
        <QuestionPlain testId="ryo-phone-clip">
          تابعوا المقطع على الشاشة
        </QuestionPlain>
      );
    } else if (!item || !questionStarted) {
      body = (
        <QuestionPlain testId="ryo-phone-between-items">
          جارٍ تجهيز السؤال التالي…
        </QuestionPlain>
      );
    } else if (role === "answering" && (answerLocked || confronting)) {
      body = (
        <RyoActPhone
          slot={mySlotNow}
          readerName={reader.name}
          readerSlot={reader.slot}
          mine={isAssignedActor}
          noTv={Boolean(phonesOnly)}
          {...(confrontation
            ? {
                seconds: confrontation.seconds,
                fraction: confrontation.fraction,
              }
            : seconds !== undefined
              ? { seconds, fraction }
              : {})}
          secret={isRyoSecret(own?.secret) ? own.secret : undefined}
        />
      );
    } else if (role === "opposing" && confrontation) {
      const { read, ...clock } = confrontation;
      body = (
        <RyoConfrontPhone
          {...clock}
          answererName={answerer.name}
          answererSlot={answerer.slot}
          read={read}
          canAct={isAssignedActor && connection === "connected"}
          {...(isAssignedActor ? {} : { holderName: reader.name })}
          busy={pressing || confrontationMs === 0}
          onLock={() => press("lock-ryo-read")}
          onChange={() =>
            press("change-ryo-read", { decision: otherRyoRead(read) })
          }
        />
      );
    } else if (role === "answering" || role === "opposing") {
      const clock = {
        ...(seconds !== undefined ? { seconds } : {}),
        fraction,
        ...(replayControl ? { replay: replayControl } : {}),
      };
      body =
        role === "answering" ? (
          <RyoAnswerPhone
            {...clock}
            item={item}
            canAct={canAct}
            {...(isAssignedActor ? {} : { holderName: answerer.name })}
            picked={answerPick.value}
            sending={sending}
            onPick={answerPick.choose}
            onSend={sendAnswer}
            {...(picture ? { picture } : {})}
          />
        ) : (
          <RyoReadPhone
            {...clock}
            answererName={answerer.name}
            answererSlot={answerer.slot}
            canAct={
              isAssignedActor && connection === "connected" && seconds !== 0
            }
            {...(isAssignedActor ? {} : { holderName: reader.name })}
            picked={readPick.value}
            onChoose={readPick.choose}
            {...(showsQuestion
              ? { question: { item, ...(picture ? { picture } : {}) } }
              : {})}
          />
        );
    } else {
      body = (
        <QuestionPlain testId="ryo-phone-waiting">
          ننتظر اختيارات الفريقين…
        </QuestionPlain>
      );
    }
    return (
      <div
        className="flex min-h-0 flex-1 flex-col"
        data-testid="ryo-phone-controller"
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
    { answerer: answerer.name, reader: reader.name },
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

  if (outcomePayload && outcome) {
    const { selectedAnswer } = outcomePayload;
    const selected =
      outcome.answered &&
      (typeof selectedAnswer === "string" || typeof selectedAnswer === "number")
        ? String(selectedAnswer)
        : undefined;
    const deltas = {
      reader: points[outcomeOpposingId] ?? 0,
      answerer: points[outcomeAnsweringId] ?? 0,
    };
    return (
      <div className="flex min-h-0 flex-1 flex-col" data-testid="ryo-tv">
        <RyoTvReveal
          {...(item ? { item } : {})}
          itemIndex={outcomeItemIndex}
          {...(scope ? { scope } : {})}
          reader={reader}
          answerer={answerer}
          read={outcome.read}
          {...(selected ? { selectedAnswer: selected } : {})}
          correctAnswer={String(outcomePayload.correctAnswer ?? "")}
          notes={ryoRevealNotes(outcomePayload.revealNotesJson)}
          correct={outcome.correct}
          secretStamp={ryoSecretStamp(outcome.secret)}
          ending={ryoEnding(outcome, reader.name)}
          deltas={deltas}
          earned={ryoEarned(outcome, deltas).map((entry) => ({
            ...entry,
            team: team(
              entry.side === "reader" ? outcomeOpposingId : outcomeAnsweringId,
            ),
          }))}
          shown={{
            call: reached("call"),
            answer: reached("answer"),
            secret: reached("secret"),
            ending: reached("ending"),
          }}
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

  if (confrontation) {
    return (
      <div className="flex min-h-0 flex-1 flex-col" data-testid="ryo-tv">
        <RyoTvConfrontation
          {...confrontation}
          {...(item ? { item } : {})}
          itemIndex={itemIndex}
          {...(scope ? { scope } : {})}
          reader={reader}
          answerer={answerer}
          rayColor={rayColor}
        />
      </div>
    );
  }

  if (clipStage) {
    return (
      <div className="flex min-h-0 flex-1 flex-col" data-testid="ryo-tv">
        <RyoTvClip
          clip={clip}
          itemIndex={itemIndex}
          {...(scope ? { scope } : {})}
          rayColor={rayColor}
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

  const replayControl = runtime.availableActions.includes(
    "mode:request-ryo-replay",
  ) ? (
    <RyoReplayButton
      onRequest={requestReplay}
      disabled={!replay.canRequest || replaySending}
      cooldownMs={replay.cooldownMs}
    />
  ) : null;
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
                  {replayControl}
                </>
              ),
            }
          : {})}
        {...(videoItem
          ? { clip: <RyoClipPanel clip={clip}>{replayControl}</RyoClipPanel> }
          : {})}
      />
    </div>
  );
}
