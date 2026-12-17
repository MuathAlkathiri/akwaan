"use client";

import { useCallback, useEffect } from "react";
import { useCountdownSurface } from "../countdown-presentation";
import { useCountdownSoundPreference } from "../countdown-sound";

/**
 * The play screens' sounds: the approved warm set, synthesised in code with no
 * audio files. A port of the reference's `sound.js`, note for note — the
 * envelopes, the soft limiter and the levels are the reference's own.
 *
 * Only the room's screen sounds them (`useCountdownSurface() === "stage"`); a
 * phone keeps its own turn cue and nothing else. They share the countdown's
 * switch and its remembered choice (`akwaan.countdownSound`), so the one mute
 * button the room already knows silences these too.
 *
 * `count`: i 0–2 for the numbers and 3 for «يلا!». `tick`: i alternates
 * between the two tick pitches.
 */
export type PlaySoundName =
  | "count"
  | "question"
  | "lock"
  | "tick"
  | "timeup"
  | "right"
  | "wrong"
  | "win"
  | "boom";

type Out = AudioNode;

const curve = () => {
  const n = 2049;
  return Float32Array.from({ length: n }, (_unused, i) => {
    const x = (i / (n - 1)) * 2 - 1;
    const m = Math.abs(x);
    return Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.3 * Math.tanh((m - 0.6) / 0.3));
  });
};

function graph(c: BaseAudioContext, muted: boolean): GainNode {
  const g = c.createGain();
  const k = c.createDynamicsCompressor();
  g.gain.value = muted ? 0 : 1.5;
  k.threshold.value = -14;
  k.ratio.value = 5;
  const l = c.createWaveShaper();
  l.curve = curve();
  g.connect(k).connect(l).connect(c.destination);
  return g;
}

function env(
  c: BaseAudioContext,
  o: Out,
  t: number,
  d: number,
  v: number,
  a = 0.004,
) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  g.connect(o);
  return g;
}

function osc(
  c: BaseAudioContext,
  o: Out,
  t: number,
  f: number,
  d: number,
  v: number,
  type: OscillatorType = "sine",
  to?: number,
  a?: number,
) {
  const x = c.createOscillator();
  x.type = type;
  x.frequency.setValueAtTime(f, t);
  if (to) x.frequency.exponentialRampToValueAtTime(to, t + d);
  x.connect(env(c, o, t, d, v, a));
  x.start(t);
  x.stop(t + d + 0.03);
}

