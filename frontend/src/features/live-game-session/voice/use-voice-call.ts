"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLiveSession } from "../hooks/live-session-context";
import { isOnePlayerASide } from "../hooks/one-player-a-side";
import type { LiveSessionSnapshot } from "../model";
import {
  leaveMic,
  openMic,
  openMicIfAllowed,
  takeMic,
  type OpenedMic,
} from "./call-mic";
import { watchQuiet } from "./call-quiet";
import { RelayedCall, type CallState, type VoiceCall } from "./voice-call";
import type { VoiceChannel, VoiceTo } from "./voice-channel";

/** After a phone gives its microphone back, whether it really did. */
export const MIC_SETTLE_MS = 2_500;
const MIC_TRIES = 3;
/** The relay forgets a voice it has not heard from for 30 seconds. */
const FORGOTTEN_MS = 20_000;
const LEVELS_MS = 400;
const TALKING = 0.02;

export interface RoomVoice {
  /** The line is up; otherwise it is being made. */
  connected: boolean;
  /** `off`: the player may allow it. `blocked`: only the browser's settings can. */
  mic: "asking" | "open" | "off" | "blocked" | "none";
  allowMic: () => void;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  to: VoiceTo;
  setTo: (to: VoiceTo) => void;
  /** There is a side to speak to alone. */
  choosesTo: boolean;
  /** The game has the sound now: silent both ways, for a moment. */
  quiet: boolean;
  /** Who is talking, this player included. */
  talking: ReadonlySet<string>;
  /** The bomb is typed while this is on: listening for it would take the mic. */
  typed: boolean;
}

/** A call the player chose, and may be put out of: of a match with a TV. */
export interface ChosenCall {
  channel: VoiceChannel;
  typed: boolean;
  onEnd: () => void;
}

const VoiceContext = createContext<RoomVoice | undefined>(undefined);
export const RoomVoiceProvider = VoiceContext.Provider;
/** The call of this player's room; nothing where there is none. */
export const useRoomVoice = () => useContext(VoiceContext);

