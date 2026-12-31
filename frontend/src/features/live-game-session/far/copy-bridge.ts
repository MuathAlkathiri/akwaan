"use client";

import { useEffect } from "react";
import { useAudioLocked } from "../match/components/countdown-sound";
import { unlockHostSound } from "../match/components/host-sound";
import type { ViewerClosed } from "../realtime/live-session-socket";
import { holdPageCues, setPageMuted } from "./page-sound";
import type { FarProblem } from "./use-watched-room";

/**
 * What passes between a far player's phone page and the TV's copy standing in
 * it. The two are one site, so the page calls the copy directly: a browser lets
 * a page sound only from inside the tap itself. Nothing here reaches the Match.
 */
export interface CopyControls {
  /** Called from a tap on the phone: the copy may sound from now on. */
  unlock: () => void;
  mute: (muted: boolean) => void;
  /** The phone's microphone is open. */
  holdCues: (held: boolean) => void;
}

/** What the copy tells the page it stands in. */
export interface CopyState {
  audioLocked?: boolean;
  problem?: FarProblem | ViewerClosed | null;
}

const FROM_COPY = "akwaan:copy";
type CopyWindow = Window & { akwaanCopy?: CopyControls };

/** Whether this copy stands inside a phone's page and not on a screen. */
export function onAPhone(): boolean {
  return typeof window !== "undefined" && window.parent !== window;
}

function tell(state: CopyState) {
  if (!onAPhone()) return;
  window.parent.postMessage(
    { from: FROM_COPY, ...state },
    window.location.origin,
  );
}

/** The copy's side: takes the phone's taps, and says whether it can sound. */
export function useCopyBridge() {
  const audioLocked = useAudioLocked();
  useEffect(() => {
    if (!onAPhone()) return;
    const own = window as CopyWindow;
    own.akwaanCopy = {
      unlock: () => void unlockHostSound(),
      mute: setPageMuted,
      holdCues: holdPageCues,
    };
    tell({ problem: null });
    return () => {
      delete own.akwaanCopy;
    };
  }, []);
  useEffect(() => tell({ audioLocked }), [audioLocked]);
}

/** Why there is no copy, said to the page around it. */
export function useCopyProblem(problem: FarProblem | ViewerClosed | undefined) {
  useEffect(() => {
    if (problem) tell({ problem });
  }, [problem]);
}

/** The page's side: the controls of the copy in `frame`, once it is up. */
export function copyControls(
  frame: HTMLIFrameElement | null,
): CopyControls | undefined {
  try {
    return (frame?.contentWindow as CopyWindow | null | undefined)?.akwaanCopy;
  } catch {
    return undefined;
  }
}

/** What the copy in `frame` says; anything else the window hears is dropped. */
export function onCopyState(
  frame: () => HTMLIFrameElement | null,
  listener: (state: CopyState) => void,
) {
  const hear = (event: MessageEvent) => {
    if (
      event.origin !== window.location.origin ||
      event.source !== frame()?.contentWindow ||
      (event.data as { from?: unknown } | null)?.from !== FROM_COPY
    ) {
      return;
    }
    listener(event.data as CopyState);
  };
  window.addEventListener("message", hear);
  return () => window.removeEventListener("message", hear);
}
