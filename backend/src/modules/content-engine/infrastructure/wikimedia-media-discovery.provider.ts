import { Logger } from '@nestjs/common';
import {
  MediaDiscoveryCandidate,
  MediaDiscoveryProvider,
  MediaDiscoveryQuery,
  MediaProviderError,
} from '../domain/media-acquisition.ports';
import {
  extractVehicleIdentityWords,
  selectBestVehicleCategory,
} from '../domain/odd-piece-discovery-queries';

const DEFAULT_API_URL = 'https://commons.wikimedia.org/w/api.php';
const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_USER_AGENT = 'AkwaanContentEngine/1.0';
const DEFAULT_MIN_WIDTH = 1024;
const DEFAULT_MIN_HEIGHT = 600;
const DEFAULT_LIMIT = 10;
/**
 * Width of the rendition fetched instead of the original upload. Commons
 * originals run to 6000px and 5 MB; sent whole to segmentation, one timed out
 * at 45s on staging (2026-12-06). A question picture needs nothing larger,
 * and the original, mask and edit must share one size, so every later stage
 * works on this rendition. Smaller originals are returned at their own size.
 */
const DEFAULT_RENDITION_WIDTH = 1600;

const ALLOWED_PHOTO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const EXCLUDED_MIME_TYPES = new Set([
  'image/svg+xml',
  'image/tiff',
  'image/gif',
]);

const EXCLUDED_EXTENSIONS_RE = /\.(svg|tiff?|gif)$/i;
const NON_PHOTO_FILENAME_RE =
  /(?:^|[^a-z])(logo|badge|icon|diagram|flag)s?(?:[^a-z]|$)/i;

/**
 * Sane upper resolution ceiling for ranking (25 MP / 6000px edge).
 * Candidates within sane bounds rank ahead of oversized archival scans,
 * ordered by pixel count descending.
 */
const MAX_SANE_EDGE_PX = 6_000;
const MAX_SANE_PIXELS = 25_000_000;

export interface WikimediaDiscoveryOptions {
  apiUrl?: string;
  timeoutMs?: number;
  userAgent?: string;
  fetchFn?: typeof fetch;
  renditionWidth?: number;
}

interface WikimediaExtMetadataField {
  value?: unknown;
}

interface WikimediaImageInfo {
  url?: string;
  thumburl?: string;
  thumbwidth?: number;
  thumbheight?: number;
  descriptionurl?: string;
  width?: number;
  height?: number;
  size?: number;
  mime?: string;
  extmetadata?: {
    LicenseShortName?: WikimediaExtMetadataField;
    Artist?: WikimediaExtMetadataField;
  };
}

interface WikimediaPage {
  title?: string;
  imageinfo?: WikimediaImageInfo[];
}

interface WikimediaSearchEntry {
  ns?: number;
  title?: string;
}

interface WikimediaQueryResponse {
  query?: {
    pages?: Record<string, WikimediaPage>;
    search?: WikimediaSearchEntry[];
  };
}