// A player who muted themselves is still muted after a refresh.
const KEPT = { muted: "akwaan.call.muted", to: "akwaan.call.to" } as const;
const keep = (key: string, value: string) => {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // This page's own state still holds.
  }
};
const kept = (key: string) => {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

const NOBODY: ReadonlySet<string> = new Set();

/**
 * The room's call on this player's phone; nothing while it is switched off.
 * It opens by itself, and with no microphone it still hears.
 */
export function useVoiceCall(
  me: LiveSessionSnapshot["participants"][number] | undefined,
  chosen?: ChosenCall,
): RoomVoice | undefined {
  const { snapshot, voice, connectionEpoch } = useLiveSession();
  const channel = chosen?.channel ?? voice;
  const onEnd = useRef(chosen?.onEnd);
  onEnd.current = chosen?.onEnd;
  const id = me?.teamId ? me.id : undefined;
  const room = snapshot?.sessionId;
  const [state, setState] = useState<CallState>("trying");
  const [mic, setMic] = useState<RoomVoice["mic"]>("asking");
  const [muted, setMutedNow] = useState(() => kept(KEPT.muted) === "yes");
  const [to, setToNow] = useState<VoiceTo>(() =>
    // Of this room alone: in the next one there may be no side to speak to.
    room && kept(KEPT.to) === room ? "team" : "all",
  );
  const [quiet, setQuiet] = useState(false);
  const [talking, setTalking] = useState(NOBODY);

  const call = useRef<VoiceCall>();
  const track = useRef<MediaStreamTrack>();
  // What decides who hears this phone, read at once and not after a render.
  const now = useRef({ muted, to, quiet });
  const inCall = state === "connecting" || state === "on";
  const running = Boolean(channel && id) && state !== "off";

  const route = useCallback(() => {
    const { muted: isMuted, to: reach, quiet: isQuiet } = now.current;
    call.current?.speak(isMuted || isQuiet ? null : reach);
    call.current?.hush(isQuiet);
  }, []);

  /** Since when the phone has kept its microphone from the call; 0: it has not. */
  const silentFrom = useRef(0);
  const backAgain = useCallback(() => {
    const from = silentFrom.current;
    silentFrom.current = 0;
    if (from && Date.now() - from > FORGOTTEN_MS) call.current?.restart();
  }, []);

  /** The microphone this phone has from now on, or why it has none. */
  const use = useCallback(
    (opened: OpenedMic) => {
      if (typeof opened === "string") {
        track.current = undefined;
        call.current?.setMic(null);
        setMic(opened === "refused" ? "off" : opened);
        return;
      }
      track.current = opened;
      // The phone may take it for a while (a call, Siri, the answer mic).
      silentFrom.current = 0;
      opened.onmute = opened.onended = () => {
        silentFrom.current ||= Date.now();
      };
      opened.onunmute = backAgain;
      call.current?.setMic(opened);
      route();
      setMic("open");
    },
    [backAgain, route],
  );

  // The microphone: from the tap that joined, or from a permission that stands.
  const wanted = useRef(false);
  useEffect(() => {
    if (!inCall || wanted.current) return;
    wanted.current = true;
    void (takeMic() ?? openMicIfAllowed()).then((opened) => {
      if (wanted.current) use(opened);
      else if (typeof opened !== "string") opened.stop();
    });
  }, [inCall, use]);
  useEffect(() => {
    if (running) return;
    // No call: no microphone.
    wanted.current = false;
    track.current?.stop();
    track.current = undefined;
  }, [running]);
  useEffect(
    () => () => {
      wanted.current = false;
      if (track.current) leaveMic(track.current);
      track.current = undefined;
    },
    [],
  );

  // One call for each connection: the server closes a phone's call with it.
  useEffect(() => {
    if (!channel || !id) {
      // The next one starts from its beginning.
      setState("trying");
      return;
    }
    setState((before) =>
      before === "on" ? "connecting" : before === "off" ? "trying" : before,
    );
    const opened = new RelayedCall(channel, id, (next) => {
      setState(next);
      if (next === "off") onEnd.current?.();
    });
    call.current = opened;
    if (track.current) opened.setMic(track.current);
    route();
    return () => {
      call.current = undefined;
      opened.close();
    };
  }, [channel, id, connectionEpoch, route]);

  /** Did the microphone live through it? If not, it is opened again. */
  const checking = useRef<number>();
  const checkMic = useCallback(
    (tried = 0) => {
      window.clearTimeout(checking.current);
      if (!track.current) return;
      checking.current = window.setTimeout(() => {
        const held = track.current;
        if (!held || document.hidden || now.current.quiet) return;
        if (held.readyState === "live" && !held.muted) return;
        void openMic().then((opened) => {
          if (track.current !== held) {
            if (typeof opened !== "string") opened.stop();
            return;
          }
          // Refused a moment after it was open: the phone is still busy.
          if (typeof opened === "string" && tried < MIC_TRIES) {
            checkMic(tried + 1);
            return;
          }
          const from = silentFrom.current;
          held.stop();
          use(opened);
          silentFrom.current = from;
          backAgain();
          if (typeof opened !== "string") checkMic(tried + 1);
        });
      }, MIC_SETTLE_MS * (tried + 1));
    },
    [backAgain, use],
  );
  useEffect(() => () => window.clearTimeout(checking.current), []);

  useEffect(() => {
    if (!running) return;
    const read = now.current;
    const stop = watchQuiet((next) => {
      read.quiet = next;
      route();
      setQuiet(next);
      // After a clip too: one may have begun before the microphone was looked
      // at. Nothing is opened while it is alive.
      if (!next) checkMic();
    });
    let hiddenFrom = 0;
    const onSight = () => {
      if (document.hidden) {
        hiddenFrom = Date.now();
        return;
      }
      call.current?.wake();
      checkMic();
      if (hiddenFrom && Date.now() - hiddenFrom > FORGOTTEN_MS) {
        call.current?.restart();
      }
      hiddenFrom = 0;
    };
    const wake = () => call.current?.wake();
    document.addEventListener("visibilitychange", onSight);
    window.addEventListener("pageshow", onSight);
    window.addEventListener("pointerup", wake, true);
    window.addEventListener("click", wake, true);
    return () => {
      stop();
      read.quiet = false;
      setQuiet(false);
      document.removeEventListener("visibilitychange", onSight);
      window.removeEventListener("pageshow", onSight);
      window.removeEventListener("pointerup", wake, true);
      window.removeEventListener("click", wake, true);
    };
  }, [checkMic, route, running]);

  useEffect(() => {
    if (state !== "on") {
      setTalking(NOBODY);
      return;
    }
    // A breath between two words is not silence: two looks, not one.
    let before = new Set<string>();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void call.current?.levels().then((levels) => {
        const heard = new Set(
          Object.keys(levels).filter((who) => levels[who]! > TALKING),
        );
        const both = new Set([...heard, ...before]);
        before = heard;
        setTalking((shown) =>
          shown.size === both.size && [...both].every((who) => shown.has(who))
            ? shown
            : both,
        );
      });
    }, LEVELS_MS);
    return () => window.clearInterval(timer);
  }, [state]);

  const setMuted = useCallback(
    (next: boolean) => {
      now.current.muted = next;
      route();
      setMutedNow(next);
      keep(KEPT.muted, next ? "yes" : "no");
    },
    [route],
  );
  const setTo = useCallback(
    (next: VoiceTo) => {
      now.current.to = next;
      route();
      setToNow(next);
      keep(KEPT.to, next === "team" && room ? room : "");
    },
    [room, route],
  );
  const allowMic = useCallback(() => {
    setMic("asking");
    void openMic().then((opened) => {
      if (wanted.current) use(opened);
      else if (typeof opened !== "string") opened.stop();
    });
  }, [use]);

  if (!running || !inCall) return undefined;
  return {
    connected: state === "on",
    mic,
    allowMic,
    muted,
    setMuted,
    to,
    setTo,
    // And while «فريقي بس» is chosen: a mate who left must not turn what this
    // player says into something the rival hears.
    choosesTo: !chosen && (!isOnePlayerASide(snapshot) || to === "team"),
    quiet,
    talking,
    typed: chosen?.typed ?? true,
  };
}
