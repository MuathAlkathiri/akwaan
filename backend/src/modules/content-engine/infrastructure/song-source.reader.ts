import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { parseChartRows, type ChartRow } from '../domain/song-title-match';
import { EngineSongSourceAnswerDocument } from '../schemas/engine-song-source.schema';
import {
  ItunesSongPreviewDiscoveryProvider,
  type ArtistSong,
} from './itunes-song-preview.discovery';
import {
  YoutubeSongSearchProvider,
  type YoutubeVideo,
} from './youtube-song-search.provider';

const CHART_URL = 'https://kworb.net/spotify/country/sa_daily_totals.html';
const DEEZER_URL = 'https://api.deezer.com';
const USER_AGENT = 'Mozilla/5.0 (compatible; song-finder/1.0)';
/** The page holds thousands; far fewer means its layout changed. */
const MIN_CHART_ROWS = 1_000;
/** A song shorter in the chart than this is of no use to any recipe. */
const MIN_CHART_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_TIMEOUT_MS = 25_000;

export type SongSite = 'chart' | 'store' | 'deezer' | 'youtube';
const SITE_AR: Readonly<Record<SongSite, string>> = {
  chart: 'القائمة السعودية',
  store: 'متجر أبل',
  deezer: 'ديزر',
  youtube: 'يوتيوب',
};
/** The pause between two calls to one site; each refuses bursts. */
const PAUSE_MS: Readonly<Record<SongSite, number>> = {
  chart: 0,
  store: 3_200,
  deezer: 400,
  youtube: 1_500,
};
/** Before the second try, slower than the pace that was refused. */
const SECOND_TRY_MS = 15_000;

/** The site did not answer: nothing is known about the song. */
export class SongSiteRefused extends Error {
  constructor(readonly site: SongSite) {
    super(`${site} refused`);
  }
}
/** This refill has asked for as much as it may. */
export class SongSearchSpent extends Error {}

/** One refill's reading: how much it asked, and who refused it. */
export interface SongSourceSession {
  asked: number;
  readonly maxAsked: number;
  readonly endsAt: number;
  readonly refused: Set<SongSite>;
}

/**
 * Reads the sites songs are found on: one call at a time to each, slowly, and
 * every answer kept in the database. A site that refuses is asked once more
 * and then left for the rest of the refill.
 */
