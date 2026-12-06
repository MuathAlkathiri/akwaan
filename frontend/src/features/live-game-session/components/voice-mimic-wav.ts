/**
 * A recorded take as 16 kHz mono 16-bit PCM WAV.
 *
 * The server measures how much real voice a take holds before any model hears
 * it (a model shown silence has "heard" words in it), and it can only read
 * PCM. Browsers record webm/opus or mp4/aac, so the take is decoded and
 * re-encoded here. 10 s comes to ~320 KB.
 */
const TARGET_SAMPLE_RATE = 16000;

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext
  );
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      44 + i * 2,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true,
    );
  }
  return new Blob([buffer], { type: "audio/wav" });
}

/** Average all channels into one, at the decoded rate. */
function downmix(decoded: AudioBuffer): Float32Array {
  const mono = new Float32Array(decoded.length);
  for (let channel = 0; channel < decoded.numberOfChannels; channel += 1) {
    const data = decoded.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) mono[i] += data[i];
  }
  if (decoded.numberOfChannels > 1) {
    for (let i = 0; i < mono.length; i += 1) {
      mono[i] /= decoded.numberOfChannels;
    }
  }
  return mono;
}

/** Linear resampling: plenty for speech judged at 16 kHz. */
function resample(input: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return input;
  const length = Math.max(1, Math.round((input.length * to) / from));
  const output = new Float32Array(length);
  const ratio = from / to;
  for (let i = 0; i < length; i += 1) {
    const position = i * ratio;
    const index = Math.floor(position);
    const next = Math.min(input.length - 1, index + 1);
    const fraction = position - index;
    output[i] = input[index] * (1 - fraction) + input[next] * fraction;
  }
  return output;
}

/**
 * The take as WAV, or null when this browser cannot decode its own
 * recording (the caller then sends the original).
 */
export async function takeToWav(
  blob: Blob,
  maxSeconds: number,
): Promise<Blob | null> {
  const Ctor = audioContextCtor();
  if (!Ctor) return null;
  let context: AudioContext | null = null;
  try {
    context = new Ctor();
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const mono = resample(downmix(decoded), decoded.sampleRate, TARGET_SAMPLE_RATE);
    const limit = Math.round((maxSeconds + 0.5) * TARGET_SAMPLE_RATE);
    return encodeWav(
      mono.length > limit ? mono.subarray(0, limit) : mono,
      TARGET_SAMPLE_RATE,
    );
  } catch {
    return null;
  } finally {
    try {
      await context?.close();
    } catch {
      // Already closed.
    }
  }
}
