import {
  DiscoveredMedia,
  MediaDiscoveryProvider,
  MediaDiscoverySearchOptions,
} from '../domain/media-discovery';
import { isStockPhotoHost } from './brave-image-search.discovery';
import { DiscoveryHttpOptions } from './discovery-http';
import { SerperRateGate, serperGateFor } from './serper-http';
import { serperSearch, type SerperSearchCache } from './serper-search-cache';

export const SERPER_SEARCH_PROVIDER = 'serper-search';

interface SerperImageResult {
  title?: unknown;
  imageUrl?: unknown;
  imageWidth?: unknown;
  imageHeight?: unknown;
  thumbnailUrl?: unknown;
  source?: unknown;
  domain?: unknown;
  link?: unknown;
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const positive = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : null;

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * Hosts that return HTTP 403 to cloud datacenter IPs: browsers can preview
 * thumbnails, but server-side downloads fail with HTTP 403.
 */
const CLOUD_BLOCKED_IMAGE_HOST = /(?:^|\.)wikia\.nocookie\.net$/i;

/**
 * General web image search through Serper.dev (Google Images).
 *
 * Fallback tier: asked only when catalogued sources (Wikidata / Wikimedia
 * Commons) found nothing usable, and its results go through the same vision
 * check and reviewer approval as other fallback web results.
 */
export class SerperImageSearchDiscoveryProvider
  implements MediaDiscoveryProvider
{
  readonly name = SERPER_SEARCH_PROVIDER;
  readonly tier = 'fallback' as const;

  private readonly gate: SerperRateGate;

  constructor(
    private readonly apiKey: string,
    private readonly options: DiscoveryHttpOptions & {
      gate?: SerperRateGate;
      cache?: SerperSearchCache;
    } = {},
  ) {
    this.gate = options.gate ?? serperGateFor(apiKey);
  }

  async search(
    phrase: string,
    options: MediaDiscoverySearchOptions,
  ): Promise<DiscoveredMedia[]> {
    const subject = phrase.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!subject) return [];
    const limit = Math.min(Math.max(options.limit, 1), 50);
    const fetchCount = Math.min(limit * 2, 50);
    const q =
      options.kind === 'club-or-brand-mark' ? `${subject} logo` : subject;

    const { results } = await serperSearch(
      { endpoint: 'images', query: q, count: fetchCount },
      { apiKey: this.apiKey, gate: this.gate, cache: this.options.cache },
      this.options,
      options.signal,
    );
    const { images } = results;
    if (!Array.isArray(images)) return [];

    const found: DiscoveredMedia[] = [];
    for (const result of images as SerperImageResult[]) {
      if (found.length >= limit) break;
      const imageUrl = text(result?.imageUrl);
      const pageUrl = text(result?.link);
      const width = positive(result?.imageWidth);
      const height = positive(result?.imageHeight);
      if (!imageUrl || !pageUrl || !width || !height) continue;
      if (!/^https:\/\//i.test(imageUrl)) continue;
      let parsedImageUrl: URL;
      try {
        parsedImageUrl = new URL(imageUrl);
      } catch {
        continue;
      }
      if (CLOUD_BLOCKED_IMAGE_HOST.test(parsedImageUrl.hostname)) continue;
      if (isStockPhotoHost(imageUrl) || isStockPhotoHost(pageUrl)) continue;
      const extension = /\.([a-z0-9]+)(?:[?#]|$)/i
        .exec(parsedImageUrl.pathname)?.[1]
        ?.toLowerCase();
      const preview = text(result?.thumbnailUrl);
      const credit = text(result?.source) ?? text(result?.domain);
      found.push({
        provider: this.name,
        rank: found.length,
        matchedPhrase: phrase,
        title: text(result?.title) ?? credit ?? pageUrl,
        downloadUrl: imageUrl,
        width,
        height,
        originalUrl: imageUrl,
        pageUrl,
        originalMimetype:
          MIME_BY_EXTENSION[extension ?? ''] ?? 'application/octet-stream',
        licence: { name: null, url: null, attributionRequired: null },
        author: null,
        credit,
        ...(preview ? { previewUrl: preview } : {}),
      });
    }
    return found;
  }
}
