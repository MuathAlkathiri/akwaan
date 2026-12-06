import {
  DiscoveredMedia,
  MEDIA_DISCOVERY_MIN_SHORT_SIDE,
} from '../domain/media-discovery';
import { FANDOM_WIKI_SUBDOMAIN_PATTERN } from '../domain/candidate-media-intent';
import { DiscoveryHttpOptions, discoveryJson } from './discovery-http';

export const FANDOM_WIKI_PROVIDER = 'fandom-wiki';
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BLOCKED_TITLE_PATTERN =
  /(?:stat|hexagon|chart|radar|cosplay|kanji|symbol|logo|cover|volume|chapter|banner|icon|mobile|sprite|chibi|manga|wanted|bounty|poster|live[_ -]?action|netflix)/i;

interface FandomImageInfo {
  url?: unknown;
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
}
