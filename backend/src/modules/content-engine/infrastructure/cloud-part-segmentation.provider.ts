import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ImageSegmentationProvider,
  MediaProviderError,
  PartSegmentationInput,
  PartSegmentationResult,
  sanitizeProviderErrorText,
} from '../domain/media-acquisition.ports';

const DEFAULT_SEGMENTATION_MODEL = 'grounded-sam-2';
const DEFAULT_SEGMENTATION_PROVIDER = 'fal';
const DEFAULT_SEGMENTATION_TIMEOUT_MS = 45_000;

const PNG_MAGIC_4 = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

interface SegmentationResponsePayload {
  mask_image?: { url?: string; width?: number; height?: number };
  mask?: { url?: string; width?: number; height?: number } | string;
  mask_url?: string;
  maskBase64?: string;
  mask_base64?: string;
  image?: { url?: string; width?: number; height?: number };
  masks?: Array<{
    url?: string;
    width?: number;
    height?: number;
    score?: number;
    confidence?: number;
  }>;
  width?: number;
  height?: number;
  confidence?: number;
  score?: number;
}

function hasPngSignature(buf: Buffer): boolean {
  return buf.length >= 4 && buf.subarray(0, 4).equals(PNG_MAGIC_4);
}

/**
 * Extracts width and height from a PNG IHDR chunk when the provider JSON
 * does not explicitly return dimensions.
 */
