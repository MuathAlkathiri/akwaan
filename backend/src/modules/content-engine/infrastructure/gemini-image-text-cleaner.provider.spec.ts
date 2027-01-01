import { ConfigService } from '@nestjs/config';
import {
  buildGeminiTextCleanPrompt,
  GEMINI_IMAGE_CLEAN_PROVIDER,
  GeminiImageTextCleanerProvider,
} from './gemini-image-text-cleaner.provider';
import { MediaProviderError } from '../domain/media-acquisition.ports';

function configOf(values: Record<string, string | undefined>): ConfigService {
  return {
    get: <T = string>(key: string): T | undefined => values[key] as T,
  } as unknown as ConfigService;
}

const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de',
  'hex',
);

describe('GeminiImageTextCleanerProvider', () => {
  it('stays disabled when ENGINE_GEMINI_IMAGE_CLEAN_API_KEY is missing or disabled flag is set', () => {
    expect(new GeminiImageTextCleanerProvider(configOf({})).isEnabled()).toBe(
      false,
    );
    expect(
      new GeminiImageTextCleanerProvider(
        configOf({
          ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'AIza-secret',
          ENGINE_GEMINI_IMAGE_CLEAN_ENABLED: 'false',
        }),
      ).isEnabled(),
    ).toBe(false);
    expect(
      new GeminiImageTextCleanerProvider(
        configOf({
          ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'AIza-secret',
          ENGINE_GEMINI_IMAGE_CLEAN_MAX_PER_JOB: '0',
        }),
      ).isEnabled(),
    ).toBe(false);
    expect(
      new GeminiImageTextCleanerProvider(
        configOf({
          ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'AIza-secret',
        }),
      ).isEnabled(),
    ).toBe(true);
  });

  it('builds an unbranded-version prompt including game title, forbidden terms, and leaked evidence', () => {
    const prompt = buildGeminiTextCleanPrompt({
      subject: 'GTA San Andreas',
      subjectAr: 'سان أندرياس',
      gameTitle: 'Grand Theft Auto',
      forbiddenTerms: ['GTA', 'San Andreas', 'Rockstar'],
      leakedEvidence: 'Grand Theft Auto: San Andreas logo in top-left corner',
    });

    expect(prompt).toContain('Grand Theft Auto');
    expect(prompt).toContain('San Andreas');
    expect(prompt).toContain('Rockstar');
    expect(prompt).toContain('logo in top-left corner');
    expect(prompt).toContain('no readable letters, words, numbers, or logos');
    expect(prompt).toContain('Keep everything else identical');
  });

  it('avoids watermark/removal wording that Gemini safety refuses', () => {
    const prompt = buildGeminiTextCleanPrompt({
      subject: 'Buffalo S',
      gameTitle: 'Grand Theft Auto V',
      forbiddenTerms: ['GTA'],
      leakedEvidence: 'GTA V logo bottom-right',
    }).toLowerCase();

    expect(prompt).not.toContain('watermark');
    expect(prompt).not.toMatch(/\b(remove|removed|removing|removal|erase|erased)\b/);
    expect(prompt).toContain('paint over');
  });

  it('paints over the written name only when the picture is the real mark', () => {
    const prompt = buildGeminiTextCleanPrompt({
      subject: 'Puma logo',
      forbiddenTerms: ['Puma', 'بوما'],
      leakedEvidence: 'PUMA under the cat',
      nameOnly: true,
    });
    expect(prompt).toContain('PUMA under the cat');
    expect(prompt).toContain('بوما');
    expect(prompt).toContain('stays exactly as it is');
    expect(prompt).toContain('Never redraw');
    expect(prompt).not.toContain('or logos anywhere');
    expect(prompt).not.toMatch(/watermark|remov|eras/i);
  });

  it('calls Gemini generateContent with x-goog-api-key header and extracts edited image bytes', async () => {
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;
    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'image/png',
                      data: TINY_PNG.toString('base64'),
                    },
                  },
                ],
              },
            },
          ],
        }),
      } as unknown as Response;
    };

    const provider = new GeminiImageTextCleanerProvider(
      configOf({
        ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'AIza-test-key-123',
        ENGINE_GEMINI_IMAGE_CLEAN_MODEL: 'gemini-2.5-flash-image',
      }),
      mockFetch,
    );

    const result = await provider.cleanLeakedText({
      imageBytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]),
      mimetype: 'image/jpeg',
      subject: 'Snickers',
      forbiddenTerms: ['Snickers', 'سنيكرز'],
      leakedEvidence: 'SNICKERS written across the wrapper',
    });

    expect(capturedUrl).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',
    );
    expect(capturedUrl).not.toContain('AIza-test-key-123');
    expect((capturedInit?.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'AIza-test-key-123',
    );

    const body = JSON.parse(String(capturedInit?.body));
    expect(body.generationConfig).toEqual({ responseModalities: ['IMAGE'] });
    expect(body.contents[0].parts[1].inline_data.mime_type).toBe('image/jpeg');

    expect(result.provider).toBe(GEMINI_IMAGE_CLEAN_PROVIDER);
    expect(result.model).toBe('gemini-2.5-flash-image');
    expect(result.mimetype).toBe('image/png');
    expect(result.imageBytes.equals(TINY_PNG)).toBe(true);
  });

  it('auto-detects OpenRouter when key starts with sk-or- and extracts image from choices[0].message.images', async () => {
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;
    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                images: [
                  {
                    image_url: {
                      url: `data:image/png;base64,${TINY_PNG.toString('base64')}`,
                    },
                  },
                ],
              },
            },
          ],
        }),
      } as unknown as Response;
    };

    const provider = new GeminiImageTextCleanerProvider(
      configOf({
        ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'sk-or-v1-test-key-456',
      }),
      mockFetch,
    );

    expect(provider.transport).toBe('openrouter');
    expect(provider.modelName).toBe('google/gemini-2.5-flash-image');

    const result = await provider.cleanLeakedText({
      imageBytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]),
      mimetype: 'image/jpeg',
      subject: 'Doritos',
      forbiddenTerms: ['Doritos', 'دوريتوس'],
    });

    expect(capturedUrl).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((capturedInit?.headers as Record<string, string>).authorization).toBe(
      'Bearer sk-or-v1-test-key-456',
    );
    const body = JSON.parse(String(capturedInit?.body));
    expect(body.model).toBe('google/gemini-2.5-flash-image');
    expect(body.modalities).toEqual(['image', 'text']);
    expect(result.imageBytes.equals(TINY_PNG)).toBe(true);
    expect(result.mimetype).toBe('image/png');
  });

  it.each([
    [403, true],
    [500, false],
  ])(
    'says whether a refused request is free: HTTP %i',
    async (status, free) => {
      const provider = new GeminiImageTextCleanerProvider(
        configOf({ ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'AIza-test' }),
        async () =>
          ({
            ok: false,
            status,
            text: async () => 'SAFETY: requesting to remove watermarks',
          }) as unknown as Response,
      );
      await expect(
        provider.cleanLeakedText({
          imageBytes: TINY_PNG,
          mimetype: 'image/png',
          subject: 'Dior box',
          forbiddenTerms: ['Dior'],
        }),
      ).rejects.toMatchObject({ definitelyNotBilled: free });
    },
  );

  it('redacts API key from HTTP error messages', async () => {
    const mockFetch: typeof fetch = async () =>
      ({
        ok: false,
        status: 403,
        text: async () => 'Invalid key AIza-super-secret-999',
      }) as unknown as Response;

    const provider = new GeminiImageTextCleanerProvider(
      configOf({
        ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'AIza-super-secret-999',
      }),
      mockFetch,
    );

    await expect(
      provider.cleanLeakedText({
        imageBytes: TINY_PNG,
        mimetype: 'image/png',
        subject: 'KitKat',
        forbiddenTerms: ['KitKat'],
      }),
    ).rejects.toThrow(MediaProviderError);

    try {
      await provider.cleanLeakedText({
        imageBytes: TINY_PNG,
        mimetype: 'image/png',
        subject: 'KitKat',
        forbiddenTerms: ['KitKat'],
      });
    } catch (error) {
      expect(String((error as Error).message)).not.toContain(
        'AIza-super-secret-999',
      );
    }
  });
});

describe('GEMINI_IMAGE_TEXT_CLEANER_PROVIDER, through the real injector', () => {
  it('resolves with only ConfigService, as the module registers it', async () => {
    // Listed as a plain class it failed the whole app at boot: Nest cannot
    // inject the constructor's `fetch` (2026-12-14).
    const { Test } = await import('@nestjs/testing');
    const { ConfigService } = await import('@nestjs/config');
    const {
      GEMINI_IMAGE_TEXT_CLEANER_PROVIDER,
      GeminiImageTextCleanerProvider,
    } = await import('./gemini-image-text-cleaner.provider');
    const moduleRef = await Test.createTestingModule({
      providers: [
        { provide: ConfigService, useValue: { get: () => undefined } },
        GEMINI_IMAGE_TEXT_CLEANER_PROVIDER,
      ],
    }).compile();
    expect(moduleRef.get(GeminiImageTextCleanerProvider)).toBeInstanceOf(
      GeminiImageTextCleanerProvider,
    );
  });
});
