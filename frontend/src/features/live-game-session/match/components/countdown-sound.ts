"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { CountdownCue } from "./countdown-urgency";

/**
 * The countdown's sound: short synthesized tones, no media files.
 *
 * The same technique the classic game's answer feedback uses (an oscillator
 * through a gain envelope), so no asset, CDN or media pipeline is involved. It
 * is the room's instrument: the one cue a phone sounds is its own «your-turn»,
 * behind its own switch (`turn-alert.ts`). It is *on by default* and remembered per device: a device that never chose counts as on,
 * the first gesture on the page unlocks audio for it (browsers require one),
 * and an explicit "off" is honoured and never overridden.
 *
 * Nothing here can affect gameplay. A cue that cannot play (no Web Audio, a
 * suspended context, a hidden tab) is simply skipped.
 */

const STORAGE_KEY = "akwaan.countdownSound";

type Tone = {
  wave: OscillatorType;
  from: number;
  to: number;
  peak: number;
  seconds: number;
};

/** Quiet by design: the room should feel the clock, not be shouted at by it. */
const TONES: Record<CountdownCue, Tone> = {
  warning: { wave: "sine", from: 520, to: 620, peak: 0.05, seconds: 0.22 },
  tick: { wave: "triangle", from: 880, to: 880, peak: 0.045, seconds: 0.09 },
  // Rising and open for a right answer, falling and short for a wrong one, so
  // the two are told apart with eyes on something else.
  "answer-correct": {
    wave: "sine",
    from: 660,
    to: 990,
    peak: 0.07,
    seconds: 0.26,
  },
  "answer-wrong": {
    wave: "triangle",
    from: 400,
    to: 240,
    peak: 0.06,
    seconds: 0.22,
  },
  // The reveal's own cues. Celebrate climbs further than answer-correct and
  // lingers a little longer, so a room that got it right hears a payoff; nobody
  // is a soft, flat sine that marks the moment without judging anyone.
  "answer-celebrate": {
    wave: "sine",
    from: 523,
    to: 1046,
    peak: 0.08,
    seconds: 0.42,
  },
  "answer-nobody": {
    wave: "sine",
    from: 330,
    to: 330,
    peak: 0.04,
    seconds: 0.3,
  },
  "final-tick": {
    wave: "triangle",
    from: 1040,
    to: 1040,
    peak: 0.07,
    seconds: 0.12,
  },
  expired: { wave: "sine", from: 440, to: 220, peak: 0.07, seconds: 0.5 },
  // Louder than the room's cues: a phone speaker, face up on a sofa.
  "your-turn": { wave: "sine", from: 660, to: 880, peak: 0.16, seconds: 0.24 },
};

let context: AudioContext | undefined;
let voice: OscillatorNode | undefined;
let lastCue: { cue: CountdownCue; at: number } | undefined;
/**
 * Whether an explicit gesture on this page has unlocked audio. A stored "on"
 * from an earlier visit is not enough: browsers lock playback again on every
 * load, and showing the switch as on while nothing can sound would be untrue.
 */
let unlocked = false;
/** This page's choice, used when storage is unavailable (private modes, policies). */
let memoryChoice: boolean | undefined;

function audioContextClass(): typeof AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  );
}

/** Create or resume the context. Must run inside a user gesture. */
export function primeCountdownSound(): boolean {
  const Context = audioContextClass();
  if (!Context) return false;
  try {
    context ??= new Context();
    // Not only "suspended": iOS reports "interrupted" after a call.
    if (context.state !== "running") {
      context.resume().catch(() => {
        // Still locked; the switch stays truthful because nothing will sound.
      });
    }
    unlocked = true;
    return true;
  } catch {
    return false;
  }
}

/** Play one cue, replacing any cue still sounding. Never throws. */
export function playCountdownCue(cue: CountdownCue, nowMs = Date.now()) {
  if (!context || context.state !== "running") return false;
  if (typeof document !== "undefined" && document.hidden) return false;
  // Two countdowns on one screen reach the same second together: one cue.
  if (lastCue && lastCue.cue === cue && nowMs - lastCue.at < 400) return false;
  lastCue = { cue, at: nowMs };
  try {
    voice?.stop();
  } catch {
    // Already finished.
  }
  try {
    const tone = TONES[cue];
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime;
    oscillator.type = tone.wave;
    oscillator.frequency.setValueAtTime(tone.from, start);
    if (tone.to !== tone.from) {
      oscillator.frequency.exponentialRampToValueAtTime(
        tone.to,
        start + tone.seconds,
      );
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(tone.peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.seconds);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + tone.seconds + 0.01);
    voice = oscillator;
    return true;
  } catch {
    return false;
  }
}

// ── The per-device preference, shared by every countdown on the page ──────

const listeners = new Set<() => void>();

/** The device's remembered choice — this page's own choice first. */
function readStoredChoice(): boolean {
  if (memoryChoice !== undefined) return memoryChoice;
  try {
    // Missing means the device never chose, which reads as on.
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

/** On only when chosen *and* unlocked by a gesture on this page. */
function readEnabled(): boolean {
  return unlocked && readStoredChoice();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) listener();
}

/**
 * Unlock audio on the first gesture anywhere on the page, unless this device
 * chose off. Sound is on by default, but browsers only allow it after a
 * gesture; waiting for the switch to be pressed would leave a room that never
 * touched it silent. Returns a cleanup for the listeners.
 */
export function primeCountdownSoundOnFirstGesture(): () => void {
  if (typeof window === "undefined") return () => {};
  const remove = () => {
    window.removeEventListener("pointerdown", onGesture);
    window.removeEventListener("keydown", onGesture);
  };
  function onGesture() {
    remove();
    if (!readStoredChoice()) return;
    if (primeCountdownSound()) notify();
  }
  window.addEventListener("pointerdown", onGesture);
  window.addEventListener("keydown", onGesture);
  return remove;
}

/**
 * True while the device wants sound but audio is not yet unlocked, so the room
 * can show a hint that a tap is needed. False once unlocked or chosen off.
 */
export function useAudioLocked(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !unlocked && readStoredChoice(),
    () => false,
  );
}

/** Whether this device wants countdown sound, and a way to change it. */
export function useCountdownSoundPreference(): [
  boolean,
  (on: boolean) => void,
] {
  const enabled = useSyncExternalStore(subscribe, readEnabled, () => false);
  const setEnabled = useCallback((on: boolean) => {
    // Switching on is the gesture that unlocks audio in the browser. Where
    // Web Audio is missing it cannot unlock, and the switch stays off.
    if (on && !primeCountdownSound()) {
      for (const listener of listeners) listener();
      return;
    }
    // Kept in memory first, so a storage-denied browser still honours the
    // choice for this page.
    memoryChoice = on;
    try {
      window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
    } catch {
      // This page's choice above still holds.
    }
    for (const listener of listeners) listener();
  }, []);
  return [enabled, setEnabled];
}

/** Test seam: forget the audio context between tests. */
export function resetCountdownSoundForTests() {
  context = undefined;
  voice = undefined;
  lastCue = undefined;
  unlocked = false;
  memoryChoice = undefined;
}
