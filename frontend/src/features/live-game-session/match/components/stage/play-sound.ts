"use client";

import { useCallback, useEffect } from "react";
import { useCountdownSurface } from "../countdown-presentation";
import { useCountdownSoundEnabled } from "../countdown-sound";
import {
  arrivalJustSounded,
  gameSoundOn,
  micIsOpen,
  noteArrivalSounded,
  usePhoneSounds,
} from "./phone-sound";

/**
 * The play screens' sounds: the approved warm set, synthesised in code with no
 * audio files. A port of the reference's `sound.js`, note for note — the
 * envelopes, the soft limiter and the levels are the reference's own.
 *
 * Only the game's screen sounds them. With a TV that is the room's screen
 * (`useCountdownSurface() === "stage"`), and a phone keeps its own turn cue and
 * nothing else; the TV has no switch. In a game on phones only each phone is
 * the screen and sounds what it shows (`phone-sound.ts`), with a switch of its
 * own. Both are unlocked with the countdown's cues (`host-sound.ts`).
 *
 * `count`: i 0–2 for the numbers and 3 for «يلا!». `tick`: i alternates
 * between the two tick pitches. `pop`: i is the joining player's place in the
 * room from 0, so each one sounds a step higher than the last. `right`: i 1 is
 * the short one (half a second), for a screen that moves on at once.
 */
export type PlaySoundName =
  | "count"
  | "question"
  | "lock"
  | "tick"
  | "timeup"
  | "right"
  | "skip"
  | "wrong"
  | "win"
  | "boom"
  | "pop"
  | "clue"
  | "grab"
  | "bid"
  | "steal"
  | "cell"
  | "horn"
  | "tap"
  | "spot"
  | "dice"
  | "hop"
  | "climb"
  | "slide"
  | "burn"
  | "bell"
  | "title"
  | "roll"
  | "fanfare"
  | "draw"
  | "clap"
  | "cheer"
  | "trap"
  | "laugh";

type Out = AudioNode;

const curve = () => {
  const n = 2049;
  return Float32Array.from({ length: n }, (_unused, i) => {
    const x = (i / (n - 1)) * 2 - 1;
    const m = Math.abs(x);
    return Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.3 * Math.tanh((m - 0.6) / 0.3));
  });
};

function graph(c: BaseAudioContext): GainNode {
  const g = c.createGain();
  const k = c.createDynamicsCompressor();
  g.gain.value = 1.5;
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

/** A level that rises, stays and falls: a crowd, where `env` is a strike. */
function swell(
  c: BaseAudioContext,
  o: Out,
  t: number,
  d: number,
  v: number,
  rise = 0.3,
) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + rise);
  g.gain.setValueAtTime(v, t + d * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  g.connect(o);
  return g;
}

/** Many hands: short bursts scattered through one buffer, thinning at the end. */
function applause(
  c: BaseAudioContext,
  o: Out,
  t: number,
  d: number,
  v: number,
  perSecond: number,
) {
  const rate = c.sampleRate;
  const n = Math.ceil(rate * d);
  const b = c.createBuffer(1, n, rate);
  const data = b.getChannelData(0);
  const length = Math.floor(rate * 0.016);
  for (let k = 0; k < d * perSecond; k += 1) {
    const from = Math.floor(Math.random() * (n - length));
    const loud = 0.35 + Math.random() * 0.65;
    for (let i = 0; i < length; i += 1) {
      data[from + i]! +=
        (Math.random() * 2 - 1) * loud * Math.exp((-6 * i) / length);
    }
  }
  const s = c.createBufferSource();
  const q = c.createBiquadFilter();
  s.buffer = b;
  q.type = "bandpass";
  q.frequency.value = 1500;
  q.Q.value = 0.6;
  s.connect(q).connect(swell(c, o, t, d, v));
  s.start(t);
}

