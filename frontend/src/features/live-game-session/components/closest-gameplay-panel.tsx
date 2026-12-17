"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Check, Mic, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { ChallengeCountdown } from "../match/components/challenge-countdown";
import { BidiText } from "@/components/akwaan/bidi-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { teamIdentityOf } from "@/lib/team-identity";
import {
  TeamStatusCard,
  TeamStatusRow,
} from "../match/components/team-status-card";
import { ChallengeFrame } from "../match/components/challenge-frame";
import { runtimeScopeName } from "../match/components/scope-tab";
import { MobileActionArea } from "../match/components/mobile-action-area";
import { useMobileSurface } from "../match/components/mobile-gameplay-shell";
import { authoredText, type AuthoredText } from "../authored-text";
import { CLOSEST_COLOUR_MODE, HUE_TRACK, hueColour } from "../closest-colour";
import {
  CLOSEST_VOICE_MIMIC_MODE,
  CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
  formatClosestValue,
  type ClosestSlider,
} from "../closest-value";
import {
  fetchVoiceMimicClipBlobUrl,
  resolveLiveSessionAuthToken,
  submitClosestVoiceMimic,
} from "../api/live-session-api";
import { useBoundedAudio } from "../hooks/use-bounded-audio";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import type { GameplayRuntimeSnapshot } from "../model";
import { MarhalaQuestionAudio } from "./marhala-screen";
import {
  VoiceMimicRecorder,
  type VoiceMimicSubmissionPayload,
} from "./voice-mimic-recorder";
import { getMediaUrl } from "@/lib/api/media-url";
import { WatchOnly } from "./watch-only";

/**
 * `media` is already the server-narrowed safe shape (an explicit `type`, never
 * inferred from the URL) — the projection strips storage path/filename/mimetype
 * before it ever reaches this client.
 */
interface ClosestItem {
  id: string;
  prompt: AuthoredText;
  media?: {
    type: "image" | "audio";
    url: string;
    altText?: AuthoredText;
  } | null;
  slider?: ClosestSlider;
}

interface ClosestResult {
  correctValue: number;
  sliderMode?: "colour-hue" | "voice-mimic";
  answers: Record<string, number | null>;
  distances: Record<string, number | null>;
  winnerTeamId: string | null;
  tie: boolean;
  /** Equal distance, and the point went to the team that answered first. */
  decidedBy?: "first-answer";
  voiceClips?: Record<string, string | null>;
  voiceComments?: Record<string, string | null>;
  voiceJudgeSources?: Record<string, "ai" | "dsp-fallback" | null>;
}

/**
 * Where the thumb starts, snapped to the authored step.
 *
 * The midpoint of an authored range is not necessarily on that range's step
 * grid — 15→40 with a step of 1 has a midpoint of 27.5 — and the server refuses
 * an estimate that is not, with `Estimate does not match the authored step`. So
 * seeding the raw midpoint meant a player who agreed with the default and simply
 * pressed Confirm had their answer rejected, on eight of the seventeen ranges in
 * the first authored pilot. The `<input type="range">` element already snaps
 * itself, which is what made it look fine: the thumb sat on a legal value while
 * the bubble and the submitted state held the illegal one.
 *
 * Rounds to the nearest legal step and clamps to the range, so the value shown,
 * the value under the thumb, and the value submitted are the same number.
 */
export function seedClosestEstimate(slider: {
  min: number;
  max: number;
  step?: number;
}): number {
  const middle = (slider.min + slider.max) / 2;
  if (!slider.step || !Number.isFinite(slider.step) || slider.step <= 0)
    return middle;
  const steps = Math.round((middle - slider.min) / slider.step);
  return Math.min(slider.max, slider.min + steps * slider.step);
}

// Moved beside the colour helpers so the reveal card writes a value the same
// way; re-exported because callers already import it from here.
export { formatClosestValue } from "../closest-value";

function parsed<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

const STEP_BUTTON =
  "grid size-12 flex-none place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white text-h3 font-bold text-[hsl(var(--brand-navy))] active:bg-brand-lavender";

/**
 * Shared-screen reference audio player for «تقليد الصوت»: attempts auto-play
 * once when the question opens and offers a prominent replay button for the room.
 */
