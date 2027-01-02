"use client";

import { useEffect, useRef } from "react";
import { useBoundedAudio } from "@/features/live-game-session/hooks/use-bounded-audio";
import { seconds } from "./results";

/** A clip this site already serves to everybody, in the game's guide. */
const SONG = "/tutorial-media/first-note/ala-baly-intro-15s.m4a";
const SONG_SECONDS = 8;
/** A phone that never starts the song must not hold the page. */
const SONG_LIMIT_MS = (SONG_SECONDS + 7) * 1_000;

export interface SongReport {
  /** Absent when the player stopped it. */
  ok?: boolean;
  note: string;
}

/**
 * The game's own song player, standing ready so a tap can start it at once: an
 * iPhone plays a sound only from inside the tap.
 */
export function useSongTest() {
  const ref = useBoundedAudio({
    src: SONG,
    seconds: SONG_SECONDS,
    autoStart: false,
  });
  const stop = useRef<() => void>();
  useEffect(() => () => stop.current?.(), []);

  const play = () =>
    new Promise<SongReport>((resolve) => {
      const element = ref.current!;
      const startedAt = Date.now();
      let problem: string | undefined;
      let stopped = false;
      // Read while it plays: the player moves the needle when it stops.
      let played = 0;
      const follow = () => {
        played = Math.max(played, element.currentTime);
      };
      const end = () => {
        window.clearTimeout(limit);
        element.removeEventListener("pause", end);
        element.removeEventListener("timeupdate", follow);
        stop.current = undefined;
        element.pause();
        resolve({
          ...(stopped ? {} : { ok: !problem && played >= SONG_SECONDS - 0.5 }),
          note: [
            stopped ? "وقّفتها" : problem,
            `اشتغل ${seconds(played * 1_000)} في ${seconds(Date.now() - startedAt)}`,
          ]
            .filter(Boolean)
            .join("، "),
        });
      };
      const limit = window.setTimeout(() => {
        problem = "ما خلص";
        end();
      }, SONG_LIMIT_MS);
      stop.current = () => {
        stopped = true;
        follow();
        end();
      };
      element.addEventListener("timeupdate", follow);
      element.currentTime = 0;
      element.play().then(
        () => element.addEventListener("pause", end),
        (error: Error) => {
          problem = error.name;
          end();
        },
      );
    });

  const player = <audio ref={ref} src={SONG} preload="auto" playsInline />;
  return { play, stop: () => stop.current?.(), player };
}