const POP_STEPS = [392, 440, 523.25, 587.33, 659.25, 783.99, 880] as const;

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
  right(c, o, t, i = 0) {
    if (i === 1) {
      [783.99, 1046.5, 1318.5].forEach((f, n) =>
        note(c, o, t + n * 0.075, f, n === 2 ? 0.3 : 0.16, 0.34),
      );
      return;
    }
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      note(c, o, t + i * 0.085, f, i === 3 ? 0.8 : 0.3, 0.3),
    );
    noise(c, o, t + 0.26, 0.4, 0.05, "highpass", 6500);
  },
  /** Passed over: a soft brush, with no note to be taken for right or wrong. */
  skip(c, o, t) {
    noise(c, o, t, 0.2, 0.14, "bandpass", 1500, 500);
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
  pop(c, o, t, i = 0) {
    const f = POP_STEPS[i % 7]!;
    osc(c, o, t, f * 0.5, 0.09, 0.6, "sine", f * 1.1);
    note(c, o, t + 0.07, f, 0.28, 0.42);
    osc(c, o, t + 0.15, f * 1.5, 0.12, 0.16, "triangle");
  },
  clue(c, o, t) {
    noise(c, o, t, 0.22, 0.2, "bandpass", 700, 2400);
    osc(c, o, t + 0.16, 240, 0.12, 0.6, "sine", 120);
    note(c, o, t + 0.24, 739.99, 0.22, 0.34);
    note(c, o, t + 0.36, 587.33, 0.35, 0.3);
  },
  grab(c, o, t) {
    osc(c, o, t, 260, 0.12, 0.95, "triangle", 70);
    noise(c, o, t, 0.06, 0.6, "lowpass", 2600);
    [659.25, 830.61, 987.77, 1318.5].forEach((f, i) =>
      note(c, o, t + 0.07 + i * 0.055, f, i === 3 ? 0.6 : 0.18, 0.34),
    );
    noise(c, o, t + 0.24, 0.35, 0.05, "highpass", 6500);
  },
  /** A bid; `i` 0..2 climbs as the bids climb. */
  bid(c, o, t, i = 0) {
    const f = [523.25, 622.25, 739.99][Math.min(2, Math.max(0, i))]!;
    osc(c, o, t, 190, 0.07, 0.6, "sine", 90);
    note(c, o, t + 0.03, f, 0.2, 0.42);
    note(c, o, t + 0.12, f * 1.5, 0.34, 0.32);
  },
  steal(c, o, t) {
    (
      [
        [0, 220],
        [0.17, 261.63],
        [0.34, 311.13],
        [0.51, 369.99],
      ] as const
    ).forEach(([a, f]) => {
      osc(c, o, t + a, f, 0.1, 0.5, "triangle");
      noise(c, o, t + a, 0.02, 0.16, "highpass", 3000);
    });
    osc(c, o, t + 0.78, 739.99, 0.5, 0.4, "triangle", 698.46);
    osc(c, o, t + 0.78, 554.37, 0.5, 0.3, "triangle", 523.25);
  },
  /**
   * One table cell turning over. `i` = kind * 8 + column: kind 0 a match
   * (a note per column), 1 a miss (a low thud), 2 a hint (two rising notes).
   */
  cell(c, o, t, i = 0) {
    const k = i >> 3;
    const n = i & 7;
    const f = [523.25, 587.33, 659.25, 783.99, 880][n] ?? 523.25;
    noise(c, o, t, 0.03, 0.3, "bandpass", 1700);
    if (k === 0) note(c, o, t + 0.02, f, 0.26, 0.42);
    else if (k === 1) osc(c, o, t + 0.02, 196, 0.16, 0.55, "triangle", 165);
    else {
      osc(c, o, t + 0.02, 392, 0.09, 0.45, "triangle");
      osc(c, o, t + 0.13, 493.88, 0.14, 0.45, "triangle");
    }
  },
  /** «لقيناها!»: a two-blast horn. */
  horn(c, o, t) {
    [0, 0.17].forEach((d, i) =>
      [440, 554.37].forEach((f) => {
        osc(c, o, t + d, f, i ? 0.34 : 0.12, 0.3, "triangle", 0, 0.01);
        osc(c, o, t + d, f * 2, i ? 0.3 : 0.1, 0.1, "triangle", 0, 0.01);
      }),
    );
    noise(c, o, t, 0.04, 0.35, "lowpass", 2200);
  },
  /** A team's tap shown at the reveal; `i` 0 a miss, 1 a hit. */
  tap(c, o, t, i = 0) {
    osc(c, o, t, i ? 520 : 300, 0.1, 0.7, "sine", i ? 780 : 170);
    noise(c, o, t, 0.025, 0.3, "bandpass", i ? 2600 : 1200);
  },
  /** The odd piece found and lit. */
  spot(c, o, t) {
    noise(c, o, t, 0.34, 0.22, "bandpass", 500, 3200);
    note(c, o, t + 0.3, 1174.66, 0.22, 0.34);
    note(c, o, t + 0.42, 1567.98, 0.7, 0.4);
    osc(c, o, t + 0.3, 587.33, 0.5, 0.25, "triangle");
  },
  /** The dice tumbling and landing. */
  dice(c, o, t) {
    [0, 0.07, 0.15, 0.24, 0.35, 0.48].forEach((d, i) => {
      noise(c, o, t + d, 0.03, 0.42, "bandpass", 1500 + (i % 3) * 500);
      osc(c, o, t + d, 300 + (i % 3) * 70, 0.045, 0.35, "triangle", 190);
    });
    osc(c, o, t + 0.62, 170, 0.16, 0.7, "sine", 80);
    noise(c, o, t + 0.62, 0.04, 0.35, "lowpass", 900);
    note(c, o, t + 0.66, 783.99, 0.35, 0.3);
  },
  /** One step on the board; `i` is the step's number from 0, each a little higher. */
  hop(c, o, t, i = 0) {
    osc(c, o, t, 330 + i * 70, 0.11, 0.5, "sine", 620 + i * 110);
    osc(c, o, t + 0.2, 190, 0.07, 0.45, "sine", 110);
  },
  /** Up a ladder (1.2 s). */
  climb(c, o, t) {
    [392, 440, 523.25, 587.33, 659.25, 783.99, 880].forEach((f, i) => {
      note(c, o, t + 0.13 + i * 0.127, f, 0.22, 0.36);
      noise(c, o, t + 0.13 + i * 0.127, 0.02, 0.18, "highpass", 2600);
    });
    [1046.5, 1318.5, 1568].forEach((f, i) =>
      note(c, o, t + 1.16 + i * 0.05, f, 0.9, 0.26),
    );
    noise(c, o, t + 1.2, 0.45, 0.05, "highpass", 6500);
  },
  /** Down a slide (1.3 s). */
  slide(c, o, t) {
    osc(c, o, t, 392, 0.12, 0.4, "triangle", 370);
    osc(c, o, t + 0.17, 311, 0.16, 0.4, "triangle", 294);
    const x = c.createOscillator();
    const l = c.createOscillator();
    const m = c.createGain();
    x.type = "triangle";
    x.frequency.setValueAtTime(1050, t + 0.4);
    x.frequency.exponentialRampToValueAtTime(190, t + 1.25);
    l.frequency.value = 9;
    m.gain.setValueAtTime(14, t + 0.4);
    m.gain.linearRampToValueAtTime(5, t + 1.25);
    l.connect(m);
    m.connect(x.frequency);
    x.connect(env(c, o, t + 0.4, 0.9, 0.42, 0.03));
    x.start(t + 0.4);
    l.start(t + 0.4);
    x.stop(t + 1.35);
    l.stop(t + 1.35);
    noise(c, o, t + 0.42, 0.8, 0.12, "bandpass", 2400, 500);
    osc(c, o, t + 1.28, 150, 0.3, 0.8, "sine", 52);
    noise(c, o, t + 1.28, 0.07, 0.35, "lowpass", 700);
    osc(c, o, t + 1.5, 233, 0.34, 0.3, "triangle", 165);
  },
  /** A dish burnt: a sizzle and a falling note. */
  burn(c, o, t) {
    noise(c, o, t, 0.1, 0.5, "highpass", 2500);
    noise(c, o, t + 0.04, 1.15, 0.42, "bandpass", 6200, 1500);
    [0.12, 0.21, 0.33, 0.4, 0.55, 0.63, 0.8].forEach((d, i) =>
      noise(c, o, t + d, 0.025, 0.4, "bandpass", 1800 + (i % 3) * 900),
    );
    osc(c, o, t + 0.1, 330, 0.3, 0.42, "triangle", 262);
    osc(c, o, t + 0.42, 262, 0.75, 0.45, "triangle", 110);
  },
  /** A full dish: the kitchen bell and a rising chord. */
  bell(c, o, t) {
    [0, 0.2].forEach((d) =>
      [2093, 2637, 4186].forEach((f, i) =>
        osc(c, o, t + d, f, 0.5 + d * 3, [0.3, 0.16, 0.08][i] ?? 0.08),
      ),
    );
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      note(c, o, t + 0.42 + i * 0.08, f, i === 3 ? 1 : 0.3, 0.3),
    );
    noise(c, o, t + 0.68, 0.5, 0.05, "highpass", 6500);
  },
  /** One Match title shown; `i` is its place from 0, each a step higher. */
  title(c, o, t, i = 0) {
    const f =
      [392, 440, 493.88, 523.25, 587.33, 659.25][Math.min(5, Math.max(0, i))] ??
      392;
    osc(c, o, t, 170, 0.08, 0.6, "sine", 80);
    note(c, o, t + 0.03, f, 0.18, 0.4);
    note(c, o, t + 0.12, f * 1.26, 0.18, 0.32);
    osc(c, o, t + 0.21, f * 1.5, 0.22, 0.28, "triangle", f * 1.58);
  },
  /** A drum roll before the winner (about 1.1 s). */
  roll(c, o, t) {
    for (let i = 0; i < 26; i += 1) {
      const d = i * 0.042;
      noise(c, o, t + d, 0.05, 0.1 + i * 0.014, "bandpass", 900 + (i % 2) * 260);
      osc(c, o, t + d, 150, 0.04, 0.1 + i * 0.01, "triangle", 110);
    }
  },
  /** The winner's fanfare: brass over drums, with a held last chord. */
  fanfare(c, o, t) {
    osc(c, o, t, 110, 0.5, 0.6, "sine", 48);
    [0.42, 0.78, 1, 1.5, 1.75, 2].forEach((d) => {
      osc(c, o, t + d, 130, 0.4, 0.55, "sine", 55);
      noise(c, o, t + d, 0.09, 0.22, "lowpass", 1400);
    });
    [261.63, 392, 523.25, 659.25].forEach((f) =>
      osc(c, o, t + 2, f, 2.2, 0.15, "triangle", 0, 0.03),
    );
    noise(c, o, t + 2, 1.8, 0.16, "highpass", 5200);
    noise(c, o, t, 1.3, 0.2, "highpass", 4200);
    (
      [
        [0, 523.25, 0.13],
        [0.14, 523.25, 0.13],
        [0.28, 523.25, 0.13],
        [0.42, 698.46, 0.34],
        [0.78, 783.99, 0.2],
        [1, 1046.5, 1.5],
      ] as const
    ).forEach(([a, f, d]) => {
      osc(c, o, t + a, f, d + 0.1, 0.17, "triangle", 0, 0.012);
      osc(c, o, t + a, f * 0.75, d + 0.1, 0.1, "triangle", 0, 0.012);
      note(c, o, t + a, f, d + 0.2, 0.13);
    });
    [523.25, 659.25, 783.99].forEach((f) => note(c, o, t + 1, f, 1.7, 0.1));
    [1.15, 1.5, 1.8].forEach((d, i) => {
      osc(c, o, t + d - 0.14, 700, 0.13, 0.1, "sine", 1900);
      noise(c, o, t + d, 0.45, 0.16, "bandpass", 2600 + i * 700, 900);
    });
    [2093, 2637, 3136, 3520, 4186].forEach((f, i) =>
      osc(c, o, t + 1.35 + i * 0.1, f, 0.3, 0.07),
    );
  },
  /** Nobody took it: two level notes and a friendly close. */
  draw(c, o, t) {
    [0, 0.22].forEach((d) => {
      note(c, o, t + d, 523.25, 0.3, 0.4);
      osc(c, o, t + d, 261.63, 0.2, 0.25, "triangle");
    });
    [523.25, 659.25, 783.99].forEach((f, i) =>
      note(c, o, t + 0.5 + i * 0.06, f, 0.9, 0.28),
    );
  },
  /** A trap falling and biting: the drop, then the jaws at 0.45 s. */
  trap(c, o, t) {
    osc(c, o, t, 880, 0.44, 0.22, "sine", 190);
    const bite = t + 0.45;
    noise(c, o, bite, 0.05, 0.8, "highpass", 2200);
    osc(c, o, bite, 150, 0.3, 0.95, "triangle", 48);
    [1318.5, 1975.5, 2793.8].forEach((f, i) =>
      osc(c, o, bite + 0.01, f, 0.42 - i * 0.1, 0.16 - i * 0.04, "triangle"),
    );
    noise(c, o, bite + 0.11, 0.04, 0.45, "highpass", 2600);
  },
  /** «ها ها ها»: five short voiced breaths, starting once the trap has bitten. */
  laugh(c, o, t) {
    [0, 0.17, 0.33, 0.49, 0.66].forEach((d, i) => {
      const at = t + 0.8 + d;
      const f = [392, 440, 415.3, 370, 329.63][i]!;
      noise(c, o, at, 0.05, 0.16, "bandpass", 1500);
      osc(c, o, at + 0.02, f * 1.12, 0.13, 0.4, "triangle", f * 0.86, 0.015);
      osc(c, o, at + 0.02, f * 2.24, 0.11, 0.14, "sine", f * 1.72, 0.015);
    });
  },
  /** A few seconds of clapping. */
  clap(c, o, t) {
    applause(c, o, t, 3.2, 0.9, 70);
  },
  /** The whole room on its feet: clapping, a roar and whistles (about 6 s). */
  cheer(c, o, t) {
    applause(c, o, t, 6, 1, 150);
    // The roar: breath around the vowel of a shout.
    const n = Math.ceil(c.sampleRate * 2);
    const b = c.createBuffer(1, n, c.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < n; i += 1) data[i] = Math.random() * 2 - 1;
    [
      [720, 5.2, 0.55],
      [1180, 4.6, 0.36],
      [2500, 3.6, 0.12],
    ].forEach(([f, d, v]) => {
      const s = c.createBufferSource();
      const q = c.createBiquadFilter();
      s.buffer = b;
      s.loop = true;
      q.type = "bandpass";
      q.Q.value = 1.6;
      q.frequency.setValueAtTime(f! * 0.8, t);
      q.frequency.linearRampToValueAtTime(f! * 1.12, t + 0.7);
      q.frequency.linearRampToValueAtTime(f! * 0.85, t + d!);
      s.connect(q).connect(swell(c, o, t, d!, v!, 0.55));
      s.start(t);
      s.stop(t + d!);
    });
    [0.5, 1.7, 2.9].forEach((d, i) => {
      osc(c, o, t + d, 1500 + i * 180, 0.22, 0.09, "sine", 2500, 0.03);
      osc(c, o, t + d + 0.22, 2500, 0.4, 0.09, "sine", 1700 + i * 150, 0.03);
    });
  },
};

