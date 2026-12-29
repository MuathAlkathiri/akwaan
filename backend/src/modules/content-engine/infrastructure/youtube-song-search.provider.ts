import { execFile } from 'child_process';
import { Injectable, Logger } from '@nestjs/common';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';

export const YOUTUBE_AUDIO_PROVIDER = 'youtube';
export const YOUTUBE_LICENCE_NOTE =
  'YouTube video; rights not cleared (advisory, D-012)';

export interface YoutubeVideo {
  id: string;
  title: string;
  channel: string;
  seconds: number | null;
  /** Absent when YouTube did not say. */
  views?: number;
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

const channelIsOfficial = (
  video: YoutubeVideo,
  artists: readonly string[],
): boolean => {
  const channel = fold(video.channel);
  return (
    OFFICIAL_CHANNEL.test(video.channel) ||
    artists.some((artist) => channel.includes(artist))
  );
};

/** Another performance of the song, or not the song's own sound at all. */
const OTHER_VERSION =
  /\b(?:live|cover|remix|karaoke|instrumental|slowed|sped up|reverb|reaction|teaser|lesson|tutorial|medley|mashup)\b|حفل|حفلة|مباشر|جلسة|كوفر|ريمكس|كاريوكي|موسيقى فقط|بدون موسيقى|عزف|تعليم|برومو|ميدلي/iu;

/**
 * The one video that clearly leads, or null when the owner should choose.
 *
 * YouTube gives no score, so the lead is read from the facts the ranking
 * already uses. A video leads when it comes from an official channel, its
 * title carries the song's whole title, and it is the recording itself, not a
 * concert, a cover or a remix. Exactly one such video is a clear lead; two
 * are a choice, and none is a guess.
 */
export function clearYoutubeLead(
  videos: readonly YoutubeVideo[],
  songTitles: readonly string[],
  artistNames: readonly string[] = [],
): YoutubeVideo | null {
  const artists = artistNames.map(fold).filter((name) => name.length >= 3);
  // Word by word: the answer rule drops «ال» from the first word only, and a
  // title often puts the artist before the song.
  const words = (value: string) =>
    ` ${fold(value).split(' ').map(normalizeAnswer).filter(Boolean).join(' ')} `;
  const titles = songTitles
    .map(words)
    .filter((title) => title.trim().length >= 3);
  const leading = rankYoutubeVideos(videos, artistNames).filter(
    (video) =>
      channelIsOfficial(video, artists) &&
      titles.some((title) => words(video.title).includes(title)) &&
      !OTHER_VERSION.test(video.title),
  );
  return leading.length === 1 ? leading[0] : null;
}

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
  const official = (video: YoutubeVideo) => channelIsOfficial(video, artists);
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
        '%(id)s\t%(duration)s\t%(channel)s\t%(title)s\t%(view_count)s',
        // One argument, behind the search prefix: never read as an option.
        `ytsearch${count}:${term}`,
      ],
      45_000,
    );
    const videos: YoutubeVideo[] = [];
    for (const line of found.out.split('\n')) {
      const [id, seconds, channel, ...title] = line.split('\t');
      if (!isYoutubeVideoId(id)) continue;
      // The count is the last field; a title may hold a tab of its own.
      const counted =
        title.length > 1 && /^(?:\d+|NA)$/.test(title[title.length - 1].trim())
          ? Number(title.pop())
          : NaN;
      videos.push({
        id,
        seconds: Number.isFinite(Number(seconds)) ? Number(seconds) : null,
        channel: (channel ?? '').trim(),
        title: title.join(' ').trim(),
        ...(Number.isFinite(counted) ? { views: counted } : {}),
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

const VOICE_TITLE = /voice ?lines?|dialogue|quotes?|all lines|صوت/i;
const NOT_VOICE_TITLE = /boss fight|gameplay|walkthrough|full game|reaction/i;

/**
 * A voice slot wants an upload of lines, not a playthrough. Stable: results
 * with equal scores keep the order they came in.
 */
export function rankVoiceVideos(
  videos: readonly YoutubeVideo[],
): YoutubeVideo[] {
  const score = (video: YoutubeVideo): number =>
    (VOICE_TITLE.test(video.title) ? 2 : 0) -
    (NOT_VOICE_TITLE.test(video.title) ? 2 : 0) +
    (video.seconds !== null && video.seconds <= 900 ? 1 : 0) -
    (video.seconds !== null && video.seconds > 1800 ? 1 : 0);
  return videos
    .map((video, index) => ({ video, index, score: score(video) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.video);
}
