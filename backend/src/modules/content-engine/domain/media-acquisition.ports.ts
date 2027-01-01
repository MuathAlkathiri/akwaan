/**
 * Domain ports for Akwaan Content Engine's cloud media acquisition,
 * part segmentation, and image editing pipeline (Odd Piece V2).
 */

export const ENGINE_MEDIA_DISCOVERY_PROVIDER = Symbol(
  'ENGINE_MEDIA_DISCOVERY_PROVIDER',
);

export const ENGINE_IMAGE_SEGMENTATION_PROVIDER = Symbol(
  'ENGINE_IMAGE_SEGMENTATION_PROVIDER',
);

export const ENGINE_IMAGE_EDITING_PROVIDER = Symbol(
  'ENGINE_IMAGE_EDITING_PROVIDER',
);

export interface MediaDiscoveryQuery {
  query: string;
  minWidth?: number;
  minHeight?: number;
  limit?: number;
  allowedMimeTypes?: string[];
}

export interface MediaDiscoveryCandidate {
  imageUrl: string;
  sourcePageUrl: string;
  title: string;
  width: number;
  height: number;
  mimetype: string;
  byteSize?: number;
  licence?: string | null;
  artist?: string | null;
  provider: string;
}

export interface MediaDiscoveryProvider {
  readonly providerName: string;
  discoverImages(
    query: MediaDiscoveryQuery,
  ): Promise<MediaDiscoveryCandidate[]>;
  /**
   * Optional: resolves the best Wikimedia Commons category name (without the
   * `Category:` prefix) for a vehicle identity so callers can scope file
   * searches with `deepcat:"..."`. Returns `null` when unavailable or when no
   * suitable category matches; must not fail callers on rate limits.
   */
  resolveVehicleCategory?(
    targetVehicleIdentity: string,
  ): Promise<string | null>;
}

export interface PartSegmentationInput {
  imageBytes: Buffer;
  imageMimetype: string;
  partPrompt: string;
}

export interface PartSegmentationResult {
  maskPngBytes: Buffer;
  width: number;
  height: number;
  confidence?: number;
  provider: string;
  model: string;
}

export interface ImageSegmentationProvider {
  readonly providerName: string;
  readonly modelName: string;
  segmentPart(input: PartSegmentationInput): Promise<PartSegmentationResult>;
}

export interface ImageEditInput {
  originalImageBytes: Buffer;
  originalMimetype: string;
  maskPngBytes: Buffer;
  referenceImageBytes?: Buffer;
  referenceMimetype?: string;
  instruction: string;
  editedRegion: string;
}

export interface ImageEditResult {
  imageBytes: Buffer;
  mimetype: string;
  provider: string;
  model: string;
  requestId?: string;
}

export interface ImageEditingProvider {
  readonly providerName: string;
  readonly modelName: string;
  editImage(input: ImageEditInput): Promise<ImageEditResult>;
}

export interface OddPieceMediaIntent {
  targetVehicleIdentity: string;
  targetVehicleLabel: string;
  intruderVehicleIdentity: string;
  intruderVehicleLabel: string;
  intruderPartIdentity: string;
  intruderPartLabel: string;
  viewType:
    | 'exterior-front'
    | 'exterior-rear'
    | 'exterior-side'
    | 'interior-cockpit';
  targetSearchQuery: string;
  intruderSearchQuery?: string;
  segmentationPrompt: string;
  editInstruction: string;
}

export class MediaProviderError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly cause?: unknown,
    /** The provider's own terms say a request it refused this way is free. */
    readonly definitelyNotBilled?: boolean,
  ) {
    super(message);
    this.name = 'MediaProviderError';
  }
}

const DATA_URI_PATTERN =
  /data:[a-z0-9.+/-]+(?:;[a-z0-9=+-]+)*;base64,\s*[A-Za-z0-9+/=]+(?:\r?\n[A-Za-z0-9+/=]+)*|data:[^\s"'}\])<>]+/gi;
const MONGO_URI_PATTERN = /mongodb(?:\+srv)?:\/\/[^\s"',}\])<>]+/gi;
const AUTH_SCHEME_PATTERN =
  /\b(?:Bearer|Key|Basic)\s+[A-Za-z0-9._:/+=-]{6,}/gi;
const KNOWN_KEY_PREFIX_PATTERN =
  /\b(?:sk-or-v1-[A-Za-z0-9_-]{8,}|sk-ant-[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{12,}|fal_[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{10,}|key_[A-Za-z0-9_-]{8,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9a-f]{16,})\b/gi;
const SECRET_FIELD_PATTERN =
  /((?:api[_-]?key|secret|token|authorization|password|passwd)["']?\s*[:=]\s*["']?)(?!\[redacted)[^\s"',}&;\])]+/gi;
const LONG_BASE64_PATTERN = /[A-Za-z0-9+/=]{40,}/g;

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Strips `data:` URIs, bare base64 runs, auth tokens, API keys, and Mongo URIs
 * from provider error messages or HTTP bodies, then truncates to `maxLen`
 * characters.
 */
export function sanitizeProviderErrorText(
  raw: string | null | undefined,
  options: { maxLen?: number; secrets?: ReadonlyArray<string | undefined> } = {},
): string {
  if (!raw) return '';
  const maxLen = options.maxLen ?? 300;
  let text = String(raw);

  if (options.secrets) {
    for (const secret of options.secrets) {
      const trimmed = secret?.trim();
      if (trimmed && trimmed.length >= 4) {
        text = text.replace(
          new RegExp(escapeRegex(trimmed), 'g'),
          '[redacted-key]',
        );
      }
    }
  }

  text = text
    .replace(DATA_URI_PATTERN, '[data-uri]')
    .replace(MONGO_URI_PATTERN, '[redacted-uri]')
    .replace(AUTH_SCHEME_PATTERN, '[redacted-auth]')
    .replace(KNOWN_KEY_PREFIX_PATTERN, '[redacted-key]')
    .replace(SECRET_FIELD_PATTERN, '$1[redacted-key]')
    .replace(LONG_BASE64_PATTERN, '[base64]')
    .replace(/\s+/g, ' ')
    .trim();

  return text.length > maxLen ? text.slice(0, maxLen) : text;
}
