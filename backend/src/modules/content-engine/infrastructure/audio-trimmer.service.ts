import { Injectable, Logger } from '@nestjs/common';
import { spawn, spawnSync } from 'child_process';

const TRIM_TIMEOUT_MS = 20_000;
/**
 * A 30-second preview is well inside the base timeout; a recording of a few
 * minutes on a half-CPU host is not, so each megabyte buys more time.
 */
const timeoutFor = (input: Buffer): number =>
  TRIM_TIMEOUT_MS + Math.ceil(input.length / (1024 * 1024)) * 30_000;
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024;

/** A clip whose loudest sample is below this holds no sound anyone can hear. */
const SILENT_MAX_VOLUME_DB = -50;

/** The cut worked, but there is nothing to hear in it. */
export class SilentClipError extends Error {
  constructor(maxVolumeDb: number) {
    super(`the clip is silent (max ${maxVolumeDb} dB)`);
    this.name = 'SilentClipError';
  }
}

/** The raw sound clips are joined in: 16-bit stereo at 44.1 kHz. */
const PCM_RATE = 44_100;
const PCM_FRAME_BYTES = 4;
const PCM_ARGS = ['-f', 's16le', '-ar', String(PCM_RATE), '-ac', '2'];
/** Every song equally loud, so none stands out by its volume. */
const EVEN_LOUDNESS = 'loudnorm=I=-16:TP=-1.5';
/** A song's own silence before its first sound. */
const DROP_LEADING_SILENCE =
  'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB';
/** How much shorter than asked a cut may be: an MP3 frame and rounding. */
const SHORT_CUT_SECONDS = 0.25;

const MP3_ARGS = [
  '-ac',
  '2',
  '-ar',
  '44100',
  '-b:a',
  '160k',
  '-f',
  'mp3',
  'pipe:1',
];

export type JoinRecipe = 'sequence' | 'overlay' | 'reverse' | 'single';

export interface TrimWindow {
  /** Seconds from the start of the input. */
  startSeconds: number;
  /** Length of the cut, in seconds. */
  durationSeconds: number;
}

/**
 * Turns any audio ffmpeg can read into an MP3 the engine can store and play,
 * optionally cut to one window. Exists for the Music World: an iTunes preview
 * is 30 seconds of AAC, while a voice-mimic clip is the 3–8 seconds that
 * carry the song's famous part, as MP3 (`EngineAudioIngestionService` keeps
 * MP3 and WAV only).
 *
 * ffmpeg is the only dependency. Without it on the PATH the service says so
 * through `isAvailable()` and the caller leaves the slot for a reviewer,
 * exactly as before this existed.
 */
@Injectable()
export class AudioTrimmerService {
  private readonly logger = new Logger(AudioTrimmerService.name);
  private available?: boolean;

  constructor(private readonly binary: string = 'ffmpeg') {}

  isAvailable(): boolean {
    if (this.available === undefined) {
      try {
        const probe = spawnSync(this.binary, ['-version'], {
          stdio: 'ignore',
          timeout: 5_000,
        });
        this.available = probe.status === 0;
      } catch {
        this.available = false;
      }
      if (!this.available) {
        this.logger.warn(
          'ffmpeg not found: song clips are left for a reviewer',
        );
      }
    }
    return this.available;
  }

  /** The whole input as MP3 (so the audio check can hear an AAC preview). */
  toMp3(input: Buffer): Promise<Buffer> {
    return this.run(input, null);
  }

  /**
   * One window of the input as MP3, with short fades so it never clicks.
   * Rejects with `SilentClipError` rather than hand back a silent clip.
   */
  cutMp3(input: Buffer, window: TrimWindow): Promise<Buffer> {
    if (
      !Number.isFinite(window.startSeconds) ||
      !Number.isFinite(window.durationSeconds) ||
      window.startSeconds < 0 ||
      window.durationSeconds <= 0
    ) {
      return Promise.reject(new Error('invalid trim window'));
    }
    return this.run(input, window).then(async (clip) => {
      const maxVolumeDb = await this.maxVolumeDb(clip);
      if (maxVolumeDb <= SILENT_MAX_VOLUME_DB) {
        throw new SilentClipError(maxVolumeDb);
      }
      return clip;
    });
  }

