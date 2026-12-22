"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS,
  CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS,
  CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
} from "../closest-value";
import { useBoundedAudio } from "../hooks/use-bounded-audio";
import { MobileActionArea } from "../match/components/mobile-action-area";
import { takeToWav } from "./voice-mimic-wav";

export interface VoiceMimicSubmissionPayload {
  audioBase64?: string;
  mimeType?: string;
  durationMs?: number;
  skip?: boolean;
}

export interface VoiceMimicRecorderProps {
  clipKind: "speech" | "sound-effect";
  maxRecordSeconds?: number;
  targetTranscript?: string;
  referenceAudioUrl?: string | null;
  remainingMs?: number;
  /**
   * ms until recording opens (the room is still hearing the clip); null while
   * the server has not armed it; 0 or undefined once recording is open.
   */
  listeningMs?: number | null;
  disabled?: boolean;
  submitting?: boolean;
  errorMessage?: string | null;
  onSubmit: (payload: VoiceMimicSubmissionPayload) => Promise<void> | void;
  /**
   * The surface around the recorder already shows what is judged, the target
   * words and the clip (the shared screen does). Repeating them here only
   * pushes the record button below the fold.
   */
  briefShown?: boolean;
}

interface RecordedTake {
  blob: Blob;
  /** A local blob: URL for previewing the take, never server media. */
  objectUrl: string;
  mimeType: string;
  durationMs: number;
}

type MicStatus = "ready" | "recording" | "denied" | "unsupported" | "error";

const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
] as const;

const MIN_RECORD_SECONDS = 3;
/** How long a stopped recorder may take to hand its audio over. */
const STOP_GRACE_MS = 1_000;

function clampMaxRecordSeconds(value?: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS;
  }
  return Math.max(
    MIN_RECORD_SECONDS,
    Math.min(CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS, Math.round(value)),
  );
}

function pickSupportedMimeType(): string | undefined {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return undefined;
  }
  return PREFERRED_MIME_TYPES.find((candidate) =>
    MediaRecorder.isTypeSupported(candidate),
  );
}

function isRecordingSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined"
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذّر تجهيز التسجيل الصوتي."));
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

function stopStreamTracks(stream: MediaStream | null): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore already-stopped tracks.
      }
    });
  } catch {
    // Ignore stream cleanup errors.
  }
}

