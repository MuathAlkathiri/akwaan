"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";

const VIDEO_SRC = "/video/how-to-play.mp4";
/**
 * The video's own first frame (ffmpeg at 0s, 1280px). Being the first frame,
 * pressing play continues the picture already on screen instead of swapping
 * a card for a grey loading box.
 */
const POSTER_SRC = "/video/how-to-play-poster.jpg";

/**
 * The opening of How to Play: the title and the explainer video.
 *
 * The video is mounted from the start with its poster, and only its data waits
 * for the click (`preload="none"`), so the stage never shows an empty or
 * half-styled box: before play it is the poster under one play button, while
 * the first second buffers it is still the poster, and then it is the video.
 */
export function HowToPlayHero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const start = () => {
    setStarted(true);
    void videoRef.current?.play()?.catch(() => {
      // Autoplay refused (rare after a click): the native controls are now
      // showing, so one more tap plays it.
    });
  };

  return (
    <section className="flex flex-col gap-6 pt-4 lg:pt-8">
      <h1 className="font-display text-display font-black text-[hsl(var(--brand-navy))]">
        كيف تلعب{" "}
        <span className="text-[hsl(var(--brand-purple))]">أكوان؟</span>
      </h1>

      <div
        data-testid="how-to-play-stage"
        className={cn(
          "relative aspect-video w-full overflow-hidden rounded-[28px] bg-[hsl(var(--brand-navy))]",
          STICKER.raised,
        )}
      >
        <video
          ref={videoRef}
          data-testid="how-to-play-video"
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          preload="none"
          playsInline
          controls={started}
          className="h-full w-full object-cover"
        />

        {!started && (
          <button
            type="button"
            data-testid="how-to-play-stage-play"
            aria-label="شغّل شرح أكوان"
            onClick={start}
            className="group absolute inset-0 flex items-center justify-center bg-[hsl(var(--brand-navy)/0.28)] transition-colors hover:bg-[hsl(var(--brand-navy)/0.18)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[hsl(var(--brand-gold))]"
          >
            <span
              className={cn(
                "grid size-20 place-items-center rounded-full bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))] transition-transform duration-150 group-hover:scale-105 sm:size-24",
                STICKER.base,
              )}
            >
              <Play
                className="size-9 fill-current ps-1 sm:size-11"
                aria-hidden
              />
            </span>
            <span className="absolute bottom-4 start-4 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-3.5 py-1 text-small font-extrabold text-[hsl(var(--brand-navy))] shadow-[2px_3px_0_hsl(var(--brand-navy))] sm:bottom-6 sm:start-6">
              شرح في 40 ثانية
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
