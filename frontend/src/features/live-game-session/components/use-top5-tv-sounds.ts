"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePlaySound } from "../match/components/stage/play-sound";
import { TOP5_TICK_FROM_SECONDS } from "./top5-view-model";

/**
 * «أفضل 5»'s sounds on the room's screen, each tied to a change this screen
 * saw: the 3-2-1 count before the first card («count», through
 * `onCountStep`), a card dealt («question»), a decision landing («lock»), and the last
 * five seconds of a card («tick»). A screen that loads mid-card does not
 * replay the card's arrival or a decision made before it was watching.
 * Phones never sound: `usePlaySound` is silent off the stage.
 */
export function useTop5TvSounds(input: {
  enabled: boolean;
  /** The card on screen, keyed so a new card is a new key. */
  cardKey: string | undefined;
  /** The card was dealt recently enough for its arrival to be news. */
  cardFresh: boolean;
  /** How many cards have been decided. */
  decided: number;
  seconds: number | undefined;
  /** The card's clock is running on screen (not during the slip). */
  ticking: boolean;
}): { onCountStep: (step: 0 | 1 | 2 | 3) => void } {
  const play = usePlaySound();
  const { enabled, cardKey, cardFresh, decided, seconds, ticking } = input;

  const dealt = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!enabled || !cardKey || dealt.current === cardKey) return;
    dealt.current = cardKey;
    if (cardFresh) play("question");
  }, [enabled, cardKey, cardFresh, play]);

  const seenDecided = useRef<number | undefined>(undefined);
  useEffect(() => {
    const before = seenDecided.current;
    seenDecided.current = decided;
    if (!enabled || before === undefined || decided <= before) return;
    play("lock");
  }, [enabled, decided, play]);

  const lastSecond = useRef<number | undefined>(undefined);
  useEffect(() => {
    const before = lastSecond.current;
    lastSecond.current = ticking ? seconds : undefined;
    if (!enabled || !ticking || seconds === undefined) return;
    if (before === undefined || seconds >= before) return;
    if (seconds > 0 && seconds <= TOP5_TICK_FROM_SECONDS) {
      play("tick", seconds % 2);
    }
  }, [enabled, ticking, seconds, play]);

  const onCountStep = useCallback(
    (step: 0 | 1 | 2 | 3) => {
      if (enabled) play("count", step);
    },
    [enabled, play],
  );
  return { onCountStep };
}
