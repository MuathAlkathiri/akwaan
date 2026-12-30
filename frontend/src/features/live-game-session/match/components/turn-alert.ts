"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { playCountdownCue, primeCountdownSound } from "./countdown-sound";
import type { MobilePhase } from "./mobile-gameplay-shell";
import {
  arrivalJustSounded,
  micIsOpen,
  noteArrivalSounded,
} from "./stage/phone-sound";

/**
 * «دورك» — the phone calling its player back when there is something to press.
 *
 * Eyes are on the television, so the phone has to ask for them: a flash in the
 * team's colour, one short tone and a vibration where the phone has one. The
 * sound and the vibration answer to one per-device switch, «تنبيه دوري», on
 * until the player turns it off; the flash always shows, because it disturbs
 * nobody else.
 *
 * Presentation only. A cue that cannot play is skipped, never an error.
 */

const STORAGE_KEY = "akwaan.turnAlert";
const VIBRATION = [120, 60, 120];

/** This page's choice, used when storage is unavailable (private modes, policies). */
let memoryChoice: boolean | undefined;
const listeners = new Set<() => void>();

function readTurnAlert(): boolean {
  if (memoryChoice !== undefined) return memoryChoice;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether this phone sounds and vibrates on its turn, and a way to change it. */
export function useTurnAlertPreference(): [boolean, (on: boolean) => void] {
  const enabled = useSyncExternalStore(subscribe, readTurnAlert, () => true);
  const setEnabled = useCallback((on: boolean) => {
    memoryChoice = on;
    try {
      window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
    } catch {
      // This page's choice above still holds.
    }
    if (on) primeCountdownSound();
    for (const listener of listeners) listener();
  }, []);
  return [enabled, setEnabled];
}

function vibrate() {
  try {
    // iPhones have no vibration on the web; the tone and the flash carry it.
    navigator.vibrate?.(VIBRATION);
  } catch {
    // A browser that refuses is the same as one that cannot.
  }
}

/**
 * Counts the turns that have started on this phone, sounding each one once.
 *
 * Only the move *into* `action` is a turn: the same phase arriving again in a
 * later snapshot is not, and neither is the first phase a page sees — a refresh
 * in the middle of a turn is a player already looking at their phone.
 *
 * `ownScreen` is a phone in a game with no TV, which sounds the game too: the
 * tone gives way to a question that has just sounded, and to an open mic.
 */
export function useTurnCue(
  phase: MobilePhase | undefined,
  ownScreen = false,
): number {
  const previous = useRef<MobilePhase>();
  const [turns, setTurns] = useState(0);

  useEffect(() => {
    if (!phase) return;
    const before = previous.current;
    previous.current = phase;
    if (phase !== "action" || before === undefined || before === "action") {
      return;
    }
    setTurns((count) => count + 1);
    if (!readTurnAlert()) return;
    if (!ownScreen) playCountdownCue("your-turn");
    else if (!micIsOpen() && !arrivalJustSounded()) {
      if (playCountdownCue("your-turn")) noteArrivalSounded();
    }
    vibrate();
  }, [phase, ownScreen]);

  return turns;
}

/**
 * Keeps audio unlocked while the phone is in a player's hand. Every tap counts,
 * not only the first: iOS locks the audio again after a call or a long sleep.
 * `pointerup` and `click`, because a touch going *down* does not unlock it.
 */
export function usePrimeTurnSound(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prime = () => {
      if (readTurnAlert()) primeCountdownSound();
    };
    const gestures = ["pointerup", "click", "keydown"] as const;
    for (const gesture of gestures) window.addEventListener(gesture, prime);
    return () => {
      for (const gesture of gestures)
        window.removeEventListener(gesture, prime);
    };
  }, [active]);
}

/** Test seam: forget this page's choice between tests. */
export function resetTurnAlertForTests() {
  memoryChoice = undefined;
}
