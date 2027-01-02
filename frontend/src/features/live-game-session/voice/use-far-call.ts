"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useFarSeat } from "../far/far-seat";
import { useLiveSession } from "../hooks/live-session-context";
import { useScreenAwake } from "../hooks/use-screen-awake";
import type { LiveSessionSnapshot } from "../model";
import { askMicForCall, dropMic } from "./call-mic";
import type { ChosenCall } from "./use-voice-call";
import type { FarCallState } from "./voice-channel";

/** Until this socket is subscribed, the server refuses. */
const ASK_AGAIN_MS = 600;
const ASK_TRIES = 20;
/** Pressed in this room: a refresh comes back to the call it was in. */
const KEPT = "akwaan.call.far";

const kept = () => {
  try {
    return window.sessionStorage.getItem(KEPT);
  } catch {
    return null;
  }
};
const keep = (room: string) => {
  try {
    window.sessionStorage.setItem(KEPT, room);
  } catch {
    // This page's own state still holds.
  }
};

/** The call of a match with a TV, as this phone may use it. */
export interface FarCall {
  /** This player is the far friend; otherwise the phone would be the room's. */
  far: boolean;
  /** Whose phone is the room's one in the call; absent while there is none. */
  roomPhone?: string;
  /** This player asked to be in it. */
  pressed: boolean;
  enter: () => void;
  leave: () => void;
  /** For `useVoiceCall`, while this phone should be in the call. */
  chosen?: ChosenCall;
}

/**
 * The call between a match with a TV and its friend who is far away. Nothing
 * where the server has none: while no far friend plays, and while it is off.
 *
 * Nobody is put in it without pressing. A phone that pressed comes back by
 * itself after a lost network, but only a press takes the room's place from
 * another phone.
 */
export function useFarCall(
  me: LiveSessionSnapshot["participants"][number] | undefined,
): FarCall | undefined {
  const { snapshot, voice, connectionEpoch } = useLiveSession();
  const room = snapshot?.sessionId;
  const id = me?.teamId ? me.id : undefined;
  const token = useFarSeat(room)?.token;
  const [state, setState] = useState<FarCallState>({ open: false });
  const [far, setFar] = useState(false);
  const [pressedIn, setPressedIn] = useState(kept);
  const pressed = room !== undefined && pressedIn === room;

  const now = useRef({ state, id, players: snapshot?.participants });
  now.current = {
    state: now.current.state,
    id,
    players: snapshot?.participants,
  };
  /** The next time this phone joins is a press, and not a return. */
  const takes = useRef(false);

  useEffect(() => {
    if (!voice?.room || !id) return;
    const { room: ask, listenRoom } = voice;
    let timer: number | undefined;
    let left = false;
    const set = (next: FarCallState) => {
      now.current.state = next;
      setState(next);
    };
    const stop = listenRoom?.(({ open, phone }) =>
      set({ open, ...(phone ? { phone } : {}) }),
    );
    const begin = async (tried: number) => {
      const answer = await ask(token);
      if (left) return;
      if (answer.ok) {
        setFar(answer.far);
        set({
          open: answer.open,
          ...(answer.phone ? { phone: answer.phone } : {}),
        });
      } else if (answer.code === "VOICE_OFF") {
        set({ open: false });
      } else if (tried < ASK_TRIES) {
        timer = window.setTimeout(() => void begin(tried + 1), ASK_AGAIN_MS);
      }
    };
    void begin(1);
    return () => {
      left = true;
      window.clearTimeout(timer);
      stop?.();
    };
  }, [connectionEpoch, id, token, voice]);

  const press = useCallback((next: string) => {
    keep(next);
    setPressedIn(next);
  }, []);
  const enter = useCallback(() => {
    if (!room) return;
    // Asked for inside the tap: the browser gives no microphone without one.
    askMicForCall();
    takes.current = true;
    press(room);
  }, [press, room]);
  const leave = useCallback(() => {
    press("");
    dropMic();
  }, [press]);

  const onEnd = useCallback(() => {
    leave();
    const { state: last, id: mine, players } = now.current;
    const other = players?.find(
      (one) => one.id === last.phone && one.id !== mine,
    );
    if (last.open && other) toast(onPhoneOf(other.displayName));
  }, [leave]);
  const chosen = useMemo<ChosenCall | undefined>(
    () =>
      voice && {
        channel: {
          ...voice,
          join: async () => {
            const answer = await voice.join({ take: takes.current });
            if (answer.ok) takes.current = false;
            return answer;
          },
        },
        typed: far,
        onEnd,
      },
    [far, onEnd, voice],
  );

  // A phone that came by the link and is not known by it is asked nothing: the
  // link is off, and it is not the room's phone either.
  const isHere = state.open && id !== undefined && far === Boolean(token);
  const active = isHere && pressed;
  // It lies in the middle of the room with nobody touching it.
  useScreenAwake(active);
  if (!isHere) return undefined;
  return {
    far,
    ...(state.phone ? { roomPhone: state.phone } : {}),
    pressed,
    enter,
    leave,
    ...(active && chosen ? { chosen } : {}),
  };
}

export const onPhoneOf = (name: string) => `المكالمة على جوال ${name}`;