  /**
   * Several recordings as one MP3: one after the other with a small gap, all
   * at once, or one of them, backwards or not. Each is cut from its first
   * sound, made as loud as the others and faded at its ends; nothing written
   * inside a source file (its title, its singer) reaches the result.
   */
  async joinMp3(
    inputs: readonly Buffer[],
    join: { recipe: JoinRecipe; partSeconds: number; gapSeconds: number },
  ): Promise<Buffer> {
    if (
      !inputs.length ||
      !(join.partSeconds > 0) ||
      !(join.gapSeconds >= 0) ||
      ((join.recipe === 'reverse' || join.recipe === 'single') &&
        inputs.length !== 1)
    )
      throw new Error('invalid join');
    const parts: Buffer[] = [];
    for (const input of inputs)
      parts.push(await this.evenPart(input, join.partSeconds));
    const joined =
      join.recipe === 'overlay'
        ? mixed(parts)
        : join.recipe === 'reverse'
          ? reversed(parts[0])
          : inARow(parts, join.gapSeconds);
    return this.exec(joined, [
      ...PCM_ARGS,
      '-i',
      'pipe:0',
      ...(join.recipe === 'overlay' ? ['-af', EVEN_LOUDNESS] : []),
      '-map_metadata',
      '-1',
      ...MP3_ARGS,
    ]);
  }

  private async evenPart(input: Buffer, seconds: number): Promise<Buffer> {
    const fadeOutAt = Math.max(0, seconds - 0.25).toFixed(2);
    const part = await this.exec(input, [
      '-i',
      'pipe:0',
      '-vn',
      '-af',
      `${DROP_LEADING_SILENCE},atrim=duration=${seconds.toFixed(2)},` +
        `asetpts=PTS-STARTPTS,${EVEN_LOUDNESS},aresample=${PCM_RATE},` +
        `afade=t=in:d=0.04,afade=t=out:st=${fadeOutAt}:d=0.25`,
      ...PCM_ARGS,
      'pipe:1',
    ]);
    const held = part.length / PCM_FRAME_BYTES / PCM_RATE;
    if (held < seconds - SHORT_CUT_SECONDS)
      throw new Error(`the recording holds ${held.toFixed(1)}s of ${seconds}s`);
    let peak = 0;
    for (let at = 0; at + 1 < part.length; at += 2)
      peak = Math.max(peak, Math.abs(part.readInt16LE(at)));
    const peakDb = peak ? 20 * Math.log10(peak / 32_768) : -91;
    if (peakDb <= SILENT_MAX_VOLUME_DB)
      throw new SilentClipError(Math.round(peakDb));
    return part;
  }

