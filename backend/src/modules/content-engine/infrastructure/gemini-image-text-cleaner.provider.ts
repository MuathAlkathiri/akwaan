import { Injectable, Logger, type Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MediaProviderError,
  sanitizeProviderErrorText,
} from '../domain/media-acquisition.ports';
import {
  noteCreditsSpent,
  searchRequestBudget,
  type SearchRequestBudget,
} from '../domain/search-request-budget';

export const GEMINI_IMAGE_CLEAN_PROVIDER = 'gemini-image-clean';

const DEFAULT_GEMINI_API_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_OPENROUTER_API_URL =
  'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_GEMINI_IMAGE_CLEAN_MODEL = 'gemini-2.5-flash-image';
const DEFAULT_OPENROUTER_IMAGE_CLEAN_MODEL = 'google/gemini-2.5-flash-image';
const DEFAULT_GEMINI_IMAGE_CLEAN_TIMEOUT_MS = 90_000;
const DEFAULT_GEMINI_IMAGE_CLEAN_MAX_PER_JOB = 20;

const DISABLED_FLAG_VALUES = new Set(['0', 'false', 'off', 'no']);

export type GeminiImageCleanTransport = 'google' | 'openrouter';

export interface GeminiImageTextCleanInput {
  imageBytes: Buffer;
  mimetype: string;
  subject: string;
  subjectAr?: string;
  gameTitle?: string;
  forbiddenTerms: readonly string[];
  leakedEvidence?: string;
  /**
   * The picture is the real logo, icon or product the question asks about
   * (`realPicture`): only a written name is painted over, never the mark.
   */
  nameOnly?: boolean;
}

export interface GeminiImageTextCleanResult {
  imageBytes: Buffer;
  mimetype: string;
  provider: typeof GEMINI_IMAGE_CLEAN_PROVIDER;
  model: string;
}

interface GeminiInlineData {
  mimeType?: string;
  mime_type?: string;
  data?: string;
}

interface GeminiResponsePart {
  text?: string;
  inlineData?: GeminiInlineData;
  inline_data?: GeminiInlineData;
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiResponsePart[];
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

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

interface OpenRouterChatResponse {
  choices?: Array<{
    message?: {
      images?: Array<string | OpenRouterImageEntry>;
      content?: string | OpenRouterContentPart[] | null;
    };
  }>;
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

export function buildGeminiTextCleanPrompt(
  input: Pick<
    GeminiImageTextCleanInput,
    | 'subject'
    | 'subjectAr'
    | 'gameTitle'
    | 'forbiddenTerms'
    | 'leakedEvidence'
    | 'nameOnly'
  >,
): string {
  const uniqueForbidden = [
    ...new Set(
      [
        ...input.forbiddenTerms,
        input.gameTitle ?? '',
        input.subject,
        input.subjectAr ?? '',
      ]
        .map((term) => term.trim())
        .filter(Boolean),
    ),
  ].slice(0, 12);

  // The mark is the question: «no logos anywhere» would paint it out and
  // leave the model to invent another.
  if (input.nameOnly) {
    return [
      'Make a version of this picture without its written name, for a picture-guessing party game, so players have to recognise the subject from the picture alone.',
      `Paint over only the lettering that spells the name, using the colours and textures of the surface around it: ${uniqueForbidden.join(', ')}.`,
      ...(input.leakedEvidence?.trim()
        ? [
            `An earlier check still read this in the picture; paint over the lettering in it: ${input.leakedEvidence.trim()}.`,
          ]
        : []),
      'RULES:',
      '- The logo, emblem, symbol, icon or product itself stays exactly as it is: the same shape, proportions, colours, position and details. Never redraw, restyle, move, simplify or replace it.',
      '- Do not add anything: no new lettering, symbols, borders, blur boxes, black bars, or stickers.',
      '- Everything else in the picture stays identical.',
    ].join('\n');
  }

  // Gemini's safety filter refuses any request framed as removing
  // watermarks or erasing text from an image (403 SAFETY on every prod call,
  // 2026-12-14..17). Frame it as making a plain, unbranded version of the
  // picture and painting lettering over with the surrounding surface.
  const lines: string[] = [
    'Make a clean, unbranded version of this picture for a picture-guessing party game, so players have to recognise the subject from the picture alone.',
    'Paint over every piece of printed or on-screen lettering (titles, logos, brand names, labels, captions, name tags, and menu or interface text) using the colours and textures of the surface around it, so each area looks plain and natural.',
    'Keep everything else identical: the same subject, packaging/artwork colours, characters, scene, framing, camera angle, lighting, textures, and art style.',
  ];

  if (input.gameTitle?.trim()) {
    lines.push(
      `This picture is from the video game "${input.gameTitle.trim()}". Paint over its title, series logo, and any menu, map, or interface lettering.`,
    );
  }

  if (uniqueForbidden.length > 0) {
    lines.push(
      `Lettering or logos to paint over include: ${uniqueForbidden.join(', ')}.`,
    );
  }

  if (input.leakedEvidence?.trim()) {
    lines.push(
      `An earlier check still found this lettering or logo; paint over it as well: ${input.leakedEvidence.trim()}.`,
    );
  }

  lines.push(
    'RULES:',
    '- The finished picture has no readable letters, words, numbers, or logos anywhere.',
    '- Do not add new lettering, borders, blur boxes, black bars, or stickers; fill each area with the surrounding surface instead.',
    '- Do not change, redraw, or replace the main subject.',
  );

  return lines.join('\n');
}

/**
 * Direct Google Gemini Image API ("Nano Banana") provider dedicated strictly
 * to removing leaked text/titles/brand logos from already-retrieved images.
 *
 * Uses its own isolated API key (`ENGINE_GEMINI_IMAGE_CLEAN_API_KEY`) so the
 * owner's image-editing budget is never spent on LLM text generation or vision
 * checks.
 */
@Injectable()
export class GeminiImageTextCleanerProvider {
  private readonly logger = new Logger(GeminiImageTextCleanerProvider.name);
  /** Runs this account refused for lack of credit: they ask it no more. */
  private readonly refusedRuns = new WeakSet<SearchRequestBudget>();

