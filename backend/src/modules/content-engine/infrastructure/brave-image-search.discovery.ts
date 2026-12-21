import {
  DiscoveredMedia,
  MediaDiscoveryProvider,
  MediaDiscoverySearchOptions,
} from '../domain/media-discovery';
import { noteSearch } from '../domain/search-request-budget';
import { DiscoveryHttpOptions } from './discovery-http';
import { BraveRateGate, braveGateFor, braveJson } from './brave-rate-gate';

export const BRAVE_SEARCH_PROVIDER = 'brave-search';
const API_URL = 'https://api.search.brave.com/res/v1/images/search';

interface BraveImageResult {
  title?: unknown;
  url?: unknown;
  source?: unknown;
  thumbnail?: { src?: unknown };
  properties?: { url?: unknown; width?: unknown; height?: unknown };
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
 * Hosts that return HTTP 403 to cloud datacenter IPs (staging job `6b156238`):
 * browsers can preview thumbnails, but every server-side download or Admin
 * "Choose" click fails with `HTTP_STATUS_NOT_OK: image request returned HTTP 403`.
 */
const CLOUD_BLOCKED_IMAGE_HOST = /(?:^|\.)wikia\.nocookie\.net$/i;

/**
 * Stock-photo agencies. What they serve to a search is a sales preview with
 * the agency's watermark or credit strip burned in, and the licence is for
 * sale, not given. Round 1 of animals/savanna (2026-12-11) attached a
 * dreamstime giraffe with the watermark across its middle and a Getty hyena
 * with "gettyimages · Credit: …" over the picture; the vision check passed
 * both. A result is dropped when either its image or its page is on one of
 * these hosts (Getty serves from `media.gettyimages.com` for pages on
 * `gettyimages.fr` and the like). `ftcdn.net` is Adobe Stock's image CDN.
 */
const STOCK_PHOTO_HOST =
  /(?:^|\.)(?:dreamstime|gettyimages|istockphoto|shutterstock|alamy|depositphotos|123rf|bigstockphoto|canstockphoto|ftcdn)\.[a-z]{2,}(?:\.[a-z]{2})?$|(?:^|\.)(?:create\.vista\.com|stock\.adobe\.com)$/i;

/**
 * Pinterest, and its image CDN. Not an agency, but it re-posts agency photos
 * and generated pictures with the marks cropped off and no source: in
 * animals/wild round 2 four of five pictures came from `i.pinimg.com`, one of
 * them very likely AI-generated. Ineligible for the same reason as stock.
 */
const REPOST_HOST =
  /(?:^|\.)pinimg\.com$|(?:^|\.)pinterest\.[a-z]{2,}(?:\.[a-z]{2})?$/i;

/**
 * An agency's name in the file's own path: a Shutterstock photo re-hosted by
 * another site keeps its name (`a-z-animals.com/…/shutterstock_144868894-
 * 1024x535.jpg`, animals/wild round 2, which the vision check passed).
 */
const STOCK_NAME_IN_PATH =
  /(?:^|[^a-z])(?:shutterstock|istockphoto|istock|gettyimages|getty-images|dreamstime|depositphotos|adobestock|adobe-stock|alamy|123rf|bigstockphoto|bigstock|canstockphoto)(?:[^a-z]|$)/i;

/**
 * True for an address on a stock-photo agency's host or on Pinterest, or a
 * file whose path carries an agency's name (see above).
 */
export function isStockPhotoHost(address: string): boolean {
  try {
    const url = new URL(address);
    return (
      STOCK_PHOTO_HOST.test(url.hostname) ||
      REPOST_HOST.test(url.hostname) ||
      STOCK_NAME_IN_PATH.test(decodeURIComponent(url.pathname))
    );
  } catch {
    return false;
  }
}

/**
 * General web image search, through the Brave Search API.
 *
 * It finds nearly anything — which is the point and the problem. A result is
 * whatever some page on the web happens to show: there is no licence, no
 * author and no reason to think the picture is free to use. So this provider
 * is the *fallback* tier: it is asked only when the catalogued sources found
 * nothing that could be trusted, and what it returns is only ever offered to a
 * reviewer, never attached unseen.
 */
export class BraveImageSearchDiscoveryProvider implements MediaDiscoveryProvider {
  readonly name = BRAVE_SEARCH_PROVIDER;
  readonly tier = 'fallback' as const;

  private readonly gate: BraveRateGate;

  constructor(
    private readonly apiKey: string,
    private readonly options: DiscoveryHttpOptions & {
      /** Defaults to the key's shared queue (see `braveGateFor`). */
      gate?: BraveRateGate;
    } = {},
  ) {
    // The same key as the fact search: one queue, or the two together run
    // past what the plan allows.
    this.gate = options.gate ?? braveGateFor(apiKey);
  }

  async search(
    phrase: string,
    options: MediaDiscoverySearchOptions,
  ): Promise<DiscoveredMedia[]> {
    const subject = phrase.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
    const url = new URL(API_URL);
    const limit = Math.min(Math.max(options.limit, 1), 50);
    const fetchCount = Math.min(limit * 2, 50);
    url.search = new URLSearchParams({
      // A club's name alone finds match photos; its mark has to be asked for.
      q: options.kind === 'club-or-brand-mark' ? `${subject} logo` : subject,
      count: String(fetchCount),
      safesearch: 'strict',
      spellcheck: 'false',
    }).toString();

    const payload = await braveJson(
      this.gate,
      url,
      {
        ...this.options,
        headers: { 'x-subscription-token': this.apiKey },
      },
      options.signal,
    );
    noteSearch('pictureSearches');
    const results = (payload as { results?: unknown })?.results;
    if (!Array.isArray(results)) return [];

    const found: DiscoveredMedia[] = [];
    for (const result of results as BraveImageResult[]) {
      if (found.length >= limit) break;
      const imageUrl = text(result?.properties?.url);
      const pageUrl = text(result?.url);
      const width = positive(result?.properties?.width);
      const height = positive(result?.properties?.height);
      // Without a size the image cannot be judged fit for a TV; skip it.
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
      const preview = text(result?.thumbnail?.src);
      found.push({
        provider: this.name,
        rank: found.length,
        matchedPhrase: phrase,
        title: text(result?.title) ?? text(result?.source) ?? pageUrl,
        downloadUrl: imageUrl,
        width,
        height,
        originalUrl: imageUrl,
        pageUrl,
        // A guess from the address; the downloader verifies the real bytes.
        originalMimetype:
          MIME_BY_EXTENSION[extension ?? ''] ?? 'application/octet-stream',
        licence: { name: null, url: null, attributionRequired: null },
        author: null,
        credit: text(result?.source),
        ...(preview ? { previewUrl: preview } : {}),
      });
    }
    return found;
  }
}