  /**
   * How long the input plays, by decoding it (fast: nothing is encoded). A
   * recording fetched from elsewhere has no known bitrate to read it off.
   */
  async durationSeconds(input: Buffer): Promise<number> {
    const stderr = await this.decode(input);
    const last = [...stderr.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)].at(
      -1,
    );
    if (!last) throw new Error('ffmpeg could not read the audio');
    return Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
  }

  /** The loudest sample of a clip, in dB (0 is full scale). */
  private async maxVolumeDb(clip: Buffer): Promise<number> {
    const stderr = await this.decode(clip, ['-af', 'volumedetect']);
    const found = /max_volume: (-?\d+(?:\.\d+)?) dB/.exec(stderr);
    if (!found) throw new Error('ffmpeg could not measure the clip');
    return Number(found[1]);
  }

  /** Decodes the input to nowhere and returns the end of ffmpeg's report. */
  private decode(input: Buffer, filter: string[] = []): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const child = spawn(
        this.binary,
        ['-hide_banner', '-i', 'pipe:0', '-vn', ...filter, '-f', 'null', '-'],
        { stdio: ['pipe', 'ignore', 'pipe'] },
      );
      let stderr = '';
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('ffmpeg timed out'));
      }, timeoutFor(input));
      child.stderr.on('data', (chunk: Buffer) => {
        stderr = (stderr + chunk.toString()).slice(-2000);
      });
      child.on('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code !== 0) {
          reject(new Error(`ffmpeg could not read the audio (exit ${code})`));
          return;
        }
        resolve(stderr);
      });
      child.stdin.on('error', () => undefined);
      child.stdin.end(input);
    });
  }

  private run(input: Buffer, window: TrimWindow | null): Promise<Buffer> {
    const args = ['-i', 'pipe:0'];
    if (window) {
      const start = window.startSeconds.toFixed(2);
      const duration = window.durationSeconds.toFixed(2);
      const fadeOutAt = Math.max(0, window.durationSeconds - 0.15).toFixed(2);
      // The window is cut inside the filter and its clock restarted, so the
      // fades are timed on the clip. `-ss` after `-i` left them on the
      // source's clock: every later start came out silent.
      args.push(
        '-af',
        `atrim=start=${start}:duration=${duration},asetpts=PTS-STARTPTS,` +
          `afade=t=in:d=0.08,afade=t=out:st=${fadeOutAt}:d=0.15`,
      );
    }
    return this.exec(input, [...args, '-vn', ...MP3_ARGS]);
  }

  /** One ffmpeg run, from memory to memory. */
  private exec(input: Buffer, args: readonly string[]): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const child = spawn(
        this.binary,
        ['-hide_banner', '-loglevel', 'error', ...args],
        { stdio: ['pipe', 'pipe', 'pipe'] },
      );
      const chunks: Buffer[] = [];
      let size = 0;
      let stderr = '';
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('ffmpeg timed out'));
      }, timeoutFor(input));
      child.stdout.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_OUTPUT_BYTES) {
          child.kill('SIGKILL');
          return;
        }
        chunks.push(chunk);
      });
      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString().slice(0, 500);
      });
      child.on('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (size > MAX_OUTPUT_BYTES) {
          reject(new Error('ffmpeg output too large'));
        } else if (code !== 0 || size === 0) {
          reject(new Error(`ffmpeg exited ${code}: ${stderr.trim()}`));
        } else {
          resolve(Buffer.concat(chunks));
        }
      });
      // A refused stdin (the process already died) surfaces through 'close'.
      child.stdin.on('error', () => undefined);
      child.stdin.end(input);
    });
  }
}

const inARow = (parts: readonly Buffer[], gapSeconds: number): Buffer => {
  const gap = Buffer.alloc(Math.round(gapSeconds * PCM_RATE) * PCM_FRAME_BYTES);
  return Buffer.concat(
    parts.flatMap((part, at) => (at ? [gap, part] : [part])),
  );
};

/** The average of the songs, so the sum never clips. */
const mixed = (parts: readonly Buffer[]): Buffer => {
  const out = Buffer.alloc(Math.min(...parts.map((part) => part.length)));
  for (let at = 0; at + 1 < out.length; at += 2) {
    const sum = parts.reduce((total, part) => total + part.readInt16LE(at), 0);
    out.writeInt16LE(Math.round(sum / parts.length), at);
  }
  return out;
};

/** Last moment first; left and right keep their sides. */
const reversed = (part: Buffer): Buffer => {
  const frames = Math.floor(part.length / PCM_FRAME_BYTES);
  const out = Buffer.alloc(frames * PCM_FRAME_BYTES);
  for (let at = 0; at < frames; at += 1)
    part.copy(
      out,
      (frames - 1 - at) * PCM_FRAME_BYTES,
      at * PCM_FRAME_BYTES,
      (at + 1) * PCM_FRAME_BYTES,
    );
  return out;
};
