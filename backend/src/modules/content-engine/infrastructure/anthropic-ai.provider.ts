import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import {
  AiTextGenerationRequest,
  AiTextGenerationResult,
} from '../../ai-agent/domain/ai-provider.types';
import { promptBlocks, promptCacheControl } from '../domain/prompt-cache';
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
 * Two generations of Claude want different requests. Up to 4.6 the request
 * names a thinking budget and may force the tool. From 4.7 on (and every
 * Claude 5 model) a budget, a temperature and — on 5.5 — a forced tool are
 * all refused with a 400, so those models get adaptive thinking with an
 * `effort`, no temperature, and the tool offered with `auto` plus a plain
 * instruction to use it. Thinking never travelled with a forced tool on any
 * model, so a legacy request that thinks offers the tool the same way.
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

/** Effort names the Messages API accepts, for the efforts the engine asks for. */
const EFFORT: Record<string, 'low' | 'medium' | 'high'> = {
  minimal: 'low',
  low: 'low',
  medium: 'medium',
  high: 'high',
};

const TOOL_INSTRUCTION = `Answer only by calling the ${SCHEMA_TOOL} tool, once, with every field filled.`;

/**
 * Claude 3.x and Claude 4 up to 4.6, which still take a thinking budget, a
 * temperature and a forced tool. Every other model, including names this file
 * has never seen, gets the current request shape.
 */
export const isLegacyClaudeModel = (model: string): boolean =>
  /^claude-(?:3|(?:opus|sonnet|haiku)-4(?:-[0-6])?(?:-\d{8})?$)/.test(
    model.trim().toLowerCase(),
  );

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
      throw new OpenRouterUnavailableError(
        'ANTHROPIC_API_KEY is not set',
        true,
      );
    if (!model)
      throw new OpenRouterUnavailableError(
        'ENGINE_GENERATION_MODEL is not set',
        true,
      );

    const legacy = isLegacyClaudeModel(model);
    const effort =
      request.reasoningEffort === null ? undefined : request.reasoningEffort;
    const maxOutputTokens =
      request.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    const budget = legacy && effort ? THINKING_BUDGET[effort] : undefined;
    // Thinking is paid out of the same ceiling as the answer, so a budget at
    // or above the ceiling would leave no room to reply.
    const thinking = legacy
      ? budget && budget < maxOutputTokens
        ? { type: 'enabled' as const, budget_tokens: budget }
        : undefined
      : effort
        ? { type: 'adaptive' as const }
        : undefined;
    const outputConfig =
      !legacy && effort && EFFORT[effort]
        ? { effort: EFFORT[effort] }
        : undefined;
    // Forcing the tool is refused with thinking on every model, and refused
    // outright from Claude 5.5 on; there the tool is offered and asked for.
    const forceTool = legacy && !thinking;
    const system =
      request.responseSchema && !forceTool
        ? [request.systemInstruction, TOOL_INSTRUCTION]
            .filter(Boolean)
            .join('\n\n')
        : request.systemInstruction;

    const content: Record<string, unknown>[] = [
      ...promptBlocks(
        request.prompt,
        request.cacheablePrefixLengths,
        promptCacheControl(this.config),
      ),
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
      ...(system ? { system } : {}),
      messages: [{ role: 'user', content }],
      // Extended thinking fixes the temperature, so the two never travel
      // together; current models refuse a temperature altogether.
      ...(thinking
        ? { thinking }
        : legacy &&
            request.temperature !== undefined &&
            !request.omitTemperature
          ? { temperature: request.temperature }
          : {}),
      ...(outputConfig ? { output_config: outputConfig } : {}),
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
            // Forced where the model allows it: prose where an object was
            // asked for is a failed generation. Where it cannot be forced, a
            // prose answer still reaches the JSON parsers above as text.
            tool_choice: forceTool
              ? { type: 'tool', name: SCHEMA_TOOL }
              : { type: 'auto' },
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
      usage?: {
        input_tokens?: number;
        output_tokens?: number;
        cache_creation_input_tokens?: number | null;
        cache_read_input_tokens?: number | null;
      };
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

    // `input_tokens` is only what was neither written to the cache nor read
    // from it; the engine counts every input token as a prompt token.
    const cacheCreationTokens = parsed.usage?.cache_creation_input_tokens || 0;
    const cacheReadTokens = parsed.usage?.cache_read_input_tokens || 0;
    const promptTokens =
      parsed.usage?.input_tokens === undefined
        ? undefined
        : parsed.usage.input_tokens + cacheCreationTokens + cacheReadTokens;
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
        ...(cacheCreationTokens ? { cacheCreationTokens } : {}),
        ...(cacheReadTokens ? { cacheReadTokens } : {}),
      },
      diagnostics: {
        stopReason: parsed.stop_reason,
        structured: Boolean(toolUse),
        thinking: Boolean(thinking),
      },
    };
  }
}
