"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PeerCall, type CallView, type VoiceCall } from "./voice-call";
import { seconds, secondsOpen, type ResultLine } from "./results";

/** 0: with no call. 1: the call keeps the microphone. 2: it lets it go. */
export type QuestionWay = 0 | 1 | 2;
export type SongWay = "alone" | "quiet" | "open" | "released";
export type Doing =
  | { kind: "question"; way: QuestionWay; number: number }
  | { kind: "song"; way: SongWay }
  | { kind: "record" };

export interface Ask {
  about: "song" | "voices" | "away";
  /** What it follows, for the result. */
  after: string;
}

const MIC_SETTLE_MS = 2_500;
const TALKING = 0.02;
const LEVELS_MS = 400;
const ROOM_PARAM = "room";

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** What the iPhone says it is doing with the sound; others say nothing. */
function soundSession(): string | undefined {
  const session = (
    navigator as Navigator & { audioSession?: { type: string; state?: string } }
  ).audioSession;
  return session && `audioSession ${[session.type, session.state].filter(Boolean).join(" ")}`;
}

export const roomLink = (room: string) =>
  `${window.location.origin}/voice-test?${ROOM_PARAM}=${room}`;

/** The call, its one microphone, and a line for everything that happened. */
export function useVoiceTest() {
  const [view, setView] = useState<CallView>({ link: "connecting", phones: [] });
  const [lines, setLines] = useState<ResultLine[]>([]);
  const [room, setRoom] = useState<string>();
  const [mic, setMicState] = useState<"none" | "open" | "refused">("none");
  const [muted, setMuted] = useState(false);
  const [entering, setEntering] = useState(false);
  const [refused, setRefused] = useState<"FULL" | "FAILED">();
  const [doing, setDoing] = useState<Doing>();
  const [asks, setAsks] = useState<Ask[]>([]);
  const [talking, setTalking] = useState<Record<string, boolean>>({});

  const call = useRef<VoiceCall>();
  const track = useRef<MediaStreamTrack>();
  const mutedRef = useRef(false);
  const doingRef = useRef<Doing>();
  const phonesRef = useRef(view.phones);
  phonesRef.current = view.phones;
  /** The loudest of each side since the last question about the voices. */
  const loudest = useRef({ me: -1, them: -1 });
  const alive = useRef(true);

  const note = useCallback((line: Omit<ResultLine, "at">) => {
    setLines((before) => [...before, { at: secondsOpen(), ...line }]);
  }, []);
  const ask = useCallback((next: Ask) => {
    if (next.about === "voices") {
      if (!phonesRef.current.some(({ state }) => state === "connected")) return;
      loudest.current = { me: -1, them: -1 };
    }
    setAsks((before) => [...before, next]);
  }, []);

  useEffect(() => {
    alive.current = true;
    const opened = new PeerCall(setView);
    call.current = opened;
    return () => {
      alive.current = false;
      opened.close();
      track.current?.stop();
      track.current = undefined;
    };
  }, []);

  // Each phone is written down once when it connects, and once when it cannot.
  const told = useRef(new Map<string, string>());
  useEffect(() => {
    for (const { id, number, state, route, tookMs } of view.phones) {
      if (state === "connecting" || told.current.get(id) === state) continue;
      told.current.set(id, state);
      note(
        state === "connected"
          ? {
              step: `الاتصال مع جوال ${number}`,
              ok: true,
              note: [seconds(tookMs ?? 0), route].filter(Boolean).join("، "),
            }
          : {
              step: `الاتصال مع جوال ${number}`,
              ok: false,
              note: "ما اتصلوا، والسبب الشبكة مو الصوت",
            },
      );
    }
  }, [note, view.phones]);

  /** The call's microphone is heard only when nothing else needs quiet. */
  const applyMute = useCallback(() => {
    const now = doingRef.current;
    const quiet = now && !(now.kind === "song" && now.way === "open");
    if (track.current) track.current.enabled = !mutedRef.current && !quiet;
  }, []);

  const openMic = useCallback(
    async (step: string): Promise<void> => {
      const startedAt = Date.now();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        const opened = stream.getAudioTracks()[0]!;
        if (!alive.current) {
          opened.stop();
          return;
        }
        track.current?.stop();
        track.current = opened;
        // The phone itself takes the microphone away and gives it back.
        opened.onmute = () => note({ step: "الجوال سكّت مايك المكالمة" });
        opened.onunmute = () => note({ step: "الجوال رجّع مايك المكالمة" });
        opened.onended = () => note({ step: "الجوال قفل مايك المكالمة" });
        applyMute();
        await call.current?.setMic(opened);
        setMicState("open");
        note({
          step,
          ok: true,
          note: [seconds(Date.now() - startedAt), soundSession()]
            .filter(Boolean)
            .join("، "),
        });
      } catch (error) {
        setMicState("refused");
        note({ step, ok: false, note: (error as Error)?.name ?? "خطأ" });
      }
    },
    [applyMute, note],
  );

  const releaseMic = useCallback(() => {
    const held = track.current;
    track.current = undefined;
    held?.stop();
    void call.current?.setMic(null);
  }, []);

  /** Did the call's microphone live through it? If not, it is taken again. */
  const checkMic = useCallback(
    async (after: string) => {
      const held = track.current;
      if (!held) return;
      await wait(MIC_SETTLE_MS);
      if (!alive.current || track.current !== held) return;
      const well = held.readyState === "live" && !held.muted;
      note({
        step: `مايك المكالمة بعد ${after}`,
        ok: well,
        note: [
          !well && (held.readyState === "ended" ? "انقفل" : "بقى ساكت"),
          soundSession(),
        ]
          .filter(Boolean)
          .join("، "),
      });
      if (!well) await openMic("فتحنا المايك من جديد");
    },
    [note, openMic],
  );

  const enter = useCallback(async () => {
    setEntering(true);
    setRefused(undefined);
    await openMic("السماح للمايك");
    const asked = new URLSearchParams(window.location.search).get(ROOM_PARAM);
    const answer = await call.current!.join(asked ?? undefined);
    setEntering(false);
    if ("refused" in answer) {
      releaseMic();
      setMicState("none");
      setRefused(answer.refused);
      return;
    }
    window.history.replaceState(null, "", roomLink(answer.room));
    setRoom(answer.room);
  }, [openMic, releaseMic]);

  const begin = useCallback(
    (next: Doing) => {
      doingRef.current = next;
      if (
        (next.kind === "question" && next.way === 2) ||
        (next.kind === "song" && next.way === "released")
      ) {
        releaseMic();
      }
      applyMute();
      setDoing(next);
    },
    [applyMute, releaseMic],
  );

  /** Writes how it went, and brings the call back. */
  const finish = useCallback(
    async (step: string, report: { ok?: boolean; note: string }) => {
      const was = doingRef.current;
      doingRef.current = undefined;
      applyMute();
      setDoing(undefined);
      note({ step, ...report });
      if (was?.kind === "song") ask({ about: "song", after: step });
      if (!was || !room) return;
      if (track.current) await checkMic(step);
      else if (mic === "open") await openMic(`رجوع المايك بعد ${step}`);
      if (alive.current) ask({ about: "voices", after: step });
    },
    [applyMute, ask, checkMic, mic, note, openMic, room],
  );

  const unmutedOnce = useRef(false);
  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    applyMute();
    if (!mutedRef.current && !unmutedOnce.current) {
      unmutedOnce.current = true;
      ask({ about: "voices", after: "الكتم" });
    }
  }, [applyMute, ask]);

  const answer = useCallback(
    (said: string, ok: boolean | undefined) => {
      const [asked] = asks;
      if (!asked) return;
      setAsks((before) => before.slice(1));
      const { me, them } = loudest.current;
      const share = (level: number) => `${Math.round(level * 100)}%`;
      note({
        step:
          asked.about === "song"
            ? `كيف كانت: ${asked.after}`
            : asked.about === "away"
              ? "وين كنت"
              : `كيف صوتهم بعد ${asked.after}`,
        ...(ok === undefined ? {} : { ok }),
        note: [
          said,
          asked.about === "voices" && me >= 0 && `أعلى صوت طلع منك ${share(me)}`,
          asked.about === "voices" && them >= 0 && `أعلى صوت وصلك ${share(them)}`,
        ]
          .filter(Boolean)
          .join("، "),
      });
    },
    [asks, note],
  );

  // Leaving the page and locking the phone look the same from here, so the
  // player says which it was.
  useEffect(() => {
    if (!room) return;
    let leftAt: number | undefined;
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        leftAt = Date.now();
        return;
      }
      if (leftAt === undefined) return;
      note({ step: "رجعت للصفحة", note: `بعد ${seconds(Date.now() - leftAt)}` });
      leftAt = undefined;
      if (doingRef.current) return;
      ask({ about: "away", after: "" });
      void checkMic("الرجوع").then(() => {
        if (alive.current) ask({ about: "voices", after: "الرجوع" });
      });
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [ask, checkMic, note, room]);

  useEffect(() => {
    if (!room) return;
    let reading = false;
    const timer = window.setInterval(() => {
      if (reading) return;
      reading = true;
      void call.current
        ?.levels()
        .then(({ me, phones }) => {
          const now: Record<string, boolean> = {};
          if (me !== undefined) {
            now.me = me > TALKING;
            loudest.current.me = Math.max(loudest.current.me, me);
          }
          for (const [id, level] of Object.entries(phones)) {
            now[id] = level > TALKING;
            loudest.current.them = Math.max(loudest.current.them, level);
          }
          setTalking(now);
        })
        .catch(() => {})
        .finally(() => {
          reading = false;
        });
    }, LEVELS_MS);
    return () => window.clearInterval(timer);
  }, [room]);

  return {
    view,
    lines,
    room,
    mic,
    muted,
    entering,
    refused,
    doing,
    ask: asks[0],
    talking,
    note,
    enter,
    begin,
    finish,
    toggleMute,
    answer,
  };
}