let ctx: AudioContext | undefined;
let out: GainNode | undefined;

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
        out = graph(ctx);
      }
      if (ctx.state !== "running") void ctx.resume().catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  },
  /**
   * Bring back a context the system stopped (an iPhone does, for a call or its
   * microphone), if a tap has made one. True once it can be heard; an iPhone
   * may refuse outside a tap, and then the next tap does it.
   */
  async wake(): Promise<boolean> {
    if (!ctx) return false;
    try {
      if (ctx.state !== "running") await ctx.resume();
    } catch {
      return false;
    }
    return ctx?.state === "running";
  },
  /** Cut off whatever is still sounding; the next sound plays as usual. */
  hush() {
    if (!ctx || !out) return;
    try {
      out.disconnect();
      out = graph(ctx);
    } catch {
      // Nothing was sounding.
    }
  },
  /** Play one sound now. Silent, never throwing, when it cannot. */
  play(name: PlaySoundName, i?: number): boolean {
    if (!ctx || !out || ctx.state !== "running") return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    try {
      RECIPES[name](ctx, out, ctx.currentTime + 0.02, i);
      return true;
    } catch {
      return false;
    }
  },
};

/**
 * How long a sound may wait for the microphone to close. The bomb goes off, and
 * the challenge is won, in the same instant the holder's mic is let go; letting
 * go takes the browser a moment. Nothing else waits: late, it would be wrong.
 */
