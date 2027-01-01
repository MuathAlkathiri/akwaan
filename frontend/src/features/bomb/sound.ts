/**
 * The page's sounds, made on the phone: no file to download. Silent until a
 * tap opens them, as browsers ask.
 */
let context: AudioContext | undefined;

export function openSound() {
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => undefined);
  } catch {
    // No sound here; the game does not need it.
  }
}

function tone(
  from: number,
  seconds: number,
  volume = 0.2,
  type: OscillatorType = "square",
  to = from,
) {
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, now);
  oscillator.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(now + seconds);
}

function rumble(seconds: number, cutoff: number, volume = 0.8) {
  if (!context) return;
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, sampleRate * seconds, sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++)
    samples[index] =
      (Math.random() * 2 - 1) * (1 - index / samples.length) ** 2.4;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
}

export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Refused by the browser.
  }
}

export const sounds = {
  tick(hot: boolean) {
    tone(hot ? 1300 : 900, 0.05, hot ? 0.3 : 0.16);
    if (!hot) return;
    buzz(40);
    setTimeout(() => tone(1300, 0.05, 0.25), 480);
  },
  right() {
    tone(660, 0.1);
    setTimeout(() => tone(990, 0.16), 90);
    buzz(30);
  },
  wrong: () => tone(130, 0.3, 0.3, "sawtooth"),
  fling: () => tone(300, 0.5, 0.12, "sine", 1400),
  hop: () => tone(420, 0.35, 0.08, "sine", 900),
  land: () => tone(180, 0.07, 0.2),
  boom() {
    rumble(1.6, 900);
    tone(110, 0.9, 0.5, "sine", 28);
    buzz([80, 40, 200]);
  },
};
