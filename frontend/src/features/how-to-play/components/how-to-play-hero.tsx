"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";

/**
 * Drop a real explainer video at `frontend/public/video/how-to-play.mp4` (and
 * flip `VIDEO_SRC` on), or paste a YouTube embed URL here once generated.
 * Until then, clicking Play runs an interactive 4-beat visual walkthrough
 * directly inside the 16:9 stage.
 */
const YOUTUBE_EMBED_URL = "";
const LOCAL_VIDEO_SRC = "/video/how-to-play.mp4";
const LOCAL_AUDIO_SRC = "/audio/how-to-play.mp3";

const WALKTHROUGH_BEATS = [
  {
    step: "1",
    eyebrow: "مضيف واحد يكفي",
    headline: "اختر 3 عوالم وافتح الغرفة",
    body: "شخص واحد بس يفتح المباراة على شاشة يشوفها الكل — الباقين ما يحتاجون تسجيل ولا تحميل تطبيق.",
    accent: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
  },
  {
    step: "2",
    eyebrow: "حضوري أو عن بُعد",
    headline: "شاشة وحدة تجمعكم من أي مكان",
    body: "في المجلس على التلفزيون أو اللابتوب، أو أونلاين بمشاركة الشاشة على Discord أو Zoom.",
    accent: "bg-[hsl(var(--brand-purple))] text-white",
  },
  {
    step: "3",
    eyebrow: "انضمام في ثوانٍ",
    headline: "امسح الكود وادخل فريقك",
    body: "كل لاعب يمسح رمز QR أو يكتب كود الغرفة بجواله، يختار شخصيته وفريقه ويطلع فورًا على الشاشة.",
    accent: "bg-brand-lavender text-[hsl(var(--brand-navy))]",
  },
  {
    step: "4",
    eyebrow: "جوالك أداة اللعب",
    headline: "تحدّى، راهن، واقرأ خصمك!",
    body: "كل عالم له تحدياته الخاصة — القنبلة، اقرأ خصمك، أفضل 5 وغيرها — وأكوان يحسب النقاط تلقائيًا.",
    accent: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
  },
] as const;

const BEAT_DURATION_MS = 4500;