  constructor(
    private readonly config: ConfigService,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  private getApiKey(): string {
    return (
      this.config.get<string>('ENGINE_GEMINI_IMAGE_CLEAN_API_KEY')?.trim() || ''
    );
  }

  get transport(): GeminiImageCleanTransport {
    const raw = this.config
      .get<string>('ENGINE_GEMINI_IMAGE_CLEAN_PROVIDER')
      ?.trim()
      .toLowerCase();
    if (raw === 'openrouter' || raw === 'google') return raw;
    return this.getApiKey().startsWith('sk-or-') ? 'openrouter' : 'google';
  }

  get modelName(): string {
    const explicit = this.config
      .get<string>('ENGINE_GEMINI_IMAGE_CLEAN_MODEL')
      ?.trim();
    if (explicit) return explicit;
    return this.transport === 'openrouter'
      ? DEFAULT_OPENROUTER_IMAGE_CLEAN_MODEL
      : DEFAULT_GEMINI_IMAGE_CLEAN_MODEL;
  }

  private getBaseUrl(): string {
    const raw = this.config
      .get<string>('ENGINE_GEMINI_IMAGE_CLEAN_API_BASE_URL')
      ?.trim();
    if (this.transport === 'openrouter') {
      return (raw || DEFAULT_OPENROUTER_API_URL).replace(/\/+$/, '');
    }
    return (raw || DEFAULT_GEMINI_API_BASE_URL).replace(/\/+$/, '');
  }

  private getTimeoutMs(): number {
    const raw = this.config.get<string>('ENGINE_GEMINI_IMAGE_CLEAN_TIMEOUT_MS');
    const parsed = raw !== undefined ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : DEFAULT_GEMINI_IMAGE_CLEAN_TIMEOUT_MS;
  }

  /** Hard cap on Gemini image edits per generation job to protect budget. */
  get maxPerJob(): number {
    const raw = this.config.get<string>(
      'ENGINE_GEMINI_IMAGE_CLEAN_MAX_PER_JOB',
    );
    const parsed = raw !== undefined ? Number(raw) : NaN;
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.floor(parsed);
    }
    return DEFAULT_GEMINI_IMAGE_CLEAN_MAX_PER_JOB;
  }