function noise(
  c: BaseAudioContext,
  o: Out,
  t: number,
  d: number,
  v: number,
  type: BiquadFilterType,
  f: number,
  to?: number,
) {
  const n = Math.ceil(c.sampleRate * d);
  const b = c.createBuffer(1, n, c.sampleRate);
  const data = b.getChannelData(0);
  for (let i = 0; i < n; i += 1) data[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource();
  const q = c.createBiquadFilter();
  s.buffer = b;
  q.type = type;
  q.frequency.setValueAtTime(f, t);
  if (to) q.frequency.exponentialRampToValueAtTime(to, t + d);
  s.connect(q).connect(env(c, o, t, d, v, 0.01));
  s.start(t);
}

function note(
  c: BaseAudioContext,
  o: Out,
  t: number,
  f: number,
  d = 0.4,
  v = 0.5,
) {
  osc(c, o, t, f, d, v);
  osc(c, o, t, f * 3.93, d * 0.28, v * 0.28);
  osc(c, o, t, f * 9.2, 0.04, v * 0.12);
}

const RECIPES: Record<
  PlaySoundName,
  (c: BaseAudioContext, o: Out, t: number, i?: number) => void
> = {
  count(c, o, t, i = 0) {
    if (i < 3) {
      note(c, o, t, 523.25, 0.32, 0.6);
    } else {
      note(c, o, t, 1046.5, 0.75, 0.6);
      note(c, o, t, 783.99, 0.75, 0.35);
    }
  },
  question(c, o, t) {
    noise(c, o, t, 0.32, 0.16, "bandpass", 500, 2600);
    note(c, o, t + 0.16, 659.25, 0.3, 0.38);
    note(c, o, t + 0.28, 987.77, 0.5, 0.42);
  },
  lock(c, o, t) {
    noise(c, o, t, 0.035, 0.5, "highpass", 2400);
    osc(c, o, t + 0.03, 210, 0.16, 0.75, "sine", 85);
  },
  tick(c, o, t, i = 0) {
    const f = i % 2 ? 920 : 1240;
    osc(c, o, t, f, 0.08, 0.75, "triangle");
    osc(c, o, t, f * 2.7, 0.025, 0.2);
  },
  timeup(c, o, t) {
    osc(c, o, t, 196, 0.55, 0.5, "triangle", 130);
    osc(c, o, t, 98, 0.6, 0.5, "sine", 65);
  },
  right(c, o, t) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      note(c, o, t + i * 0.085, f, i === 3 ? 0.8 : 0.3, 0.3),
    );
    noise(c, o, t + 0.26, 0.4, 0.05, "highpass", 6500);
  },
  wrong(c, o, t) {
    const ty: OscillatorType = "triangle";
    const v = 0.5;
    osc(c, o, t, 329.63, 0.2, v, ty, 311);
    osc(c, o, t + 0.22, 293.66, 0.2, v, ty, 277);
    osc(c, o, t + 0.44, 261.63, 0.62, v, ty, 155);
  },
  win(c, o, t) {
    const ty: OscillatorType = "triangle";
    const v = 0.16;
    (
      [
        [0, 392, 0.14],
        [0.15, 523.25, 0.14],
        [0.3, 659.25, 0.14],
        [0.45, 783.99, 0.3],
        [0.78, 659.25, 0.14],
        [0.93, 783.99, 1.1],
      ] as const
    ).forEach(([a, f, d]) => {
      // The reference passes 0 as the glide target, which means "no glide".
      osc(c, o, t + a, f, d + 0.1, v, ty, undefined, 0.012);
      note(c, o, t + a, f, d + 0.25, 0.12);
    });
    [523.25, 659.25, 1046.5].forEach((f) => note(c, o, t + 0.93, f, 1.3, 0.09));
    noise(c, o, t + 0.93, 0.9, 0.1, "highpass", 5000);
    [2093, 2637, 3136, 2637, 3520].forEach((f, i) =>
      osc(c, o, t + 1.15 + i * 0.09, f, 0.25, 0.1),
    );
  },
  boom(c, o, t) {
    osc(c, o, t, 150, 0.16, 0.6, "triangle", 60);
    osc(c, o, t + 0.01, 92, 1.1, 0.95, "sine", 30);
    noise(c, o, t, 0.75, 0.75, "lowpass", 2200, 110);
    [0.34, 0.47, 0.58, 0.74].forEach((d, i) =>
      osc(c, o, t + d, [392, 311, 262, 196][i]!, 0.13, 0.2, "triangle"),
    );
  },
};

let ctx: AudioContext | undefined;
let out: GainNode | undefined;
let muted = false;

function contextClass(): typeof AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  );
}

export const PlaySound = {
  /** Create or resume the context. Call it inside a user gesture. */
  on(): boolean {
    const Context = contextClass();
    if (!Context) return false;
    try {
      if (!ctx) {
        ctx = new Context();
        out = graph(ctx, muted);
      }
      if (ctx.state !== "running") void ctx.resume().catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  },
  /** Play one sound now. Silent, never throwing, when it cannot. */
  play(name: PlaySoundName, i?: number): boolean {
    if (!ctx || !out || muted || ctx.state !== "running") return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    try {
      RECIPES[name](ctx, out, ctx.currentTime + 0.02, i);
      return true;
    } catch {
      return false;
    }
  },
  mute(value: boolean) {
    muted = value;
    if (out && ctx) out.gain.setTargetAtTime(value ? 0 : 1.5, ctx.currentTime, 0.01);
  },
};

/** Test seam: forget the context. */
export function resetPlaySoundForTests() {
  ctx = undefined;
  out = undefined;
  muted = false;
}

/**
 * The room screen's player: a function that sounds a cue when this surface is
 * the stage and the room's switch is on, and does nothing anywhere else.
 * Unlocks audio on the first gesture on the page, as the countdown does.
 */
export function usePlaySound(): (name: PlaySoundName, i?: number) => void {
  const stage = useCountdownSurface() === "stage";
  const [enabled] = useCountdownSoundPreference();

  useEffect(() => {
    if (!stage || typeof window === "undefined") return;
    const unlock = () => {
      PlaySound.on();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [stage]);

  useEffect(() => {
    if (stage && enabled) PlaySound.on();
    PlaySound.mute(!enabled);
  }, [stage, enabled]);

  return useCallback(
    (name: PlaySoundName, i?: number) => {
      if (!stage || !enabled) return;
      PlaySound.play(name, i);
    },
    [stage, enabled],
  );
}
