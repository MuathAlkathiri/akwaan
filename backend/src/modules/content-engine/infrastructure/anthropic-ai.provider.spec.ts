import { ConfigService } from '@nestjs/config';
import { AnthropicAiProvider } from './anthropic-ai.provider';
import {
  OpenRouterTimeoutError,
  OpenRouterUnavailableError,
} from './openrouter-ai.provider';

const config = (over: Record<string, string> = {}): ConfigService =>
  ({
    get: (key: string) =>
      ({
        ANTHROPIC_API_KEY: 'test-key',
        ENGINE_GENERATION_MODEL: 'claude-test',
        ...over,
      })[key],
  }) as unknown as ConfigService;

const answered = (body: unknown, status = 200) =>
  jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response);

const plain = {
  content: [{ type: 'text', text: 'hello' }],
  usage: { input_tokens: 10, output_tokens: 4 },
  stop_reason: 'end_turn',
};

const sent = (fetchImpl: jest.Mock): Record<string, unknown> =>
  JSON.parse((fetchImpl.mock.calls[0][1] as { body: string }).body);

describe('the Anthropic provider', () => {
  it('sends the system instruction as its own field, not a message', async () => {
    const f = answered(plain);
    await new AnthropicAiProvider(config(), f as never).generateText({
      prompt: 'p',
      systemInstruction: 's',
    });
    const body = sent(f);
    expect(body.system).toBe('s');
    expect(JSON.stringify(body.messages)).not.toContain('"system"');
  });

  it('always sends a max_tokens, because the API requires one', async () => {
    const f = answered(plain);
    await new AnthropicAiProvider(config(), f as never).generateText({
      prompt: 'p',
    });
    expect(sent(f).max_tokens).toBeGreaterThan(0);
  });

  it('turns a response schema into a forced tool and reads its arguments back as JSON', async () => {
    const f = answered({
      content: [{ type: 'tool_use', input: { items: [1, 2] } }],
      usage: { input_tokens: 3, output_tokens: 2 },
    });
    const result = await new AnthropicAiProvider(
      config(),
      f as never,
    ).generateText({ prompt: 'p', responseSchema: { type: 'object' } });
    const body = sent(f);
    expect((body.tool_choice as { type: string }).type).toBe('tool');
    // Everything above this file reads JSON text, so the tool's object is
    // serialised rather than handed over as an object.
    expect(result.text).toBe('{"items":[1,2]}');
    expect(JSON.parse(result.text)).toEqual({ items: [1, 2] });
  });

  it('never sends temperature together with thinking', async () => {
    const f = answered(plain);
    await new AnthropicAiProvider(config(), f as never).generateText({
      prompt: 'p',
      temperature: 0.7,
      reasoningEffort: 'low',
      maxOutputTokens: 8000,
    });
    const body = sent(f);
    expect(body.thinking).toBeDefined();
    expect(body.temperature).toBeUndefined();
  });

  it('drops thinking rather than leaving no room to answer', async () => {
    const f = answered(plain);
    await new AnthropicAiProvider(config(), f as never).generateText({
      prompt: 'p',
      reasoningEffort: 'high',
      maxOutputTokens: 500,
    });
    expect(sent(f).thinking).toBeUndefined();
  });

  it('sends a data URL as base64 and an https URL as a url', async () => {
    const f = answered(plain);
    await new AnthropicAiProvider(config(), f as never).generateText({
      prompt: 'p',
      images: ['data:image/png;base64,AAAA', 'https://example.org/a.jpg'],
    });
    const blocks = (sent(f).messages as { content: Record<string, never>[] }[])[0]
      .content as unknown as { type: string; source?: { type: string } }[];
    expect(blocks[1].source?.type).toBe('base64');
    expect(blocks[2].source?.type).toBe('url');
  });

  it('refuses a drawing request instead of answering empty', async () => {
    const f = answered(plain);
    await expect(
      new AnthropicAiProvider(config(), f as never).generateText({
        prompt: 'p',
        outputImage: {},
      } as never),
    ).rejects.toThrow(/does not generate images/);
    expect(f).not.toHaveBeenCalled();
  });

  it('fails closed on a missing key or model, before any request', async () => {
    const f = answered(plain);
    await expect(
      new AnthropicAiProvider(
        config({ ANTHROPIC_API_KEY: '' }),
        f as never,
      ).generateText({ prompt: 'p' }),
    ).rejects.toBeInstanceOf(OpenRouterUnavailableError);
    expect(f).not.toHaveBeenCalled();
  });

  it('marks an edge rejection as not billed, and a 429 as possibly billed', async () => {
    for (const [status, notBilled] of [
      [400, true],
      [429, false],
    ] as const) {
      const f = answered({ error: 'x' }, status);
      await new AnthropicAiProvider(config(), f as never)
        .generateText({ prompt: 'p' })
        .catch((error: OpenRouterUnavailableError) => {
          expect(error.definitelyNotBilled).toBe(notBilled);
        });
    }
  });

  it('treats a dropped connection as possibly billed', async () => {
    const f = jest.fn().mockRejectedValue(new Error('socket hang up'));
    await expect(
      new AnthropicAiProvider(config(), f as never).generateText({
        prompt: 'p',
      }),
    ).rejects.toBeInstanceOf(OpenRouterTimeoutError);
  });

  it('reports usage under the names the engine bills on', async () => {
    const f = answered(plain);
    const result = await new AnthropicAiProvider(
      config(),
      f as never,
    ).generateText({ prompt: 'p' });
    expect(result.usage).toEqual({
      promptTokens: 10,
      completionTokens: 4,
      totalTokens: 14,
    });
    expect(result.provider).toBe('anthropic');
  });

  it('refuses an answer with no content rather than returning an empty string', async () => {
    const f = answered({ content: [], stop_reason: 'max_tokens' });
    await expect(
      new AnthropicAiProvider(config(), f as never).generateText({
        prompt: 'p',
      }),
    ).rejects.toThrow(/no content/);
  });
});
