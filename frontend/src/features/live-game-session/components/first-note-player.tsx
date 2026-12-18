"use client";

import { useEffect, useState, type RefObject } from "react";
import { Pause, Play } from "lucide-react";

/** «0:07» */
const clockLabel = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/**
 * The shared screen's player for a First Note clip.
 *
 * The browser's own controls read their length from the file, and some Masters
 * are full four-minute tracks: the bar promised a song the room may hear only a
 * few seconds of. This one is as long as the clip the team bought. It only
 * starts, pauses and shows — where the clip ends is `useBoundedAudio`'s.
 */
export function FirstNotePlayer({
  audioRef,
  src,
  seconds,
}: {
  audioRef: RefObject<HTMLAudioElement>;
  src: string;
  /** How much of the Master may play; also the length the bar shows. */
  seconds: number;
}) {
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);

  useEffect(() => {
    setPosition(0);
  }, [src, seconds]);

  const toggle = () => {
    const element = audioRef.current;
    if (!element) return;
    if (playing) {
      element.pause();
      return;
    }
    try {
      void element.play()?.catch(() => setPlaying(false));
    } catch {
      /* playback unavailable in this environment */
    }
  };

  const shown = Math.min(position, seconds);
  return (
    <div className="flex w-full max-w-md items-center gap-3" dir="ltr">
      <audio
        ref={audioRef}
        preload="auto"
        // One canonical Master, identical for every bid and for the steal. Only
        // how far it is allowed to run changes.
        src={src}
        data-clip-seconds={seconds}
        data-testid="first-note-audio"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        className="hidden"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "إيقاف المقطع" : "تشغيل المقطع"}
        data-testid="first-note-play"
        className="grid size-12 flex-none place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white text-[hsl(var(--brand-navy))]"
      >
        {playing ? (
          <Pause className="size-5" aria-hidden />
        ) : (
          <Play className="size-5 fill-current" aria-hidden />
        )}
      </button>
      <input
        type="range"
        min={0}
        max={seconds}
        step={0.1}
        value={shown}
        onChange={(event) => {
          const element = audioRef.current;
          if (!element) return;
          element.currentTime = Number(event.target.value);
          setPosition(element.currentTime);
        }}
        aria-label="تقدّم المقطع"
        data-testid="first-note-progress"
        className="h-4 min-w-0 flex-1 accent-[hsl(var(--brand-gold))]"
      />
      <span
        data-testid="first-note-clock"
        className="akwaan-numeral flex-none text-body font-bold"
      >
        <bdi dir="ltr">
          {clockLabel(shown)} / {clockLabel(seconds)}
        </bdi>
      </span>
    </div>
  );
}