@Injectable()
export class SongSourceReader {
  private readonly logger = new Logger(SongSourceReader.name);
  private readonly lastAsked = new Map<SongSite, number>();
  /** Tests give their own. */
  fetchImpl: typeof fetch = (...args) => fetch(...args);
  sleep = (ms: number): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, ms));
  now: () => number = () => Date.now();

  constructor(
    @InjectModel(EngineSongSourceAnswerDocument.name)
    private readonly answers: Model<EngineSongSourceAnswerDocument>,
    @Optional()
    @Inject(ItunesSongPreviewDiscoveryProvider)
    private readonly store?: ItunesSongPreviewDiscoveryProvider | null,
    @Optional()
    @Inject(YoutubeSongSearchProvider)
    private readonly youtube?: YoutubeSongSearchProvider | null,
  ) {}

  get ready(): boolean {
    return Boolean(this.store);
  }

  open(limits: { maxAsked: number; maxMs: number }): SongSourceSession {
    return {
      asked: 0,
      maxAsked: limits.maxAsked,
      endsAt: this.now() + limits.maxMs,
      refused: new Set(),
    };
  }

  /** What the owner is told when a site did not answer. */
  notesOf(session: SongSourceSession): string[] {
    return [...session.refused].map(
      (site) => `${SITE_AR[site]} ما رد علينا، ممكن فيه أغاني أكثر`,
    );
  }

  /** Songs long in the Saudi chart, the longest first. */
  chart(session: SongSourceSession): Promise<ChartRow[]> {
    return this.ask(session, 'chart', 'chart:sa', 7, async () => {
      const rows = parseChartRows(await this.page(CHART_URL));
      if (rows.length < MIN_CHART_ROWS)
        throw new Error(`the chart page gave ${rows.length} rows`);
      return rows
        .filter(({ days }) => days >= MIN_CHART_DAYS)
        .sort((a, b) => b.days - a.days);
    });
  }

  /** A singer's songs in the store's order. */
  catalogue(
    session: SongSourceSession,
    artistId: number,
  ): Promise<ArtistSong[]> {
    return this.ask(session, 'store', `catalogue:${artistId}`, 30, () =>
      this.store!.artistCatalogue(artistId),
    );
  }

  /** The store's own Arabic title, or null when its page has none. */
  arabicTitle(
    session: SongSourceSession,
    trackId: number,
  ): Promise<string | null> {
    return this.ask(session, 'store', `title:${trackId}`, 30, async () => {
      try {
        return (await this.store!.arabicNames(trackId)).title ?? null;
      } catch (error) {
        if (/\b404\b/.test(messageOf(error))) return null;
        throw error;
      }
    });
  }

  artistNamed(session: SongSourceSession, name: string): Promise<ArtistSong[]> {
    return this.ask(session, 'store', `artist:${name}`, 30, () =>
      this.store!.songsNamed(name),
    );
  }

  videos(session: SongSourceSession, query: string): Promise<YoutubeVideo[]> {
    return this.ask(session, 'youtube', `videos:${query}`, 30, async () => {
      const found = (await this.youtube?.search(query, 5)) ?? [];
      // The search says nothing of why it came back empty.
      if (!found.length) throw new Error('no answer');
      return found;
    });
  }

  /** Deezer's songs for a query: who sings each, and its album. */
  deezerSongs(
    session: SongSourceSession,
    query: string,
  ): Promise<Array<{ title: string; artist: string; albumId: number }>> {
    return this.ask(session, 'deezer', `deezer:${query}`, 30, async () => {
      const { data } = await this.deezer<{
        data?: Array<{
          title: string;
          artist: { name: string };
          album: { id: number };
        }>;
      }>(`/search?limit=10&q=${encodeURIComponent(query)}`);
      return (data ?? []).map(({ title, artist, album }) => ({
        title,
        artist: artist.name,
        albumId: album.id,
      }));
    });
  }

  deezerAlbumYear(
    session: SongSourceSession,
    albumId: number,
  ): Promise<number | null> {
    return this.ask(
      session,
      'deezer',
      `deezer-album:${albumId}`,
      30,
      async () => {
        const { release_date: date } = await this.deezer<{
          release_date?: string;
        }>(`/album/${albumId}`);
        const year = Number(date?.slice(0, 4));
        return year > 1900 ? year : null;
      },
    );
  }

  private async deezer<T>(path: string): Promise<T> {
    const answer = JSON.parse(await this.page(`${DEEZER_URL}${path}`)) as T & {
      error?: { code?: number; message?: string };
    };
    // 800 is «no data»; a spent quota also comes as a 200.
    if (answer.error && answer.error.code !== 800)
      throw new Error(answer.error.message ?? 'deezer error');
    return answer;
  }

  private async page(url: string): Promise<string> {
    const response = await this.fetchImpl(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  }

  private async ask<T>(
    session: SongSourceSession,
    site: SongSite,
    key: string,
    maxAgeDays: number,
    read: () => Promise<T>,
  ): Promise<T> {
    const kept = await this.answers
      .findOne({ key })
      .lean<{ value: T; readAt: Date }>()
      .exec();
    const old =
      !kept || this.now() - kept.readAt.getTime() > maxAgeDays * DAY_MS;
    if (!old) return kept.value;
    // An old answer is better than none.
    const refuse = (): T => {
      if (kept) return kept.value;
      throw new SongSiteRefused(site);
    };
    if (session.refused.has(site)) return refuse();
    for (const tries of [1, 2]) {
      if (session.asked >= session.maxAsked || this.now() >= session.endsAt)
        throw new SongSearchSpent('the refill has asked enough');
      session.asked += 1;
      const pause = tries === 1 ? PAUSE_MS[site] : SECOND_TRY_MS;
      const wait = (this.lastAsked.get(site) ?? 0) + pause - this.now();
      if (wait > 0) await this.sleep(wait);
      try {
        const value = await read();
        await this.answers
          .updateOne(
            { key },
            { $set: { value, readAt: new Date(this.now()) } },
            { upsert: true },
          )
          .exec();
        return value;
      } catch (error) {
        this.logger.warn(`song sources: ${key}: ${messageOf(error)}`);
      } finally {
        this.lastAsked.set(site, this.now());
      }
    }
    session.refused.add(site);
    return refuse();
  }
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
