/**
 * Turns a wiki sound file into a WAV the engine stores (D-130).
 *
 * The engine finds an audio slot's clip on the Scope's Fandom wiki but cannot
 * always download it: Fandom's CDN has refused Render's addresses. It answers
 * a request that sends no Referer, so the reviewer's browser fetches the file,
 * decodes it (the wiki serves Ogg Vorbis) and writes 16-bit PCM WAV, which
 * every phone's browser plays and the server accepts.
 */

/** Interleaved PCM as a RIFF/WAVE file, mono or stereo, 16-bit. */
export function encodeWav(
  channels: readonly Float32Array[],
  sampleRate: number,
): Blob {
  const channelCount = Math.min(Math.max(channels.length, 1), 2);
  const frames = channels[0]?.length ?? 0;
  const dataBytes = frames * channelCount * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1)
      view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channelCount, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channelCount * 2, true);
  view.setUint16(32, channelCount * 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, dataBytes, true);
  let offset = 44;
  for (let frame = 0; frame < frames; frame += 1) {
    for (let channel = 0; channel < channelCount; channel += 1) {
      const sample = Math.max(-1, Math.min(1, channels[channel][frame] ?? 0));
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true,
      );
      offset += 2;
    }
  }
  return new Blob([buffer], { type: "audio/wav" });
}

/** Mono halves the size, and a voice line loses nothing by it. */
function downmix(audio: AudioBuffer): Float32Array {
  const mono = new Float32Array(audio.length);
  for (let channel = 0; channel < audio.numberOfChannels; channel += 1) {
    const data = audio.getChannelData(channel);
    for (let i = 0; i < audio.length; i += 1)
      mono[i] += data[i] / audio.numberOfChannels;
  }
  return mono;
}

/** The server takes up to 5 MB; a WAV that large is a clip far too long. */
const MAX_WAV_BYTES = 5 * 1024 * 1024;

export class AudioClipError extends Error {
  constructor(
    readonly code: "FETCH_FAILED" | "DECODE_FAILED" | "TOO_LONG",
    message: string,
  ) {
    super(message);
  }
}

export async function audioClipToWav(
  url: string,
  title: string,
): Promise<File> {
  let bytes: ArrayBuffer;
  try {
    const response = await fetch(url, { referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    bytes = await response.arrayBuffer();
  } catch (error) {
    throw new AudioClipError(
      "FETCH_FAILED",
      `ما قدرت أجيب الملف: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass)
    throw new AudioClipError("DECODE_FAILED", "المتصفح ما يدعم تحويل الصوت.");
  const context = new AudioContextClass();
  let audio: AudioBuffer;
  try {
    audio = await context.decodeAudioData(bytes);
  } catch {
    throw new AudioClipError(
      "DECODE_FAILED",
      "المتصفح ما قدر يفك الملف. جرّب Chrome، أو نزّله وارفعه MP3.",
    );
  } finally {
    void context.close?.();
  }
  const wav = encodeWav([downmix(audio)], audio.sampleRate);
  if (wav.size > MAX_WAV_BYTES)
    throw new AudioClipError("TOO_LONG", "المقطع طويل؛ الحد 5 ميقا.");
  const name = title.replace(/\.[a-z0-9]+$/i, "").replace(/[^\w.-]+/g, "_");
  return new File([wav], `${name || "clip"}.wav`, { type: "audio/wav" });
}
