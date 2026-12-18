"use client";

import { useCallback, useEffect, useRef } from "react";
import type { CountStep } from "../match/components/stage/challenge-count";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";

/**
 * Calls `fire` when `key` changes to a new value. The value the screen first
 * saw is history, not news, so it never fires.
 */
function useFreshKey(key: string | undefined, fire: () => void) {
  const last = useRef(key);
  const fireRef = useRef(fire);
  useEffect(() => {
    fireRef.current = fire;
  });
  useEffect(() => {
    const before = last.current;
    last.current = key;
    if (key && key !== before) fireRef.current();
  }, [key]);
}

/** The last stretch of a clock that ticks. */
const TICK_FROM_SECONDS = 5;

/**
 * «الكومبو»'s sounds on the room's screen: the count's beats, a question
 * opening, right and wrong, the lock when a run's points are kept, the boom
 * when «ورّطوهم» is revealed, and a tick for each of a clock's last five
 * seconds.
 *
 * Each sound is for a change this screen saw happen: a screen that loads in
 * the middle of a run never replays a verdict. Phones never sound
 * (`usePlaySound` is silent off the stage).
 */
export function useComboTvSounds(input: {
  enabled: boolean;
  /** The open question, as a key; absent between questions. */
  questionKey: string | undefined;
  /** A clock is running in front of the room (a question or a decision). */
  clockKey: string | undefined;
  seconds: number | undefined;
  /** When the latest question resolved, and whether it was right. */
  verdict: { at: string; correct: boolean } | undefined;
  /** The run's points were just kept. */
  bankedKey: string | undefined;
  /** «ورّطوهم» is on screen. */
  trapKey: string | undefined;
}): { onCountStep: (step: CountStep) => void } {
  const play = usePlaySound();
  const { enabled } = input;
  const sound = useCallback(
    (name: PlaySoundName, i?: number) => {
      if (enabled) play(name, i);
    },
    [enabled, play],
  );

  useFreshKey(input.questionKey, () => sound("question"));
  const verdictKey = input.verdict
    ? `${input.verdict.at}:${input.verdict.correct ? "right" : "wrong"}`
    : undefined;
  useFreshKey(verdictKey, () =>
    sound(input.verdict?.correct ? "right" : "wrong"),
  );
  useFreshKey(input.bankedKey, () => sound("lock"));
  useFreshKey(input.trapKey, () => sound("boom"));

  // A tick for each of the last five seconds, only when the clock steps.
  const previous = useRef<{ key?: string; seconds?: number }>({});
  const { clockKey, seconds } = input;
  useEffect(() => {
    const before = previous.current;
    previous.current =
      clockKey && seconds !== undefined ? { key: clockKey, seconds } : {};
    if (!clockKey || seconds === undefined) return;
    if (before.key !== clockKey || before.seconds === undefined) return;
    if (seconds >= before.seconds || seconds <= 0) return;
    if (seconds <= TICK_FROM_SECONDS) sound("tick", seconds % 2);
  }, [clockKey, seconds, sound]);

  const onCountStep = useCallback(
    (step: CountStep) => sound("count", step),
    [sound],
  );
  return { onCountStep };
}
