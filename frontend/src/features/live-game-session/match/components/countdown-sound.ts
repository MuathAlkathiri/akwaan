"use client";

import { useSyncExternalStore } from "react";
import type { CountdownCue } from "./countdown-urgency";

/**
 * The countdown's sound: short synthesized tones, no media files.
 *
 * The same technique the classic game's answer feedback uses (an oscillator
 * through a gain envelope), so no asset, CDN or media pipeline is involved. It
 * is the room's instrument: the one cue a phone sounds is its own «your-turn»,
 * behind its own switch (`turn-alert.ts`). The room's screen has no switch: its
 * sound is always on (owner decision 2026-12-18), and `host-sound.ts` unlocks
 * it from the first gesture anywhere on the host screen, the waiting room
 * included. An old stored "off" (`akwaan.countdownSound`) is ignored.
 *
 * Nothing here can affect gameplay. A cue that cannot play (no Web Audio, a
 * suspended context, a hidden tab) is simply skipped.
 */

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
 * Whether a gesture on this page (or one before it, per the browser's sticky
 * activation) has unlocked audio. Browsers lock playback again on every load.
 */
let unlocked = false;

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
        // Still locked; the next gesture on the page tries again.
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

// ── Whether the room's audio is unlocked, shared by every cue on the page ──

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Tell every hook on the page that audio was unlocked. */
export function notifyCountdownSoundUnlocked() {
  for (const listener of listeners) listener();
}

/**
 * True until audio is unlocked, so the room can show that a tap is needed
 * (after a refresh mid-Match: a reload locks audio again).
 */
export function useAudioLocked(): boolean {
  return useSyncExternalStore(subscribe, () => !unlocked, () => false);
}

/** Whether the room's cues can sound: always wanted, once unlocked. */
export function useCountdownSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, () => unlocked, () => false);
}

/** Test seam: forget the audio context between tests. */
export function resetCountdownSoundForTests() {
  context = undefined;
  voice = undefined;
  lastCue = undefined;
  unlocked = false;
}
