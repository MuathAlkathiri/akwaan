import { execFile } from 'child_process';
import { mkdtemp, readdir, rm, stat } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { Injectable } from '@nestjs/common';

export interface YoutubeProbeStep {
  step: 'tool' | 'search' | 'clip';
  ok: boolean;
  ms: number;
  /** What the step found, or the tail of what the tool said when it failed. */
  detail: string;
}

export interface YoutubeProbeResult {
  query: string;
  steps: YoutubeProbeStep[];
  results: Array<{
    id: string;
    seconds: number | null;
    channel: string;
    title: string;
  }>;
  clip?: { videoId: string; bytes: number };
}

type Run = (
  file: string,
  args: string[],
  timeoutMs: number,
) => Promise<{ ok: boolean; out: string; err: string }>;

const run: Run = (file, args, timeoutMs) =>
  new Promise((resolve) => {
    execFile(
      file,
      args,
      { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout, stderr) =>
        resolve({
          ok: !error,
          out: String(stdout ?? ''),
          err: String(stderr ?? '') || (error ? error.message : ''),
        }),
    );
  });

const tail = (text: string, max = 600): string =>
  text.trim().split('\n').slice(-6).join('\n').slice(-max);

/** A YouTube video id, and nothing else, may reach the command line. */
export const isYoutubeVideoId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value);

/**
 * Can this host search YouTube and fetch fifteen seconds of a video's sound?
 *
 * A trial, not a feature: YouTube often refuses cloud hosts outright, and the
 * design of any real fetch depends on the answer. Nothing is stored — the clip
 * is written to a scratch folder, measured and deleted.
 */
@Injectable()
export class YoutubeProbeService {
  private readonly run: Run = run;

  async probe(input: {
    query: string;
    videoId?: string;
  }): Promise<YoutubeProbeResult> {
    const query = input.query.replace(/\s+/g, ' ').trim().slice(0, 120);
    const steps: YoutubeProbeStep[] = [];
    const timed = async (
      step: YoutubeProbeStep['step'],
      work: () => Promise<{ ok: boolean; detail: string }>,
    ) => {
      const started = Date.now();
      const done = await work();
      steps.push({ step, ms: Date.now() - started, ...done });
      return done.ok;
    };
    const result: YoutubeProbeResult = { query, steps, results: [] };

    const hasTool = await timed('tool', async () => {
      const version = await this.run('yt-dlp', ['--version'], 20_000);
      return {
        ok: version.ok,
        detail: version.ok ? version.out.trim() : tail(version.err),
      };
    });
    if (!hasTool) return result;

    await timed('search', async () => {
      const found = await this.run(
        'yt-dlp',
        [
          '--no-update',
          '--no-warnings',
          '--flat-playlist',
          '--print',
          '%(id)s\t%(duration)s\t%(channel)s\t%(title)s',
          // One argument, behind the search prefix: never read as an option.
          `ytsearch5:${query}`,
        ],
        60_000,
      );
      for (const line of found.out.split('\n')) {
        const [id, seconds, channel, title] = line.split('\t');
        if (!isYoutubeVideoId(id)) continue;
        result.results.push({
          id,
          seconds: Number.isFinite(Number(seconds)) ? Number(seconds) : null,
          channel: channel ?? '',
          title: title ?? '',
        });
      }
      return {
        ok: result.results.length > 0,
        detail: result.results.length
          ? `${result.results.length} result(s)`
          : tail(found.err) || 'no results',
      };
    });

    const videoId = isYoutubeVideoId(input.videoId)
      ? input.videoId
      : result.results[0]?.id;
    if (!videoId) return result;

    const folder = await mkdtemp(join(tmpdir(), 'yt-probe-'));
    try {
      await timed('clip', async () => {
        const fetched = await this.run(
          'yt-dlp',
          [
            '--no-update',
            '--no-warnings',
            '--no-playlist',
            // The image has Node and no Deno; yt-dlp needs one of them to
            // answer YouTube's player challenge.
            '--js-runtimes',
            'node',
            '-f',
            'bestaudio',
            '--download-sections',
            '*10-25',
            '-x',
            '--audio-format',
            'mp3',
            '-o',
            join(folder, 'clip.%(ext)s'),
            `https://www.youtube.com/watch?v=${videoId}`,
          ],
          120_000,
        );
        const files = await readdir(folder);
        const clip = files.find((name) => name.endsWith('.mp3'));
        const bytes = clip ? (await stat(join(folder, clip))).size : 0;
        if (bytes > 0) result.clip = { videoId, bytes };
        return {
          ok: bytes > 0,
          detail:
            bytes > 0
              ? `${bytes} bytes from ${videoId}`
              : tail(fetched.err) || 'no file written',
        };
      });
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
    return result;
  }
}
