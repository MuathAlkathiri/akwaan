import {
  DiscoveredMedia,
  MEDIA_DISCOVERY_MIN_SHORT_SIDE,
} from '../domain/media-discovery';
import { FANDOM_WIKI_SUBDOMAIN_PATTERN } from '../domain/candidate-media-intent';
import {
  DEFAULT_DISCOVERY_USER_AGENT,
  DiscoveryHttpOptions,
  discoveryJson,
} from './discovery-http';

export const FANDOM_WIKI_PROVIDER = 'fandom-wiki';
/** The only host a wiki's audio files are downloaded from. */
export const FANDOM_AUDIO_HOST = 'static.wikia.nocookie.net';
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BLOCKED_TITLE_PATTERN =
  /(?:stat|hexagon|chart|radar|cosplay|kanji|symbol|logo|cover|volume|chapter|banner|icon|mobile|sprite|chibi|manga|wanted|bounty|poster|live[_ -]?action|netflix)/i;

/** Audio files a wiki hosts for a game's voice lines and ability sounds. */
const AUDIO_MIMES = new Set([
  'application/ogg',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
]);

/** One audio file a wiki hosts, offered to the reviewer to listen to. */
export interface FandomAudioFile {
  title: string;
  url: string;
  pageUrl: string;
  mimetype: string;
  byteSize: number | null;
  matchedPhrase: string;
}

/**
 * The phrases to search a game wiki's File namespace with for one sound,
 * most specific first: the subject as written, then without its punctuation
 * and quotes (wiki file names drop `!` and `'`), then the part before a dash
 * or colon (the hero alone), so a near-miss still offers that hero's lines.
 */
