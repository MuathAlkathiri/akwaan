"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePlaySound } from "../match/components/stage/play-sound";
import type { Top5TrapsPlay } from "./top5-traps-view-model";

/** The last stretch of a window that ticks. */
const TICK_FROM_SECONDS = 5;

/**
 * «ازرعوا الفخ»'s sounds, each tied to a change this screen saw: the count, a
 * topic's names, a team's traps going down, a name held back, and what it was —
 * right, wrong, or the trap's bite and the laugh after it. A screen that loads
 * in the middle replays nothing.
 */
export function useTop5TrapsSounds({
  enabled,
  play: state,
  counting,
  seconds,
  ticking,
}: {
  enabled: boolean;
  play: Top5TrapsPlay;
  counting: boolean;
  seconds: number | undefined;
  /** This screen shows the running window as its own. */
  ticking: boolean;
}): { onCountStep: (step: 0 | 1 | 2 | 3) => void } {
  const sound = usePlaySound();
  const { phase, topicIndex, opening } = state;
  const kind = opening?.kind;

  const moment = `${topicIndex}:${counting ? "count" : phase}:${opening?.entryId ?? ""}`;
  const seen = useRef<string | undefined>(undefined);
  useEffect(() => {
    const before = seen.current;
    seen.current = moment;
    if (!enabled || before === undefined || before === moment || counting) {
      return;
    }
    if (phase === "planting") sound("question");
    else if (phase === "suspense") sound("roll");
    else if (phase === "topic-end") sound("title");
    else if (phase === "reveal") {
      if (kind === "real") sound("right", 1);
      else if (kind === "wrong") sound("wrong");
      else {
        sound("trap");
        sound("laugh");
      }
    }
  }, [enabled, moment, counting, phase, kind, sound]);

  const planted = state.plantedTeamIds.length;
  const seenPlanted = useRef<number | undefined>(undefined);
  useEffect(() => {
    const before = seenPlanted.current;
    seenPlanted.current = planted;
    if (enabled && before !== undefined && planted > before) sound("lock");
  }, [enabled, planted, sound]);

  const lastSecond = useRef<number | undefined>(undefined);
  useEffect(() => {
    const before = lastSecond.current;
    lastSecond.current = ticking ? seconds : undefined;
    if (!enabled || !ticking || seconds === undefined) return;
    if (before === undefined || seconds >= before) return;
    if (seconds > 0 && seconds <= TICK_FROM_SECONDS) sound("tick", seconds % 2);
  }, [enabled, ticking, seconds, sound]);

  const onCountStep = useCallback(
    (step: 0 | 1 | 2 | 3) => {
      if (enabled) sound("count", step);
    },
    [enabled, sound],
  );
  return { onCountStep };
}
