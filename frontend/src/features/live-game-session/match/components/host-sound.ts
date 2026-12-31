"use client";

import { useEffect } from "react";
import {
  notifyCountdownSoundUnlocked,
  primeCountdownSound,
} from "./countdown-sound";
import { gameSoundOn, micIsOpen, onMicChange } from "./stage/phone-sound";
import { PlaySound, soundAfterMic } from "./stage/play-sound";

/**
 * The room's sound has no switch (owner decision 2026-12-18): it plays by
 * itself on the host screen. Browsers only let a page sound after a gesture
 * on it, so this unlocks both of the room's sound engines together — the
 * countdown cues (`countdown-sound.ts`) and the stage sounds
 * (`stage/play-sound.ts`) — from any tap or key anywhere on the host screen,
 * from the waiting room to the end of the Match. «ابدأ التحدي» is itself such
 * a tap, so a host who reached the first question never meets a locked room.
 *
 * A page the browser already counts as touched (`userActivation.hasBeenActive`)
 * is unlocked at once. After a refresh it is not, and the room shows «اضغط
 * لتشغيل الأصوات» until the first tap (`question-reveal-layer.tsx`).
 */
export function unlockHostSound(): boolean {
  const countdown = primeCountdownSound();
  const stage = PlaySound.on();
  if (countdown) notifyCountdownSoundUnlocked();
  return countdown || stage;
}

function pageWasTouched(): boolean {
  if (typeof navigator === "undefined") return false;
  const activation = (
    navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }
  ).userActivation;
  return activation?.hasBeenActive === true;
}

/** Mount once on the host screen; keeps listening for the whole Match. */
export function useHostSoundUnlock() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pageWasTouched()) unlockHostSound();
    // Every gesture, not only the first: it also resumes a context the system
    // suspended later (iOS after a call), and costs nothing once running.
    const onGesture = () => {
      unlockHostSound();
    };
    window.addEventListener("pointerdown", onGesture, true);
    window.addEventListener("keydown", onGesture, true);
    return () => {
      window.removeEventListener("pointerdown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
    };
  }, []);
}

/**
 * The same unlock on a phone that is its game's own screen.
 *
 * A finger going *down* does not unlock an iPhone, so it listens for the end of
 * the touch. Every tap counts, not only the first: an iPhone stops the sound
 * for a call, for the background and sometimes for its own microphone, and the
 * next tap brings it back. While the microphone is open nothing sounds, and
 * whatever still was is cut off.
 */
export function usePhoneSoundUnlock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const unlock = () => {
      if (gameSoundOn() && !micIsOpen()) unlockHostSound();
    };
    if (pageWasTouched()) unlock();
    const back = () => {
      if (!document.hidden && gameSoundOn() && !micIsOpen()) {
        void PlaySound.wake();
      }
    };
    const gestures = ["pointerup", "click", "keydown"] as const;
    for (const gesture of gestures) {
      window.addEventListener(gesture, unlock, true);
    }
    document.addEventListener("visibilitychange", back);
    window.addEventListener("pageshow", back);
    const stopMic = onMicChange((open) => {
      if (open) PlaySound.hush();
      else void soundAfterMic();
    });
    return () => {
      for (const gesture of gestures) {
        window.removeEventListener(gesture, unlock, true);
      }
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("pageshow", back);
      stopMic();
    };
  }, [active]);
}