export function stripHtmlTags(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

export class WikimediaMediaDiscoveryProvider implements MediaDiscoveryProvider {
  readonly providerName = 'wikimedia-commons';
  private readonly logger = new Logger(WikimediaMediaDiscoveryProvider.name);
  private readonly apiUrl: string;
  private readonly timeoutMs: number;
  private readonly userAgent: string;
  private readonly fetchFn: typeof fetch;
  private readonly renditionWidth: number;

  constructor(options: WikimediaDiscoveryOptions = {}) {
    this.apiUrl = (options.apiUrl ?? DEFAULT_API_URL).trim();
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
    this.fetchFn = options.fetchFn ?? fetch;
    this.renditionWidth = options.renditionWidth ?? DEFAULT_RENDITION_WIDTH;
  }

  async discoverImages(
    query: MediaDiscoveryQuery,
  ): Promise<MediaDiscoveryCandidate[]> {
    const normalizedQuery = query.query?.trim();
    if (!normalizedQuery) {
      throw new MediaProviderError(
        'DISCOVERY_INVALID_QUERY',
        'Media discovery query must be a non-empty string',
      );
    }

    const minWidth = query.minWidth ?? DEFAULT_MIN_WIDTH;
    const minHeight = query.minHeight ?? DEFAULT_MIN_HEIGHT;
    const limit = Math.max(1, Math.floor(query.limit ?? DEFAULT_LIMIT));
    const allowedMimes = this.resolveAllowedMimeTypes(query.allowedMimeTypes);

    // Fetch extra results so filtering still yields up to `limit` candidates.
    const gsrLimit = Math.min(50, Math.max(limit * 3, 20));

    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrnamespace: '6',
      gsrsearch: normalizedQuery,
      gsrlimit: String(gsrLimit),
      prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata',
      iiurlwidth: String(this.renditionWidth),
      format: 'json',
      origin: '*',
    });

    const url = `${this.apiUrl}?${params.toString()}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let response: Response;
    try {
      response = await this.fetchFn(url, {
        method: 'GET',
        headers: {
          'User-Agent': this.userAgent,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
    } catch (error) {
      const isAbort =
        error instanceof Error &&
        (error.name === 'AbortError' ||
          error.message.toLowerCase().includes('abort'));
      this.logger.warn({
        event: 'wikimedia_discovery_request_failed',
        isAbort,
        reason: error instanceof Error ? error.message : String(error),
      });
      throw new MediaProviderError(
        isAbort ? 'DISCOVERY_TIMEOUT' : 'DISCOVERY_NETWORK_ERROR',
        `Wikimedia Commons request failed: ${error instanceof Error ? error.message : String(error)}`,
        error,
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new MediaProviderError(
        'DISCOVERY_HTTP_ERROR',
        `Wikimedia Commons responded ${response.status}: ${body.slice(0, 300)}`,
      );
    }

    let payload: WikimediaQueryResponse;
    try {
      payload = (await response.json()) as WikimediaQueryResponse;
    } catch (error) {
      throw new MediaProviderError(
        'DISCOVERY_INVALID_RESPONSE',
        'Wikimedia Commons returned invalid JSON',
        error,
      );
    }

    const pages = Object.values(payload.query?.pages ?? {});
    const candidates: MediaDiscoveryCandidate[] = [];

    for (const page of pages) {
      const title = page.title?.trim();
      const info = page.imageinfo?.[0];
      if (!title || !info?.url) continue;

      const mimetype = (info.mime ?? '').trim().toLowerCase();
      if (
        !mimetype ||
        EXCLUDED_MIME_TYPES.has(mimetype) ||
        !allowedMimes.has(mimetype)
      ) {
        continue;
      }

      if (this.isExcludedFilename(title, info.url)) {
        continue;
      }

      // The rendition when Commons made one, else the original: the size
      // checked, ranked and reported is the size that will be downloaded.
      const rendition =
        typeof info.thumburl === 'string' &&
        info.thumburl.trim() &&
        typeof info.thumbwidth === 'number' &&
        typeof info.thumbheight === 'number'
          ? {
              url: info.thumburl.trim(),
              width: info.thumbwidth,
              height: info.thumbheight,
            }
          : null;
      const width =
        rendition?.width ?? (typeof info.width === 'number' ? info.width : 0);
      const height =
        rendition?.height ??
        (typeof info.height === 'number' ? info.height : 0);
      if (width < minWidth || height < minHeight) {
        continue;
      }

      candidates.push({
        imageUrl: rendition?.url ?? info.url,
        sourcePageUrl:
          info.descriptionurl ??
          `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
        title,
        width,
        height,
        mimetype,
        // `size` is the original's byte count; a rendition's is unknown.
        ...(!rendition && typeof info.size === 'number'
          ? { byteSize: info.size }
          : {}),
        licence: stripHtmlTags(info.extmetadata?.LicenseShortName?.value),
        artist: stripHtmlTags(info.extmetadata?.Artist?.value),
        provider: this.providerName,
      });
    }

    candidates.sort((a, b) => this.compareCandidates(a, b));
    return candidates.slice(0, limit);
  }

  /**
   * Resolves the best Commons category name (without the `Category:` prefix)
   * for a vehicle identity via namespace-14 search. Any HTTP, network, or
   * rate-limit/non-JSON failure returns `null` so callers fall back cleanly.
   */
  async resolveVehicleCategory(
    targetVehicleIdentity: string,
  ): Promise<string | null> {
    const identityWords = extractVehicleIdentityWords(targetVehicleIdentity);
    if (identityWords.length < 2) {
      return null;
    }

    const params = new URLSearchParams({
      action: 'query',
      list: 'search',
      srnamespace: '14',
      srsearch: `intitle:"${identityWords.join(' ')}"`,
      srlimit: '20',
      format: 'json',
      origin: '*',
    });

    const url = `${this.apiUrl}?${params.toString()}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchFn(url, {
        method: 'GET',
        headers: {
          'User-Agent': this.userAgent,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        this.logger.warn({
          event: 'wikimedia_category_resolution_http_error',
          status: response.status,
          targetVehicleIdentity,
        });
        return null;
      }

      const payload = (await response.json()) as WikimediaQueryResponse;
      const titles = Array.isArray(payload?.query?.search)
        ? payload.query.search
            .map((entry) => entry?.title?.trim())
            .filter((title): title is string => Boolean(title))
        : [];
      return selectBestVehicleCategory(titles, targetVehicleIdentity);
    } catch (error) {
      this.logger.warn({
        event: 'wikimedia_category_resolution_failed',
        targetVehicleIdentity,
        reason: error instanceof Error ? error.message : String(error),
      });
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private resolveAllowedMimeTypes(requested?: string[]): Set<string> {
    if (!requested || requested.length === 0) {
      return new Set(ALLOWED_PHOTO_MIME_TYPES);
    }
    const filtered = new Set<string>();
    for (const raw of requested) {
      const normalized = raw.trim().toLowerCase();
      if (
        ALLOWED_PHOTO_MIME_TYPES.has(normalized) &&
        !EXCLUDED_MIME_TYPES.has(normalized)
      ) {
        filtered.add(normalized);
      }
    }
    return filtered;
  }

  private isExcludedFilename(title: string, imageUrl: string): boolean {
    const cleanTitle = title.replace(/^File:/i, '');
    if (
      EXCLUDED_EXTENSIONS_RE.test(cleanTitle) ||
      EXCLUDED_EXTENSIONS_RE.test(imageUrl.split('?')[0])
    ) {
      return true;
    }
    return NON_PHOTO_FILENAME_RE.test(cleanTitle);
  }

  private isWithinSaneBounds(candidate: MediaDiscoveryCandidate): boolean {
    return (
      candidate.width <= MAX_SANE_EDGE_PX &&
      candidate.height <= MAX_SANE_EDGE_PX &&
      candidate.width * candidate.height <= MAX_SANE_PIXELS
    );
  }

  private compareCandidates(
    a: MediaDiscoveryCandidate,
    b: MediaDiscoveryCandidate,
  ): number {
    const aSane = this.isWithinSaneBounds(a);
    const bSane = this.isWithinSaneBounds(b);
    if (aSane !== bSane) {
      return aSane ? -1 : 1;
    }
    const aPixels = a.width * a.height;
    const bPixels = b.width * b.height;
    if (bPixels !== aPixels) {
      return bPixels - aPixels;
    }
    return a.title.localeCompare(b.title);
  }
}
