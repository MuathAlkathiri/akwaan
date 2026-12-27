"use client";

import { useCallback, useEffect, useRef } from "react";
import type { CountStep } from "../match/components/stage/challenge-count";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";

/** The last stretch that ticks twice a second. */
const DOUBLE_TICK_FROM_SECONDS = 3;

/**
 * «القنبلة»'s sounds on the room's screen: the count's beats, a tick for each
 * second of the holder's clock (two a second in the last three), a wrong try,
 * how a question closed (right, or skipped), and the boom.
 *
 * Every sound is for a change this screen saw: a screen that loads mid-turn
 * joins the clock from where it is and never replays a verdict or the boom.
 * Phones never sound: `usePlaySound` is silent off the stage.
 */
export function useBombTvSounds(input: {
  enabled: boolean;
  /** The clock is running on a question in front of the room. */
  ticking: boolean;
  /** Which team's clock: a handoff is first sight, not a step. */
  clockKey: string | undefined;
  seconds: number;
  /** An audio question keeps the ticks off, so they never talk over it. */
  audioItem: boolean;
  /** The revision of the latest wrong try, if any. */
  wrongRevision: number | undefined;
  /**
   * The question whose answer is in the box right now: when it closed, and
   * whether it was right. Undefined whenever no answer is on screen.
   */
  closed: { at: string; right: boolean } | undefined;
  boom: boolean;
}): { onCountStep: (step: CountStep) => void } {
  const play = usePlaySound();
  const { enabled } = input;
  const sound = useCallback(
    (name: PlaySoundName, i?: number) => {
      if (enabled) play(name, i);
    },
    [enabled, play],
  );

  const timers = useRef<number[]>([]);
  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer);
    },
    [],
  );

  const { ticking, clockKey, seconds, audioItem } = input;
  // Whether this screen has watched any play yet: verdicts that arrive with
  // the first snapshot it ever saw are history, not news.
  const seen = useRef(false);
  useEffect(() => {
    if (ticking) seen.current = true;
  }, [ticking]);

  // A tick for each second the clock steps down. Only steps are heard.
  const previous = useRef<{ key?: string; seconds?: number }>({});
  useEffect(() => {
    const before = previous.current;
    previous.current = ticking
      ? { ...(clockKey ? { key: clockKey } : {}), seconds }
      : {};
    if (!ticking || audioItem) return;
    if (before.key !== clockKey || before.seconds === undefined) return;
    if (seconds >= before.seconds || seconds <= 0) return;
    sound("tick", seconds % 2);
    if (seconds <= DOUBLE_TICK_FROM_SECONDS) {
      timers.current.push(
        window.setTimeout(() => sound("tick", (seconds + 1) % 2), 500),
      );
    }
  }, [ticking, clockKey, seconds, audioItem, sound]);

  // A wrong try, once, when it is new to this screen.
  const lastWrong = useRef(input.wrongRevision);
  const { wrongRevision } = input;
  useEffect(() => {
    const before = lastWrong.current;
    lastWrong.current = wrongRevision;
    if (
      wrongRevision !== undefined &&
      wrongRevision !== before &&
      seen.current
    ) {
      sound("wrong");
    }
  }, [wrongRevision, sound]);

  // How a question closed, once, as its answer appears. The right sound is the
  // short one: it ends inside the beat, before the next question.
  const lastClosed = useRef(input.closed?.at);
  const closedAt = input.closed?.at;
  const right = input.closed?.right;
  useEffect(() => {
    if (!closedAt || closedAt === lastClosed.current) return;
    lastClosed.current = closedAt;
    if (!seen.current) return;
    if (right) sound("right", 1);
    else sound("skip");
  }, [closedAt, right, sound]);

  // The boom, once, only for a screen that watched the clock run.
  const boomed = useRef(input.boom);
  const { boom } = input;
  useEffect(() => {
    const before = boomed.current;
    boomed.current = boom;
    if (boom && !before && seen.current) sound("boom");
  }, [boom, sound]);

  const onCountStep = useCallback(
    (step: CountStep) => sound("count", step),
    [sound],
  );
  return { onCountStep };
}
