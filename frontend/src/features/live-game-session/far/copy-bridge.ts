"use client";

import { useEffect } from "react";
import {
  EKSHIFNI_MODE_KEY,
  readEkshifniView,
} from "../match/ekshifni.presentation";
import type { GameplayRuntimeSnapshot } from "../model";
import { useAudioLocked } from "../match/components/countdown-sound";
import { unlockHostSound } from "../match/components/host-sound";
import { watchQuiet } from "../voice/call-quiet";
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
/**
 * اكشفني's open picture and where its numbered regions are, as the room's screen
 * has them. No name and no description: neither is on that screen yet.
 */
export interface CopyBoard {
  runtimeId: string;
  imageIndex: number;
  url: string;
  shapes: Record<
    string,
    { x: number; y: number; width: number; height: number }
  >;
}

export interface CopyState {
  board?: CopyBoard | null;
  audioLocked?: boolean;
  problem?: FarProblem | ViewerClosed | null;
  /** A song, a voice or a video is heard from it now. */
  plays?: boolean;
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
  // The room's TV plays the same clip, and the room's phone hears it. So the
  // call waits for it: the friend has it once, clean, from here.
  useEffect(() => {
    if (!onAPhone()) return;
    tell({ plays: false });
    const stop = watchQuiet((plays) => tell({ plays }));
    return () => {
      stop();
      tell({ plays: false });
    };
  }, []);
}

/** The copy's side: the picture its stage is showing, while it is a question. */
export function useCopyBoard(runtime: GameplayRuntimeSnapshot | undefined) {
  const board = JSON.stringify(boardOf(runtime));
  useEffect(() => tell({ board: JSON.parse(board) }), [board]);
}

function boardOf(
  runtime: GameplayRuntimeSnapshot | undefined,
): CopyBoard | null {
  if (runtime?.mode.key !== EKSHIFNI_MODE_KEY || !runtime.modeState)
    return null;
  const view = readEkshifniView(runtime.modeState);
  const url = view.media?.assets[0]?.url;
  if (view.phase !== "playing" || !url) return null;
  return {
    runtimeId: runtime.runtimeId,
    imageIndex: view.imageIndex,
    url,
    shapes: Object.fromEntries(
      view.regions.flatMap(({ id, shape }) => (shape ? [[id, shape]] : [])),
    ),
  };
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
