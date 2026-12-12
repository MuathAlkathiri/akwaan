import { execFile } from 'child_process';
import { Injectable, Logger } from '@nestjs/common';

export const YOUTUBE_AUDIO_PROVIDER = 'youtube';
export const YOUTUBE_LICENCE_NOTE =
  'YouTube video; rights not cleared (advisory, D-012)';

export interface YoutubeVideo {
  id: string;
  title: string;
  channel: string;
  seconds: number | null;
}

/** A YouTube video id, and nothing else, may reach a command line or a URL. */
export const isYoutubeVideoId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value);

export const youtubeWatchUrl = (id: string): string =>
  `https://www.youtube.com/watch?v=${id}`;

/** The id of a watch URL this provider wrote; anything else is `null`. */
export const youtubeVideoIdOf = (url: unknown): string | null => {
  const match =
    typeof url === 'string'
      ? /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})$/.exec(url)
      : null;
  return match ? match[1] : null;
};

/**
 * Shorts and all-night streams are out. The ceiling is high on purpose: a طرب
 * song runs half an hour and more («صوتك يناديني» got no results at 15 min).
 */
const MIN_SECONDS = 40;
const MAX_SECONDS = 90 * 60;

/** Words a channel that owns the recording tends to carry in its name. */
const OFFICIAL_CHANNEL =
  /rotana|spacetoon|سبيستون|vevo|official|الرسمي|\s-\stopic$|mbc|platinum records|lifestylez|music master|melody|mazzika|stars records/i;

const fold = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Official uploads first, in the order YouTube returned them, then the rest.
 * A channel is taken as official when its name is one of the known labels or
 * carries the artist's own name.
 */
export function rankYoutubeVideos(
  videos: readonly YoutubeVideo[],
  artistNames: readonly string[] = [],
  options: { minSeconds?: number } = {},
): YoutubeVideo[] {
  // A game sound can be a ten-second upload of one announcer line; a song
  // shorter than MIN_SECONDS is a teaser.
  const minSeconds = options.minSeconds ?? MIN_SECONDS;
  const artists = artistNames.map(fold).filter((name) => name.length >= 3);
  const official = (video: YoutubeVideo) => {
    const channel = fold(video.channel);
    return (
      OFFICIAL_CHANNEL.test(video.channel) ||
      artists.some((artist) => channel.includes(artist))
    );
  };
  const usable = videos.filter(
    (video) =>
      video.seconds === null ||
      (video.seconds >= minSeconds && video.seconds <= MAX_SECONDS),
  );
  return [...usable.filter(official), ...usable.filter((v) => !official(v))];
}

/**
 * Finds a song on YouTube by name. Search only: this host is refused the
 * media itself («Sign in to confirm you’re not a bot», staging probe of
 * 2026-12-11), so the clip is fetched elsewhere and sent up.
 */
@Injectable()
export class YoutubeSongSearchProvider {
  private readonly logger = new Logger(YoutubeSongSearchProvider.name);

  protected run(
    args: string[],
    timeoutMs: number,
  ): Promise<{ ok: boolean; out: string; err: string }> {
    return new Promise((resolve) => {
      execFile(
        'yt-dlp',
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
  }

  /** Up to `limit` videos for `query`; empty when the search could not run. */
  async search(query: string, limit = 8): Promise<YoutubeVideo[]> {
    const term = query.replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!term) return [];
    const count = Math.max(1, Math.min(10, Math.floor(limit)));
    const found = await this.run(
      [
        '--no-update',
        '--no-warnings',
        '--flat-playlist',
        '--print',
        '%(id)s\t%(duration)s\t%(channel)s\t%(title)s',
        // One argument, behind the search prefix: never read as an option.
        `ytsearch${count}:${term}`,
      ],
      45_000,
    );
    const videos: YoutubeVideo[] = [];
    for (const line of found.out.split('\n')) {
      const [id, seconds, channel, ...title] = line.split('\t');
      if (!isYoutubeVideoId(id)) continue;
      videos.push({
        id,
        seconds: Number.isFinite(Number(seconds)) ? Number(seconds) : null,
        channel: (channel ?? '').trim(),
        title: title.join(' ').trim(),
      });
    }
    if (!videos.length && found.err) {
      this.logger.warn(
        `youtube search gave nothing (${term}): ${found.err.trim().split('\n').pop()?.slice(0, 200)}`,
      );
    }
    return videos;
  }
}
