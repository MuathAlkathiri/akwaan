"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { teamIdentityOf } from "@/lib/team-identity";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { authoredText, type AuthoredText } from "../authored-text";
import { CLOSEST_COLOUR_MODE } from "../closest-colour";
import {
  CLOSEST_VOICE_MIMIC_MODE,
  CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
  closestUnitFor,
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
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import type { GameplayRuntimeSnapshot } from "../model";
import { MarhalaQuestionAudio } from "./marhala-screen";
import {
  VoiceMimicRecorder,
  type VoiceMimicSubmissionPayload,
} from "./voice-mimic-recorder";
import { getMediaUrl } from "@/lib/api/media-url";
import { useBombMedia } from "../hooks/use-bomb-beat";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { useStageRayColor } from "../match/components/stage/stage-context";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { useShowsQuestion } from "../far/far-view";
import {
  CLOSEST_ALONE,
  CLOSEST_TEAM,
  CLOSEST_COPY,
  closestAnchorHint,
  closestAnswerLabel,
  closestFormOf,
  closestMarkers,
  closestNearerTitle,
  closestNextLabelPhone,
  closestPlaceOf,
  closestNextLabelTv,
  closestTieOf,
  closestVoiceNextChip,
  closestVoicePersonTitle,
  closestVoiceTurnTitle,
  closestVoiceWinnerTitle,
  navigatorName,
  readNavigator,
} from "./closest-view-model";
import {
  ClosestAnswerChip,
  ClosestColourChip,
  ClosestTvQuestion,
  ClosestTvReveal,
  ClosestTvVoiceReveal,
  type ClosestTeamDoing,
  type ClosestTvTeam,
} from "./closest-tv-screen";
import {
  ColourPartPicture,
  useColourPart,
  type ColourPartUrls,
} from "./closest-colour-part";
import {
  readVoiceRevealSteps,
  useVoiceRevealPlayback,
  warnVoiceReveal,
  VOICE_REVEAL_PHONE_LAG_MS,
  voiceRevealAt,
} from "./closest-voice-reveal";
import {
  ClosestPhoneColour,
  ClosestPhoneLocked,
  ClosestPhonePointer,
  ClosestPlace,
  ClosestSwatch,
} from "./closest-phone-screen";
import {
  QuestionFrame,
  QuestionMedia,
  QuestionLine,
  QuestionPicture,
  QuestionSheet,
  QuestionStage,
  QuestionTile,
  QuestionTitle,
  QuestionTiles,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import {
  QuestionAfter,
  QuestionPlain,
} from "../match/components/stage/question-moments";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { QuestionNumberLine } from "../match/components/stage/question-pointer";
import { usePhoneSounds } from "../match/components/stage/phone-sound";
import { useRyoTvSounds } from "./use-ryo-tv-sounds";
import { personPhrase } from "../match/person-phrases";
import {
  DeciderHighlight,
  type Decider,
} from "../match/components/stage/decider-highlight";

/** «مين أقرب»'s answer window. */
const CLOSEST_TIMER_MS = 45_000;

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
  /** The picture with nothing taken off it; sent with the reveal only. */
  revealMedia?: { type: "image" | "audio"; url: string } | null;
  slider?: ClosestSlider;
  /** «تذكّر اللون»: what the phone needs to paint the asked part itself. */
  colourPart?: ColourPartUrls;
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
  noScoreReason?: "voice-unjudged";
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
      className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-5 gap-y-1.5 rounded-[20px] bg-[var(--look-lavender-soft)] px-5 py-2.5 text-center text-[color:var(--look-ink)]"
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
      <div className="flex items-center gap-2 font-display text-body font-extrabold text-[color:var(--look-ink)]">
        <Volume2 className="size-5" aria-hidden />
        <span>المقطع المطلوب تقليده</span>
      </div>
      {!stopped && (
        <p
          data-testid="voice-mimic-listen-status"
          className="font-display text-h3 font-extrabold text-[color:var(--look-ink)]"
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
        <p className="text-small font-bold text-[color:var(--look-wrong)]">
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
            className="flex items-center gap-1.5 rounded-full border-0 bg-[var(--look-gold)] font-extrabold text-[color:var(--look-ink)] hover:bg-[var(--look-gold)]"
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
            className="flex items-center gap-1.5 font-bold text-[color:var(--look-ink)]"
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

/** The waits before a take that did not load is asked for again. */
const CLIP_RETRY_MS = [500, 1_500];
/** A way on the server never answered gives its button back after this. */
const ADVANCE_RELEASE_MS = 4_000;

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
      return;
    }

    let cancelled = false;
    const createdUrls: string[] = [];
    const entries = clipsSignature.split("|").map((pair) => {
      const idx = pair.indexOf(":");
      return [pair.slice(0, idx), pair.slice(idx + 1)] as const;
    });

    setUrls({});
    setFailed({});

    const retries = new Set<ReturnType<typeof setTimeout>>();
    const load = (teamId: string, clipId: string, attempt: number) => {
      fetchVoiceMimicClipBlobUrl(sessionId, clipId, authToken).then(
        (objectUrl) => {
          if (cancelled) {
            URL.revokeObjectURL(objectUrl);
            return;
          }
          createdUrls.push(objectUrl);
          setUrls((known) => ({ ...known, [teamId]: objectUrl }));
        },
        (error: { response?: { status?: number } } | undefined) => {
          if (cancelled) return;
          const status = error?.response?.status;
          const wait = CLIP_RETRY_MS[attempt];
          // The server no longer holds it: asking again changes nothing.
          if (status !== 404 && wait !== undefined) {
            const timer = setTimeout(() => {
              retries.delete(timer);
              load(teamId, clipId, attempt + 1);
            }, wait);
            retries.add(timer);
            return;
          }
          warnVoiceReveal("take", `fetch ${status ?? "failed"}`);
          setFailed((known) => ({ ...known, [teamId]: true }));
        },
      );
    };
    // Each by itself: one that hangs must not hold the other team's take.
    for (const [teamId, clipId] of entries) load(teamId, clipId, 0);

    return () => {
      cancelled = true;
      retries.forEach(clearTimeout);
      for (const objectUrl of createdUrls) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore revoke errors.
        }
      }
    };
  }, [authToken, clipsSignature, enabled, sessionId]);

  return { urls, failed };
}

