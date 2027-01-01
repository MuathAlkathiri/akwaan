import { Injectable, Logger } from '@nestjs/common';

export const ITUNES_SONG_PREVIEW_PROVIDER = 'itunes-preview' as const;

/**
 * The rights note every clip from here carries (owner decision D-012: rights
 * are advisory, never assumed). Apple publishes these previews to promote the
 * track; using a few seconds of one in a game is not a licence anyone granted.
 */
export const ITUNES_PREVIEW_LICENCE_NOTE =
  'Apple iTunes 30-second preview — promotional; rights advisory, not cleared (D-012)';

const SEARCH_URL = 'https://itunes.apple.com/search';
const SONG_PAGE_URL = 'https://music.apple.com';
const PREVIEW_URL_PATTERN =
  /^https:\/\/audio-ssl\.itunes\.apple\.com\/itunes-assets\/[A-Za-z0-9._~%/+-]+\.(m4a|aac|mp3)$/i;
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (compatible; AkwaanContentEngine/1.0; +https://playakwaan.com)';
const SEARCH_TIMEOUT_MS = 8_000;
const DOWNLOAD_TIMEOUT_MS = 12_000;
/** A 30-second AAC preview is ~0.5–1.2 MB; anything far larger is not one. */
export const ITUNES_PREVIEW_MAX_BYTES = 3 * 1024 * 1024;
const MAX_LIMIT = 10;

/**
 * Versions a question about "the song" never means: a remix, a cover, a live
 * take, a karaoke track. Matched as whole words in the track or collection
 * name, in English and Arabic.
 */
const NOT_THE_ORIGINAL =
  /\b(remix|mix|live|cover|karaoke|instrumental|acoustic|sped up|slowed|reverb|8d|tribute|edit)\b|ريمكس|مباشر|حفلة|حفل|كاريوكي|موسيقى فقط|توزيع جديد/i;

/** Session albums («جلسات»): the store's Gulf catalogue is full of them. */
const SESSION_TAKE =
  /\b(jalsat|jalsa|jalsah|jalset|galasah|galsat)\b|جلسة|جلسات/i;

export interface SongPreviewQuery {
  /** What to search for: the song and its artist, e.g. "Al Amaken Mohammed Abdu". */
  term: string;
  /** Optional Arabic search used when the Latin one finds nothing. */
  termAr?: string;
  /** Storefront: `sa` carries the Arabic catalogue best. */
  country?: string;
}

export interface SongPreview {
  trackName: string;
  artistName: string;
  collectionName?: string;
  previewUrl: string;
  trackViewUrl: string;
  releaseYear?: number;
}

/** One song of an artist's store catalogue, with the ids that pin it. */
export interface ArtistSong extends SongPreview {
  trackId: number;
  artistId: number;
  trackSeconds?: number;
  /** The store's shelf: «Khaleeji», «Islamic». */
  genre?: string;
}

export interface SongPreviewOptions {
  userAgent?: string;
  fetchImpl?: typeof fetch;
}

export function isItunesPreviewUrl(url: string): boolean {
  return PREVIEW_URL_PATTERN.test(url.trim());
}

function isOriginalVersion(trackName: string, collectionName?: string): boolean {
  return !NOT_THE_ORIGINAL.test(`${trackName} ${collectionName ?? ''}`);
}

const LOOKUP_URL = 'https://itunes.apple.com/lookup';
/** Ids one lookup call carries. */
const LOOKUP_BATCH = 50;

/** One store row as a song with its ids, or null when it is not a playable track. */
function artistSongOf(row: Record<string, unknown>): ArtistSong | null {
  const str = (key: string) =>
    typeof row[key] === 'string' ? (row[key] as string).trim() : '';
  const { trackId, artistId } = row;
  if (typeof trackId !== 'number' || !Number.isInteger(trackId)) return null;
  if (typeof artistId !== 'number' || !Number.isInteger(artistId)) return null;
  const previewUrl = str('previewUrl');
  const trackName = str('trackName');
  const artistName = str('artistName');
  if (!trackName || !artistName || !isItunesPreviewUrl(previewUrl)) return null;
  const collectionName = str('collectionName') || undefined;
  const genre = str('primaryGenreName');
  const year = Number.parseInt(str('releaseDate').slice(0, 4), 10);
  const millis = row.trackTimeMillis;
  return {
    trackId,
    artistId,
    trackName,
    artistName,
    ...(collectionName ? { collectionName } : {}),
    previewUrl,
    trackViewUrl: str('trackViewUrl') || previewUrl,
    ...(Number.isFinite(year) ? { releaseYear: year } : {}),
    ...(genre ? { genre } : {}),
    ...(typeof millis === 'number' && millis > 0
      ? { trackSeconds: Math.round(millis / 1000) }
      : {}),
  };
}

/**
 * Finds a song's official 30-second preview through the iTunes Search API —
 * free, keyless, and the source the Music World's first audio came from
 * (roadmap §25.9). It only finds candidates: which part of the preview holds
 * the moment a question asks for, and whether it is the right song at all, is
 * decided by listening to it (`MediaAudioCheckService.locateSongPart`).
 */
@Injectable()
export class ItunesSongPreviewDiscoveryProvider {
  private readonly logger = new Logger(ItunesSongPreviewDiscoveryProvider.name);
  private readonly userAgent: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: SongPreviewOptions = {}) {
    this.userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async searchSongs(
    query: SongPreviewQuery,
    options: { limit?: number } = {},
  ): Promise<SongPreview[]> {
    const limit = Math.min(Math.max(options.limit ?? 5, 1), MAX_LIMIT);
    const terms = [query.term, query.termAr]
      .map((term) => term?.replace(/\s+/g, ' ').trim())
      .filter((term): term is string => Boolean(term));
    for (const term of terms) {
      const found = await this.search(term, query.country ?? 'sa', limit);
      if (found.length) return found;
    }
    return [];
  }

  private async search(
    term: string,
    country: string,
    limit: number,
  ): Promise<SongPreview[]> {
    const url = new URL(SEARCH_URL);
    url.searchParams.set('term', term);
    url.searchParams.set('media', 'music');
    url.searchParams.set('entity', 'song');
    url.searchParams.set('country', country);
    // Ask for more than needed: remixes and live takes are dropped below.
    url.searchParams.set('limit', String(Math.min(limit * 3, 25)));
    const response = await this.request(url.toString(), SEARCH_TIMEOUT_MS);
    if (!response.ok) {
      throw new Error(`iTunes search HTTP ${response.status}`);
    }
    const data = (await response.json()) as {
      results?: Array<Record<string, unknown>>;
    };
    const seen = new Set<string>();
    const songs: SongPreview[] = [];
    for (const row of data.results ?? []) {
      const str = (key: string) =>
        typeof row[key] === 'string' ? (row[key] as string).trim() : '';
      const previewUrl = str('previewUrl');
      const trackName = str('trackName');
      const artistName = str('artistName');
      const collectionName = str('collectionName') || undefined;
      if (!trackName || !artistName || !isItunesPreviewUrl(previewUrl)) continue;
      if (!isOriginalVersion(trackName, collectionName)) continue;
      const key = `${trackName}|${artistName}`.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const year = Number.parseInt(str('releaseDate').slice(0, 4), 10);
      songs.push({
        trackName,
        artistName,
        ...(collectionName ? { collectionName } : {}),
        previewUrl,
        trackViewUrl: str('trackViewUrl') || previewUrl,
        ...(Number.isFinite(year) ? { releaseYear: year } : {}),
      });
      if (songs.length >= limit) break;
    }
    return songs;
  }

  /**
   * An artist's songs as the store ranks them, kept only when the store
   * credits them to that artist id (a search by name also returns duets,
   * namesakes and tributes). Originals with a preview only, one per title.
   */
  async listArtistSongs(
    artist: { artistId: number; name: string },
    options: { country?: string; limit?: number } = {},
  ): Promise<ArtistSong[]> {
    const url = new URL(SEARCH_URL);
    url.searchParams.set('term', artist.name);
    url.searchParams.set('media', 'music');
    url.searchParams.set('entity', 'song');
    url.searchParams.set('attribute', 'artistTerm');
    url.searchParams.set('country', options.country ?? 'sa');
    url.searchParams.set('limit', '50');
    const response = await this.request(url.toString(), SEARCH_TIMEOUT_MS);
    if (!response.ok) {
      throw new Error(`iTunes artist search HTTP ${response.status}`);
    }
    const data = (await response.json()) as {
      results?: Array<Record<string, unknown>>;
    };
    const limit = Math.max(options.limit ?? 25, 1);
    const seen = new Set<string>();
    const songs: ArtistSong[] = [];
    for (const row of data.results ?? []) {
      if (row.artistId !== artist.artistId) continue;
      const str = (key: string) =>
        typeof row[key] === 'string' ? (row[key] as string).trim() : '';
      const trackId = row.trackId;
      const previewUrl = str('previewUrl');
      const trackName = str('trackName');
      const artistName = str('artistName');
      const collectionName = str('collectionName') || undefined;
      if (typeof trackId !== 'number' || !Number.isInteger(trackId)) continue;
      if (!trackName || !artistName || !isItunesPreviewUrl(previewUrl))
        continue;
      if (!isOriginalVersion(trackName, collectionName)) continue;
      // A جلسة is a session take of a song, not its studio recording.
      if (SESSION_TAKE.test(`${trackName} ${collectionName ?? ''}`)) continue;
      const key = trackName
        .toLowerCase()
        .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, '');
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const year = Number.parseInt(str('releaseDate').slice(0, 4), 10);
      const millis = row.trackTimeMillis;
      songs.push({
        trackId,
        artistId: artist.artistId,
        trackName,
        artistName,
        ...(collectionName ? { collectionName } : {}),
        previewUrl,
        trackViewUrl: str('trackViewUrl') || previewUrl,
        ...(Number.isFinite(year) ? { releaseYear: year } : {}),
        ...(typeof millis === 'number' && millis > 0
          ? { trackSeconds: Math.round(millis / 1000) }
          : {}),
      });
      if (songs.length >= limit) break;
    }
    return songs;
  }

  /**
   * Store tracks by id, for songs a person pinned (`first-note-songs.ts`).
   * No version filter: the pin is the choice, made by listening. A track the
   * store no longer carries, or one without a preview, is absent, and its id
   * is logged: a 200 that leaves tracks out looks like a full answer.
   */
  async lookupTracks(
    trackIds: readonly number[],
    options: { country?: string } = {},
  ): Promise<ArtistSong[]> {
    const ids = [...new Set(trackIds)].filter(
      (id) => Number.isInteger(id) && id > 0,
    );
    const songs: ArtistSong[] = [];
    for (let at = 0; at < ids.length; at += LOOKUP_BATCH) {
      const asked = ids.slice(at, at + LOOKUP_BATCH);
      const url = new URL(LOOKUP_URL);
      url.searchParams.set('id', asked.join(','));
      url.searchParams.set('country', options.country ?? 'sa');
      const response = await this.request(url.toString(), SEARCH_TIMEOUT_MS);
      if (!response.ok) {
        throw new Error(`iTunes lookup HTTP ${response.status}`);
      }
      const data = (await response.json()) as {
        results?: Array<Record<string, unknown>>;
      };
      for (const row of data.results ?? []) {
        const song = artistSongOf(row);
        if (song) songs.push(song);
      }
      const given = new Set(songs.map(({ trackId }) => trackId));
      const missing = asked.filter((id) => !given.has(id));
      if (missing.length)
        this.logger.warn(
          `iTunes lookup HTTP ${response.status} (${data.results?.length ?? 0} rows) gave no playable track for ${missing.length} of ${asked.length}: ${missing.join(', ')}`,
        );
    }
    return songs;
  }

  /**
   * Up to two hundred songs of one artist in the store's own order, the most
   * played first. Nothing is filtered: the caller says what it takes.
   */
  async artistCatalogue(
    artistId: number,
    country = 'sa',
  ): Promise<ArtistSong[]> {
    const url = new URL(LOOKUP_URL);
    url.searchParams.set('id', String(artistId));
    url.searchParams.set('entity', 'song');
    url.searchParams.set('limit', '200');
    url.searchParams.set('country', country);
    return this.songRows(url);
  }

  /** The store's songs for a name, with their artist ids and shelves. */
  async songsNamed(term: string, country = 'sa'): Promise<ArtistSong[]> {
    const url = new URL(SEARCH_URL);
    url.searchParams.set('term', term);
    url.searchParams.set('media', 'music');
    url.searchParams.set('entity', 'song');
    url.searchParams.set('attribute', 'artistTerm');
    url.searchParams.set('country', country);
    url.searchParams.set('limit', '10');
    return this.songRows(url);
  }

  private async songRows(url: URL): Promise<ArtistSong[]> {
    const response = await this.request(url.toString(), DOWNLOAD_TIMEOUT_MS);
    if (!response.ok) throw new Error(`iTunes HTTP ${response.status}`);
    const data = (await response.json()) as {
      results?: Array<Record<string, unknown>>;
    };
    return (data.results ?? []).flatMap((row) => artistSongOf(row) ?? []);
  }

  /**
   * The Arabic title and album Apple Music shows for a track. The Search API
   * gives Arabic songs in Latin letters whatever the language asked, and a
   * model writing them back in Arabic guesses («Awajeh Al Maana» came back
   * «عواجة المعنى» for «اوجه المعني»). The song page carries the real names
   * in its structured data. Empty when the page cannot be read.
   */
  async arabicNames(
    trackId: number,
    country = 'sa',
  ): Promise<{ title?: string; album?: string }> {
    const url = `${SONG_PAGE_URL}/${country}/song/${trackId}?l=ar`;
    const response = await this.request(url, SEARCH_TIMEOUT_MS);
    if (!response.ok) {
      throw new Error(`Apple Music song page HTTP ${response.status}`);
    }
    const html = await response.text();
    const match =
      /<script[^>]*id=["']?schema:song["']?[^>]*>([\s\S]*?)<\/script>/i.exec(
        html,
      ) ??
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i.exec(
        html,
      );
    if (!match) return {};
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(match[1]) as Record<string, unknown>;
    } catch {
      return {};
    }
    const recording = (data.audio ?? data) as {
      name?: unknown;
      inAlbum?: { name?: unknown };
    };
    const clean = (value: unknown): string | undefined =>
      typeof value === 'string'
        ? value.replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim() || undefined
        : undefined;
    const title = clean(recording.name);
    const album = clean(recording.inAlbum?.name);
    return { ...(title ? { title } : {}), ...(album ? { album } : {}) };
  }

  async fetchPreviewBytes(url: string): Promise<Buffer> {
    if (!isItunesPreviewUrl(url)) {
      throw new Error('not an iTunes preview URL');
    }
    const response = await this.request(url, DOWNLOAD_TIMEOUT_MS);
    if (!response.ok) {
      throw new Error(`iTunes preview HTTP ${response.status}`);
    }
    const declared = Number(response.headers.get('content-length') ?? 0);
    if (declared > ITUNES_PREVIEW_MAX_BYTES) {
      throw new Error(`iTunes preview too large (${declared} bytes)`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > ITUNES_PREVIEW_MAX_BYTES) {
      throw new Error(`iTunes preview too large (${bytes.length} bytes)`);
    }
    return bytes;
  }

  private async request(url: string, timeoutMs: number): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await this.fetchImpl(url, {
        headers: { 'User-Agent': this.userAgent, Accept: '*/*' },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }
}
