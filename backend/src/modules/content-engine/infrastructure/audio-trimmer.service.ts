import { Injectable, Logger } from '@nestjs/common';
import { spawn, spawnSync } from 'child_process';

const TRIM_TIMEOUT_MS = 20_000;
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024;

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
        this.logger.warn('ffmpeg not found: song clips are left for a reviewer');
      }
    }
    return this.available;
  }

  /** The whole input as MP3 (so the audio check can hear an AAC preview). */
  toMp3(input: Buffer): Promise<Buffer> {
    return this.run(input, null);
  }

  /** One window of the input as MP3, with short fades so it never clicks. */
  cutMp3(input: Buffer, window: TrimWindow): Promise<Buffer> {
    if (
      !Number.isFinite(window.startSeconds) ||
      !Number.isFinite(window.durationSeconds) ||
      window.startSeconds < 0 ||
      window.durationSeconds <= 0
    ) {
      return Promise.reject(new Error('invalid trim window'));
    }
    return this.run(input, window);
  }

  private run(input: Buffer, window: TrimWindow | null): Promise<Buffer> {
    const args = ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0'];
    if (window) {
      const start = window.startSeconds.toFixed(2);
      const duration = window.durationSeconds.toFixed(2);
      const fadeOutAt = Math.max(0, window.durationSeconds - 0.15).toFixed(2);
      args.push(
        '-ss',
        start,
        '-t',
        duration,
        '-af',
        `afade=t=in:d=0.08,afade=t=out:st=${fadeOutAt}:d=0.15`,
      );
    }
    args.push('-vn', '-ac', '2', '-ar', '44100', '-b:a', '160k', '-f', 'mp3', 'pipe:1');

    return new Promise<Buffer>((resolve, reject) => {
      const child = spawn(this.binary, args, { stdio: ['pipe', 'pipe', 'pipe'] });
      const chunks: Buffer[] = [];
      let size = 0;
      let stderr = '';
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('ffmpeg timed out'));
      }, TRIM_TIMEOUT_MS);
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