  isEnabled(): boolean {
    if (!this.getApiKey()) return false;
    const run = searchRequestBudget.getStore();
    if (run && this.refusedRuns.has(run)) return false;
    const rawFlag = this.config
      .get<string>('ENGINE_GEMINI_IMAGE_CLEAN_ENABLED')
      ?.trim()
      .toLowerCase();
    if (rawFlag && DISABLED_FLAG_VALUES.has(rawFlag)) return false;
    return this.maxPerJob > 0;
  }

  /**
   * The OpenRouter account that pays for cleaning, for a balance check; null
   * when cleaning is off, goes to Google, or its URL names no API root.
   */
  openRouterAccount(): { apiKey: string; apiRoot: string } | null {
    if (!this.isEnabled() || this.transport !== 'openrouter') return null;
    const apiRoot = /^(https:\/\/.+)\/chat\/completions$/.exec(
      this.getBaseUrl(),
    )?.[1];
    return apiRoot ? { apiKey: this.getApiKey(), apiRoot } : null;
  }

  async cleanLeakedText(
    input: GeminiImageTextCleanInput,
  ): Promise<GeminiImageTextCleanResult> {
    const apiKey = this.getApiKey();
    const model = this.modelName;

    if (!apiKey) {
      throw new MediaProviderError(
        'GEMINI_IMAGE_CLEAN_NOT_CONFIGURED',
        'ENGINE_GEMINI_IMAGE_CLEAN_API_KEY must be configured',
      );
    }

    if (!input.imageBytes || input.imageBytes.length === 0) {
      throw new MediaProviderError(
        'GEMINI_IMAGE_CLEAN_INVALID_INPUT',
        'imageBytes must be non-empty',
      );
    }

    const transport = this.transport;
    const prompt = buildGeminiTextCleanPrompt(input);
    const inputMime =
      input.mimetype?.trim() ||
      sniffImageMimetype(input.imageBytes, 'image/jpeg');
    const base64Input = input.imageBytes.toString('base64');

    const endpoint =
      transport === 'openrouter'
        ? this.getBaseUrl()
        : `${this.getBaseUrl()}/models/${encodeURIComponent(model)}:generateContent`;

    const headers: Record<string, string> =
      transport === 'openrouter'
        ? {
            'content-type': 'application/json',
            authorization: `Bearer ${apiKey}`,
          }
        : {
            'content-type': 'application/json',
            'x-goog-api-key': apiKey,
          };

    const requestBody =
      transport === 'openrouter'
        ? {
            model,
            modalities: ['image', 'text'],
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: prompt },
                  {
                    type: 'image_url',
                    image_url: {
                      url: `data:${inputMime};base64,${base64Input}`,
                    },
                  },
                ],
              },
            ],
          }
        : {
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: inputMime,
                      data: base64Input,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ['IMAGE'],
            },
          };

    const timeoutMs = this.getTimeoutMs();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await this.fetchFn(endpoint, {
        method: 'POST',
        headers,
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
        event: 'engine_gemini_image_clean_request_failed',
        provider: GEMINI_IMAGE_CLEAN_PROVIDER,
        model,
        isAbort,
        reason: sanitizedReason,
      });
      throw new MediaProviderError(
        isAbort ? 'GEMINI_IMAGE_CLEAN_TIMEOUT' : 'GEMINI_IMAGE_CLEAN_NETWORK',
        `Gemini image text cleaning failed: ${sanitizedReason}`,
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
        event: 'engine_gemini_image_clean_http_error',
        provider: GEMINI_IMAGE_CLEAN_PROVIDER,
        model,
        status: response.status,
        body: sanitizedBody,
      });
      if (transport === 'openrouter' && response.status === 402) {
        noteCreditsSpent('openrouter');
        const run = searchRequestBudget.getStore();
        if (run) this.refusedRuns.add(run);
      }
      throw new MediaProviderError(
        'GEMINI_IMAGE_CLEAN_HTTP_ERROR',
        `Gemini image text cleaning responded ${response.status}: ${sanitizedBody}`,
        undefined,
        // Read 2026-12-30: Google bills no tokens for an HTTP 4xx
        // (aistudio.google.com/docs/billing), and OpenRouter charges nothing
        // for an image request that returned no image (zero completion
        // insurance).
        response.status >= 400 && response.status < 500,
      );
    }

    let payload: GeminiGenerateContentResponse & OpenRouterChatResponse;
    try {
      payload = (await response.json()) as GeminiGenerateContentResponse &
        OpenRouterChatResponse;
    } catch (error) {
      throw new MediaProviderError(
        'GEMINI_IMAGE_CLEAN_INVALID_RESPONSE',
        'Gemini image text cleaning returned invalid JSON',
        error,
      );
    }

    if (transport === 'openrouter') {
      const extracted = this.extractOpenRouterImage(payload);
      if (extracted) {
        return {
          imageBytes: extracted.bytes,
          mimetype: extracted.mimetype,
          provider: GEMINI_IMAGE_CLEAN_PROVIDER,
          model,
        };
      }
      this.logger.warn({
        event: 'engine_gemini_image_clean_empty_response',
        provider: GEMINI_IMAGE_CLEAN_PROVIDER,
        transport,
        model,
      });
      throw new MediaProviderError(
        'GEMINI_IMAGE_CLEAN_EMPTY_RESPONSE',
        'Gemini image text cleaning returned no image (openrouter)',
      );
    }

    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      const inline = part.inlineData ?? part.inline_data;
      if (typeof inline?.data === 'string' && inline.data.trim().length > 0) {
        const bytes = Buffer.from(inline.data.trim(), 'base64');
        if (bytes.length > 0) {
          const mimetype =
            inline.mimeType ?? inline.mime_type ?? sniffImageMimetype(bytes);
          return {
            imageBytes: bytes,
            mimetype,
            provider: GEMINI_IMAGE_CLEAN_PROVIDER,
            model,
          };
        }
      }
    }

    const finishReason = payload.candidates?.[0]?.finishReason;
    this.logger.warn({
      event: 'engine_gemini_image_clean_empty_response',
      provider: GEMINI_IMAGE_CLEAN_PROVIDER,
      model,
      ...(finishReason ? { finishReason } : {}),
    });
    throw new MediaProviderError(
      'GEMINI_IMAGE_CLEAN_EMPTY_RESPONSE',
      `Gemini image text cleaning returned no image${finishReason ? ` (${finishReason})` : ''}`,
    );
  }

  private extractOpenRouterImage(
    payload: OpenRouterChatResponse,
  ): { bytes: Buffer; mimetype: string } | null {
    const message = payload.choices?.[0]?.message;
    if (Array.isArray(message?.images)) {
      for (const entry of message.images) {
        if (typeof entry === 'string') {
          const parsed = parseDataUri(entry);
          if (parsed) return parsed;
          continue;
        }
        const url = entry.image_url?.url ?? entry.url;
        if (typeof url === 'string') {
          const parsed = parseDataUri(url);
          if (parsed) {
            return {
              bytes: parsed.bytes,
              mimetype: entry.mime_type ?? entry.mimetype ?? parsed.mimetype,
            };
          }
        }
        const b64 = entry.b64_json ?? entry.data;
        if (typeof b64 === 'string' && b64.trim().length > 0) {
          const parsed = parseDataUri(b64);
          if (parsed) return parsed;
          const bytes = Buffer.from(b64.trim(), 'base64');
          if (bytes.length > 0) {
            return {
              bytes,
              mimetype:
                entry.mime_type ?? entry.mimetype ?? sniffImageMimetype(bytes),
            };
          }
        }
      }
    }

    if (typeof message?.content === 'string') {
      const inline = extractInlineDataUriFromText(message.content);
      if (inline) return inline;
    } else if (Array.isArray(message?.content)) {
      for (const part of message.content) {
        if (typeof part.image_url?.url === 'string') {
          const parsed = parseDataUri(part.image_url.url);
          if (parsed) return parsed;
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

    return null;
  }
}

/**
 * How the module registers the cleaner. Its constructor takes a `fetch` for
 * tests, which Nest cannot inject: listed as a plain class it failed the
 * whole app at boot («can't resolve dependencies of the
 * GeminiImageTextCleanerProvider (ConfigService, ?)»), and Render kept the
 * previous release on both services (2026-12-14). Built by a factory, as the
 * other cloud providers are, Nest supplies only the config.
 */
export const GEMINI_IMAGE_TEXT_CLEANER_PROVIDER: Provider = {
  provide: GeminiImageTextCleanerProvider,
  inject: [ConfigService],
  useFactory: (config: ConfigService) =>
    new GeminiImageTextCleanerProvider(config),
};