function VoiceMimicReferenceAudio({
  url,
  stopped,
  listeningMs,
  turnTeamName,
  judgingTeamName,
}: {
  url: string;
  stopped: boolean;
  /** ms until recording opens; null while not armed; 0 once open. */
  listeningMs: number | null;
  /** The team recording now; teams take turns. */
  turnTeamName?: string | null;
  /** Set while that team's take is with the judge. */
  judgingTeamName?: string | null;
}) {
  const resolvedUrl = getMediaUrl(url);
  // Autoplay and replay stay below; this only stops the clip at its limit.
  const audioRef = useBoundedAudio({
    src: resolvedUrl || undefined,
    seconds: CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
    autoStart: false,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    setIsPlaying(false);
    if (stopped || !resolvedUrl) return;
    const el = audioRef.current;
    if (!el || typeof el.play !== "function") return;
    try {
      el.currentTime = 0;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } catch {
      setIsPlaying(false);
    }
  }, [audioRef, resolvedUrl, stopped]);

  useEffect(() => {
    if (!stopped) return;
    const el = audioRef.current;
    if (!el) return;
    try {
      el.pause();
    } catch {
      // Playback unavailable in this environment.
    }
    setIsPlaying(false);
  }, [audioRef, stopped]);

  useEffect(() => {
    const el = audioRef.current;
    return () => {
      try {
        el?.pause();
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, [audioRef]);

  const replay = () => {
    const el = audioRef.current;
    if (!el || hasError) return;
    try {
      el.currentTime = 0;
      const playPromise = el.play?.();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }
    } catch {
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || hasError) return;
    if (isPlaying) {
      try {
        el.pause();
      } catch {
        // Ignore.
      }
      setIsPlaying(false);
    } else {
      replay();
    }
  };

  return (
    <div
      data-testid="voice-mimic-reference-audio"
      className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-5 gap-y-1.5 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-lavender px-5 py-2.5 text-center"
    >
      <audio
        ref={audioRef}
        src={resolvedUrl}
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setHasError(true);
          setIsPlaying(false);
        }}
      />
      <div className="flex items-center gap-2 font-display text-body font-extrabold text-[hsl(var(--brand-navy))]">
        <Volume2 className="size-5" aria-hidden />
        <span>المقطع المطلوب تقليده</span>
      </div>
      {!stopped && (
        <p
          data-testid="voice-mimic-listen-status"
          className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]"
        >
          {turnTeamName && !judgingTeamName && (
            <span className="me-1.5">دور {turnTeamName}:</span>
          )}
          {judgingTeamName ? (
            `جاري تحكيم تقليد ${judgingTeamName}…`
          ) : listeningMs === 0 ? (
            "سجّلوا الحين!"
          ) : (
            <>
              اسمعوا زين… التسجيل يبدأ بعد{" "}
              <span className="akwaan-numeral">
                {Math.max(1, Math.ceil((listeningMs ?? 0) / 1000))}
              </span>
            </>
          )}
        </p>
      )}
      {hasError ? (
        <p className="text-small font-bold text-red-600">
          تعذّر تشغيل المقطع المرجعي
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={replay}
            data-testid="voice-mimic-reference-replay-shared"
            className="flex items-center gap-1.5 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-extrabold text-[hsl(var(--brand-navy))] hover:bg-[hsl(var(--brand-gold))]/90"
          >
            <RotateCcw className="size-4" aria-hidden />
            إعادة تشغيل الصوت
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={togglePlay}
            data-testid="voice-mimic-reference-toggle-shared"
            className="flex items-center gap-1.5 font-bold text-[hsl(var(--brand-navy))]"
          >
            {isPlaying ? (
              <>
                <Pause className="size-4" aria-hidden />
                إيقاف مؤقت
              </>
            ) : (
              <>
                <Play className="size-4" aria-hidden />
                تشغيل
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Fetches ephemeral reveal voice-mimic clips via Bearer auth and revokes every
 * created ObjectURL cleanly on unmount or when clips change.
 */
function useVoiceMimicRevealClips({
  sessionId,
  voiceClips,
  authToken,
  enabled,
}: {
  sessionId: string;
  voiceClips?: Record<string, string | null>;
  authToken?: string;
  enabled: boolean;
}) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);

  const clipsSignature = useMemo(() => {
    if (!enabled || !voiceClips) return "";
    return Object.entries(voiceClips)
      .filter(([, clipId]) => typeof clipId === "string" && clipId.length > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([teamId, clipId]) => `${teamId}:${clipId}`)
      .join("|");
  }, [enabled, voiceClips]);

  useEffect(() => {
    if (!enabled || !clipsSignature || !sessionId) {
      setUrls({});
      setFailed({});
      setLoading(false);
      return;
    }

    let cancelled = false;
    const createdUrls: string[] = [];
    const entries = clipsSignature.split("|").map((pair) => {
      const idx = pair.indexOf(":");
      return [pair.slice(0, idx), pair.slice(idx + 1)] as const;
    });

    setLoading(true);
    setFailed({});

    Promise.all(
      entries.map(async ([teamId, clipId]) => {
        try {
          const objectUrl = await fetchVoiceMimicClipBlobUrl(
            sessionId,
            clipId,
            authToken,
          );
          if (cancelled) {
            URL.revokeObjectURL(objectUrl);
            return [teamId, null, false] as const;
          }
          createdUrls.push(objectUrl);
          return [teamId, objectUrl, false] as const;
        } catch {
          return [teamId, null, true] as const;
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const nextUrls: Record<string, string> = {};
      const nextFailed: Record<string, boolean> = {};
      for (const [teamId, objectUrl, didFail] of results) {
        if (objectUrl) nextUrls[teamId] = objectUrl;
        if (didFail) nextFailed[teamId] = true;
      }
      setUrls(nextUrls);
      setFailed(nextFailed);
      setLoading(false);
    });

    return () => {
      cancelled = true;
      for (const objectUrl of createdUrls) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore revoke errors.
        }
      }
    };
  }, [authToken, clipsSignature, enabled, sessionId]);

  return { urls, failed, loading };
}

export function ClosestGameplayPanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, gameplayCommand, connection, resync } = useLiveSession();
  // Which surface is rendering this, from the shell that mounted it — never from
  // a viewport width. The host and the shared screen read `false` and keep the
  // presentation they already had.
  const phone = useMobileSurface();
  const [estimate, setEstimate] = useState("");
  // Local, presentational only. `gameplayCommand` is fire-and-forget, so there is
  // no in-flight promise to await: this simply closes the window in which a
  // second tap could queue a second command, and is released by the server's own
  // submission status.
  const [sending, setSending] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [localVoiceSubmitted, setLocalVoiceSubmitted] = useState<{
    score: number;
    commentAr: string;
  } | null>(null);
  /**
   * Whether the player has actually chosen, as opposed to merely being shown a
   * slider.
   *
   * A range control has to put its thumb somewhere, and the first authored pilot
   * showed what happens when that position is treated as an answer: six of
   * seventeen ranges seeded the thumb exactly on the correct value, so a team
   * that touched nothing and pressed Confirm won outright. The physical position
   * is presentation; this is the estimate. Mounting is not an act of play.
   */
  const [chosen, setChosen] = useState(false);
  const state = runtime.modeState;
  const round = runtime.activeRound;
  const item = useMemo(
    () => parsed<ClosestItem | null>(state.currentItemJson, null),
    [state.currentItemJson],
  );
  const teams = parsed<string[]>(state.teamIdsJson, []);
  const submitted = parsed<Record<string, boolean>>(
    state.submissionStatusJson,
    {},
  );
  const assigned = parsed<Record<string, string>>(
    state.assignedParticipantIdsJson,
    {},
  );
  const result = parsed<ClosestResult | null>(state.revealedResultJson, null);
  const itemIndex = Number(state.currentItemIndex ?? 0);
  const revealed = state.phase === "revealed" || state.phase === "completed";
  const remainingMs = useInteractionDeadline(
    typeof state.deadlineAt === "string" ? state.deadlineAt : undefined,
    revealed,
  );
  // «تذكّر اللون»: the picture is in colour only until the server's own moment
  // passes, read off the same corrected clock as the countdown. No moment yet
  // means grey — a screen that has not been told may not show the answer.
  const colourQuestion = item?.slider?.mode === CLOSEST_COLOUR_MODE;
  const voiceMimicQuestion =
    item?.slider?.mode === CLOSEST_VOICE_MIMIC_MODE ||
    result?.sliderMode === CLOSEST_VOICE_MIMIC_MODE;
  // «تقليد الصوت»: recording opens only after the clip has played, at the
  // server's own moment. No moment yet means locked.
  const recordOpensInMs = useInteractionDeadline(
    typeof state.recordOpensAt === "string" ? state.recordOpensAt : undefined,
    revealed,
  );
  // «تقليد الصوت» is played one team at a time; while a take is with the
  // judge, that team's clock is stopped.
  const voiceTurnTeamId =
    typeof state.voiceTurnTeamId === "string" ? state.voiceTurnTeamId : null;
  const voiceJudgingTeamId =
    typeof state.voiceJudgingTeamId === "string"
      ? state.voiceJudgingTeamId
      : null;
  const voiceJudging =
    voiceMimicQuestion && !revealed && voiceJudgingTeamId !== null;
  const voiceListening =
    voiceMimicQuestion &&
    !revealed &&
    !voiceJudging &&
    (recordOpensInMs === undefined || recordOpensInMs > 0);
  const colourRemainingMs = useInteractionDeadline(
    typeof state.mediaGreyAt === "string" ? state.mediaGreyAt : undefined,
    revealed,
  );
  const pictureGrey =
    colourQuestion &&
    !revealed &&
    (colourRemainingMs === undefined || colourRemainingMs <= 0);
  const actorTeamId =
    typeof state.actorTeamId === "string" ? state.actorTeamId : "";
  const ownSubmitted = actorTeamId ? submitted[actorTeamId] : false;
  const myVoiceTurn =
    !voiceMimicQuestion ||
    voiceTurnTeamId === null ||
    voiceTurnTeamId === actorTeamId;
  const effectiveOwnSubmitted = ownSubmitted || localVoiceSubmitted !== null;
  const ownSubmittedValue =
    typeof state.ownSubmittedValue === "number"
      ? state.ownSubmittedValue
      : localVoiceSubmitted?.score;
  const canSubmitAction =
    runtime.availableActions.includes("mode:submit-estimate") ||
    runtime.availableActions.includes("mode:submit-voice-mimic");
  const canAnswer =
    myVoiceTurn &&
    state.isAssignedActor === true &&
    !effectiveOwnSubmitted &&
    !revealed &&
    canSubmitAction &&
    connection === "connected";
  // A teammate of the holder sees the holder's own slider, locked, until the
  // team's answer is in.
  const watching =
    myVoiceTurn &&
    state.isAssignedActor !== true &&
    !effectiveOwnSubmitted &&
    !revealed &&
    canSubmitAction;
  const nameOf = (id: string) =>
    snapshot?.participants.find((person) => person.id === id)?.displayName ??
    "لاعب الفريق";
  const teamName = (id: string) =>
    snapshot?.teams.find((team) => team.id === id)?.name ?? "الفريق";

  // Reveal clip fetching and sequential playback state for «تقليد الصوت».
  const revealAuthToken = useMemo(
    () =>
      voiceMimicQuestion && result
        ? resolveLiveSessionAuthToken(runtime.sessionId, phone)
        : undefined,
    [phone, result, runtime.sessionId, voiceMimicQuestion],
  );
  const {
    urls: revealClipUrls,
    failed: revealClipFailed,
    loading: revealClipsLoading,
  } = useVoiceMimicRevealClips({
    sessionId: runtime.sessionId,
    voiceClips: result?.voiceClips,
    authToken: revealAuthToken,
    enabled: Boolean(voiceMimicQuestion && result && !phone),
  });
  const revealAudioRef = useRef<HTMLAudioElement | null>(null);
  const revealQueueRef = useRef<string[]>([]);
  const [playingRevealTeamId, setPlayingRevealTeamId] = useState<string | null>(
    null,
  );

  const stopRevealAudio = useCallback(() => {
    revealQueueRef.current = [];
    const el = revealAudioRef.current;
    if (el) {
      try {
        el.pause();
      } catch {
        // Ignore.
      }
    }
    setPlayingRevealTeamId(null);
  }, []);

  const playRevealClipForTeam = useCallback(
    (teamId: string, queueTail: string[] = []) => {
      const url = revealClipUrls[teamId];
      const el = revealAudioRef.current;
      if (!url || !el) return;
      revealQueueRef.current = queueTail;
      try {
        el.pause();
        el.src = url;
        el.currentTime = 0;
        const playPromise = el.play?.();
        setPlayingRevealTeamId(teamId);
        if (playPromise && typeof playPromise.then === "function") {
          playPromise.catch(() => {
            setPlayingRevealTeamId(null);
            revealQueueRef.current = [];
          });
        }
      } catch {
        setPlayingRevealTeamId(null);
        revealQueueRef.current = [];
      }
    },
    [revealClipUrls],
  );

  const playBothRevealClips = useCallback(() => {
    const playableTeams = teams.filter((teamId) =>
      Boolean(revealClipUrls[teamId]),
    );
    if (playableTeams.length === 0) return;
    if (playingRevealTeamId !== null) {
      stopRevealAudio();
      return;
    }
    const [first, ...rest] = playableTeams;
    playRevealClipForTeam(first, rest);
  }, [
    playRevealClipForTeam,
    playingRevealTeamId,
    revealClipUrls,
    stopRevealAudio,
    teams,
  ]);

  const handleRevealAudioEnded = useCallback(() => {
    const [nextTeamId, ...rest] = revealQueueRef.current;
    if (nextTeamId && revealClipUrls[nextTeamId]) {
      playRevealClipForTeam(nextTeamId, rest);
    } else {
      revealQueueRef.current = [];
      setPlayingRevealTeamId(null);
    }
  }, [playRevealClipForTeam, revealClipUrls]);

  useEffect(() => {
    return () => {
      stopRevealAudio();
    };
  }, [stopRevealAudio, item?.id, itemIndex]);

  // The same panel instance serves all three questions. Never carry a previous
  // estimate into the next item, even when the server advances without remounting.
  useEffect(() => {
    setEstimate(item?.slider ? String(seedClosestEstimate(item.slider)) : "");
    setSending(false);
    setVoiceError(null);
    setLocalVoiceSubmitted(null);
    // A new question is unanswered, and so is a reconnect that lands before
    // Confirm: neither may arrive already holding a commitment.
    setChosen(false);
  }, [runtime.runtimeId, round?.id, item?.id, itemIndex, item?.slider]);

  // The authoritative submission is the release: once the server says this team
  // has answered, the local guard has nothing left to guard.
  useEffect(() => {
    if (ownSubmitted) setSending(false);
  }, [ownSubmitted]);

  const submitEstimate = () => {
    const value = Number(estimate);
    if (sending || !hasEstimate) return;
    setSending(true);
    gameplayCommand("gameplay-command", {
      roundId: round?.id,
      commandType: "submit-estimate",
      payload: { value },
    });
    setEstimate("");
  };

  const submitVoiceMimic = useCallback(
    async (payload: VoiceMimicSubmissionPayload) => {
      if (sending) return;
      setSending(true);
      setVoiceError(null);
      try {
        const credential = resolveLiveSessionAuthToken(runtime.sessionId, true);
        if (!credential) {
          setVoiceError("انتهت جلسة اللاعب — حدّث الصفحة وحاول مرة ثانية.");
          setSending(false);
          return;
        }
        const assignmentSequence =
          typeof state.assignmentSequence === "number"
            ? state.assignmentSequence
            : undefined;
        const response = await submitClosestVoiceMimic(
          runtime.sessionId,
          credential,
          {
            roundId: round?.id ?? "",
            ...payload,
            ...(assignmentSequence !== undefined ? { assignmentSequence } : {}),
          },
        );
        setLocalVoiceSubmitted({
          score: response.score,
          commentAr: response.commentAr,
        });
        resync?.();
      } catch (error) {
        const code = (error as { response?: { data?: { code?: unknown } } })
          ?.response?.data?.code;
        setVoiceError(
          code === "VOICE_MIMIC_JUDGE_UNAVAILABLE"
            ? "الحكم ما ردّ هالمرة — اضغط «إرسال التقليد» مرة ثانية."
            : "تعذّر إرسال التقليد. جرّب مرة ثانية أو تخطّ الجولة.",
        );
        setSending(false);
      }
    },
    [resync, round?.id, runtime.sessionId, sending, state.assignmentSequence],
  );

  const formatValue = (value: number) =>
    formatClosestValue(
      value,
      item?.slider ??
        (voiceMimicQuestion
          ? { mode: CLOSEST_VOICE_MIMIC_MODE, min: 0, max: 100 }
          : undefined),
    );
  const sliderProgress = item?.slider
    ? Math.max(
        0,
        Math.min(
          100,
          ((Number(estimate) - item.slider.min) /
            (item.slider.max - item.slider.min)) *
            100,
        ),
      )
    : 0;
  const bubbleText =
    item?.slider?.mode === "numeric-range"
      ? formatValue(Number(estimate))
      : colourQuestion
        ? "لونكم"
        : "موضع تقديركم";
  /** A slider item is answerable only once the player has moved it. */
  const hasEstimate = item?.slider
    ? chosen && estimate.trim() !== "" && Number.isFinite(Number(estimate))
    : estimate.trim() !== "" && Number.isFinite(Number(estimate));
  /**
   * One fine step either way, for the value a thumb cannot land on. Uses the
   * question's own step, so a nudge can never produce a value the server would
   * refuse; a continuous range moves by a hundredth of its width.
   */
  const nudge = (direction: 1 | -1) => {
    const slider = item?.slider;
    if (!slider) return;
    const step =
      slider.step && slider.step > 0
        ? slider.step
        : (slider.max - slider.min) / 100;
    const current = Number.isFinite(Number(estimate))
      ? Number(estimate)
      : seedClosestEstimate(slider);
    const next = Math.min(
      slider.max,
      Math.max(slider.min, current + direction * step),
    );
    setChosen(true);
    // Trim float noise so 0.1 + 0.2 is sent as 0.3.
    setEstimate(String(Number(next.toFixed(6))));
  };

  return (
    <ChallengeFrame
      scope={runtimeScopeName(runtime)}
      // The phone's shell header already names the world and the challenge, so
      // repeating it here is the duplication that made a controller feel like a
      // small television. The progress ("السؤال 2 من 3") is not duplicated and stays.
      // The question itself opens the card's body, so the shell adds no heading
      // of its own; the navy strip above already names the challenge.
      progressLabel={`السؤال ${itemIndex + 1} من 3`}
      compact={phone}
      aside={
        remainingMs !== undefined &&
        !revealed &&
        !voiceListening &&
        !voiceJudging ? (
          <ChallengeCountdown
            remainingMs={remainingMs}
            // Countdown cues never talk over an audio question.
            sound={item?.media?.type !== "audio"}
          />
        ) : null
      }
      className={phone ? "flex min-h-0 flex-1 flex-col" : "mx-auto w-full max-w-6xl"}
    >
      <div
        className={phone ? "flex min-h-0 flex-1 flex-col gap-3" : "space-y-5"}
        dir="rtl"
      >
        {!phone && voiceMimicQuestion && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              data-testid="closest-voice-mimic-badge"
              className="inline-flex items-center gap-1.5 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-4 py-1 font-display text-small font-extrabold text-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))]"
            >
              <Mic className="size-4" aria-hidden />
              تقليد الصوت
            </span>
            <span className="inline-flex items-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender px-3 py-1 text-small font-bold text-[hsl(var(--brand-navy))]">
              {item?.slider?.clipKind === "sound-effect"
                ? "النبرة والصوت"
                : "النبرة + الكلمات"}
            </span>
          </div>
        )}
        {!phone && item?.media?.type === "image" && item.media.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={getMediaUrl(item.media.url)}
            alt={authoredText(item.media.altText, "صورة السؤال")}
            data-testid="closest-question-image"
            data-colour={
              colourQuestion ? (pictureGrey ? "grey" : "shown") : undefined
            }
            className={cn(
              "mx-auto max-h-64 rounded-[var(--radius)] object-contain",
              colourQuestion &&
                "transition-[filter] duration-500 motion-reduce:transition-none",
              pictureGrey && "grayscale",
            )}
          />
        ) : null}
        {!phone && item?.media?.type === "audio" && item.media.url ? (
          voiceMimicQuestion ? (
            <VoiceMimicReferenceAudio
              // A new turn plays the clip again for the team about to record.
              key={voiceTurnTeamId ?? "first"}
              url={item.media.url}
              stopped={revealed}
              listeningMs={voiceListening ? (recordOpensInMs ?? null) : 0}
              turnTeamName={voiceTurnTeamId ? teamName(voiceTurnTeamId) : null}
              judgingTeamName={
                voiceJudgingTeamId ? teamName(voiceJudgingTeamId) : null
              }
            />
          ) : (
            <MarhalaQuestionAudio url={item.media.url} />
          )
        ) : null}
        {/* The room reads the question off the shared screen. The phone keeps one
            quiet line of it so a player typing a number still knows what they are
            estimating — context, not spectacle. */}
        <h2
          className={
            phone
              ? "text-center font-display text-h3 font-extrabold leading-prose text-[hsl(var(--brand-navy))]"
              : "font-display text-display font-extrabold leading-heading text-[hsl(var(--brand-navy))]"
          }
        >
          <BidiText>
            {item ? authoredText(item.prompt) : "جارٍ تجهيز السؤال…"}
          </BidiText>
        </h2>

        {!phone &&
          voiceMimicQuestion &&
          !revealed &&
          item?.slider?.targetTranscript && (
            <div
              data-testid="closest-voice-mimic-transcript"
              className="mx-auto flex max-w-2xl flex-wrap items-baseline justify-center gap-x-3 rounded-[18px] border-2 border-dashed border-brand-dash bg-white px-5 py-2 text-center"
            >
              <p className="text-small font-bold text-brand-slate">
                الجملة المطلوبة
              </p>
              <p className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]">
                «<bdi>{item.slider.targetTranscript}</bdi>»
              </p>
            </div>
          )}

        {!revealed && !phone && (
          <TeamStatusRow data-testid="closest-submission-status">
            {teams.map((teamId) => (
              <TeamStatusCard
                key={teamId}
                role={voiceMimicQuestion ? "يقلّد الصوت" : "يقدّر"}
                name={teamName(teamId)}
                dotClass={teamIdentityOf(teamId, snapshot?.teams ?? []).dot}
                done={Boolean(submitted[teamId])}
                doneLabel={
                  voiceMimicQuestion ? "أرسل التقليد" : "ثبّتوا تقديرهم"
                }
                pendingLabel={
                  !voiceMimicQuestion
                    ? `ننتظر ${nameOf(assigned[teamId])}…`
                    : voiceJudgingTeamId === teamId
                      ? "جاري التحكيم…"
                      : voiceTurnTeamId === null || voiceTurnTeamId === teamId
                        ? `يسجّل ${nameOf(assigned[teamId])}…`
                        : "ينتظر دوره"
                }
              />
            ))}
          </TeamStatusRow>
        )}

        {voiceMimicQuestion &&
          !revealed &&
          !myVoiceTurn &&
          actorTeamId &&
          !effectiveOwnSubmitted && (
            <div
              role="status"
              data-testid="closest-voice-wait-turn"
              className={cn(
                "flex w-full flex-col items-center justify-center gap-2 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-lavender px-5 py-5 text-center",
                phone ? "flex-1" : "mx-auto max-w-md",
              )}
            >
              <Mic
                className="size-8 text-[hsl(var(--brand-navy))]"
                aria-hidden
              />
              <p className="font-display text-lead font-extrabold text-[hsl(var(--brand-navy))]">
                {voiceJudgingTeamId
                  ? `جاري تحكيم تقليد ${teamName(voiceJudgingTeamId)}…`
                  : `دور ${teamName(voiceTurnTeamId ?? "")} يسجّل الحين`}
              </p>
              <p className="text-small font-bold text-brand-slate">
                خلّكم هاديين عشان ما يتداخل الصوت مع تسجيلهم.
              </p>
            </div>
          )}

        {(canAnswer || watching) && (
          <WatchOnly
            when={watching}
            holderName={nameOf(assigned[actorTeamId] ?? "")}
            testId="closest-phone-watching"
          >
          {voiceMimicQuestion ? (
            <div
              className={
                phone
                  ? "flex min-h-0 flex-1 flex-col"
                  : "mx-auto flex w-full max-w-md flex-col"
              }
              data-testid="closest-answer-controls"
            >
              <VoiceMimicRecorder
                key={`${runtime.runtimeId}:${round?.id ?? "round"}:${item?.id ?? itemIndex}`}
                clipKind={item?.slider?.clipKind ?? "speech"}
                maxRecordSeconds={item?.slider?.maxRecordSeconds}
                targetTranscript={item?.slider?.targetTranscript}
                referenceAudioUrl={
                  item?.media?.type === "audio" && item.media.url
                    ? getMediaUrl(item.media.url)
                    : null
                }
                remainingMs={remainingMs}
                listeningMs={voiceListening ? (recordOpensInMs ?? null) : 0}
                disabled={!canAnswer}
                submitting={sending}
                errorMessage={voiceError}
                onSubmit={submitVoiceMimic}
                briefShown={!phone}
              />
            </div>
          ) : phone ? (
            // The controller: the number is the whole screen, and the send button
            // sits under a thumb. Nothing competes with either.
            <div
              className="flex min-h-0 flex-1 flex-col"
              data-testid="closest-answer-controls"
            >
              <div className="flex flex-1 flex-col items-center justify-center gap-3.5">
                <label
                  htmlFor="closest-estimate"
                  className="text-small font-semibold text-brand-slate"
                >
                  تقدير فريقكم
                </label>
                {item?.slider ? (
                  <div
                    className="flex w-full flex-col items-center gap-3.5"
                    data-testid={`closest-${item.slider.mode}-slider`}
                  >
                    {/* The value appears only once the team has moved the
                        thumb: the seeded position is nobody's answer. */}
                    {chosen ? (
                      <output
                        htmlFor="closest-estimate"
                        aria-live="polite"
                        data-testid="closest-value-bubble"
                        className={cn(
                          "min-w-[150px] max-w-full rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6 py-1.5 text-center font-bold leading-heading text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                          item.slider.mode === "numeric-range" &&
                            bubbleText.length <= 8
                            ? "akwaan-numeral text-display"
                            : "text-h3",
                        )}
                      >
                        {colourQuestion && (
                          <span
                            aria-hidden
                            data-testid="closest-colour-swatch"
                            className="me-2 inline-block size-5 rounded-full border-2 border-[hsl(var(--brand-navy))] align-middle"
                            style={{
                              background: hueColour(Number(estimate)),
                            }}
                          />
                        )}
                        {bubbleText}
                      </output>
                    ) : (
                      <p className="min-w-[150px] rounded-[20px] border-[3px] border-dashed border-brand-dash bg-white px-6 py-4 text-center text-body font-bold text-brand-plum">
                        {colourQuestion
                          ? "اسحبوا للّون اللي تتذكرونه"
                          : "حرّكوا المؤشر"}
                      </p>
                    )}
                    <div dir="ltr" className="flex w-full items-center gap-2.5">
                      <button
                        type="button"
                        aria-label="نقّص"
                        data-testid="closest-step-down"
                        onClick={() => nudge(-1)}
                        className={STEP_BUTTON}
                      >
                        −
                      </button>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <input
                          id="closest-estimate"
                          type="range"
                          dir="ltr"
                          min={item.slider.min}
                          max={item.slider.max}
                          step={item.slider.step ?? "any"}
                          value={estimate}
                          // `onChange` on a range input fires for pointer,
                          // touch and keyboard alike, so every real way of
                          // moving the thumb counts as choosing.
                          onChange={(event) => {
                            setChosen(true);
                            setEstimate(event.target.value);
                          }}
                          // …except an adjustment key pressed while already at
                          // an endpoint, which changes nothing and so fires no
                          // change. That is still a deliberate act, and a
                          // keyboard player must not be the one who cannot
                          // answer.
                          onKeyDown={(event) => {
                            if (
                              [
                                "ArrowLeft",
                                "ArrowRight",
                                "ArrowUp",
                                "ArrowDown",
                                "Home",
                                "End",
                                "PageUp",
                                "PageDown",
                              ].includes(event.key)
                            )
                              setChosen(true);
                          }}
                          aria-valuetext={
                            !chosen
                              ? "لم تختاروا تقديركم بعد"
                              : item.slider.mode === "numeric-range"
                                ? formatValue(Number(estimate))
                                : colourQuestion
                                  ? `درجة اللون ${Math.round(Number(estimate))} من 360`
                                  : `موضع ${Math.round(sliderProgress)} بالمئة`
                          }
                          style={
                            {
                              "--closest-progress": `${sliderProgress}%`,
                              ...(colourQuestion
                                ? {
                                    "--closest-track": HUE_TRACK,
                                    "--closest-thumb": chosen
                                      ? hueColour(Number(estimate))
                                      : "#ffffff",
                                  }
                                : {}),
                            } as CSSProperties
                          }
                          data-testid="closest-estimate-slider"
                          className={cn(
                            "closest-slider h-11 w-full cursor-pointer accent-[hsl(var(--brand-navy))]",
                            colourQuestion && "closest-slider--colour",
                          )}
                        />
                        <div
                          dir="ltr"
                          className={cn(
                            "flex items-start justify-between gap-3 text-small font-semibold text-brand-slate",
                            // A wheel has no ends to label: the track is the legend.
                            colourQuestion && "hidden",
                          )}
                        >
                          <span className="max-w-[45%] text-start">
                            {item.slider.mode === "numeric-range" ? (
                              <>
                                {item.slider.leftAnchor && (
                                  <span className="block">
                                    {item.slider.leftAnchor}
                                  </span>
                                )}
                                {formatValue(item.slider.min)}
                              </>
                            ) : (
                              item.slider.leftAnchor
                            )}
                          </span>
                          <span className="max-w-[45%] text-end">
                            {item.slider.mode === "numeric-range" ? (
                              <>
                                {item.slider.rightAnchor && (
                                  <span className="block">
                                    {item.slider.rightAnchor}
                                  </span>
                                )}
                                {formatValue(item.slider.max)}
                              </>
                            ) : (
                              item.slider.rightAnchor
                            )}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="زوّد"
                        data-testid="closest-step-up"
                        onClick={() => nudge(1)}
                        className={STEP_BUTTON}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ) : (
                  <Input
                    id="closest-estimate"
                    key={`${runtime.runtimeId}:${round?.id ?? "round"}:${item?.id ?? itemIndex}`}
                    dir="ltr"
                    inputMode="decimal"
                    autoComplete="off"
                    value={estimate}
                    onChange={(event) => setEstimate(event.target.value)}
                    placeholder="0"
                    data-testid="closest-estimate-input"
                    className="akwaan-numeral h-20 rounded-[var(--radius)] border-2 text-center text-h2 font-black tracking-wide focus-visible:border-brand-gold"
                  />
                )}
              </div>
              <MobileActionArea>
                <button
                  type="button"
                  disabled={sending || !hasEstimate}
                  onClick={submitEstimate}
                  data-testid="closest-submit"
                  className="min-h-[62px] w-full rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6 font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform duration-fast active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_3px_0_hsl(var(--brand-navy))] disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none"
                >
                  {sending ? "نرسلها…" : "إرسال الإجابة"}
                </button>
              </MobileActionArea>
            </div>
          ) : (
            <div
              className="mx-auto flex max-w-sm gap-2"
              data-testid="closest-answer-controls"
            >
              <Input
                key={`${runtime.runtimeId}:${round?.id ?? "round"}:${item?.id ?? itemIndex}`}
                dir="ltr"
                inputMode="decimal"
                autoComplete="off"
                value={estimate}
                onChange={(event) => setEstimate(event.target.value)}
                placeholder="اكتب تقدير فريقك"
              />
              <Button
                disabled={
                  sending ||
                  !estimate.trim() ||
                  !Number.isFinite(Number(estimate))
                }
                onClick={submitEstimate}
                data-testid="closest-submit"
              >
                إرسال
              </Button>
            </div>
          )}
          </WatchOnly>
        )}
        {!revealed && !canAnswer && !watching && actorTeamId && (
          <div
            className={
              phone
                ? "flex flex-1 flex-col items-center justify-center gap-2 text-center"
                : ""
            }
            data-testid="closest-phone-status"
          >
            {phone && effectiveOwnSubmitted && (
              <span
                aria-hidden
                className="grid size-14 place-items-center rounded-full border border-brand-gold/40 bg-brand-gold/10"
              >
                <Check className="size-7 text-brand-gold" />
              </span>
            )}
            {phone &&
              ownSubmittedValue !== undefined &&
              item?.slider &&
              (voiceMimicQuestion ? (
                <div className="w-full max-w-sm space-y-2 rounded-[var(--radius)] border-2 border-[hsl(var(--brand-navy))] bg-[#fff6df] p-4 text-[#10253f]">
                  <p className="akwaan-numeral text-center text-h2 font-black">
                    {formatValue(ownSubmittedValue)}
                  </p>
                  {localVoiceSubmitted?.commentAr && (
                    <p className="text-center text-small font-bold text-brand-plum">
                      {localVoiceSubmitted.commentAr}
                    </p>
                  )}
                </div>
              ) : (
                <div className="w-full max-w-sm space-y-2 rounded-[var(--radius)] bg-[#fff6df] p-4 text-[#10253f]">
                  {item.slider.mode === "numeric-range" && (
                    <p className="akwaan-numeral text-center text-h3 font-black">
                      {formatValue(ownSubmittedValue)}
                    </p>
                  )}
                  <div
                    className="relative h-3 rounded-full bg-[#10253f]/20"
                    style={
                      colourQuestion ? { background: HUE_TRACK } : undefined
                    }
                  >
                    <span
                      className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-brand-gold/60 bg-[#10253f] shadow-sm"
                      style={{
                        left: `${((ownSubmittedValue - item.slider.min) / (item.slider.max - item.slider.min)) * 100}%`,
                        ...(colourQuestion
                          ? {
                              background: hueColour(ownSubmittedValue),
                              borderColor: "#ffffff",
                            }
                          : {}),
                      }}
                    />
                  </div>
                </div>
              ))}
            <p
              className={
                phone
                  ? "text-body font-black text-foreground"
                  : "rounded-[var(--radius)] bg-muted p-4 text-center font-bold text-muted-foreground"
              }
            >
              {effectiveOwnSubmitted
                ? phone
                  ? voiceMimicQuestion
                    ? "تم إرسال تقليدكم"
                    : item?.slider
                      ? "تم تأكيد إجابتكم"
                      : "تم إرسال إجابتكم"
                  : "انرسلت إجابتكم. ننتظر الفريق الثاني…"
                : voiceMimicQuestion
                  ? `${nameOf(assigned[actorTeamId])} يسجّل تقليد الفريق`
                  : `${nameOf(assigned[actorTeamId])} يرسل إجابة الفريق`}
            </p>
            {phone && effectiveOwnSubmitted && (
              <p className="text-small font-bold text-muted-foreground">
                بانتظار الفريق الثاني…
              </p>
            )}
          </div>
        )}

        {result && phone && (
          // The recap is the shared screen's spectacle. The phone gets the one
          // fact a player leans over to check, then goes quiet — it does not
          // restate the round on a second screen.
          <section
            className="akwaan-rise flex flex-1 flex-col items-center justify-center gap-2 text-center"
            data-testid="closest-phone-reveal"
          >
            <p className="text-small font-black text-muted-foreground">
              {colourQuestion
                ? "اللون الصحيح"
                : voiceMimicQuestion
                  ? "نتيجة تقليد الصوت"
                  : item?.slider?.mode === "between-anchors"
                    ? "الموضع المرجعي"
                    : "الإجابة الصحيحة"}
            </p>
            {colourQuestion ? (
              <span
                role="img"
                aria-label="اللون الصحيح"
                data-testid="closest-correct-colour"
                className="size-24 rounded-full border-4 border-white shadow-md"
                style={{ background: hueColour(result.correctValue) }}
              />
            ) : (
              <p className="akwaan-numeral text-display font-black text-foreground">
                {voiceMimicQuestion
                  ? actorTeamId && typeof result.answers[actorTeamId] === "number"
                    ? formatValue(result.answers[actorTeamId]!)
                    : formatValue(result.correctValue)
                  : item?.slider?.mode === "between-anchors"
                    ? "على المقياس"
                    : item?.slider
                      ? formatValue(result.correctValue)
                      : result.correctValue}
              </p>
            )}
            {voiceMimicQuestion &&
              actorTeamId &&
              result.voiceComments?.[actorTeamId] && (
                <p
                  data-testid={`closest-phone-voice-comment-${actorTeamId}`}
                  className="max-w-xs rounded-[14px] border-2 border-dashed border-brand-dash bg-white px-3 py-1.5 text-small font-bold text-brand-plum"
                >
                  {result.voiceComments[actorTeamId]}
                </p>
              )}
            <p className="text-body font-black text-foreground">
              {result.tie
                ? "تعادل"
                : result.decidedBy === "first-answer"
                  ? voiceMimicQuestion
                    ? `نفس النسبة، و${teamName(result.winnerTeamId!)} أرسل أسرع`
                    : `نفس المسافة، و${teamName(result.winnerTeamId!)} جاوب أسرع`
                  : voiceMimicQuestion
                    ? `${teamName(result.winnerTeamId!)} كان الأقرب في التقليد`
                    : `${teamName(result.winnerTeamId!)} كان الأقرب`}
            </p>
            <p className="text-small font-bold text-muted-foreground">
              التفاصيل على الشاشة.
            </p>
          </section>
        )}

        {result && !phone && (
          <section
            className="akwaan-rise space-y-4 text-center"
            data-testid="closest-item-reveal"
          >
            {voiceMimicQuestion && (
              <audio
                ref={revealAudioRef}
                onEnded={handleRevealAudioEnded}
                onError={() => {
                  revealQueueRef.current = [];
                  setPlayingRevealTeamId(null);
                }}
              />
            )}
            <div className="rounded-[var(--radius)] bg-primary px-5 py-4 text-primary-foreground">
              <p className="text-small font-bold opacity-80">
                {colourQuestion
                  ? "اللون الصحيح"
                  : voiceMimicQuestion
                    ? "التطابق الكامل"
                    : item?.slider?.mode === "between-anchors"
                      ? "الموضع المرجعي"
                      : "الإجابة الصحيحة"}
              </p>
              {colourQuestion ? (
                <span
                  role="img"
                  aria-label="اللون الصحيح"
                  data-testid="closest-correct-colour"
                  className="mx-auto mt-2 block size-16 rounded-full border-4 border-white shadow-md"
                  style={{ background: hueColour(result.correctValue) }}
                />
              ) : (
                <p className="akwaan-numeral text-h2 font-black">
                  {item?.slider?.mode === "between-anchors"
                    ? "على المقياس"
                    : item?.slider || voiceMimicQuestion
                      ? formatValue(result.correctValue)
                      : result.correctValue}
                </p>
              )}
            </div>
            <p
              className="text-h3 font-black"
              data-testid="closest-round-outcome"
            >
              {result.tie
                ? "الجولة تعادل"
                : result.decidedBy === "first-answer"
                  ? voiceMimicQuestion
                    ? `نفس النسبة! بس ${teamName(result.winnerTeamId!)} أرسل أسرع`
                    : `نفس المسافة! بس ${teamName(result.winnerTeamId!)} جاوب أسرع`
                  : voiceMimicQuestion
                    ? `${teamName(result.winnerTeamId!)} كان الأقرب في التقليد!`
                    : `${teamName(result.winnerTeamId!)} كان الأقرب!`}
            </p>
            {voiceMimicQuestion &&
              teams.some((teamId) => Boolean(result.voiceClips?.[teamId])) && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      revealClipsLoading ||
                      teams.every((teamId) => !revealClipUrls[teamId])
                    }
                    onClick={playBothRevealClips}
                    data-testid="closest-voice-play-both"
                    className="inline-flex items-center gap-2 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-5 font-display text-body font-extrabold text-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))] hover:bg-[hsl(var(--brand-gold))]/90"
                  >
                    {playingRevealTeamId !== null ? (
                      <>
                        <Pause className="size-4" aria-hidden />
                        إيقاف التشغيل
                      </>
                    ) : (
                      <>
                        <Volume2 className="size-4" aria-hidden />
                        اسمع تقليد الفريقين
                      </>
                    )}
                  </Button>
                </div>
              )}
            {item?.slider && (
              <div
                className="rounded-[var(--radius)] border bg-[#fff6df] px-6 py-8 text-[#10253f]"
                data-testid="closest-continuum-reveal"
              >
                <div className="relative h-16">
                  <div
                    className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-[#10253f]/20"
                    style={
                      colourQuestion ? { background: HUE_TRACK } : undefined
                    }
                  />
                  {[
                    ...teams.map((teamId, lane) => ({
                      id: teamId,
                      value: result.answers[teamId],
                      target: false,
                      lane,
                    })),
                    {
                      id: "target",
                      value: result.correctValue,
                      target: true,
                      lane: 1,
                    },
                  ].map((marker) =>
                    marker.value === null ? null : (
                      <div
                        key={marker.id}
                        className={cn(
                          "absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow",
                          marker.target
                            ? "bg-brand-gold"
                            : teamIdentityOf(marker.id, snapshot?.teams ?? [])
                                .dot,
                        )}
                        style={{
                          left: `${Math.max(0, Math.min(100, ((Number(marker.value) - item.slider!.min) / (item.slider!.max - item.slider!.min)) * 100))}%`,
                          top: marker.target
                            ? "50%"
                            : marker.lane === 0
                              ? "12%"
                              : "88%",
                        }}
                        title={
                          marker.target
                            ? "الإجابة الصحيحة"
                            : teamName(marker.id)
                        }
                      />
                    ),
                  )}
                </div>
                <div
                  dir="ltr"
                  className={cn(
                    "mt-5 flex justify-between gap-3 text-small font-black",
                    colourQuestion && "hidden",
                  )}
                >
                  <span>
                    {item.slider.mode === "numeric-range" ||
                    item.slider.mode === CLOSEST_VOICE_MIMIC_MODE
                      ? formatValue(item.slider.min)
                      : item.slider.leftAnchor}
                  </span>
                  <span>
                    {item.slider.mode === "numeric-range" ||
                    item.slider.mode === CLOSEST_VOICE_MIMIC_MODE
                      ? formatValue(item.slider.max)
                      : item.slider.rightAnchor}
                  </span>
                </div>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((teamId) => {
                const identity = teamIdentityOf(teamId, snapshot?.teams ?? []);
                const voiceComment = result.voiceComments?.[teamId];
                const hasClip = Boolean(result.voiceClips?.[teamId]);
                const clipUrl = revealClipUrls[teamId];
                const clipFailed = Boolean(revealClipFailed[teamId]);
                const isThisTeamPlaying = playingRevealTeamId === teamId;
                return (
                  <div
                    key={teamId}
                    data-testid={`closest-team-result-${teamId}`}
                    data-closest={
                      !result.tie && result.winnerTeamId === teamId
                        ? "true"
                        : "false"
                    }
                    // A team's colour is its dot, never the card: a red card
                    // beside the answer reads as "wrong". Gold marks the side
                    // that was closest, because that is game state.
                    className={cn(
                      "rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-paper p-4 text-[hsl(var(--brand-navy))]",
                      !result.tie &&
                        result.winnerTeamId === teamId &&
                        "bg-[hsl(var(--brand-gold))] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                    )}
                  >
                    <p className="inline-flex items-center gap-2 font-display font-extrabold">
                      <span
                        aria-hidden
                        className={cn(
                          "size-3.5 shrink-0 rounded-full border-2 border-[hsl(var(--brand-navy))]",
                          identity.dot,
                        )}
                      />
                      {teamName(teamId)}
                    </p>
                    <p className="akwaan-numeral mt-1 text-h2 font-black">
                      {result.answers[teamId] === null ? (
                        "—"
                      ) : colourQuestion ? (
                        <span
                          role="img"
                          aria-label={`لون ${teamName(teamId)}`}
                          data-testid={`closest-team-colour-${teamId}`}
                          className="inline-block size-10 rounded-full border-4 border-white align-middle shadow"
                          style={{
                            background: hueColour(result.answers[teamId]!),
                          }}
                        />
                      ) : item?.slider?.mode === "between-anchors" ? (
                        "موضع الفريق"
                      ) : item?.slider || voiceMimicQuestion ? (
                        formatValue(result.answers[teamId])
                      ) : (
                        result.answers[teamId]
                      )}
                    </p>
                    {voiceMimicQuestion ? (
                      <div className="mt-2 flex flex-col items-center gap-2">
                        {voiceComment ? (
                          <p
                            data-testid={`closest-voice-comment-${teamId}`}
                            className="rounded-[12px] border-2 border-dashed border-brand-dash bg-white/85 px-3 py-1.5 text-small font-bold text-brand-plum"
                          >
                            {voiceComment}
                          </p>
                        ) : (
                          <p className="text-small font-bold text-brand-plum">
                            {result.answers[teamId] === null
                              ? "لم يُرسل تقليد"
                              : `نسبة التطابق ${formatValue(result.answers[teamId]!)}`}
                          </p>
                        )}
                        {hasClip && (
                          <button
                            type="button"
                            disabled={!clipUrl || revealClipsLoading}
                            onClick={() =>
                              isThisTeamPlaying
                                ? stopRevealAudio()
                                : playRevealClipForTeam(teamId)
                            }
                            data-testid={`closest-voice-play-${teamId}`}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-3.5 text-small font-extrabold text-[hsl(var(--brand-navy))] transition-colors active:bg-brand-lavender disabled:opacity-50"
                          >
                            {isThisTeamPlaying ? (
                              <>
                                <Pause className="size-3.5" aria-hidden />
                                إيقاف
                              </>
                            ) : (
                              <>
                                <Play className="size-3.5" aria-hidden />
                                اسمع تقليد {teamName(teamId)}
                              </>
                            )}
                          </button>
                        )}
                        {hasClip && clipFailed && (
                          <p className="text-xs font-semibold text-brand-slate">
                            التسجيل غير متاح
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-small font-bold text-brand-plum">
                        {item?.slider?.mode === "between-anchors"
                          ? "على المقياس المشترك"
                          : result.distances[teamId] === null
                            ? "لم تُرسل إجابة"
                            : colourQuestion
                              ? `بفارق ${Math.round(result.distances[teamId]!)} درجة لون`
                              : `بفارق ${item?.slider ? formatValue(result.distances[teamId]!) : result.distances[teamId]}`}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {snapshot?.match?.availableActions.includes("challenge:continue")
              ? null
              : null}
            {snapshot?.participants.some(
              (person) => person.role === "controller",
            ) &&
            runtime.availableActions.includes("mode:advance-closest-item") ? (
              <Button
                size="lg"
                onClick={() =>
                  gameplayCommand("gameplay-command", {
                    roundId: round?.id,
                    commandType: "advance-closest-item",
                    payload: {},
                  })
                }
                data-testid="closest-next-item"
              >
                {itemIndex === 2 ? "عرض نتيجة التحدي" : "السؤال التالي"}
              </Button>
            ) : (
              <p className="text-small font-bold text-muted-foreground">
                بانتظار المضيف للمتابعة…
              </p>
            )}
          </section>
        )}
      </div>
    </ChallengeFrame>
  );
}