export function ClosestGameplayPanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, gameplayCommand, connection, resync, snapshotReceivedAtMs } =
    useLiveSession();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const nowMs = useLiveSessionClock();
  // Which surface is rendering this, from the shell that mounted it — never from
  // a viewport width. The host and the shared screen read `false` and keep the
  // presentation they already had.
  const phone = useMobileSurface();
  // No TV: this phone also shows what the room would have seen there.
  const phonesOnly = usePhonesOnly();
  // One player a side: that player is spoken to alone.
  const alone = phonesOnly?.onePlayerASide ? phonesOnly : undefined;
  // A far player's own phone shows it too, in the words of a team.
  const farShows = useShowsQuestion();
  const showsQuestion = Boolean(phonesOnly) || farShows;
  const [estimate, setEstimate] = useState("");
  // Local, presentational only. `gameplayCommand` is fire-and-forget, so there is
  // no in-flight promise to await: this simply closes the window in which a
  // second tap could queue a second command, and is released by the server's own
  // submission status.
  const [sending, setSending] = useState(false);
  const [estimateSentAt, setEstimateSentAt] = useState<number>();
  const [voiceError, setVoiceError] = useState<string | null>(null);
  /** What this phone sent, until the server's own state says so too. */
  const [localVoiceSubmitted, setLocalVoiceSubmitted] = useState<
    "take" | "skip" | null
  >(null);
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
  const deadlineMs = useInteractionDeadline(
    typeof state.deadlineAt === "string" ? state.deadlineAt : undefined,
    revealed,
  );
  // «كم طوّلت الصرخة؟»: no clock, no ring and no ticking on any screen until
  // the server's own moment, the same for every sound. A clock beside the sound
  // would be a stopwatch. No moment yet means hidden.
  const asksSoundLength = "clockShownAt" in state;
  const clockShownInMs = useInteractionDeadline(
    typeof state.clockShownAt === "string" ? state.clockShownAt : undefined,
    revealed,
  );
  const clockHidden =
    asksSoundLength && (clockShownInMs === undefined || clockShownInMs > 0);
  const remainingMs = clockHidden ? undefined : deadlineMs;
  // «تذكّر اللون»: the picture is in colour only until the server's own moment
  // passes, read off the same corrected clock as the countdown. No moment yet
  // means grey — a screen that has not been told may not show the answer.
  const colourQuestion = item?.slider?.mode === CLOSEST_COLOUR_MODE;
  // Asked for from the start of the question, so it is here when the picture
  // goes grey. The shared screen never asks: it stays grey while teams choose.
  const colourPart = useColourPart(
    phone && colourQuestion && !revealed ? item?.colourPart : null,
  );
  const voiceMimicQuestion =
    item?.slider?.mode === CLOSEST_VOICE_MIMIC_MODE ||
    result?.sliderMode === CLOSEST_VOICE_MIMIC_MODE;
  // «تقليد الصوت»: recording opens only after the clip has played, at the
  // server's own moment. No moment yet means locked.
  const recordOpensInMs = useInteractionDeadline(
    typeof state.recordOpensAt === "string" ? state.recordOpensAt : undefined,
    revealed,
  );
  // «تقليد الصوت» is played one team at a time, and the judge works behind the
  // play. Once both turns are over the room waits for it, without a clock.
  const voiceVerdictPending =
    voiceMimicQuestion && !revealed && state.voiceVerdictPending === true;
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
  // «كم واحد في الصورة؟»: the picture is up until the server's own moment, and
  // back at the reveal. No moment yet means hidden, like the colour.
  const timedPicture =
    item?.slider?.mode === "numeric-range" &&
    item.slider.pictureSeconds !== undefined;
  const hiddenInMs = useInteractionDeadline(
    typeof state.mediaHiddenAt === "string" ? state.mediaHiddenAt : undefined,
    revealed,
  );
  const pictureUp = hiddenInMs !== undefined && hiddenInMs > 0;
  const pictureTaken = timedPicture && !revealed && !pictureUp;
  // A card asked with something taken off it. Its whole picture comes with the
  // reveal, so that is when it is asked for, by a screen that draws it.
  const wholeUrl =
    revealed &&
    (!phone || alone) &&
    item?.slider?.mode === "numeric-range" &&
    item.revealMedia?.type === "image" &&
    item.revealMedia.url
      ? getMediaUrl(item.revealMedia.url)
      : undefined;
  const { pictureOf: wholePictureOf } = useBombMedia(
    wholeUrl ? [{ type: "image", url: wholeUrl }] : [],
  );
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
      : undefined;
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
  const { urls: revealClipUrls, failed: failedRevealClips } = useVoiceMimicRevealClips({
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
    setEstimateSentAt(undefined);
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

  // A number that never came back must not leave the button dead.
  useEffect(() => {
    if (estimateSentAt === undefined) return;
    const timer = setTimeout(() => {
      setEstimateSentAt(undefined);
      setSending(false);
    }, 5_000);
    return () => clearTimeout(timer);
  }, [estimateSentAt]);

  const submitEstimate = () => {
    const value = Number(estimate);
    if (sending || !hasEstimate) return;
    setSending(true);
    setEstimateSentAt(Date.now());
    gameplayCommand("gameplay-command", {
      roundId: round?.id,
      commandType: "submit-estimate",
      payload: { value },
    });
    // The value stays on screen until the server's locked state replaces the
    // pointer; clearing it here flashed «0» for a frame. A new item reseeds it.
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
        await submitClosestVoiceMimic(
          runtime.sessionId,
          credential,
          {
            roundId: round?.id ?? "",
            ...payload,
            ...(assignmentSequence !== undefined ? { assignmentSequence } : {}),
          },
        );
        setLocalVoiceSubmitted(payload.skip ? "skip" : "take");
        resync?.();
      } catch {
        setVoiceError("تعذّر إرسال التقليد. جرّب مرة ثانية أو تخطّ الجولة.");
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

  // ── The clock, the count, the navigator ──────────────────────────────────
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  // «تقليد الصوت»: what of the result may be out by now. Undefined when the
  // reveal is not staged, and then all of it is.
  const voiceRevealSteps = useMemo(
    () => readVoiceRevealSteps(state.voiceRevealJson),
    [state.voiceRevealJson],
  );
  const voiceMoment =
    voiceMimicQuestion && state.phase === "revealed"
      ? voiceRevealAt(
          voiceRevealSteps,
          serverNowMs === undefined || !phone
            ? serverNowMs
            : serverNowMs - VOICE_REVEAL_PHONE_LAG_MS,
        )
      : undefined;
  const voiceStaging = voiceMoment !== undefined && !voiceMoment.winner;
  const voicePlayback = useVoiceRevealPlayback({
    audioRef: revealAudioRef,
    moment: phone ? undefined : voiceMoment,
    serverNowMs,
    originalUrl:
      item?.media?.type === "audio" && item.media.url
        ? getMediaUrl(item.media.url)
        : undefined,
    takeUrls: revealClipUrls,
    failedTakes: failedRevealClips,
  });
  const visibleFrom =
    typeof state.visibleFrom === "string" ? state.visibleFrom : undefined;
  // «3، 2، 1، يلا!» before the first question only.
  const countWindow =
    itemIndex === 0 && serverNowMs !== undefined && !revealed
      ? challengeCountWindow({ visibleFrom, serverNowMs })
      : undefined;
  const ownTeamOfPhone =
    snapshot?.participants.find((person) => person.id === participantId)?.teamId ?? "";
  // The ring's share: the window is 45 s; a longer one (voice) fills from
  // the most this item has shown.
  const longestRef = useRef<{ key: string; ms: number }>({ key: "", ms: CLOSEST_TIMER_MS });
  const timerKey = `${item?.id ?? ""}:${itemIndex}:${voiceTurnTeamId ?? ""}`;
  if (longestRef.current.key !== timerKey) {
    longestRef.current = { key: timerKey, ms: CLOSEST_TIMER_MS };
  }
  if (remainingMs !== undefined && remainingMs > longestRef.current.ms) {
    longestRef.current.ms = remainingMs;
  }
  const timerWindowMs = asksSoundLength
    ? Date.parse(String(state.deadlineAt)) - Date.parse(String(state.clockShownAt))
    : longestRef.current.ms;
  // No TV: this phone sounds its own answer and its own clock.
  const phoneSounds = usePhoneSounds();
  const lockedHere = Boolean(submitted[ownTeamOfPhone]);
  const sounds = useRyoTvSounds({
    enabled: !phone || phoneSounds,
    interactionId: item?.id,
    questionVisible: Boolean(item) && !countWindow && !revealed,
    visibleFromMs: visibleFrom ? Date.parse(visibleFrom) : undefined,
    serverNowMs: serverNowMs ?? nowMs,
    answerLocked: phoneSounds
      ? lockedHere
      : Boolean(teams[0] && submitted[teams[0]]),
    decisionLocked:
      !phoneSounds && Boolean(teams[1] && submitted[teams[1]]),
    seconds:
      remainingMs !== undefined ? Math.max(0, Math.ceil(remainingMs / 1000)) : undefined,
    collecting:
      !revealed &&
      !voiceListening &&
      !voiceJudging &&
      !(phoneSounds && lockedHere),
    audioItem: item?.media?.type === "audio",
    outcome:
      result && item && !result.noScoreReason && !voiceStaging
        ? { interactionId: item.id, correct: true }
        : undefined,
  });
  // The way on after a reveal: the navigator's phone (or the host) may press;
  // a second tap waits for the room to move. A voice reveal has no way on
  // before its winner, and the server refuses one.
  const canAdvance =
    runtime.availableActions.includes("mode:advance-closest-item") &&
    state.phase === "revealed" &&
    !voiceStaging;
  const [advancing, setAdvancing] = useState(false);
  const advancingRef = useRef(false);
  useEffect(() => {
    advancingRef.current = false;
    setAdvancing(false);
  }, [runtime.revision]);
  useEffect(() => {
    if (!advancing) return;
    const timer = setTimeout(() => {
      advancingRef.current = false;
      setAdvancing(false);
    }, ADVANCE_RELEASE_MS);
    return () => clearTimeout(timer);
  }, [advancing]);
  const advance = useCallback(() => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    setAdvancing(true);
    try {
      gameplayCommand("gameplay-command", {
        roundId: round?.id,
        commandType: "advance-closest-item",
        payload: {},
      });
    } catch {
      advancingRef.current = false;
      setAdvancing(false);
    }
  }, [gameplayCommand, round?.id]);

  // ── Shared reads ─────────────────────────────────────────────────────────
  const allTeams = snapshot?.teams ?? [];
  const form = closestFormOf(item?.slider, result?.sliderMode);
  const scope = runtimeScopeName(runtime);
  const progress = { current: Math.min(3, itemIndex + 1), total: 3 };
  const prompt = item ? authoredText(item.prompt) : "";
  const stageTeams: ClosestTvTeam[] = teams.slice(0, 2).map((teamId) => ({
    id: teamId,
    name: teamName(teamId),
    slot: teamIdentityOf(teamId, allTeams).slot,
  }));
  const timer =
    remainingMs !== undefined && !revealed
      ? {
          seconds: Math.max(0, Math.ceil(remainingMs / 1000)),
          fraction: Math.min(1, remainingMs / timerWindowMs),
        }
      : undefined;
  const navigator = readNavigator(
    (runtime as { navigator?: unknown }).navigator,
  );
  const navigatorPerson = navigator
    ? snapshot?.participants.find((person) => person.id === navigator.participantId)
    : undefined;
  const navName = navigator
    ? navigatorName(navigator, {
        teamName: teamName(navigator.teamId),
        displayName: navigatorPerson?.displayName,
      })
    : undefined;
  const navSlot = navigator ? teamIdentityOf(navigator.teamId, allTeams).slot : "1";
  const askedUrl =
    item?.media?.type === "image" && item.media.url && !pictureTaken
      ? getMediaUrl(item.media.url)
      : undefined;
  // It takes the asked picture's place whole, or not at all.
  const pictureUrl =
    askedUrl && wholeUrl && wholePictureOf(wholeUrl) ? wholeUrl : askedUrl;
  /** The reveal shows the question's picture: it has something to add. */
  const pictureTells = timedPicture || Boolean(wholeUrl);
  // A description can name what the question asks.
  const pictureAlt =
    (farShows ? "" : authoredText(item?.media?.altText)) || "صورة السؤال";
  const ends = item?.slider
    ? form === "line"
      ? item.slider.leftAnchor && item.slider.rightAnchor
        ? { left: item.slider.leftAnchor, right: item.slider.rightAnchor }
        : undefined
      : form === "number"
        ? item.slider.leftAnchor && item.slider.rightAnchor
          ? // Two named references at the ends of the range are part of the
            // question: «السلاح الأول: 20 ضرر».
            {
              left: `${item.slider.leftAnchor}: ${formatValue(item.slider.min)}`,
              right: `${item.slider.rightAnchor}: ${formatValue(item.slider.max)}`,
            }
          : { left: formatValue(item.slider.min), right: formatValue(item.slider.max) }
        : undefined
    : undefined;
  const numberReferences =
    form === "number" && item?.slider?.leftAnchor && item.slider.rightAnchor ? ends : undefined;

  // ── The count before the first question ──────────────────────────────────
  if (countWindow) {
    const startAt = countStartOnDevice(countWindow, serverAnchorMs, snapshotReceivedAtMs);
    return phone ? (
      <ChallengePhoneCount title={CLOSEST_COPY.challenge} startAt={startAt} testId="closest-phone-count" onStep={sounds.onCountStep} />
    ) : stageTeams.length === 2 ? (
      <ChallengeTvCount
        title={CLOSEST_COPY.challenge}
        testId="closest-tv-count"
        teams={stageTeams}
        startAt={startAt}
        rayColor={rayColor}
        onStep={sounds.onCountStep}
      />
    ) : null;
  }

  /** A phone with nothing of its own to do. */
  const eyesUp = farShows || (phonesOnly && !alone)
    ? "لحظة…"
    : !alone
    ? "عيونكم على الشاشة"
    : revealed || !alone.opponent
      ? "لحظة…"
      : CLOSEST_ALONE.waitFor(alone.opponent.displayName);

  // ── The reveal ───────────────────────────────────────────────────────────
  const tieLine = closestTieOf(result, teamName);
  const answerLabel = closestAnswerLabel(result);
  const winnerId = result && !result.tie ? result.winnerTeamId : null;
  if (result && state.phase === "revealed") {
    const advanceButton = canAdvance ? advance : undefined;
    if (!phone) {
      const nav = {
        label: closestNextLabelTv(itemIndex),
        ...(navName
          ? {
              person: {
                kind: "moving" as const,
                name: navName,
                avatarKey: navigatorPerson?.avatarKey,
                slot: navSlot,
              },
            }
          : {}),
        ...(advanceButton ? { onAdvance: advanceButton, advancing } : {}),
      };
      if (form === "voice" && stageTeams.length === 2) {
        const step = voiceStaging ? voiceMoment.step : undefined;
        const take = (team: ClosestTvTeam) => {
          const heardNow = step?.stage === "take" && step.teamId === team.id;
          return {
            team,
            scored: !voiceStaging || voiceMoment.scored.has(team.id),
            score: typeof result.answers[team.id] === "number" ? result.answers[team.id]! : null,
            ...(result.voiceComments?.[team.id] ? { comment: result.voiceComments[team.id]! } : {}),
            winner: !voiceStaging && winnerId === team.id,
            ...(heardNow ? { playing: !voicePlayback.over } : {}),
            ...(!voiceStaging && revealClipUrls[team.id]
              ? {
                  onPlay: () =>
                    playingRevealTeamId === team.id
                      ? stopRevealAudio()
                      : playRevealClipForTeam(team.id),
                  playing: playingRevealTeamId === team.id,
                }
              : {}),
          };
        };
        return (
          <ClosestTvVoiceReveal
            {...(scope ? { scope } : {})}
            progress={progress}
            title={
              voiceStaging
                ? prompt
                : winnerId
                  ? closestVoiceWinnerTitle(teamName(winnerId))
                  : result.noScoreReason
                    ? CLOSEST_COPY.voiceUnjudged
                    : prompt
            }
            question={voiceStaging || (!winnerId && !result.noScoreReason)}
            {...(step?.stage === "original"
              ? {
                  original: {
                    playing: !voicePlayback.over,
                    ...(item?.slider?.targetTranscript
                      ? { transcript: item.slider.targetTranscript }
                      : {}),
                  },
                }
              : {})}
            takes={[take(stageTeams[0]!), take(stageTeams[1]!)]}
            {...(voiceStaging ? {} : { nav })}
            rayColor={rayColor}
            audio={
              <audio
                ref={revealAudioRef}
                onEnded={() => {
                  voicePlayback.onEnded();
                  handleRevealAudioEnded();
                }}
                onError={() => {
                  voicePlayback.onError();
                  revealQueueRef.current = [];
                  setPlayingRevealTeamId(null);
                }}
              />
            }
          />
        );
      }
      if (form !== "voice") {
        const min = item?.slider?.min ?? 0;
        const max = item?.slider?.max ?? 1;
        const answerAt =
          max > min ? Math.max(0, Math.min(1, (result.correctValue - min) / (max - min))) : 0.5;
        const answer =
          form === "hue" ? (
            <ClosestColourChip
              colour={result.correctValue}
              {...(pictureUrl
                ? {
                    picture: (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={pictureUrl} alt={pictureAlt} className="block h-[68px] w-auto max-w-[200px] rounded-[12px] object-cover" />
                    ),
                  }
                : {})}
            />
          ) : form === "line" ? (
            answerLabel ? <ClosestAnswerChip>{answerLabel}</ClosestAnswerChip> : null
          ) : (
            <ClosestAnswerChip>{formatValue(result.correctValue)}</ClosestAnswerChip>
          );
        return (
          <>
          <ClosestTvReveal
            {...(scope ? { scope } : {})}
            progress={progress}
            form={form}
            title={form === "hue" ? CLOSEST_COPY.hueReveal : prompt}
            question={form !== "hue"}
            teams={stageTeams}
            markers={closestMarkers({ result, teamIds: teams, min, max })}
            {...(ends ? { ends } : {})}
            answer={answer}
            answerAt={answerAt}
            formatValue={formatValue}
            {...(tieLine ? { tieLine } : {})}
            {...(pictureTells && pictureUrl
              ? {
                  picture: (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pictureUrl}
                      alt={pictureAlt}
                      data-testid="closest-question-image"
                      className="block max-h-full max-w-full rounded-[26px] object-contain"
                    />
                  ),
                }
              : {})}
            nav={nav}
            rayColor={rayColor}
          />
          </>
        );
      }
    }
    // The phone: how it went for this team, and the way on.
    const phoneNav = advanceButton
      ? {
          kind: "button" as const,
          label:
            alone && closestNextLabelPhone(itemIndex) === CLOSEST_COPY.results
              ? CLOSEST_ALONE.results
              : closestNextLabelPhone(itemIndex),
          onClick: advanceButton,
          busy: advancing,
        }
      : navName
        ? {
            kind: "line" as const,
            text: personPhrase("moving", navName),
            slot: navSlot,
            ...(navigatorPerson?.avatarKey ? { avatarKey: navigatorPerson.avatarKey } : {}),
          }
        : { kind: "none" as const };
    // The room's screen is still telling it, and there is no way on yet.
    if (voiceStaging) {
      return (
        <QuestionPlain testId="closest-phone-voice-reveal">
          {eyesUp}
        </QuestionPlain>
      );
    }
    const ownTeamId = actorTeamId || ownTeamOfPhone;
    const ownSlot = teamIdentityOf(ownTeamId, allTeams).slot;
    const otherId = teams.find((id) => id !== ownTeamId) ?? "";
    // With no TV this phone is where both answers are told.
    const told =
      phonesOnly && form !== "voice" && item?.slider ? form : undefined;
    const say = alone ? CLOSEST_ALONE : CLOSEST_TEAM;
    const ownAnswer = result.answers[ownTeamId];
    const otherAnswer = result.answers[otherId];
    const title =
      tieLine ??
      (winnerId
        ? form === "voice"
          ? closestVoiceWinnerTitle(teamName(winnerId))
          : !alone
            ? closestNearerTitle(teamName(winnerId))
            : winnerId === ownTeamId
              ? CLOSEST_ALONE.ownNearest
              : CLOSEST_ALONE.nearest(teamName(winnerId))
        : result.noScoreReason
          ? CLOSEST_COPY.voiceUnjudged
          : alone
            ? CLOSEST_ALONE.even
            : CLOSEST_COPY.even);
    const line = told
      ? told !== "hue" && typeof ownAnswer !== "number"
        ? say.ownNone[told]
        : ""
      : form === "number"
        ? formatValue(result.correctValue)
        : form === "line"
          ? (answerLabel ?? "")
          : form === "voice" && ownTeamId && result.voiceComments?.[ownTeamId]
            ? result.voiceComments[ownTeamId]!
            : "";
    const swatch = (value: number | null | undefined, label: string, none: string) => (
      <QuestionTile label={label}>
        {typeof value === "number" ? (
          <ClosestSwatch hue={value} label={label} />
        ) : (
          none
        )}
      </QuestionTile>
    );
    return (
      <QuestionAfter
        slot={ownSlot}
        delta={winnerId && winnerId === ownTeamId ? 1 : 0}
        title={title}
        line={line}
        {...((told === "hue" || (told && pictureTells)) && pictureUrl
          ? {
              // The picture in its true colour is the colour's answer; the one
              // that was taken away is back to be counted, and a card asked
              // with something off it is whole.
              picture: (
                <QuestionPicture
                  testId="closest-question-image"
                  url={pictureUrl}
                  alt={pictureAlt}
                />
              ),
            }
          : {})}
        {...((told === "number" || told === "line") && item?.slider
          ? {
              stage: (
                <>
                <QuestionNumberLine
                  answer={answerLabel ?? formatValue(result.correctValue)}
                  answerAt={closestPlaceOf(result.correctValue, item.slider)}
                  guesses={closestMarkers({
                    result,
                    teamIds: [ownTeamId, otherId],
                    min: item.slider.min,
                    max: item.slider.max,
                  }).map((marker) => ({
                    id: marker.teamId,
                    slot: teamIdentityOf(marker.teamId, allTeams).slot,
                    name:
                      marker.teamId === ownTeamId
                        ? say.own[told]
                        : teamName(marker.teamId),
                    at: marker.at,
                    ...(told === "number"
                      ? { value: formatValue(marker.value) }
                      : {}),
                  }))}
                />
                {typeof otherAnswer !== "number" && (
                  <QuestionLine>
                    {`${CLOSEST_ALONE.other[told](teamName(otherId))}: ${CLOSEST_ALONE.otherNone}`}
                  </QuestionLine>
                )}
                </>
              ),
            }
          : {})}
        nav={phoneNav}
      >
        {told === "hue" ? (
          <QuestionTiles>
            {!pictureUrl && (
              <QuestionTile label={CLOSEST_ALONE.right} gold>
                <ClosestSwatch
                  hue={result.correctValue}
                  label={CLOSEST_ALONE.right}
                />
              </QuestionTile>
            )}
            {swatch(ownAnswer, say.own.hue, say.ownNone.hue)}
            {swatch(
              otherAnswer,
              CLOSEST_ALONE.other.hue(teamName(otherId)),
              CLOSEST_ALONE.otherNone,
            )}
          </QuestionTiles>
        ) : undefined}
      </QuestionAfter>
    );
  }
  if (revealed) {
    return phone ? (
      <QuestionPlain testId="closest-phone-complete">{eyesUp}</QuestionPlain>
    ) : null;
  }

  // «تقليد الصوت» is one player's take, so every screen names that player,
  // from the moment the clip plays. The server already tells each screen who.
  const recorderOf = (teamId: string) => {
    const person = snapshot?.participants.find(
      (entry) => entry.id === assigned[teamId],
    );
    return person
      ? { name: person.displayName, avatarKey: person.avatarKey }
      : undefined;
  };
  const recorderPhrase = voiceListening ? "turn" : "recording";

  // ── The question, on the room's screen ───────────────────────────────────
  const colourShowing = form === "hue" && !pictureGrey;
  /** The picture is up and will be taken away: everybody only looks. */
  const looking = colourShowing || (timedPicture && pictureUp);
  if (!phone) {
    if (stageTeams.length !== 2) return null;
    const doingOf = (teamId: string): ClosestTeamDoing => {
      if (submitted[teamId]) return "locked";
      if (looking) return "watching";
      if (form === "voice") {
        if (voiceListening) return voiceTurnTeamId === teamId || voiceTurnTeamId === null ? "first" : "after";
        return voiceTurnTeamId === teamId || voiceTurnTeamId === null ? "recording" : "listening";
      }
      return "moving";
    };
    const turnTeam = stageTeams.find((team) => team.id === voiceTurnTeamId) ?? stageTeams[0]!;
    const nextTeam = stageTeams.find((team) => team.id !== turnTeam.id && !submitted[team.id]);
    // Whose phones the room is waiting on: one player a team on the pointer,
    // or the one recording. Each name goes once that team's answer is in.
    const deciders: Decider[] = stageTeams.flatMap((team) => {
      const doing = doingOf(team.id);
      const person =
        doing === "moving" ||
        ((doing === "recording" || doing === "first") && !voiceJudging)
          ? snapshot?.participants.find((entry) => entry.id === assigned[team.id])
          : undefined;
      return person
        ? [
            {
              kind: doing === "moving" ? ("pointer" as const) : recorderPhrase,
              name: person.displayName,
              slot: team.slot,
              avatarKey: person.avatarKey,
            },
          ]
        : [];
    });
    const turnPerson = recorderOf(turnTeam.id);
    const nextPerson = nextTeam ? recorderOf(nextTeam.id) : undefined;
    const title =
      form === "hue" && colourShowing
        ? CLOSEST_COPY.showColour
        : form === "voice"
          ? voiceVerdictPending
            ? CLOSEST_COPY.voiceJudging
            : voiceListening
              ? CLOSEST_COPY.hear
              : turnPerson
                ? closestVoicePersonTitle(turnPerson.name)
                : closestVoiceTurnTitle(turnTeam.name)
          : prompt;
    return (
      <>
        {deciders.map((decider) => (
          <DeciderHighlight key={decider.slot} {...decider} />
        ))}
        {form === "voice" &&
          !voiceVerdictPending &&
          item?.media?.type === "audio" &&
          item.media.url && (
          <div className="sr-only">
            <VoiceMimicReferenceAudio
              key={voiceTurnTeamId ?? "first"}
              url={item.media.url}
              stopped={revealed}
              listeningMs={voiceListening ? (recordOpensInMs ?? null) : 0}
              turnTeamName={voiceTurnTeamId ? teamName(voiceTurnTeamId) : null}
              judgingTeamName={voiceJudgingTeamId ? teamName(voiceJudgingTeamId) : null}
            />
          </div>
        )}
        {form !== "voice" && item?.media?.type === "audio" && item.media.url && (
          <div className="sr-only">
            <MarhalaQuestionAudio url={item.media.url} />
          </div>
        )}
        <ClosestTvQuestion
          {...(scope ? { scope } : {})}
          progress={progress}
          form={form}
          title={title}
          question={title === prompt}
          teams={[stageTeams[0]!, stageTeams[1]!]}
          doing={[doingOf(stageTeams[0]!.id), doingOf(stageTeams[1]!.id)]}
          {...(timer && !(form === "voice" && (voiceListening || voiceJudging)) ? { timer } : {})}
          {...((form === "hue" || form === "number") && pictureUrl
            ? {
                picture: (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pictureUrl}
                    alt={pictureAlt}
                    data-testid="closest-question-image"
                    {...(form === "hue"
                      ? { "data-colour": pictureGrey ? "grey" : "shown" }
                      : {})}
                    className={cn(
                      "box-border block w-full rounded-[26px] bg-[var(--look-cream)]",
                      form === "hue" ? "max-h-[400px]" : timedPicture ? "max-h-[450px]" : "max-h-[330px]",
                      "object-contain transition-[filter] duration-500 motion-reduce:transition-none",
                      form === "hue" && pictureGrey && "grayscale",
                    )}
                  />
                ),
              }
            : {})}
          looking={timedPicture && pictureUp}
          {...(form === "line" && ends ? { anchors: ends } : {})}
          {...(numberReferences ? { anchors: numberReferences } : {})}
          {...(item?.slider?.targetTranscript ? { transcript: item.slider.targetTranscript } : {})}
          {...(form === "voice" && !voiceVerdictPending
            ? {
                voiceTurn: {
                  now: {
                    ...turnTeam,
                    ...(turnPerson ? { person: turnPerson } : {}),
                  },
                  ...(nextTeam
                    ? {
                        next: {
                          ...nextTeam,
                          ...(nextPerson ? { person: nextPerson } : {}),
                        },
                      }
                    : {}),
                  hearing: voiceListening,
                },
              }
            : {})}
          rayColor={rayColor}
        />
      </>
    );
  }

  // ── The question, on a phone ─────────────────────────────────────────────
  const otherTeamId = teams.find((teamId) => teamId !== actorTeamId);
  const otherTeam = otherTeamId
    ? {
        name: teamName(otherTeamId),
        slot: teamIdentityOf(otherTeamId, allTeams).slot,
        verb: form === "voice"
          ? submitted[otherTeamId]
            ? CLOSEST_COPY.voiceDone
            : CLOSEST_COPY.voiceUpNow
          : submitted[otherTeamId]
            ? form === "hue"
              ? CLOSEST_COPY.lockedColour
              : form === "line"
                ? CLOSEST_COPY.lockedPlace
                : CLOSEST_COPY.lockedNumber
            : form === "hue"
              ? CLOSEST_COPY.choosingColour
              : CLOSEST_COPY.moving,
      }
    : undefined;
  if (voiceVerdictPending) {
    return (
      <QuestionPlain testId="closest-voice-judging">
        {CLOSEST_COPY.voiceJudging}
      </QuestionPlain>
    );
  }
  if (effectiveOwnSubmitted && actorTeamId) {
    const pick =
      form === "voice" ? (
        localVoiceSubmitted === "take" ? (
          CLOSEST_COPY.voiceSent
        ) : localVoiceSubmitted === "skip" ? (
          CLOSEST_COPY.voiceSkipped
        ) : (
          CLOSEST_COPY.voiceOwnDone
        )
      ) : ownSubmittedValue === undefined ? undefined : form === "hue" ? (
        <ClosestSwatch
          hue={ownSubmittedValue}
          label={(alone ? CLOSEST_ALONE : CLOSEST_COPY).own.hue}
        />
      ) : form === "line" && item?.slider ? (
        <ClosestPlace at={closestPlaceOf(ownSubmittedValue, item.slider)} />
      ) : (
        <bdi>{formatValue(ownSubmittedValue)}</bdi>
      );
    const recorder =
      form === "voice" && otherTeamId ? recorderOf(otherTeamId) : undefined;
    const waitingFor =
      otherTeam && otherTeamId && !submitted[otherTeamId]
        ? {
            slot: otherTeam.slot,
            title: alone
              ? eyesUp
              : recorder
                ? personPhrase(recorderPhrase, recorder.name)
                : `${otherTeam.name} ${otherTeam.verb}`,
            ...(recorder
              ? {
                  character: (
                    <PlayerAvatar
                      avatarKey={recorder.avatarKey}
                      slot={otherTeam.slot}
                      size={96}
                      className="mx-auto"
                      ring={5}
                    />
                  ),
                }
              : {}),
          }
        : undefined;
    return (
      <ClosestPhoneLocked
        {...(pick ? { pick } : {})}
        {...(form !== "voice" && ownSubmittedValue !== undefined
          ? { pickLabel: (alone ? CLOSEST_ALONE : CLOSEST_COPY).own[form] }
          : {})}
        title={eyesUp}
        {...(showsQuestion && form !== "voice" ? { prompt } : {})}
        {...(showsQuestion && form === "number" && pictureUrl
          ? {
              picture: (
                <QuestionPicture
                  testId="closest-question-image"
                  url={pictureUrl}
                  alt={pictureAlt}
                />
              ),
            }
          : {})}
        {...(timer ? { timer } : {})}
        {...(waitingFor ? { waitingFor } : {})}
      />
    );
  }
  if (form === "voice") {
    const own = recorderOf(actorTeamId);
    if (canAnswer) {
      return (
        <QuestionFrame testId="closest-phone-voice">
          <VoiceMimicRecorder
            key={`${runtime.runtimeId}:${round?.id ?? "round"}:${item?.id ?? itemIndex}`}
            title={CLOSEST_COPY.yourTurn}
            player={
              <PlayerAvatar
                avatarKey={own?.avatarKey}
                slot={teamIdentityOf(actorTeamId, allTeams).slot}
                size={72}
                ring={4}
              />
            }
            {...(timer ? { timer } : {})}
            clipKind={item?.slider?.clipKind ?? "speech"}
            maxRecordSeconds={item?.slider?.maxRecordSeconds}
            targetTranscript={item?.slider?.targetTranscript}
            referenceAudioUrl={
              item?.media?.type === "audio" && item.media.url ? getMediaUrl(item.media.url) : null
            }
            remainingMs={remainingMs}
            listeningMs={voiceListening ? (recordOpensInMs ?? null) : 0}
            disabled={!canAnswer}
            submitting={sending}
            errorMessage={voiceError}
            onSubmit={submitVoiceMimic}
            briefShown={false}
          />
        </QuestionFrame>
      );
    }
    const turnTeamId = voiceTurnTeamId ?? teams[0] ?? "";
    const turnSlot = teamIdentityOf(turnTeamId, allTeams).slot;
    const recorder = recorderOf(turnTeamId);
    const nextTeamId = teams.find(
      (teamId) => teamId !== turnTeamId && !submitted[teamId],
    );
    const nextPerson = nextTeamId ? recorderOf(nextTeamId) : undefined;
    return (
      <QuestionFrame testId="closest-voice-wait-turn">
        <QuestionStage>
          <QuestionTitle main>{CLOSEST_COPY.eyesUp}</QuestionTitle>
        </QuestionStage>
        <QuestionSheet
          tone="theirs"
          slot={turnSlot}
          {...(timer
            ? { timer: <SeamRing seconds={timer.seconds} fraction={timer.fraction} /> }
            : {})}
        >
          <QuestionWaiting
            slot={turnSlot}
            {...(recorder && !voiceJudgingTeamId
              ? {
                  character: (
                    <PlayerAvatar
                      avatarKey={recorder.avatarKey}
                      slot={turnSlot}
                      size={96}
                      className="mx-auto"
                      ring={5}
                    />
                  ),
                }
              : {})}
            title={
              voiceJudgingTeamId
                ? `جاري تحكيم تقليد ${teamName(voiceJudgingTeamId)}…`
                : recorder
                  ? personPhrase(recorderPhrase, recorder.name)
                  : `${teamName(turnTeamId)} يسجّلون الحين`
            }
          >
            {nextTeamId && nextPerson && !voiceJudgingTeamId && (
              <QuestionLine>
                {assigned[nextTeamId] === participantId
                  ? CLOSEST_COPY.yourTurnNext
                  : closestVoiceNextChip(nextPerson.name)}
              </QuestionLine>
            )}
          </QuestionWaiting>
        </QuestionSheet>
      </QuestionFrame>
    );
  }
  if (looking && showsQuestion && pictureUrl) {
    return (
      <ClosestPhoneColour
        title={
          colourShowing
            ? (alone ? CLOSEST_ALONE : CLOSEST_COPY).showColour
            : prompt
        }
        picture={
          <QuestionPicture testId="closest-question-image" url={pictureUrl} alt={pictureAlt} />
        }
      />
    );
  }
  if (looking) {
    return (
      <QuestionPlain testId="closest-phone-watch-colour">عيونكم على الشاشة</QuestionPlain>
    );
  }
  if ((canAnswer || watching) && item?.slider) {
    const slider = item.slider;
    const holder = assigned[actorTeamId];
    return (
      <ClosestPhonePointer
        form={form}
        {...(timer ? { timer } : {})}
        prompt={prompt}
        chosen={chosen}
        display={
          form === "number"
            ? formatClosestValue(Number(estimate), { ...slider, unit: undefined })
            : ""
        }
        {...(form === "number" && slider.unit
          ? { unit: closestUnitFor(Number(estimate), slider) }
          : {})}
        {...(form === "hue" && colourPart
          ? {
              picture: (
                <QuestionMedia>
                  <ColourPartPicture
                    part={colourPart}
                    hue={chosen ? Number(estimate) : null}
                    label={pictureAlt}
                    className="min-h-0 rounded-[20px]"
                  />
                </QuestionMedia>
              ),
            }
          : showsQuestion && form === "number" && pictureUrl
            ? {
                picture: (
                  <QuestionPicture testId="closest-question-image" url={pictureUrl} alt={pictureAlt} />
                ),
              }
            : {})}
        {...(alone
          ? {
              lockLabel:
                form === "hue"
                  ? CLOSEST_ALONE.lockColour
                  : form === "line"
                    ? CLOSEST_ALONE.lockPlace
                    : CLOSEST_ALONE.lockNumber,
            }
          : {})}
        {...(form === "hue"
          ? { hint: CLOSEST_COPY.colourHint }
          : form === "line" && slider.leftAnchor && slider.rightAnchor
            ? {
                hint: (alone ? CLOSEST_ALONE.anchorHint : closestAnchorHint)(
                  slider.leftAnchor,
                  slider.rightAnchor,
                ),
              }
            : {})}
        slider={{
          min: slider.min,
          max: slider.max,
          step: slider.step,
          value: estimate,
          valueText: !chosen
            ? "لم تختاروا تقديركم بعد"
            : form === "number"
              ? formatValue(Number(estimate))
              : form === "hue"
                ? `درجة اللون ${Math.round(Number(estimate))} من 360`
                : `${Math.round(sliderProgress)}٪`,
          onChange: (value) => {
            setChosen(true);
            setEstimate(value);
          },
          onNudge: nudge,
        }}
        {...(ends ? { ends } : {})}
        lockDisabled={sending || !hasEstimate || !canAnswer}
        sending={sending}
        onLock={submitEstimate}
        readOnly={watching}
        {...(watching ? { readOnlyLine: personPhrase("pointer", nameOf(holder ?? "")) } : {})}
      />
    );
  }
  return <QuestionPlain testId="closest-phone-status">{eyesUp}</QuestionPlain>;
}
