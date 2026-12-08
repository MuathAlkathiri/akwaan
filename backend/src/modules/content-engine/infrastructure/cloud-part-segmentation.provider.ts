import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ImageSegmentationProvider,
  MediaProviderError,
  PartSegmentationInput,
  PartSegmentationResult,
  sanitizeProviderErrorText,
} from '../domain/media-acquisition.ports';
import { FalQueueError, runFalQueueRequest } from './fal-queue.client';

const DEFAULT_SEGMENTATION_MODEL = 'grounded-sam-2';
const DEFAULT_SEGMENTATION_PROVIDER = 'fal';
const DEFAULT_SEGMENTATION_TIMEOUT_MS = 180_000;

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
    private readonly options: { pollIntervalMs?: number } = {},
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

  private getPollIntervalMs(): number | undefined {
    if (
      this.options.pollIntervalMs !== undefined &&
      Number.isFinite(this.options.pollIntervalMs) &&
      this.options.pollIntervalMs >= 0
    ) {
      return this.options.pollIntervalMs;
    }
    const raw = this.config.get<string>('ENGINE_FAL_QUEUE_POLL_INTERVAL_MS');
    const parsed = raw !== undefined ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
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
    const requestBody = {
      image_url: dataUri,
      prompt: partPrompt,
      model,
    };

    let payload: SegmentationResponsePayload;
    if (provider.toLowerCase() === 'fal') {
      payload = await this.segmentViaFalQueue({
        apiUrl,
        apiKey,
        provider,
        model,
        timeoutMs,
        requestBody,
      });
    } else {
      payload = await this.segmentSync({
        apiUrl,
        apiKey,
        provider,
        model,
        timeoutMs,
        requestBody,
      });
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

  private async segmentViaFalQueue(params: {
    apiUrl: string;
    apiKey: string;
    provider: string;
    model: string;
    timeoutMs: number;
    requestBody: Record<string, unknown>;
  }): Promise<SegmentationResponsePayload> {
    try {
      const { payload } = await runFalQueueRequest<SegmentationResponsePayload>(
        {
          apiUrl: params.apiUrl,
          apiKey: params.apiKey,
          body: params.requestBody,
          timeoutMs: params.timeoutMs,
          pollIntervalMs: this.getPollIntervalMs(),
          fetchFn: this.fetchFn,
        },
      );
      return payload;
    } catch (error) {
      if (!(error instanceof FalQueueError)) throw error;
      const { stage, requestId, lastStatus, httpStatus, sanitizedBody, errorType, sanitizedError, cause } =
        error.details;
      const requestTag = requestId ? ` (request_id=${requestId})` : '';

      if (error.kind === 'HTTP_ERROR') {
        this.logger.warn({
          event: 'engine_segmentation_http_error',
          provider: params.provider,
          model: params.model,
          stage,
          ...(requestId ? { request_id: requestId } : {}),
          status: httpStatus,
          body: sanitizedBody ?? '',
        });
        throw new MediaProviderError(
          'SEGMENTATION_HTTP_ERROR',
          `Segmentation provider responded ${httpStatus}${requestTag}: ${sanitizedBody ?? ''}`,
          error,
        );
      }

      if (error.kind === 'FAILED') {
        this.logger.warn({
          event: 'engine_segmentation_failed',
          provider: params.provider,
          model: params.model,
          stage,
          ...(requestId ? { request_id: requestId } : {}),
          ...(errorType ? { error_type: errorType } : {}),
          error: sanitizedError ?? '',
        });
        throw new MediaProviderError(
          'SEGMENTATION_FAILED',
          `Segmentation failed${requestTag}: ${sanitizedError ?? ''}`,
          error,
        );
      }

      if (error.kind === 'TIMEOUT') {
        const message = `Segmentation timed out after ${params.timeoutMs}ms (request_id=${requestId ?? 'none'}, last_status=${lastStatus ?? 'unknown'})`;
        this.logger.warn({
          event: 'engine_segmentation_request_failed',
          provider: params.provider,
          model: params.model,
          stage,
          isAbort: true,
          ...(requestId ? { request_id: requestId } : {}),
          ...(lastStatus ? { last_status: lastStatus } : {}),
          reason: message,
        });
        throw new MediaProviderError(
          'SEGMENTATION_TIMEOUT',
          message,
          cause ?? error,
        );
      }

      if (error.kind === 'INVALID_RESPONSE') {
        this.logger.warn({
          event: 'engine_segmentation_invalid_response',
          provider: params.provider,
          model: params.model,
          stage,
          ...(requestId ? { request_id: requestId } : {}),
          reason: error.message,
        });
        throw new MediaProviderError(
          'SEGMENTATION_INVALID_RESPONSE',
          `Segmentation provider returned invalid JSON${requestTag}`,
          cause ?? error,
        );
      }

      this.logger.warn({
        event: 'engine_segmentation_request_failed',
        provider: params.provider,
        model: params.model,
        stage,
        isAbort: false,
        ...(requestId ? { request_id: requestId } : {}),
        ...(lastStatus ? { last_status: lastStatus } : {}),
        reason: error.message,
      });
      throw new MediaProviderError(
        'SEGMENTATION_NETWORK_ERROR',
        `Segmentation request failed${requestTag}: ${error.message}`,
        cause ?? error,
      );
    }
  }

  private async segmentSync(params: {
    apiUrl: string;
    apiKey: string;
    provider: string;
    model: string;
    timeoutMs: number;
    requestBody: Record<string, unknown>;
  }): Promise<SegmentationResponsePayload> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs);

    let response: Response;
    try {
      response = await this.fetchFn(params.apiUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${params.apiKey}`,
        },
        body: JSON.stringify(params.requestBody),
        signal: controller.signal,
      });
    } catch (error) {
      const isAbort =
        error instanceof Error &&
        (error.name === 'AbortError' ||
          error.message.toLowerCase().includes('abort'));
      const sanitizedReason = sanitizeProviderErrorText(
        error instanceof Error ? error.message : String(error),
        { maxLen: 300, secrets: [params.apiKey] },
      );
      this.logger.warn({
        event: 'engine_segmentation_request_failed',
        provider: params.provider,
        model: params.model,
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
        secrets: [params.apiKey],
      });
      this.logger.warn({
        event: 'engine_segmentation_http_error',
        provider: params.provider,
        model: params.model,
        status: response.status,
        body: sanitizedBody,
      });
      throw new MediaProviderError(
        'SEGMENTATION_HTTP_ERROR',
        `Segmentation provider responded ${response.status}: ${sanitizedBody}`,
      );
    }

    try {
      return (await response.json()) as SegmentationResponsePayload;
    } catch (error) {
      throw new MediaProviderError(
        'SEGMENTATION_INVALID_RESPONSE',
        'Segmentation provider returned invalid JSON',
        error,
      );
    }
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
