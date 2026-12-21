import { searchRequestBudget } from '../domain/search-request-budget';
import { BraveRateGate, braveJson } from './brave-rate-gate';
import { GeminiImageTextCleanerProvider } from './gemini-image-text-cleaner.provider';
import { OpenRouterAiProvider } from './openrouter-ai.provider';
import { SerperRateGate, serperPostJson } from './serper-http';

const refusing = (status: number) =>
  jest.fn(async () => ({
    ok: false,
    status,
    text: async () => 'Insufficient credits',
    json: async () => ({}),
  }));

/** The services a run was refused by, after `call` failed inside it. */
const spentAfter = async (call: () => Promise<unknown>) => {
  const run = { used: 0, max: 5 };
  await searchRequestBudget.run(run, async () => {
    await expect(call()).rejects.toThrow();
  });
  return [...((run as { spent?: Set<string> }).spent ?? [])];
};

const cleaner = (env: Record<string, string>, fetchImpl: jest.Mock) =>
  new GeminiImageTextCleanerProvider(
    {
      get: (key: string) =>
        ({
          ENGINE_GEMINI_IMAGE_CLEAN_ENABLED: 'true',
          ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'sk-or-key',
          ...env,
        })[key],
    } as never,
    fetchImpl as never,
  );
const clean = (provider: GeminiImageTextCleanerProvider) =>
  provider.cleanLeakedText({
    imageBytes: Buffer.from('image'),
    mimetype: 'image/png',
    subject: 'برجر',
    forbiddenTerms: [],
  } as never);

describe('a paid service that refuses for lack of credit is remembered by the run', () => {
  it('Serper, on the refusal and while its cooldown lasts', async () => {
    const gate = new SerperRateGate();
    const ask = () =>
      serperPostJson(
        gate,
        'https://serper.example/search',
        'k',
        { q: 'x' },
        {
          fetchImpl: refusing(402) as never,
        },
      );
    await expect(spentAfter(ask)).resolves.toEqual(['serper']);
    await expect(spentAfter(ask)).resolves.toEqual(['serper']);
  });

  it('Brave, on the refusal and while its cooldown lasts', async () => {
    const gate = new BraveRateGate({ sleep: async () => undefined } as never);
    const ask = () =>
      braveJson(gate, new URL('https://brave.example/'), {
        fetchImpl: refusing(402) as never,
      });
    await expect(spentAfter(ask)).resolves.toEqual(['brave']);
    await expect(spentAfter(ask)).resolves.toEqual(['brave']);
  });

  it('OpenRouter, for a model call and for a picture clean', async () => {
    const model = new OpenRouterAiProvider(
      {
        get: (key: string) =>
          ({
            CONTENT_ENGINE_LIVE_PROVIDER_ENABLED: 'true',
            OPENROUTER_API_KEY: 'sk-or-key',
          })[key],
      } as never,
      refusing(402) as never,
    );
    await expect(
      spentAfter(() =>
        model.generateText({
          model: 'm',
          prompt: 'p',
          temperature: 0,
          maxOutputTokens: 10,
        } as never),
      ),
    ).resolves.toEqual(['openrouter']);
    await expect(
      spentAfter(() => clean(cleaner({}, refusing(402)))),
    ).resolves.toEqual(['openrouter']);
  });

  it('but not for any other failure', async () => {
    await expect(
      spentAfter(() => clean(cleaner({}, refusing(500)))),
    ).resolves.toEqual([]);
    await expect(
      spentAfter(() =>
        serperPostJson(
          new SerperRateGate(),
          'https://serper.example/search',
          'k',
          { q: 'x' },
          { fetchImpl: refusing(500) as never },
        ),
      ),
    ).resolves.toEqual([]);
  });

  it('OpenRouter is asked for no further clean in a run it refused', async () => {
    const provider = cleaner({}, refusing(402));
    expect(provider.isEnabled()).toBe(true);
    await searchRequestBudget.run({ used: 0, max: 5 }, async () => {
      await expect(clean(provider)).rejects.toThrow();
      expect(provider.isEnabled()).toBe(false);
    });
    expect(provider.isEnabled()).toBe(true);
  });
});
