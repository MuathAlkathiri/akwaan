"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

const VIDEO_SRC = "/video/how-to-play-v2.mp4";
/**
 * The video's own first frame (ffmpeg at 0s, 1280px). Being the first frame,
 * pressing play continues the picture already on screen instead of swapping
 * a card for a grey loading box. A new film gets a new file name, so browsers
 * do not keep playing the cached old one.
 */
const POSTER_SRC = "/video/how-to-play-v2-poster.jpg";

/**
 * The explainer video under one play button.
 *
 * It is mounted from the start with its poster, and only its data waits for
 * the click (`preload="none"`), so the stage never shows an empty or
 * half-styled box: before play it is the poster, while the first second
 * buffers it is still the poster, and then it is the video.
 */
export function HowToPlayVideo({ className }: { className?: string }) {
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
    <div
      data-testid="how-to-play-stage"
      className={cn(
        "relative aspect-video w-full overflow-hidden rounded-[18px] bg-[#141417] sm:rounded-[24px]",
        className,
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
          className="group absolute inset-0 grid place-items-center bg-[#0e0c22]/30 transition-colors hover:bg-[#0e0c22]/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--look-gold)]"
        >
          <span className="grid aspect-square w-[clamp(72px,9vw,112px)] place-items-center rounded-full bg-[var(--look-gold)] text-[color:var(--look-ink)] transition-transform duration-150 group-hover:scale-105 motion-reduce:transform-none">
            <Play className="ms-[8%] size-[42%] fill-current" aria-hidden />
          </span>
          <span className="absolute inset-x-0 bottom-3 text-center text-small font-bold text-white [text-shadow:0_1px_6px_#0e0c22] sm:bottom-4">
            شرح في 3 دقايق
          </span>
        </button>
      )}
    </div>
  );
}