const MIC_CLOSING_MS = 2_500;
const WAITS_FOR_MIC: ReadonlySet<PlaySoundName> = new Set(["boom", "win"]);
let waiting: { name: PlaySoundName; i?: number; at: number } | undefined;

/** One sound on a phone that is its game's own screen. */
function playOnPhone(name: PlaySoundName, i?: number) {
  if (!gameSoundOn()) return;
  if (micIsOpen()) {
    if (WAITS_FOR_MIC.has(name)) {
      waiting = { name, ...(i === undefined ? {} : { i }), at: Date.now() };
    }
    return;
  }
  if (name === "question" && arrivalJustSounded()) return;
  if (PlaySound.play(name, i) && name === "question") noteArrivalSounded();
}

/** The microphone was let go: bring the sound back, with what waited for it. */
export async function soundAfterMic() {
  const awake = await PlaySound.wake();
  if (micIsOpen()) return;
  const held = waiting;
  waiting = undefined;
  if (awake && held && Date.now() - held.at < MIC_CLOSING_MS) {
    playOnPhone(held.name, held.i);
  }
}

/** Test seam: forget the context. */
export function resetPlaySoundForTests() {
  ctx = undefined;
  out = undefined;
  waiting = undefined;
}

/**
 * The game screen's player: a function that sounds a cue when this surface is
 * the stage and the room's audio is unlocked, or when this phone is its game's
 * own screen, and does nothing anywhere else. The unlock is `host-sound.ts`.
 */
export function usePlaySound(): (name: PlaySoundName, i?: number) => void {
  const phone = usePhoneSounds();
  const stage = useCountdownSurface() === "stage" && !phone;
  const unlocked = useCountdownSoundEnabled();
  // Read at each sound on a phone, so an unlock never re-runs a screen's cues.
  const enabled = unlocked && !phone;

  useEffect(() => {
    if (stage && enabled) PlaySound.on();
  }, [stage, enabled]);

  return useCallback(
    (name: PlaySoundName, i?: number) => {
      if (phone) {
        playOnPhone(name, i);
        return;
      }
      if (!stage || !enabled) return;
      PlaySound.play(name, i);
    },
    [phone, stage, enabled],
  );
}