function MascotFace({
  tone,
  className,
}: {
  tone: "purple" | "gold";
  className?: string;
}) {
  const fill =
    tone === "purple" ? "hsl(var(--brand-purple))" : "hsl(var(--brand-gold))";
  const ink = tone === "purple" ? "#F7F4ED" : "hsl(var(--brand-navy))";
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={className}>
      <circle
        cx="21.5"
        cy="22"
        r="14"
        fill="hsl(var(--brand-navy))"
        stroke="hsl(var(--brand-navy))"
        strokeWidth="4"
      />
      <circle
        cx="19"
        cy="19"
        r="14"
        fill={fill}
        stroke="hsl(var(--brand-navy))"
        strokeWidth="4"
      />
      <ellipse cx="14.5" cy="18" rx="2.3" ry="3.4" fill={ink} />
      <ellipse cx="23.5" cy="18" rx="2.3" ry="3.4" fill={ink} />
      <path
        d="M15.5 24.5 Q19 27.5 22.5 24.5"
        fill="none"
        stroke={ink}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Jackbox-inspired hero: zero text walls at the top — just a bold H1 and a
 * full-bleed 16:9 illustrated explainer stage that plays either a real video
 * (once uploaded/linked) or an interactive 4-beat visual walkthrough.
 */
export function HowToPlayHero() {
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [beatIndex, setBeatIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const hasVideo = Boolean(YOUTUBE_EMBED_URL || LOCAL_VIDEO_SRC);

  useEffect(() => {
    if (hasVideo || !started || !playing) return;
    const timer = window.setInterval(() => {
      setBeatIndex((current) => {
        if (current >= WALKTHROUGH_BEATS.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, BEAT_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [hasVideo, playing, started]);

  const startExplainer = () => {
    setStarted(true);
    setPlaying(true);
    setBeatIndex(0);
    if (!hasVideo && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play()?.catch(() => {
        // Audio file is optional; the visual walkthrough still plays cleanly.
      });
    }
  };

  const togglePlay = () => {
    if (beatIndex >= WALKTHROUGH_BEATS.length - 1 && !playing) {
      startExplainer();
      return;
    }
    setPlaying((prev) => {
      const next = !prev;
      if (audioRef.current) {
        if (next) void audioRef.current.play()?.catch(() => {});
        else audioRef.current.pause();
      }
      return next;
    });
  };

  const activeBeat = WALKTHROUGH_BEATS[beatIndex];

  return (
    <section className="flex flex-col gap-6 pt-4 lg:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-display font-black text-[hsl(var(--brand-navy))]">
          كيف تلعب{" "}
          <span className="text-[hsl(var(--brand-purple))]">أكوان؟</span>
        </h1>
        <p className="text-lead font-bold text-brand-slate">
          شاشة وحدة للكل، وجوال لكل لاعب — في دقيقة وحدة.
        </p>
      </div>

      {/* The 16:9 explainer stage */}
      <div
        data-testid="how-to-play-stage"
        className={cn(
          "relative aspect-video w-full overflow-hidden rounded-[28px] bg-[hsl(var(--brand-gold))]",
          STICKER.raised,
        )}
      >
        <audio ref={audioRef} src={LOCAL_AUDIO_SRC} preload="none" />

        {!started ? (
          <button
            type="button"
            data-testid="how-to-play-stage-play"
            onClick={startExplainer}
            className="group relative flex h-full w-full flex-col items-center justify-center gap-5 p-6 text-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-purple))] sm:p-10"
          >
            {/* Subtle decorative orbits */}
            <svg
              aria-hidden
              viewBox="0 0 1200 675"
              fill="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <ellipse
                cx="600"
                cy="340"
                rx="540"
                ry="210"
                transform="rotate(-8 600 340)"
                stroke="#1B173B"
                strokeWidth="4"
                strokeDasharray="16 18"
                opacity="0.14"
              />
              <ellipse
                cx="600"
                cy="340"
                rx="410"
                ry="150"
                transform="rotate(6 600 340)"
                stroke="#6F4AF2"
                strokeWidth="4"
                opacity="0.18"
              />
            </svg>

            <MascotFace
              tone="purple"
              className="pointer-events-none absolute right-[7%] top-[10%] size-14 -rotate-12 sm:size-20"
            />
            <MascotFace
              tone="gold"
              className="pointer-events-none absolute bottom-[12%] left-[8%] size-12 rotate-12 sm:size-16"
            />

            {/* Poster headline */}
            <span className="relative z-10 inline-flex -rotate-1 items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 py-1.5 text-small font-extrabold text-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))] sm:text-body">
              شرح سريع في 40 ثانية
            </span>

            <span className="relative z-10 max-w-2xl font-display text-h2 font-black leading-tight text-[hsl(var(--brand-navy))] drop-shadow-[0_3px_0_rgba(255,255,255,0.65)] sm:text-display">
              كيف تبدأ أول مباراة في أكوان؟
            </span>

            {/* Centered white circular Play button */}
            <span
              className={cn(
                "relative z-10 grid size-20 place-items-center rounded-full bg-white text-[hsl(var(--brand-navy))] transition-transform duration-150 group-hover:scale-105 sm:size-24",
                STICKER.base,
              )}
            >
              <Play
                className="size-9 fill-current ps-1 sm:size-11"
                aria-hidden
              />
            </span>
          </button>
        ) : YOUTUBE_EMBED_URL ? (
          <iframe
            src={YOUTUBE_EMBED_URL}
            title="كيف تلعب أكوان"
            className="h-full w-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : LOCAL_VIDEO_SRC ? (
          <video
            data-testid="how-to-play-video"
            src={LOCAL_VIDEO_SRC}
            controls
            autoPlay
            playsInline
            className="h-full w-full bg-[hsl(var(--brand-navy))] object-contain"
          />
        ) : (
          <div
            data-testid="how-to-play-walkthrough-player"
            className="flex h-full w-full flex-col justify-between bg-[hsl(var(--brand-navy))] p-6 text-white sm:p-10"
          >
            {/* Top progress bars */}
            <div className="flex gap-2" dir="ltr">
              {WALKTHROUGH_BEATS.map((beat, idx) => (
                <button
                  key={beat.step}
                  type="button"
                  aria-label={`الخطوة ${beat.step}`}
                  onClick={() => setBeatIndex(idx)}
                  className="h-2 flex-1 overflow-hidden rounded-full bg-white/20"
                >
                  <span
                    className={cn(
                      "block h-full rounded-full bg-[hsl(var(--brand-gold))] transition-all duration-300",
                      idx <= beatIndex ? "w-full" : "w-0",
                    )}
                  />
                </button>
              ))}
            </div>

            {/* Active beat slide */}
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
              <span
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border-2 border-[hsl(var(--brand-navy))] px-4 py-1 text-small font-extrabold sm:text-body",
                  activeBeat.accent,
                )}
              >
                <span className="akwaan-numeral">{activeBeat.step} / 4</span>
                <span>•</span>
                <span>{activeBeat.eyebrow}</span>
              </span>
              <h2 className="font-display text-h2 font-black text-white sm:text-display">
                {activeBeat.headline}
              </h2>
              <p className="max-w-xl text-body leading-relaxed text-white/85 sm:text-lead">
                {activeBeat.body}
              </p>
            </div>

            {/* Bottom playback controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
                  className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-white/25 bg-white/10 px-4 text-small font-extrabold text-white transition-colors hover:bg-white/20"
                >
                  {playing ? (
                    <>
                      <Pause className="size-4" aria-hidden />
                      إيقاف مؤقت
                    </>
                  ) : beatIndex >= WALKTHROUGH_BEATS.length - 1 ? (
                    <>
                      <RotateCcw className="size-4" aria-hidden />
                      إعادة الشرح
                    </>
                  ) : (
                    <>
                      <Play className="size-4" aria-hidden />
                      متابعة
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={beatIndex === 0}
                  onClick={() => setBeatIndex((i) => Math.max(0, i - 1))}
                  aria-label="الخطوة السابقة"
                  className="grid size-10 place-items-center rounded-full border-2 border-white/25 bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
                >
                  <ChevronRight className="size-5" aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={beatIndex >= WALKTHROUGH_BEATS.length - 1}
                  onClick={() =>
                    setBeatIndex((i) =>
                      Math.min(WALKTHROUGH_BEATS.length - 1, i + 1),
                    )
                  }
                  aria-label="الخطوة التالية"
                  className="grid size-10 place-items-center rounded-full border-2 border-white/25 bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
                >
                  <ChevronLeft className="size-5" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