export function VoiceMimicRecorder({
  clipKind,
  maxRecordSeconds,
  targetTranscript,
  referenceAudioUrl,
  remainingMs,
  listeningMs,
  disabled = false,
  submitting = false,
  errorMessage,
  onSubmit,
  briefShown = false,
}: VoiceMimicRecorderProps) {
  const maxSeconds = clampMaxRecordSeconds(maxRecordSeconds);
  const maxMs = maxSeconds * 1000;

  const [micStatus, setMicStatus] = useState<MicStatus>(() =>
    isRecordingSupported() ? "ready" : "unsupported",
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [take, setTake] = useState<RecordedTake | null>(null);
  const [encoding, setEncoding] = useState(false);
  const [isPlayingReference, setIsPlayingReference] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const tickIntervalRef = useRef<number | null>(null);
  const maxTimerRef = useRef<number | null>(null);
  const stopGraceRef = useRef<number | null>(null);
  /** Ends the running recording with whatever was heard; safe to call twice. */
  const finishRecordingRef = useRef<(() => void) | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const referenceAudioRef = useBoundedAudio({
    src: referenceAudioUrl ?? undefined,
    seconds: CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
    enabled: !briefShown,
    autoStart: false,
  });
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const autoSubmitOnStopRef = useRef(false);
  const autoSubmittedRef = useRef(false);
  const unmountedRef = useRef(false);
  const onSubmitRef = useRef(onSubmit);

  useEffect(() => {
    onSubmitRef.current = onSubmit;
  }, [onSubmit]);

  const clearTimers = useCallback(() => {
    if (tickIntervalRef.current !== null) {
      window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    if (maxTimerRef.current !== null) {
      window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    if (stopGraceRef.current !== null) {
      window.clearTimeout(stopGraceRef.current);
      stopGraceRef.current = null;
    }
  }, []);

  const pauseAudioElement = useCallback((el: HTMLAudioElement | null) => {
    if (!el) return;
    try {
      el.pause();
    } catch {
      // jsdom / unsupported audio environment
    }
  }, []);

  const submitRecordedTake = useCallback(async (recorded: RecordedTake) => {
    setEncoding(true);
    setLocalError(null);
    try {
      // WAV lets the server measure the take's real voice before judging it.
      const wav = await takeToWav(recorded.blob, maxSeconds);
      const audioBase64 = await blobToBase64(wav ?? recorded.blob);
      await onSubmitRef.current({
        audioBase64,
        mimeType: wav ? "audio/wav" : recorded.mimeType,
        durationMs: recorded.durationMs,
      });
    } catch {
      if (!unmountedRef.current) {
        setLocalError("تعذّر إرسال التسجيل. جرّب مرة ثانية أو تخطّ الجولة.");
      }
    } finally {
      if (!unmountedRef.current) {
        setEncoding(false);
      }
    }
  }, [maxSeconds]);

  const stopRecording = useCallback(() => {
    // Already stopping: its audio is on the way.
    if (stopGraceRef.current !== null) return;
    clearTimers();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        finishRecordingRef.current?.();
        return;
      }
      // A phone that took the microphone away may never report the stop.
      if (finishRecordingRef.current) {
        stopGraceRef.current = window.setTimeout(
          () => finishRecordingRef.current?.(),
          STOP_GRACE_MS,
        );
      }
    } else if (finishRecordingRef.current) {
      finishRecordingRef.current();
    } else {
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
    }
  }, [clearTimers]);

  const listening = listeningMs === null || (listeningMs ?? 0) > 0;

  const startRecording = useCallback(async () => {
    if (disabled || submitting || encoding || listening) return;
    if (attemptsUsed >= CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS) return;

    if (!isRecordingSupported()) {
      setMicStatus("unsupported");
      return;
    }

    pauseAudioElement(referenceAudioRef.current);
    pauseAudioElement(previewAudioRef.current);
    setIsPlayingReference(false);
    setIsPlayingPreview(false);
    setLocalError(null);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (error) {
      const name =
        error && typeof error === "object" && "name" in error
          ? String((error as { name?: unknown }).name)
          : "";
      if (
        name === "NotAllowedError" ||
        name === "PermissionDeniedError" ||
        name === "SecurityError"
      ) {
        setMicStatus("denied");
        setLocalError("ما سمحت للمايكروفون — فعّل إذن المايك أو تخطّ الجولة.");
      } else {
        setMicStatus("error");
        setLocalError("تعذّر تشغيل المايكروفون على هالجهاز.");
      }
      return;
    }

    // Gone, or gone to the background, while the microphone was opening.
    if (unmountedRef.current || document.visibilityState === "hidden") {
      stopStreamTracks(stream);
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    const preferredMime = pickSupportedMimeType();

    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        stopStreamTracks(stream);
        streamRef.current = null;
        setMicStatus("unsupported");
        setLocalError("المتصفح ما يدعم تسجيل الصوت على هالجهاز.");
        return;
      }
    }

    recorderRef.current = recorder;
    startedAtRef.current = Date.now();
    setElapsedMs(0);
    setMicStatus("recording");

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      finishRecordingRef.current = null;
      clearTimers();
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
      recorderRef.current = null;
      if (!unmountedRef.current) {
        setMicStatus("error");
        setLocalError("صار خلل أثناء التسجيل. جرّب مرة ثانية.");
      }
    };

    const finish = () => {
      if (finishRecordingRef.current !== finish) return;
      finishRecordingRef.current = null;
      clearTimers();
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
      recorderRef.current = null;

      if (unmountedRef.current) return;

      const resolvedMime =
        recorder.mimeType || preferredMime || "audio/webm";
      const blob = new Blob(chunksRef.current, { type: resolvedMime });
      const durationMs = Math.max(
        100,
        Math.min(maxMs, Date.now() - startedAtRef.current),
      );
      chunksRef.current = [];
      if (blob.size === 0) {
        // Nothing was heard: the attempt is not used up.
        autoSubmitOnStopRef.current = false;
        setMicStatus("ready");
        setLocalError("انقطع التسجيل. جرّب مرة ثانية.");
        return;
      }

      if (previewUrlRef.current && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(blob);
      previewUrlRef.current = nextUrl;

      const nextTake: RecordedTake = {
        blob,
        objectUrl: nextUrl,
        mimeType: resolvedMime,
        durationMs,
      };
      setTake(nextTake);
      setAttemptsUsed((prev) =>
        Math.min(CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS, prev + 1),
      );
      setMicStatus("ready");

      if (autoSubmitOnStopRef.current && !autoSubmittedRef.current) {
        autoSubmitOnStopRef.current = false;
        autoSubmittedRef.current = true;
        void submitRecordedTake(nextTake);
      }
    };
    finishRecordingRef.current = finish;
    recorder.onstop = finish;

    try {
      recorder.start();
    } catch {
      finishRecordingRef.current = null;
      stopStreamTracks(stream);
      streamRef.current = null;
      recorderRef.current = null;
      setMicStatus("error");
      setLocalError("تعذّر بدء التسجيل الصوتي.");
      return;
    }

    tickIntervalRef.current = window.setInterval(() => {
      const nextElapsed = Math.min(maxMs, Date.now() - startedAtRef.current);
      setElapsedMs(nextElapsed);
    }, 100);

    maxTimerRef.current = window.setTimeout(() => {
      stopRecording();
    }, maxMs);
  }, [
    attemptsUsed,
    clearTimers,
    disabled,
    encoding,
    listening,
    maxMs,
    pauseAudioElement,
    stopRecording,
    submitRecordedTake,
    submitting,
    referenceAudioRef,
  ]);

  // A hidden page loses the microphone on phones: stop and keep what was heard.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden" && recorderRef.current) {
        stopRecording();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [stopRecording]);

  // Auto-submit when the 20-second round timer reaches 0 while a take is ready
  // or currently recording.
  useEffect(() => {
    if (
      remainingMs === undefined ||
      remainingMs > 0 ||
      disabled ||
      submitting ||
      encoding ||
      autoSubmittedRef.current
    ) {
      return;
    }
    if (micStatus === "recording") {
      autoSubmitOnStopRef.current = true;
      stopRecording();
    } else if (take) {
      autoSubmittedRef.current = true;
      void submitRecordedTake(take);
    }
  }, [
    disabled,
    encoding,
    micStatus,
    remainingMs,
    stopRecording,
    submitRecordedTake,
    submitting,
    take,
  ]);

  const pauseAllAudio = useCallback(() => {
    pauseAudioElement(referenceAudioRef.current);
    pauseAudioElement(previewAudioRef.current);
  }, [pauseAudioElement, referenceAudioRef]);

  // Cleanup all streams, timers, audio players, and object URLs on unmount.
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      finishRecordingRef.current = null;
      clearTimers();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.ondataavailable = null;
          recorder.onstop = null;
          recorder.onerror = null;
          recorder.stop();
        } catch {
          // Ignore cleanup stop errors.
        }
      }
      recorderRef.current = null;
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
      pauseAllAudio();
      if (previewUrlRef.current) {
        if (typeof URL.revokeObjectURL === "function") {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        previewUrlRef.current = null;
      }
    };
  }, [clearTimers, pauseAllAudio]);

  const toggleReferenceAudio = () => {
    const el = referenceAudioRef.current;
    if (!el || !referenceAudioUrl) return;
    pauseAudioElement(previewAudioRef.current);
    setIsPlayingPreview(false);
    if (isPlayingReference) {
      pauseAudioElement(el);
      setIsPlayingReference(false);
    } else {
      try {
        el.currentTime = 0;
        const result = el.play?.();
        if (result && typeof result.then === "function") {
          result
            .then(() => setIsPlayingReference(true))
            .catch(() => setIsPlayingReference(false));
        } else {
          setIsPlayingReference(true);
        }
      } catch {
        setIsPlayingReference(false);
      }
    }
  };

  const togglePreviewAudio = () => {
    const el = previewAudioRef.current;
    if (!el || !take) return;
    pauseAudioElement(referenceAudioRef.current);
    setIsPlayingReference(false);
    if (isPlayingPreview) {
      pauseAudioElement(el);
      setIsPlayingPreview(false);
    } else {
      try {
        el.currentTime = 0;
        const result = el.play?.();
        if (result && typeof result.then === "function") {
          result
            .then(() => setIsPlayingPreview(true))
            .catch(() => setIsPlayingPreview(false));
        } else {
          setIsPlayingPreview(true);
        }
      } catch {
        setIsPlayingPreview(false);
      }
    }
  };

  const handleSubmitClick = () => {
    if (!take || disabled || submitting || encoding) return;
    autoSubmittedRef.current = true;
    void submitRecordedTake(take);
  };

  const handleSkipClick = () => {
    if (disabled || submitting || encoding) return;
    autoSubmittedRef.current = true;
    void onSubmitRef.current({ skip: true });
  };

  const busy = submitting || encoding;
  const isRecording = micStatus === "recording";
  const canReRecord =
    !busy &&
    !disabled &&
    !isRecording &&
    attemptsUsed < CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS;
  const displayAttempt = Math.min(
    CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS,
    Math.max(1, attemptsUsed === 0 ? 1 : isRecording ? attemptsUsed + 1 : attemptsUsed),
  );
  const clipKindHint =
    clipKind === "speech" ? "النبرة + الكلمات" : "النبرة والصوت";
  const elapsedSeconds = (elapsedMs / 1000).toFixed(1);
  const progressPercent = Math.min(100, (elapsedMs / maxMs) * 100);
  const combinedError = errorMessage || localError;
  const micUnavailable =
    micStatus === "denied" || micStatus === "unsupported";

  return (
    <div
      dir="rtl"
      data-testid="voice-mimic-recorder"
      className="flex min-h-0 flex-1 flex-col gap-2"
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-2.5">
        {/* One line: what is judged, which take, and the clip again. */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {!briefShown && (
          <span
            data-testid="voice-mimic-clip-kind"
            className="inline-flex items-center gap-1 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender px-2.5 py-0.5 text-xs font-extrabold text-[hsl(var(--brand-navy))]"
          >
            <Mic className="size-3" aria-hidden />
            {clipKindHint}
          </span>
          )}
          <span
            data-testid="voice-mimic-attempt-counter"
            className="inline-flex items-center gap-1 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[hsl(var(--brand-navy))]"
          >
            <span>محاولة</span>
            <span className="akwaan-numeral">{displayAttempt}</span>
            <span>من</span>
            <span className="akwaan-numeral">
              {CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS}
            </span>
          </span>
          {referenceAudioUrl && !briefShown && (
            <>
              <audio
                ref={referenceAudioRef}
                src={referenceAudioUrl}
                preload="auto"
                onPlay={() => setIsPlayingReference(true)}
                onPause={() => setIsPlayingReference(false)}
                onEnded={() => setIsPlayingReference(false)}
              />
              <button
                type="button"
                disabled={isRecording || busy}
                onClick={toggleReferenceAudio}
                data-testid="voice-mimic-reference-replay"
                className="inline-flex items-center gap-1 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[hsl(var(--brand-navy))] transition-colors active:bg-brand-lavender disabled:opacity-50"
              >
                {isPlayingReference ? (
                  <>
                    <Pause className="size-3" aria-hidden />
                    إيقاف المقطع
                  </>
                ) : (
                  <>
                    <Volume2 className="size-3" aria-hidden />
                    اسمع المقطع
                  </>
                )}
              </button>
            </>
          )}
        </div>

        {/* Optional target transcript for speech clips */}
        {targetTranscript && !briefShown && (
          <div
            data-testid="voice-mimic-transcript"
            className="w-full rounded-[14px] border-2 border-dashed border-brand-dash bg-white px-3 py-1.5 text-center"
          >
            <p className="text-xs font-bold text-brand-slate">
              الجملة المطلوبة
            </p>
            <p className="font-question text-body font-extrabold text-[hsl(var(--brand-navy))]">
              «<bdi>{targetTranscript}</bdi>»
            </p>
          </div>
        )}

        {/* Submitting status */}
        {busy ? (
          <div
            role="status"
            data-testid="voice-mimic-submitting"
            className="flex flex-col items-center gap-2.5 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))]/25 px-6 py-5 text-center"
          >
            <Loader2
              className="size-8 animate-spin text-[hsl(var(--brand-navy))]"
              aria-hidden
            />
            <p className="font-display text-lead font-extrabold text-[hsl(var(--brand-navy))]">
              نرسل صوتك…
            </p>
          </div>
        ) : micUnavailable ? (
          <div
            role="alert"
            data-testid="voice-mimic-mic-unavailable"
            className="flex w-full flex-col items-center gap-3 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 py-4 text-center"
          >
            <span className="grid size-12 place-items-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender">
              <MicOff
                className="size-6 text-[hsl(var(--brand-navy))]"
                aria-hidden
              />
            </span>
            <p className="text-body font-bold text-[hsl(var(--brand-navy))]">
              {micStatus === "unsupported"
                ? "المتصفح ما يدعم تسجيل الصوت على هالجهاز."
                : "ما سمحت للمايكروفون — فعّل إذن المايك أو تخطّ الجولة."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {micStatus === "denied" && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => void startRecording()}
                  data-testid="voice-mimic-retry-mic"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-4 text-small font-extrabold text-[hsl(var(--brand-navy))]"
                >
                  <RotateCcw className="size-4" aria-hidden />
                  حاول مرة ثانية
                </button>
              )}
              <button
                type="button"
                disabled={disabled}
                onClick={handleSkipClick}
                data-testid="voice-mimic-skip"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-5 text-small font-extrabold text-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))]"
              >
                تخطي (0%)
              </button>
            </div>
          </div>
        ) : isRecording ? (
          <div
            data-testid="voice-mimic-recording-active"
            className="flex w-full flex-col items-center gap-3 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 py-4 text-center shadow-[4px_5px_0_hsl(var(--brand-navy))]"
          >
            <button
              type="button"
              onClick={stopRecording}
              data-testid="voice-mimic-stop-button"
              aria-label="إيقاف التسجيل"
              className="grid size-20 animate-pulse place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-red-500 text-white shadow-[3px_4px_0_hsl(var(--brand-navy))]"
            >
              <Square className="size-7 fill-current" aria-hidden />
            </button>
            <p className="font-display text-body font-extrabold text-[hsl(var(--brand-navy))]">
              جاري التسجيل… اضغط للإيقاف
            </p>
            <div className="w-full space-y-1">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-lavender">
                <div
                  className="h-full rounded-full bg-red-500 transition-[width] duration-100"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p
                dir="ltr"
                className="akwaan-numeral text-small font-bold text-brand-slate"
              >
                {elapsedSeconds}s / {maxSeconds}s
              </p>
            </div>
          </div>
        ) : take ? (
          <div
            data-testid="voice-mimic-preview"
            className="flex w-full flex-col items-center gap-3 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 py-4 text-center"
          >
            <audio
              ref={previewAudioRef}
              src={take.objectUrl}
              preload="auto"
              onPlay={() => setIsPlayingPreview(true)}
              onPause={() => setIsPlayingPreview(false)}
              onEnded={() => setIsPlayingPreview(false)}
            />
            <p className="text-small font-bold text-brand-slate">
              تسجيلك جاهز (
              <span className="akwaan-numeral">
                {(take.durationMs / 1000).toFixed(1)}
              </span>{" "}
              ث)
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={togglePreviewAudio}
                data-testid="voice-mimic-preview-play"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender px-4 text-small font-extrabold text-[hsl(var(--brand-navy))]"
              >
                {isPlayingPreview ? (
                  <>
                    <Pause className="size-4" aria-hidden />
                    إيقاف المعاينة
                  </>
                ) : (
                  <>
                    <Play className="size-4" aria-hidden />
                    اسمع تسجيلك
                  </>
                )}
              </button>
              {canReRecord && (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  data-testid="voice-mimic-rerecord-button"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-4 text-small font-extrabold text-[hsl(var(--brand-navy))] active:bg-brand-lavender"
                >
                  <RotateCcw className="size-4" aria-hidden />
                  إعادة التسجيل
                </button>
              )}
            </div>
          </div>
        ) : listening ? (
          <div
            role="status"
            data-testid="voice-mimic-listening"
            className="flex w-full flex-col items-center gap-2 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-lavender px-5 py-4 text-center"
          >
            <Volume2
              className="size-8 animate-pulse text-[hsl(var(--brand-navy))]"
              aria-hidden
            />
            <p className="font-display text-body font-extrabold text-[hsl(var(--brand-navy))]">
              اسمع المقطع زين…
            </p>
            <p className="text-small font-bold text-brand-slate">
              التسجيل يفتح بعد{" "}
              <span className="akwaan-numeral">
                {Math.max(1, Math.ceil((listeningMs ?? 0) / 1000))}
              </span>{" "}
              ث
            </p>
            <button
              type="button"
              disabled={disabled}
              onClick={handleSkipClick}
              data-testid="voice-mimic-skip"
              className="text-xs font-bold text-brand-slate underline underline-offset-4 disabled:opacity-50"
            >
              تخطي (0%)
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => void startRecording()}
              data-testid="voice-mimic-record-button"
              aria-label="ابدأ التسجيل"
              className="grid size-20 place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_3px_0_hsl(var(--brand-navy))] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Mic className="size-9" aria-hidden />
            </button>
            <p className="font-display text-body font-extrabold text-[hsl(var(--brand-navy))]">
              اضغط وسجّل تقليدك (حتى{" "}
              <span className="akwaan-numeral">{maxSeconds}</span> ثوانٍ)
            </p>
            <button
              type="button"
              disabled={disabled}
              onClick={handleSkipClick}
              data-testid="voice-mimic-skip"
              className="text-small font-bold text-brand-slate underline underline-offset-4 hover:text-[hsl(var(--brand-navy))] disabled:opacity-50"
            >
              تخطي (0%)
            </button>
          </div>
        )}

        {combinedError && !micUnavailable && (
          <p
            role="alert"
            data-testid="voice-mimic-error"
            className="text-center text-small font-bold text-red-600"
          >
            {combinedError}
          </p>
        )}
      </div>

      {/* Primary submission button */}
      {take && !isRecording && !micUnavailable && (
        <MobileActionArea>
          <button
            type="button"
            disabled={disabled || busy}
            onClick={handleSubmitClick}
            data-testid="voice-mimic-submit"
            className={cn(
              "inline-flex min-h-[62px] w-full items-center justify-center gap-2 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6 font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform duration-fast active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_3px_0_hsl(var(--brand-navy))] disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none",
            )}
          >
            <Send className="size-5" aria-hidden />
            {busy ? "نرسل صوتك…" : "إرسال التقليد"}
          </button>
        </MobileActionArea>
      )}
    </div>
  );
}
