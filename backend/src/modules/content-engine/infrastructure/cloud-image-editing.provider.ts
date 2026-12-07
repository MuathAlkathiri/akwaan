import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ImageEditInput,
  ImageEditingProvider,
  ImageEditResult,
  MediaProviderError,
  sanitizeProviderErrorText,
} from '../domain/media-acquisition.ports';

const DEFAULT_EDIT_PROVIDER = 'openrouter';
const DEFAULT_EDIT_TIMEOUT_MS = 90_000;
const SUPPORTED_EDIT_PROVIDERS = new Set(['openrouter', 'fal', 'custom']);

type SupportedEditProvider = 'openrouter' | 'fal' | 'custom';

interface OpenRouterImageEntry {
  url?: string;
  image_url?: { url?: string };
  b64_json?: string;
  data?: string;
  mime_type?: string;
  mimetype?: string;
}

interface OpenRouterContentPart {
  type?: string;
  text?: string;
  image_url?: { url?: string };
  inline_data?: { data?: string; mime_type?: string };
}

interface ImageEditResponsePayload {
  id?: string;
  request_id?: string;
  requestId?: string;
  // OpenRouter / Gemini multimodal
  choices?: Array<{
    message?: {
      images?: Array<string | OpenRouterImageEntry>;
      content?: string | OpenRouterContentPart[] | null;
    };
  }>;
  // Fal-style
  images?: Array<{ url?: string; content_type?: string; mimetype?: string }>;
  image?: { url?: string; content_type?: string; mimetype?: string };
  // Direct
  imageBase64?: string;
  mimetype?: string;
}

function parseDataUri(
  value: string,
): { bytes: Buffer; mimetype: string } | null {
  const match =
    /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
      value.trim(),
    );
  if (!match) return null;
  const mimetype = match[1].toLowerCase();
  const bytes = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (bytes.length === 0) return null;
  return { bytes, mimetype };
}

function extractInlineDataUriFromText(
  text: string,
): { bytes: Buffer; mimetype: string } | null {
  const match =
    /data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/i.exec(text);
  if (!match) return null;
  const mimetype = match[1].toLowerCase();
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length === 0) return null;
  return { bytes, mimetype };
}

function sniffImageMimetype(bytes: Buffer, fallback = 'image/png'): string {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return fallback;
}

export class CloudImageEditingProvider implements ImageEditingProvider {
  private readonly logger = new Logger(CloudImageEditingProvider.name);

