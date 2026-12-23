"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  usePlaySound,
  type PlaySoundName,
} from "../match/components/stage/play-sound";

/** How recently a question must have opened for its arrival to sound. */
const QUESTION_FRESH_MS = 2_500;
/** The last stretch that ticks: one tick a second, two in the last three. */
const TICK_FROM_SECONDS = 10;
const DOUBLE_TICK_FROM_SECONDS = 3;

/**
 * «اقرأ خصمك»'s sounds on the room's screen, each tied to what the screen is
 * showing at that moment: the count's beats, a new question, a team locking
 * in, the last ten seconds, time up, and the answer's verdict at the reveal.
 *
 * Every sound is for a change this screen *saw*. A screen that loads in the
 * middle of a question does not replay its arrival, its locks or its verdict;
 * it only joins the clock from where it is. Phones never get here: the hook
 * plays through `usePlaySound`, which is silent off the stage.
 */
export function useRyoTvSounds(input: {
  enabled: boolean;
  interactionId: string | undefined;
  /** The question is on screen (not the count, not the barrier). */
  questionVisible: boolean;
  visibleFromMs: number | undefined;
  serverNowMs: number;
  answerLocked: boolean;
  decisionLocked: boolean;
  seconds: number | undefined;
  /** Still answering: the window is open and nothing is resolved. */
  collecting: boolean;
  /** An audio question keeps the ticks off, so they never talk over the clip. */
  audioItem: boolean;
  /** The resolved outcome, once the reveal is on screen. */
  outcome: { interactionId: string; correct: boolean } | undefined;
  /** What was last stamped on the screen: the reader's word, or the secret. */
  stamp?: string | undefined;
}): { onCountStep: (step: 0 | 1 | 2 | 3) => void } {
  const play = usePlaySound();
  const enabled = input.enabled;
  const sound = useCallback(
    (name: PlaySoundName, i?: number) => {
      if (enabled) play(name, i);
    },
    [enabled, play],
  );

  // A new question, once, when it is fresh.
  const questionSounded = useRef<string | undefined>(undefined);
  const {
    interactionId,
    questionVisible,
    visibleFromMs,
    serverNowMs,
  } = input;
  const fresh =
    visibleFromMs === undefined || serverNowMs - visibleFromMs < QUESTION_FRESH_MS;
  useEffect(() => {
    if (!interactionId || !questionVisible) return;
    if (questionSounded.current === interactionId) return;
    questionSounded.current = interactionId;
    if (fresh) sound("question");
  }, [interactionId, questionVisible, fresh, sound]);

  // A team locking in: only a change seen on this screen.
  const locks = useRef<{ id?: string; answer: boolean; decision: boolean }>({
    answer: false,
    decision: false,
  });
  useEffect(() => {
    const before = locks.current;
    const sameItem = before.id === interactionId;
    locks.current = {
      ...(interactionId ? { id: interactionId } : {}),
      answer: input.answerLocked,
      decision: input.decisionLocked,
    };
    if (!sameItem) return;
    if (
      (input.answerLocked && !before.answer) ||
      (input.decisionLocked && !before.decision)
    ) {
      sound("lock");
    }
  }, [interactionId, input.answerLocked, input.decisionLocked, sound]);

  // The last ten seconds, and time up. Only steps down are heard.
  const previousSeconds = useRef<number | undefined>(undefined);
  const timers = useRef<number[]>([]);
  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer);
    },
    [],
  );
  const { seconds, collecting, audioItem } = input;
  useEffect(() => {
    const before = previousSeconds.current;
    previousSeconds.current = collecting && questionVisible ? seconds : undefined;
    if (!collecting || !questionVisible || seconds === undefined) return;
    if (before === undefined || seconds >= before) return;
    if (seconds === 0) {
      sound("timeup");
      return;
    }
    if (audioItem || seconds > TICK_FROM_SECONDS) return;
    sound("tick", seconds % 2);
    if (seconds <= DOUBLE_TICK_FROM_SECONDS) {
      timers.current.push(
        window.setTimeout(() => sound("tick", (seconds + 1) % 2), 500),
      );
    }
  }, [seconds, collecting, questionVisible, audioItem, sound]);

  // The verdict, for a question this screen watched being answered.
  const watched = useRef(new Set<string>());
  const verdictSounded = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (interactionId && collecting) watched.current.add(interactionId);
  }, [interactionId, collecting]);
  const outcome = input.outcome;
  useEffect(() => {
    if (!outcome) return;
    if (verdictSounded.current === outcome.interactionId) return;
    if (!watched.current.has(outcome.interactionId)) return;
    verdictSounded.current = outcome.interactionId;
    sound(outcome.correct ? "right" : "wrong");
  }, [outcome, sound]);

  // A word stamped, or turned over in front of everyone: only a change seen.
  const stamped = useRef<{ id?: string; stamp?: string }>({});
  const { stamp } = input;
  useEffect(() => {
    const before = stamped.current;
    stamped.current = {
      ...(interactionId ? { id: interactionId } : {}),
      ...(stamp ? { stamp } : {}),
    };
    if (!stamp || before.id !== interactionId || before.stamp === stamp) return;
    sound("tap");
  }, [interactionId, stamp, sound]);

  const onCountStep = useCallback(
    (step: 0 | 1 | 2 | 3) => sound("count", step),
    [sound],
  );
  return { onCountStep };
}
