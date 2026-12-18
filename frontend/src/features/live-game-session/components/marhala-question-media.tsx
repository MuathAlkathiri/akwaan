"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";

/**
 * A question's picture and its clip, shared by every challenge that asks one
 * (المرحلة, إكس أو المتحرك, ركّبها, مين أقرب, اقرأ خصمك, القطها). Moved out of
 * `marhala-screen.tsx` in batch 5; that file still re-exports both.
 */

export function MarhalaQuestionImage({
  url,
  altText,
}: {
  url: string;
  altText?: string;
}) {
  const [state, setState] = useState<"loading" | "loaded" | "unavailable">(
    url ? "loading" : "unavailable",
  );
  // Each retry mounts a fresh <img>, which is what makes the browser ask again.
  const [attempt, setAttempt] = useState(0);
  const resolvedUrl = getMediaUrl(url);

  return (
    <div
      data-testid="marhala-question-image"
      className="relative mx-auto flex aspect-video w-full max-w-xl items-center justify-center overflow-hidden rounded-2xl border-2 border-[hsl(var(--brand-navy))] bg-brand-wash"
    >
      {state === "loading" && (
        <div
          role="status"
          className="absolute inset-0 flex animate-pulse items-center justify-center text-small font-bold text-brand-slate motion-reduce:animate-none"
        >
          نحمّل الصورة…
        </div>
      )}
      {resolvedUrl && state !== "unavailable" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={attempt}
          src={resolvedUrl}
          alt={altText || "صورة السؤال"}
          className={cn(
            "h-full w-full object-contain transition-opacity duration-300",
            state === "loaded" ? "opacity-100" : "opacity-0",
          )}
          // A picture that finished before React attached `onLoad` (a page
          // rendered on the server, a cached file) fires no load event left
          // to hear, and the placeholder stayed up over a loaded picture.
          ref={(image) => {
            if (image?.complete && image.naturalWidth > 0)
              setState((current) =>
                current === "loading" ? "loaded" : current,
              );
          }}
          onLoad={() => setState("loaded")}
          onError={() => setState("unavailable")}
        />
      )}
      {state === "unavailable" && (
        // The same slot, saying what happened and offering the one thing that
        // can fix it, instead of a blank box the room has to guess about.
        <div
          role="status"
          data-testid="marhala-image-unavailable"
          className="flex flex-col items-center gap-3 p-4 text-center"
        >
          <p className="text-body font-bold text-[hsl(var(--brand-navy))]">
            ما قدرنا نحمّل الصورة
          </p>
          {resolvedUrl && (
            <button
              type="button"
              data-testid="marhala-image-retry"
              onClick={() => {
                setAttempt((current) => current + 1);
                setState("loading");
              }}
              className="inline-flex min-h-11 items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 text-body font-bold text-[hsl(var(--brand-navy))] hover:bg-brand-lavender"
            >
              حاول مرة ثانية
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * The one question-audio element, now able to take a server-authoritative replay.
 *
 * Every prop beyond `url` is optional and defaults to the behaviour this
 * component has always had, because مرحلة, ركّبها, إكس أو المتحرك and الأقرب all
 * render it and none of them replays, stops at a deadline or reports readiness.
 * اقرأ خصمك is the only caller that passes them.
 */
export function MarhalaQuestionAudio({
  url,
  replaySignal,
  stopped = false,
  onReady,
  onUnplayable,
}: {
  url: string;
  /**
   * A monotonic counter from authoritative state. Every *increase* restarts the
   * clip; the first value seen is only a baseline. It is deliberately not a
   * boolean or an event — a snapshot can be re-delivered, and a counter is what
   * makes "the server has authorised one more replay than I have played"
   * answerable from state alone.
   */
  replaySignal?: number;
  /** The authoritative window has closed; playback must not continue past it. */
  stopped?: boolean;
  /** The clip can play. Fires once per source. */
  onReady?: () => void;
  /** The clip cannot play, so a barrier waiting on it must stop waiting. */
  onUnplayable?: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = getMediaUrl(url);
  // Readiness is reported at most once per source: a `canplay` that fires again
  // after a seek is not a second arrival.
  const reportedFor = useRef<string | null>(null);
  const report = (callback: (() => void) | undefined, key: string) => {
    if (reportedFor.current === key) return;
    reportedFor.current = key;
    callback?.();
  };

  useEffect(() => {
    setIsPlaying(false);
    setHasError(false);
    if (!audioRef.current || !resolvedUrl) return;

    try {
      if (typeof audioRef.current.load === "function") {
        audioRef.current.load();
      }
      if (typeof audioRef.current.play === "function") {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => setIsPlaying(true))
            .catch(() => {
              // Autoplay blocked by browser policy - user can press play manually
              setIsPlaying(false);
            });
        }
      }
    } catch {
      // Audio element not supported in test environment or error loading
    }
  }, [resolvedUrl]);

  const togglePlay = () => {
    if (!audioRef.current || hasError) return;
    if (isPlaying) {
      if (typeof audioRef.current.pause === "function") {
        audioRef.current.pause();
      }
      setIsPlaying(false);
    } else {
      if (typeof audioRef.current.play === "function") {
        try {
          // A clip that already finished starts again from the top; nobody
          // should have to drag the bar back first.
          const element = audioRef.current;
          if (
            element.ended ||
            (Number.isFinite(element.duration) &&
              element.duration > 0 &&
              element.currentTime >= element.duration - 0.05)
          ) {
            element.currentTime = 0;
          }
          const playPromise = audioRef.current.play();
          if (playPromise !== undefined) {
            playPromise
              .then(() => setIsPlaying(true))
              .catch(() => setIsPlaying(false));
          }
        } catch {
          setIsPlaying(false);
        }
      }
    }
  };

  const restartAudio = () => {
    if (!audioRef.current || hasError) return;
    try {
      audioRef.current.currentTime = 0;
      if (typeof audioRef.current.play === "function") {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      }
    } catch {
      setIsPlaying(false);
    }
  };

  // Server-authorised replay. The baseline is established on the first value
  // seen for a source, so an initial snapshot — or a reconnect that redelivers
  // one — never replays a request the room already heard. Only an *increase*
  // restarts, so a repeated snapshot at the same sequence is inert and a signal
  // this client missed is still recovered from the next snapshot that carries a
  // higher one.
  const playedSignal = useRef<{ key: string; value: number } | null>(null);
  useEffect(() => {
    if (replaySignal === undefined || !resolvedUrl) return;
    const seen = playedSignal.current;
    if (!seen || seen.key !== resolvedUrl) {
      playedSignal.current = { key: resolvedUrl, value: replaySignal };
      return;
    }
    if (replaySignal <= seen.value) return;
    playedSignal.current = { key: resolvedUrl, value: replaySignal };
    restartAudio();
    // `restartAudio` is recreated every render and is not part of this effect's
    // identity; the signal and the source are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replaySignal, resolvedUrl]);

  // The window closed. A clip still playing underneath a resolved question —
  // or underneath the next one — is the audio equivalent of a stale screen.
  useEffect(() => {
    if (!stopped) return;
    const element = audioRef.current;
    if (!element) return;
    try {
      element.pause();
    } catch {
      /* playback unavailable in this environment */
    }
    setIsPlaying(false);
  }, [stopped]);

  // Leaving the question for any reason — resolution, the next item, abort,
  // unmount — must never leave audio running under what replaces it.
  useEffect(() => {
    // Captured on mount, not read at cleanup time: React may have already
    // detached the ref by the time an unmount cleanup runs, and a cleanup that
    // silently no-ops is exactly the "audio kept playing under the next
    // screen" bug this exists to prevent.
    const element = audioRef.current;
    return () => {
      try {
        element?.pause();
      } catch {
        /* playback unavailable in this environment */
      }
    };
  }, []);

  // A source that will never play must not hold a readiness barrier open. The
  // barrier's own timeout would eventually release it, but reporting the
  // failure releases it immediately and keeps the bound a backstop rather than
  // the normal path.
  useEffect(() => {
    if (!resolvedUrl) return;
    reportedFor.current = null;
    const element = audioRef.current;
    // jsdom and some browsers report a clip already buffered without ever
    // firing `canplay` again, so the current state counts as an arrival.
    if (element && element.readyState >= 3) report(onReady, resolvedUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedUrl]);

  return (
    <div
      data-testid="marhala-question-audio"
      className="relative mx-auto flex w-full max-w-xl flex-col items-center justify-center gap-3 rounded-[var(--radius)] border border-primary/25 bg-primary/5 p-4 text-center"
    >
      <audio
        ref={audioRef}
        src={resolvedUrl}
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onCanPlay={() => report(onReady, resolvedUrl)}
        onError={() => {
          setHasError(true);
          report(onUnplayable, resolvedUrl);
        }}
      />

      <div className="flex items-center gap-2">
        <Volume2 className="size-5 text-primary" aria-hidden />
        <span className="text-small font-black text-foreground">
          مقطع صوتي للسؤال
        </span>
      </div>

      {hasError ? (
        <p
          data-testid="marhala-audio-error"
          role="status"
          className="text-small font-bold text-foreground"
        >
          تعذّر تشغيل المقطع الصوتي
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={togglePlay}
            className="flex items-center gap-1.5 font-bold"
            data-testid="marhala-audio-play-button"
            aria-label={isPlaying ? "إيقاف الصوت مؤقتاً" : "تشغيل الصوت"}
          >
            {isPlaying ? (
              <>
                <Pause className="size-4" aria-hidden />
                إيقاف مؤقت
              </>
            ) : (
              <>
                <Play className="size-4" aria-hidden />
                تشغيل المقطع
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={restartAudio}
            className="flex items-center gap-1.5 font-bold text-muted-foreground hover:text-foreground"
            data-testid="marhala-audio-restart-button"
            aria-label="إعادة تشغيل المقطع"
          >
            <RotateCcw className="size-4" aria-hidden />
            إعادة
          </Button>
        </div>
      )}
    </div>
  );
}