export function fandomAudioPhrases(subject: string): string[] {
  const cleaned = subject.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const bare = cleaned
    .replace(/[«»"“”‘’'!?.,;()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const head = cleaned.split(/\s[-–—:]\s|:/)[0]?.trim() ?? '';
  return [...new Set([cleaned, bare, head].filter((phrase) => phrase))];
}

interface FandomImageInfo {
  url?: unknown;
  size?: unknown;
  descriptionurl?: unknown;
  thumburl?: unknown;
  thumbwidth?: unknown;
  thumbheight?: unknown;
  width?: unknown;
  height?: unknown;
  mime?: unknown;
}

interface FandomPage {
  index?: unknown;
  title?: unknown;
  imageinfo?: FandomImageInfo[];
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const positive = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : null;

/**
 * Strip a trailing work title from a subject phrase when searching that work's
 * own Fandom wiki: `"Minato Namikaze, Naruto"` → `"Minato Namikaze"`.
 */
export function fandomSearchPhrase(subject: string, title?: string): string {
  const cleaned = subject.replace(/\s+/g, ' ').trim();
  if (!title?.trim()) return cleaned;
  const escaped = title.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stripped = cleaned
    .replace(new RegExp(`(?:,|\\s+-|\\s+from|\\s+in)?\\s*${escaped}\\s*$`, 'i'), '')
    .trim();
  return stripped || cleaned;
}

/**
 * Searches a Fandom MediaWiki File namespace (`gsrnamespace=6`) for authentic
 * high-resolution anime frames / character screenshots.
 *
 * Used for `pictureSubject.realm === 'in-anime'` Scopes instead of Wikidata and
 * Wikimedia Commons, which do not host copyrighted anime screenshots and return
 * real-life cosplayers, stat hexagons, or unrelated photographs (staging job
 * `6b146529a5c86bd1e510e5b1`).
 */
export class FandomWikiDiscoveryProvider {
  readonly name = FANDOM_WIKI_PROVIDER;

  constructor(private readonly options: DiscoveryHttpOptions = {}) {}

  async searchOnWiki(
    wikiSubdomain: string,
    phrase: string,
    options: {
      limit: number;
      title?: string;
      minShortSide?: number;
      signal?: AbortSignal;
    },
  ): Promise<DiscoveredMedia[]> {
    const wiki = (wikiSubdomain ?? '').trim().toLowerCase();
    if (!wiki || !FANDOM_WIKI_SUBDOMAIN_PATTERN.test(wiki)) return [];
    const query = fandomSearchPhrase(phrase, options.title);
    if (!query) return [];

    const limit = Math.min(Math.max(options.limit, 1), 20);
    const fetchLimit = Math.min(limit * 3, 25);
    const minShortSide =
      options.minShortSide ?? MEDIA_DISCOVERY_MIN_SHORT_SIDE;

    const url = new URL(`https://${wiki}.fandom.com/api.php`);
    // Omit `iiurlwidth`: Fandom's on-demand `/scale-to-width-down/1280` URLs
    // frequently return HTTP 503 from Varnish/Thumblr (staging job
    // `6b148136a5c86bd1e511d6fa`), whereas the canonical `info.url`
    // (`/revision/latest?cb=...`) is edge-cached and returns HTTP 200.
    url.search = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrnamespace: '6',
      gsrsearch: query,
      gsrlimit: String(fetchLimit),
      prop: 'imageinfo',
      iiprop: 'url|size|mime',
      format: 'json',
    }).toString();

    const payload = await discoveryJson(
      url,
      `Fandom Wiki (${wiki})`,
      this.options,
      options.signal,
    );
    const pagesRecord = (payload as { query?: { pages?: Record<string, FandomPage> } })
      ?.query?.pages;
    if (!pagesRecord || typeof pagesRecord !== 'object') return [];

    const ordered = Object.values(pagesRecord).sort(
      (a, b) =>
        (typeof a.index === 'number' ? a.index : Number.MAX_SAFE_INTEGER) -
        (typeof b.index === 'number' ? b.index : Number.MAX_SAFE_INTEGER),
    );

    const found: DiscoveredMedia[] = [];
    for (const page of ordered) {
      if (found.length >= limit) break;
      const pageTitle = text(page?.title);
      if (!pageTitle || BLOCKED_TITLE_PATTERN.test(pageTitle)) continue;
      const info = Array.isArray(page?.imageinfo) ? page.imageinfo[0] : undefined;
      if (!info) continue;

      const mime = text(info.mime)?.toLowerCase();
      if (!mime || !ALLOWED_MIMES.has(mime)) continue;

      const originalUrl = text(info.url);
      if (!originalUrl || !/^https:\/\//i.test(originalUrl)) continue;

      const width = positive(info.width);
      const height = positive(info.height);
      if (!width || !height || Math.min(width, height) < minShortSide) continue;

      const pageUrl =
        text(info.descriptionurl) ??
        `https://${wiki}.fandom.com/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`;

      found.push({
        provider: this.name,
        rank: found.length,
        matchedPhrase: query,
        title: pageTitle.replace(/^File:/i, ''),
        downloadUrl: originalUrl,
        width,
        height,
        originalUrl,
        pageUrl,
        originalMimetype: mime,
        licence: { name: null, url: null, attributionRequired: null },
        author: null,
        credit: `${wiki}.fandom.com`,
        previewUrl: originalUrl,
      });
    }
    return found;
  }

  /**
   * Searches a game wiki's File namespace for the audio file of one sound.
   *
   * Nothing is fetched here: `fetchAudioBytes` downloads a file for Gemini to
   * listen to, and the reviewer's browser plays the ones offered.
   */
  async searchAudioOnWiki(
    wikiSubdomain: string,
    subject: string,
    options: { limit: number; signal?: AbortSignal },
  ): Promise<FandomAudioFile[]> {
    const wiki = (wikiSubdomain ?? '').trim().toLowerCase();
    if (!wiki || !FANDOM_WIKI_SUBDOMAIN_PATTERN.test(wiki)) return [];
    const limit = Math.min(Math.max(options.limit, 1), 10);
    const found: FandomAudioFile[] = [];
    const seen = new Set<string>();
    for (const phrase of fandomAudioPhrases(subject)) {
      if (found.length >= limit) break;
      const url = new URL(`https://${wiki}.fandom.com/api.php`);
      url.search = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrnamespace: '6',
        gsrsearch: phrase,
        gsrlimit: '25',
        prop: 'imageinfo',
        iiprop: 'url|size|mime',
        format: 'json',
      }).toString();
      const payload = await discoveryJson(
        url,
        `Fandom Wiki (${wiki})`,
        this.options,
        options.signal,
      );
      const pages = (
        payload as { query?: { pages?: Record<string, FandomPage> } }
      )?.query?.pages;
      if (!pages || typeof pages !== 'object') continue;
      const ordered = Object.values(pages).sort(
        (a, b) =>
          (typeof a.index === 'number' ? a.index : Number.MAX_SAFE_INTEGER) -
          (typeof b.index === 'number' ? b.index : Number.MAX_SAFE_INTEGER),
      );
      for (const page of ordered) {
        if (found.length >= limit) break;
        const pageTitle = text(page?.title);
        const info = Array.isArray(page?.imageinfo)
          ? page.imageinfo[0]
          : undefined;
        const mime = text(info?.mime)?.toLowerCase();
        const fileUrl = text(info?.url);
        if (!pageTitle || !info || !mime || !AUDIO_MIMES.has(mime)) continue;
        if (!fileUrl || !/^https:\/\//i.test(fileUrl) || seen.has(fileUrl))
          continue;
        seen.add(fileUrl);
        found.push({
          title: pageTitle.replace(/^File:/i, ''),
          url: fileUrl,
          pageUrl:
            text(info.descriptionurl) ??
            `https://${wiki}.fandom.com/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`,
          mimetype: mime,
          byteSize: positive(info.size),
          matchedPhrase: phrase,
        });
      }
    }
    return found;
  }

  /**
   * One wiki audio file's bytes, for Gemini to listen to before it is offered.
   * No Referer is sent: Fandom's CDN answers a request that names another
   * site with a 404 placeholder JPEG. It has also refused Render's addresses
   * (staging jobs `6b148136`, `6b15437f`), so a failure here is expected and
   * the caller offers the file unheard. Only Fandom's CDN host is fetched.
   */
  async fetchAudioBytes(
    url: string,
    options: { maxBytes: number; signal?: AbortSignal },
  ): Promise<Buffer> {
    let host: string;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') throw new Error('not https');
      host = parsed.hostname;
    } catch {
      throw new Error('AUDIO_SUGGESTION_URL_NOT_ALLOWED');
    }
    if (host !== FANDOM_AUDIO_HOST) {
      throw new Error('AUDIO_SUGGESTION_URL_NOT_ALLOWED');
    }
    const fetchImpl = this.options.fetchImpl ?? fetch;
    const controller = new AbortController();
    const abort = () => controller.abort();
    options.signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, this.options.timeoutMs ?? 10_000);
    try {
      const response = await fetchImpl(url, {
        headers: {
          'user-agent': this.options.userAgent ?? DEFAULT_DISCOVERY_USER_AGENT,
        },
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const declared = Number(response.headers.get('content-length') ?? 0);
      if (Number.isFinite(declared) && declared > options.maxBytes) {
        throw new Error('AUDIO_SIZE_INVALID');
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length === 0 || bytes.length > options.maxBytes) {
        throw new Error('AUDIO_SIZE_INVALID');
      }
      return bytes;
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', abort);
    }
  }
}
