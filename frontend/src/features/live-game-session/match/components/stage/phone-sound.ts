"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";

/**
 * What decides whether a phone may sound the play screens' set.
 *
 * Only in a game with no TV: there the phone is the room's screen, so it
 * sounds what it shows. A phone in a Match with a TV never does. The sounds
 * themselves are `play-sound.ts`; the unlock is `host-sound.ts`.
 */
const PhoneSoundContext = createContext(false);
export const PhoneSoundProvider = PhoneSoundContext.Provider;

/** True on a phone that is its game's own screen. */
export const usePhoneSounds = () => useContext(PhoneSoundContext);

// ── The player's own switch, remembered on this phone ──────────────────────

const STORAGE_KEY = "akwaan.gameSound";
/** This page's choice, used when storage is unavailable. */
let memoryChoice: boolean | undefined;
const choiceListeners = new Set<() => void>();

export function gameSoundOn(): boolean {
  if (memoryChoice !== undefined) return memoryChoice;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribeChoice(listener: () => void) {
  choiceListeners.add(listener);
  return () => choiceListeners.delete(listener);
}

export function useGameSoundPreference(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribeChoice, gameSoundOn, () => true);
  const set = useCallback((next: boolean) => {
    memoryChoice = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // This page's choice above still holds.
    }
    for (const listener of choiceListeners) listener();
  }, []);
  return [on, set];
}

// ── The microphone ─────────────────────────────────────────────────────────

/**
 * Whoever holds this phone's microphone now. While anyone does, the phone
 * sounds nothing: its speaker would be heard as the player's answer.
 */
const micHolders = new Set<object>();
const micListeners = new Set<(open: boolean) => void>();

export const micIsOpen = () => micHolders.size > 0;

/** Say that `holder` has the microphone, or has let it go. */
export function setMicHeld(holder: object, held: boolean) {
  const before = micIsOpen();
  if (held) micHolders.add(holder);
  else micHolders.delete(holder);
  const open = micIsOpen();
  if (open !== before) for (const listener of micListeners) listener(open);
}

export function onMicChange(listener: (open: boolean) => void) {
  micListeners.add(listener);
  return () => {
    micListeners.delete(listener);
  };
}

// ── One sound for one moment ───────────────────────────────────────────────

/**
 * A question arriving is often this phone's turn starting as well. «دورك» and
 * the question's own sound are one moment, so whichever comes second is
 * skipped.
 */
const SAME_MOMENT_MS = 600;
let arrivalSoundedAt = Number.NEGATIVE_INFINITY;

export const arrivalJustSounded = () =>
  Date.now() - arrivalSoundedAt < SAME_MOMENT_MS;
export const noteArrivalSounded = () => {
  arrivalSoundedAt = Date.now();
};

/** Test seam: forget this page's choice, microphone and last arrival. */
export function resetPhoneSoundForTests() {
  memoryChoice = undefined;
  micHolders.clear();
  arrivalSoundedAt = Number.NEGATIVE_INFINITY;
}