function parsePngDimensions(
  buf: Buffer,
): { width: number; height: number } | null {
  if (buf.length < 24 || !hasPngSignature(buf)) return null;
  if (buf.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

function decodeDataUriToBuffer(dataUri: string): Buffer | null {
  const match = /^data:([^;,]+)?;base64,(.+)$/i.exec(dataUri.trim());
  if (!match) return null;
  return Buffer.from(match[2], 'base64');
}

export class CloudPartSegmentationProvider
  implements ImageSegmentationProvider
{
  private readonly logger = new Logger(CloudPartSegmentationProvider.name);

  constructor(
    private readonly config: ConfigService,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  get providerName(): string {
    return (
      this.config.get<string>('ENGINE_SEGMENTATION_PROVIDER')?.trim() ||
      DEFAULT_SEGMENTATION_PROVIDER
    );
  }

  get modelName(): string {
    return (
      this.config.get<string>('ENGINE_SEGMENTATION_MODEL')?.trim() ||
      DEFAULT_SEGMENTATION_MODEL
    );
  }

  private getTimeoutMs(): number {
    const raw = this.config.get<string>('ENGINE_SEGMENTATION_TIMEOUT_MS');
    const parsed = raw !== undefined ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : DEFAULT_SEGMENTATION_TIMEOUT_MS;
  }

  async segmentPart(
    input: PartSegmentationInput,
  ): Promise<PartSegmentationResult> {
    const apiUrl = this.config
      .get<string>('ENGINE_SEGMENTATION_API_URL')
      ?.trim();
    const apiKey = this.config
      .get<string>('ENGINE_SEGMENTATION_API_KEY')
      ?.trim();

    if (!apiUrl || !apiKey) {
      throw new MediaProviderError(
        'SEGMENTATION_NOT_CONFIGURED',
        'ENGINE_SEGMENTATION_API_URL and ENGINE_SEGMENTATION_API_KEY must be configured',
      );
    }

    if (!input.imageBytes || input.imageBytes.length === 0) {
      throw new MediaProviderError(
        'SEGMENTATION_INVALID_INPUT',
        'Input imageBytes must be non-empty',
      );
    }

    const partPrompt = input.partPrompt?.trim();
    if (!partPrompt) {
      throw new MediaProviderError(
        'SEGMENTATION_INVALID_INPUT',
        'partPrompt must be a non-empty string',
      );
    }

    const dataUri = `data:${input.imageMimetype || 'image/jpeg'};base64,${input.imageBytes.toString('base64')}`;
    const provider = this.providerName;
    const model = this.modelName;
    const timeoutMs = this.getTimeoutMs();

    const authHeader =
      provider.toLowerCase() === 'fal' ? `Key ${apiKey}` : `Bearer ${apiKey}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await this.fetchFn(apiUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: authHeader,
        },
        body: JSON.stringify({
          image_url: dataUri,
          prompt: partPrompt,
          model,
        }),
        signal: controller.signal,
      });
    } catch (error) {
      const isAbort =
        error instanceof Error &&
        (error.name === 'AbortError' ||
          error.message.toLowerCase().includes('abort'));
      const sanitizedReason = sanitizeProviderErrorText(
        error instanceof Error ? error.message : String(error),
        { maxLen: 300, secrets: [apiKey] },
      );
      this.logger.warn({
        event: 'engine_segmentation_request_failed',
        provider,
        model,
        isAbort,
        reason: sanitizedReason,
      });
      throw new MediaProviderError(
        isAbort ? 'SEGMENTATION_TIMEOUT' : 'SEGMENTATION_NETWORK_ERROR',
        `Segmentation request failed: ${sanitizedReason}`,
        error,
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      const sanitizedBody = sanitizeProviderErrorText(body, {
        maxLen: 300,
        secrets: [apiKey],
      });
      this.logger.warn({
        event: 'engine_segmentation_http_error',
        provider,
        model,
        status: response.status,
        body: sanitizedBody,
      });
      throw new MediaProviderError(
        'SEGMENTATION_HTTP_ERROR',
        `Segmentation provider responded ${response.status}: ${sanitizedBody}`,
      );
    }

    let payload: SegmentationResponsePayload;
    try {
      payload = (await response.json()) as SegmentationResponsePayload;
    } catch (error) {
      throw new MediaProviderError(
        'SEGMENTATION_INVALID_RESPONSE',
        'Segmentation provider returned invalid JSON',
        error,
      );
    }

    const extracted = this.extractMaskSource(payload);
    if (!extracted) {
      throw new MediaProviderError(
        'SEGMENTATION_MISSING_MASK',
        'Segmentation response did not include a mask payload or URL',
      );
    }

    let maskPngBytes: Buffer;
    if (extracted.dataUri) {
      const decoded = decodeDataUriToBuffer(extracted.dataUri);
      if (!decoded) {
        throw new MediaProviderError(
          'SEGMENTATION_INVALID_MASK',
          'Segmentation mask data URI could not be decoded',
        );
      }
      maskPngBytes = decoded;
    } else if (extracted.rawBase64) {
      maskPngBytes = Buffer.from(extracted.rawBase64, 'base64');
    } else if (extracted.url) {
      maskPngBytes = await this.downloadMaskBytes(extracted.url, timeoutMs);
    } else {
      throw new MediaProviderError(
        'SEGMENTATION_MISSING_MASK',
        'Segmentation response did not include a usable mask source',
      );
    }

    if (maskPngBytes.length === 0 || !hasPngSignature(maskPngBytes)) {
      throw new MediaProviderError(
        'SEGMENTATION_INVALID_MASK',
        'Segmentation mask is empty or does not have a valid PNG signature',
      );
    }

    const parsedDims = parsePngDimensions(maskPngBytes);
    const width = extracted.width ?? parsedDims?.width ?? 0;
    const height = extracted.height ?? parsedDims?.height ?? 0;

    return {
      maskPngBytes,
      width,
      height,
      ...(typeof extracted.confidence === 'number'
        ? { confidence: extracted.confidence }
        : {}),
      provider,
      model,
    };
  }

  private extractMaskSource(payload: SegmentationResponsePayload): {
    dataUri?: string;
    rawBase64?: string;
    url?: string;
    width?: number;
    height?: number;
    confidence?: number;
  } | null {
    const firstMask = payload.masks?.[0];
    const maskObj =
      typeof payload.mask === 'object' && payload.mask !== null
        ? payload.mask
        : undefined;
    const maskStr = typeof payload.mask === 'string' ? payload.mask : undefined;

    const width =
      payload.mask_image?.width ??
      maskObj?.width ??
      firstMask?.width ??
      payload.image?.width ??
      payload.width;
    const height =
      payload.mask_image?.height ??
      maskObj?.height ??
      firstMask?.height ??
      payload.image?.height ??
      payload.height;
    const confidence =
      payload.confidence ??
      payload.score ??
      firstMask?.confidence ??
      firstMask?.score;

    const urlOrData =
      payload.mask_image?.url ??
      maskObj?.url ??
      payload.mask_url ??
      firstMask?.url ??
      payload.image?.url ??
      maskStr;

    if (typeof urlOrData === 'string' && urlOrData.trim().length > 0) {
      const trimmed = urlOrData.trim();
      if (trimmed.startsWith('data:')) {
        return { dataUri: trimmed, width, height, confidence };
      }
      if (/^https?:\/\//i.test(trimmed)) {
        return { url: trimmed, width, height, confidence };
      }
      return { rawBase64: trimmed, width, height, confidence };
    }

    const b64 = payload.maskBase64 ?? payload.mask_base64;
    if (typeof b64 === 'string' && b64.trim().length > 0) {
      const trimmed = b64.trim();
      if (trimmed.startsWith('data:')) {
        return { dataUri: trimmed, width, height, confidence };
      }
      return { rawBase64: trimmed, width, height, confidence };
    }

    return null;
  }

  private async downloadMaskBytes(
    url: string,
    timeoutMs: number,
  ): Promise<Buffer> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await this.fetchFn(url, {
        method: 'GET',
        signal: controller.signal,
      });
    } catch (error) {
      const isAbort =
        error instanceof Error &&
        (error.name === 'AbortError' ||
          error.message.toLowerCase().includes('abort'));
      throw new MediaProviderError(
        isAbort
          ? 'SEGMENTATION_MASK_DOWNLOAD_TIMEOUT'
          : 'SEGMENTATION_MASK_DOWNLOAD_ERROR',
        `Failed to download segmentation mask: ${error instanceof Error ? error.message : String(error)}`,
        error,
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      throw new MediaProviderError(
        'SEGMENTATION_MASK_DOWNLOAD_HTTP_ERROR',
        `Mask download responded ${response.status}`,
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
