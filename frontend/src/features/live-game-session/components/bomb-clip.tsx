"use client";

import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BombClipState } from "../hooks/use-bomb-clip";
import styles from "./bomb-look.module.css";

/** How tall each bar stands, of the full height: a short burst of sound. */
const BARS = [34, 58, 82, 48, 100, 66, 90, 42, 74, 52, 30];

/**
 * A sound question's place on the room's screen: bars that move while the clip
 * plays and stand still after it. There is nothing to press, unless this
 * browser wants one tap before it lets the page sound.
 */
export function BombClip({
  state,
  playing,
  onUnlock,
}: {
  state: BombClipState | undefined;
  playing: boolean;
  onUnlock: () => void;
}) {
  return (
    <div
      data-testid="bomb-clip"
      data-playing={playing}
      className="flex min-h-[200px] w-full flex-col items-center justify-center gap-6 rounded-[26px] bg-[var(--look-cream)] p-8 text-[color:var(--look-ink)]"
    >
      <div
        aria-hidden
        dir="ltr"
        className="flex h-[120px] items-center justify-center gap-[10px]"
      >
        {BARS.map((height, index) => (
          <span
            key={index}
            className={cn(
              "block w-[14px] rounded-full bg-[var(--look-purple)]",
              playing ? styles.clipBar : "opacity-40",
            )}
            style={{
              height: `${height}%`,
              animationDelay: `${-index * 130}ms`,
            }}
          />
        ))}
      </div>
      {state === "blocked" && (
        <button
          type="button"
          onClick={onUnlock}
          className="flex min-h-[52px] items-center gap-2 rounded-full bg-[var(--look-gold)] px-6 font-play text-[20px] font-bold"
        >
          <Volume2 className="size-6" aria-hidden />
          شغّل الصوت
        </button>
      )}
      {state === "failed" && (
        <p role="status" className="m-0 text-center text-[20px] font-medium">
          الصوت ما اشتغل، تخطّوا السؤال.
        </p>
      )}
    </div>
  );
}