  constructor(
    private readonly config: ConfigService,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  get providerName(): string {
    return (
      this.config
        .get<string>('ENGINE_IMAGE_EDIT_PROVIDER')
        ?.trim()
        .toLowerCase() || DEFAULT_EDIT_PROVIDER
    );
  }

  get modelName(): string {
    return (
      this.config.get<string>('ENGINE_IMAGE_EDIT_MODEL')?.trim() || ''
    );
  }

  private getTimeoutMs(): number {
    const raw = this.config.get<string>('ENGINE_IMAGE_EDIT_TIMEOUT_MS');
    const parsed = raw !== undefined ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : DEFAULT_EDIT_TIMEOUT_MS;
  }

  async editImage(input: ImageEditInput): Promise<ImageEditResult> {
    const apiUrl = this.config
      .get<string>('ENGINE_IMAGE_EDIT_API_URL')
      ?.trim();
    const apiKey = this.config
      .get<string>('ENGINE_IMAGE_EDIT_API_KEY')
      ?.trim();
    const model = this.modelName;
    const provider = this.providerName;

    if (!apiUrl || !apiKey || !model) {
      throw new MediaProviderError(
        'IMAGE_EDIT_NOT_CONFIGURED',
        'ENGINE_IMAGE_EDIT_API_URL, ENGINE_IMAGE_EDIT_API_KEY, and ENGINE_IMAGE_EDIT_MODEL must be configured',
      );
    }

    if (!SUPPORTED_EDIT_PROVIDERS.has(provider)) {
      throw new MediaProviderError(
        'IMAGE_EDIT_UNSUPPORTED_PROVIDER',
        `Unsupported ENGINE_IMAGE_EDIT_PROVIDER: "${provider}"`,
      );
    }

    if (!input.originalImageBytes || input.originalImageBytes.length === 0) {
      throw new MediaProviderError(
        'IMAGE_EDIT_INVALID_INPUT',
        'originalImageBytes must be non-empty',
      );
    }

    if (!input.maskPngBytes || input.maskPngBytes.length === 0) {
      throw new MediaProviderError(
        'IMAGE_EDIT_INVALID_INPUT',
        'maskPngBytes must be non-empty',
      );
    }

    const instruction = input.instruction?.trim();
    if (!instruction) {
      throw new MediaProviderError(
        'IMAGE_EDIT_INVALID_INPUT',
        'instruction must be a non-empty string',
      );
    }

    const originalDataUri = `data:${input.originalMimetype || 'image/jpeg'};base64,${input.originalImageBytes.toString('base64')}`;
    const maskDataUri = `data:image/png;base64,${input.maskPngBytes.toString('base64')}`;
    const referenceDataUri =
      input.referenceImageBytes && input.referenceImageBytes.length > 0
        ? `data:${input.referenceMimetype || 'image/jpeg'};base64,${input.referenceImageBytes.toString('base64')}`
        : undefined;

    const typedProvider = provider as SupportedEditProvider;
    const requestBody = this.buildRequestBody(typedProvider, model, {
      instruction,
      editedRegion: input.editedRegion,
      originalDataUri,
      maskDataUri,
      referenceDataUri,
    });

    const authHeader =
      typedProvider === 'fal' ? `Key ${apiKey}` : `Bearer ${apiKey}`;

    const timeoutMs = this.getTimeoutMs();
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
        body: JSON.stringify(requestBody),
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
        event: 'engine_image_edit_request_failed',
        provider: typedProvider,
        model,
        isAbort,
        reason: sanitizedReason,
      });
      throw new MediaProviderError(
        isAbort ? 'IMAGE_EDIT_TIMEOUT' : 'IMAGE_EDIT_NETWORK_ERROR',
        `Image editing request failed: ${sanitizedReason}`,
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
        event: 'engine_image_edit_http_error',
        provider: typedProvider,
        model,
        status: response.status,
        body: sanitizedBody,
      });
      throw new MediaProviderError(
        'IMAGE_EDIT_HTTP_ERROR',
        `Image editing provider responded ${response.status}: ${sanitizedBody}`,
      );
    }

    let payload: ImageEditResponsePayload;
    try {
      payload = (await response.json()) as ImageEditResponsePayload;
    } catch (error) {
      throw new MediaProviderError(
        'IMAGE_EDIT_INVALID_RESPONSE',
        'Image editing provider returned invalid JSON',
        error,
      );
    }

    const requestId =
      payload.id ??
      payload.request_id ??
      payload.requestId ??
      response.headers?.get?.('x-request-id') ??
      undefined;

    const extracted = await this.extractImageFromPayload(payload, timeoutMs);
    if (!extracted || extracted.bytes.length === 0) {
      throw new MediaProviderError(
        'IMAGE_EDIT_EMPTY_RESPONSE',
        'Image editing provider response contained no edited image',
      );
    }

    return {
      imageBytes: extracted.bytes,
      mimetype: extracted.mimetype,
      provider: typedProvider,
      model,
      ...(requestId ? { requestId } : {}),
    };
  }

  private buildRequestBody(
    provider: SupportedEditProvider,
    model: string,
    params: {
      instruction: string;
      editedRegion: string;
      originalDataUri: string;
      maskDataUri: string;
      referenceDataUri?: string;
    },
  ): Record<string, unknown> {
    if (provider === 'openrouter') {
      const content: Array<Record<string, unknown>> = [
        {
          type: 'text',
          text: `Edited region: ${params.editedRegion}\n${params.instruction}`,
        },
        {
          type: 'image_url',
          image_url: { url: params.originalDataUri },
        },
        {
          type: 'image_url',
          image_url: { url: params.maskDataUri },
        },
      ];
      if (params.referenceDataUri) {
        content.push({
          type: 'image_url',
          image_url: { url: params.referenceDataUri },
        });
      }
      return {
        model,
        modalities: ['image', 'text'],
        messages: [
          {
            role: 'user',
            content,
          },
        ],
      };
    }

    if (provider === 'fal') {
      return {
        model,
        prompt: params.instruction,
        edited_region: params.editedRegion,
        image_url: params.originalDataUri,
        mask_url: params.maskDataUri,
        ...(params.referenceDataUri
          ? {
              reference_image_url: params.referenceDataUri,
              image_urls: [params.originalDataUri, params.referenceDataUri],
            }
          : {}),
      };
    }

    return {
      model,
      instruction: params.instruction,
      editedRegion: params.editedRegion,
      originalImage: params.originalDataUri,
      maskImage: params.maskDataUri,
      ...(params.referenceDataUri
        ? { referenceImage: params.referenceDataUri }
        : {}),
    };
  }

  private async extractImageFromPayload(
    payload: ImageEditResponsePayload,
    timeoutMs: number,
  ): Promise<{ bytes: Buffer; mimetype: string } | null> {
    // (a) OpenRouter / Gemini multimodal: choices[0].message.images or inline content
    const message = payload.choices?.[0]?.message;
    if (message?.images && message.images.length > 0) {
      for (const entry of message.images) {
        const resolved = await this.resolveImageEntry(entry, timeoutMs);
        if (resolved) return resolved;
      }
    }

    if (typeof message?.content === 'string') {
      const inline = extractInlineDataUriFromText(message.content);
      if (inline) return inline;
    } else if (Array.isArray(message?.content)) {
      for (const part of message.content) {
        if (part.image_url?.url) {
          const resolved = await this.resolveUrlOrDataUri(
            part.image_url.url,
            undefined,
            timeoutMs,
          );
          if (resolved) return resolved;
        }
        if (part.inline_data?.data) {
          const bytes = Buffer.from(part.inline_data.data, 'base64');
          if (bytes.length > 0) {
            return {
              bytes,
              mimetype:
                part.inline_data.mime_type || sniffImageMimetype(bytes),
            };
          }
        }
        if (typeof part.text === 'string') {
          const inline = extractInlineDataUriFromText(part.text);
          if (inline) return inline;
        }
      }
    }

    // (b) Fal-style: { images: [{ url }] } or { image: { url } }
    if (Array.isArray(payload.images) && payload.images.length > 0) {
      const first = payload.images[0];
      if (first?.url) {
        const resolved = await this.resolveUrlOrDataUri(
          first.url,
          first.content_type ?? first.mimetype,
          timeoutMs,
        );
        if (resolved) return resolved;
      }
    }

    if (payload.image?.url) {
      const resolved = await this.resolveUrlOrDataUri(
        payload.image.url,
        payload.image.content_type ?? payload.image.mimetype,
        timeoutMs,
      );
      if (resolved) return resolved;
    }

    // (c) Direct: { imageBase64, mimetype }
    if (
      typeof payload.imageBase64 === 'string' &&
      payload.imageBase64.trim().length > 0
    ) {
      const trimmed = payload.imageBase64.trim();
      const asDataUri = parseDataUri(trimmed);
      if (asDataUri) {
        return {
          bytes: asDataUri.bytes,
          mimetype: payload.mimetype || asDataUri.mimetype,
        };
      }
      const bytes = Buffer.from(trimmed, 'base64');
      if (bytes.length > 0) {
        return {
          bytes,
          mimetype: payload.mimetype || sniffImageMimetype(bytes),
        };
      }
    }

    return null;
  }

  private async resolveImageEntry(
    entry: string | OpenRouterImageEntry,
    timeoutMs: number,
  ): Promise<{ bytes: Buffer; mimetype: string } | null> {
    if (typeof entry === 'string') {
      return this.resolveUrlOrDataUri(entry, undefined, timeoutMs);
    }
    const url = entry.image_url?.url ?? entry.url;
    if (url) {
      return this.resolveUrlOrDataUri(
        url,
        entry.mime_type ?? entry.mimetype,
        timeoutMs,
      );
    }
    const b64 = entry.b64_json ?? entry.data;
    if (typeof b64 === 'string' && b64.trim().length > 0) {
      const asDataUri = parseDataUri(b64);
      if (asDataUri) return asDataUri;
      const bytes = Buffer.from(b64.trim(), 'base64');
      if (bytes.length > 0) {
        return {
          bytes,
          mimetype:
            entry.mime_type ?? entry.mimetype ?? sniffImageMimetype(bytes),
        };
      }
    }
    return null;
  }

  private async resolveUrlOrDataUri(
    urlOrData: string,
    hintedMimetype: string | undefined,
    timeoutMs: number,
  ): Promise<{ bytes: Buffer; mimetype: string } | null> {
    const trimmed = urlOrData.trim();
    if (trimmed.startsWith('data:')) {
      const parsed = parseDataUri(trimmed);
      if (!parsed) return null;
      return {
        bytes: parsed.bytes,
        mimetype: hintedMimetype || parsed.mimetype,
      };
    }

    if (!/^https?:\/\//i.test(trimmed)) {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await this.fetchFn(trimmed, {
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
          ? 'IMAGE_EDIT_DOWNLOAD_TIMEOUT'
          : 'IMAGE_EDIT_DOWNLOAD_ERROR',
        `Failed to download edited image: ${error instanceof Error ? error.message : String(error)}`,
        error,
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      throw new MediaProviderError(
        'IMAGE_EDIT_DOWNLOAD_HTTP_ERROR',
        `Edited image download responded ${response.status}`,
      );
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0) return null;

    const headerMime = response.headers
      ?.get?.('content-type')
      ?.split(';')[0]
      ?.trim()
      ?.toLowerCase();

    return {
      bytes,
      mimetype: hintedMimetype || headerMime || sniffImageMimetype(bytes),
    };
  }
}
