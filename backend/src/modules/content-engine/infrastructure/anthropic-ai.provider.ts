import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import {
  AiTextGenerationRequest,
  AiTextGenerationResult,
} from '../../ai-agent/domain/ai-provider.types';
import {
  OpenRouterTimeoutError,
  OpenRouterUnavailableError,
} from './openrouter-ai.provider';

/**
 * Claude, spoken to directly rather than through a gateway.
 *
 * The engine's provider slot takes one method, so this is a sibling of
 * `OpenRouterAiProvider` and nothing above it changes. What differs is the
 * wire: Anthropic's Messages API is not OpenAI-shaped, so four things are
 * translated here and nowhere else.
 *
 * 1. `system` is a field of its own, not the first message.
 * 2. `max_tokens` is required, not optional, so a request without one is
 *    given a ceiling rather than refused by the API.
 * 3. Structured output arrives through a forced tool call, not a
 *    `response_format`. The tool's arguments are the object the schema
 *    describes, and they are serialised back into `text` so every parser
 *    above this file keeps reading JSON exactly as it did.
 * 4. Extended thinking replaces `reasoning.effort`, and it fixes the
 *    sampling temperature, so temperature is dropped when thinking is on.
 *
 * Claude does not draw. A request asking for a picture is refused here rather
 * than returning empty — image work stays with the drawing provider.
 */

const DEFAULT_MAX_OUTPUT_TOKENS = 8192;
const DEFAULT_VERSION = '2023-06-01';
const SCHEMA_TOOL = 'akwaan_structured_output';

/** Thinking budgets, in tokens, for the efforts the engine asks for. */
const THINKING_BUDGET: Record<string, number> = {
  minimal: 1024,
  low: 2048,
  medium: 6144,
  high: 12288,
};

type Fetch = typeof fetch;

@Injectable()
export class AnthropicAiProvider implements AiProvider {
  constructor(
    private readonly config: ConfigService,
    private readonly fetchImpl: Fetch = fetch,
  ) {}

  private baseUrl(): string {
    return (
      this.config.get<string>('ANTHROPIC_BASE_URL')?.trim() ||
      'https://api.anthropic.com/v1'
    ).replace(/\/+$/, '');
  }

  async generateText(
    request: AiTextGenerationRequest,
  ): Promise<AiTextGenerationResult> {
    if (request.outputImage) {
      // Said plainly and early: a silent empty answer here would look like a
      // model failure and be retried and billed.
      throw new OpenRouterUnavailableError(
        'Claude does not generate images; route drawing to the image provider',
        true,
      );
    }

    const apiKey = this.config.get<string>('ANTHROPIC_API_KEY')?.trim();
    const model =
      request.model?.trim() ||
      this.config.get<string>('ENGINE_GENERATION_MODEL')?.trim();
    if (!apiKey)
      throw new OpenRouterUnavailableError('ANTHROPIC_API_KEY is not set', true);
    if (!model)
      throw new OpenRouterUnavailableError(
        'ENGINE_GENERATION_MODEL is not set',
        true,
      );

    const effort =
      request.reasoningEffort === null ? undefined : request.reasoningEffort;
    const budget = effort ? THINKING_BUDGET[effort] : undefined;
    const maxOutputTokens =
      request.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    // Thinking is paid out of the same ceiling as the answer, so a budget at
    // or above the ceiling would leave no room to reply.
    const thinking =
      budget && budget < maxOutputTokens
        ? { type: 'enabled' as const, budget_tokens: budget }
        : undefined;

    const content: Record<string, unknown>[] = [
      { type: 'text', text: request.prompt },
      ...(request.images ?? []).map((url) => ({
        type: 'image',
        source: url.startsWith('data:')
          ? {
              type: 'base64',
              media_type: url.slice(5, url.indexOf(';')),
              data: url.slice(url.indexOf(',') + 1),
            }
          : { type: 'url', url },
      })),
    ];

    const body = JSON.stringify({
      model,
      max_tokens: maxOutputTokens,
      ...(request.systemInstruction
        ? { system: request.systemInstruction }
        : {}),
      messages: [{ role: 'user', content }],
      // Extended thinking fixes the temperature, so the two never travel
      // together.
      ...(thinking
        ? { thinking }
        : request.temperature !== undefined && !request.omitTemperature
          ? { temperature: request.temperature }
          : {}),
      ...(request.responseSchema
        ? {
            tools: [
              {
                name: SCHEMA_TOOL,
                description:
                  'Return the answer as this object. Every field is required.',
                input_schema: request.responseSchema,
              },
            ],
            // Forced, not offered: prose where an object was asked for is a
            // failed generation, and the force is what makes it impossible
            // rather than merely detectable.
            tool_choice: { type: 'tool', name: SCHEMA_TOOL },
          }
        : {}),
    });

    const timeoutMs =
      request.timeoutMs ??
      Number(this.config.get<string>('ENGINE_REQUEST_TIMEOUT_MS') ?? 120_000);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = Date.now();

    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl()}/messages`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version':
            this.config.get<string>('ANTHROPIC_VERSION')?.trim() ||
            DEFAULT_VERSION,
        },
        body,
        signal: controller.signal,
      });
    } catch (error) {
      // The request may have reached Anthropic and been billed; the budget
      // charges conservatively when it cannot tell.
      throw Object.assign(
        new OpenRouterTimeoutError(
          `Anthropic request did not complete: ${(error as Error)?.message ?? 'unknown'}`,
        ),
        { cause: error },
      );
    } finally {
      clearTimeout(timer);
    }

    const durationMs = Date.now() - startedAt;
    const raw = await response.text();
    if (!response.ok) {
      // 4xx below 429 is a rejection at the edge: the request was never run,
      // so nothing was billed and the budget may release the reservation
      // whole.
      const notBilled = response.status >= 400 && response.status < 429;
      throw new OpenRouterUnavailableError(
        `Anthropic answered ${response.status}: ${raw.slice(0, 400)}`,
        notBilled,
      );
    }

    const parsed = JSON.parse(raw) as {
      content?: { type: string; text?: string; input?: unknown }[];
      usage?: { input_tokens?: number; output_tokens?: number };
      stop_reason?: string;
    };

    // A forced tool call carries the object in `input`; it is serialised so
    // that every parser above this file still reads JSON text.
    const toolUse = parsed.content?.find((block) => block.type === 'tool_use');
    const text = toolUse
      ? JSON.stringify(toolUse.input ?? {})
      : (parsed.content ?? [])
          .filter((block) => block.type === 'text')
          .map((block) => block.text ?? '')
          .join('');

    const promptTokens = parsed.usage?.input_tokens;
    const completionTokens = parsed.usage?.output_tokens;

    if (!text) {
      throw new OpenRouterUnavailableError(
        `Anthropic returned no content (stop_reason: ${parsed.stop_reason ?? 'unknown'})`,
        false,
      );
    }

    return {
      text,
      provider: 'anthropic',
      model,
      durationMs,
      usage: {
        ...(promptTokens !== undefined ? { promptTokens } : {}),
        ...(completionTokens !== undefined ? { completionTokens } : {}),
        ...(promptTokens !== undefined && completionTokens !== undefined
          ? { totalTokens: promptTokens + completionTokens }
          : {}),
      },
      diagnostics: {
        stopReason: parsed.stop_reason,
        structured: Boolean(toolUse),
        thinking: Boolean(thinking),
      },
    };
  }
}
