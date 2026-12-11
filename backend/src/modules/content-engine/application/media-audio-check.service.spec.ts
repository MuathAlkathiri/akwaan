import { MediaAudioCheckService } from './media-audio-check.service';

const config = (values: Record<string, string>) => ({
  get: (key: string) => values[key],
});

const ON = {
  CONTENT_ENGINE_ENABLED: 'true',
  ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
  OPENROUTER_API_KEY: 'sk-or-test',
};

const sampleInput = {
  jobId: 'job-1',
  reservationKey: 'cand-1:item-audio:abc',
  audioBytes: Buffer.from('fake-mp3-bytes'),
  mimetype: 'audio/mpeg' as const,
  clipTitle: 'Kakashi Raikiri',
  promptAr: 'قلّد صرخة كاكاشي الشهيرة: رايكيري!',
  characterOrSource: 'كاكاشي هاتاكي',
  referenceTranscript: 'رايكيري!',
  clipKind: 'speech' as const,
  audioCue: 'Kakashi shouting Raikiri',
  sourceContext: 'Naruto iconic lightning blade shout',
};

const openRouterReply = (payload: Record<string, unknown>) =>
  jest.fn(async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(payload) } }],
      usage: { prompt_tokens: 900, completion_tokens: 75 },
    }),
  }));

describe('MediaAudioCheckService', () => {
  it('is available when enrichment and OpenRouter key are configured', () => {
    const service = new MediaAudioCheckService(config(ON) as never);
    expect(service.isAvailable()).toBe(true);

    const disabled = new MediaAudioCheckService(
      config({ ...ON, ENGINE_MEDIA_AUDIO_CHECK_ENABLED: 'false' }) as never,
    );
    expect(disabled.isAvailable()).toBe(false);
  });

  it('returns matched when Gemini confirms character, phrase, and clean original clip', async () => {
    const budget = {
      reserve: jest.fn(async () => undefined),
      settle: jest.fn(async () => undefined),
    };
    const pricing = { has: jest.fn(() => true) };
    const service = new MediaAudioCheckService(
      config(ON) as never,
      budget as never,
      pricing as never,
    );
    const fetchMock = openRouterReply({
      heard: 'Raikiri!',
      language: 'japanese',
      matchesCharacter: true,
      matchesPhrase: true,
      cleanOriginalClip: true,
      matches: true,
      reason: 'Clean Japanese clip of Kakashi shouting Raikiri.',
    });
    service.fetchOverride = fetchMock as unknown as typeof fetch;

    const result = await service.check(sampleInput);
    expect(result).toEqual({
      status: 'matched',
      heard: 'Raikiri!',
      language: 'japanese',
      reason: 'Clean Japanese clip of Kakashi shouting Raikiri.',
    });
    expect(budget.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        stage: 'media_audio',
        provider: 'openrouter',
        model: 'google/gemini-3.8-flash',
      }),
    );
    expect(budget.settle).toHaveBeenCalledWith(
      expect.objectContaining({
        usage: { promptTokens: 900, completionTokens: 75 },
      }),
    );
  });

  it('asks the rolling alias once when the configured model is gone (HTTP 404)', async () => {
    const service = new MediaAudioCheckService(config(ON) as never);
    const asked: string[] = [];
    service.fetchOverride = jest.fn(async (_url: string, init: { body: string }) => {
      const model = (JSON.parse(init.body) as { model: string }).model;
      asked.push(model);
      if (asked.length === 1) return { ok: false, status: 404 };
      return {
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  heard: 'Raikiri!',
                  language: 'japanese',
                  matchesCharacter: true,
                  matchesPhrase: true,
                  cleanOriginalClip: true,
                  matches: true,
                  reason: 'ok',
                }),
              },
            },
          ],
        }),
      };
    }) as unknown as typeof fetch;
    const result = await service.check(sampleInput);
    expect(result.status).toBe('matched');
    expect(asked).toEqual([
      'google/gemini-3.8-flash',
      '~google/gemini-flash-latest',
    ]);
  });

  it('rejects Portuguese/Spanish dubs and wrong quotes even if matches is set true', async () => {
    const service = new MediaAudioCheckService(config(ON) as never);
    service.fetchOverride = openRouterReply({
      heard: 'Nunca vou ter uma chance, chidori',
      language: 'portuguese',
      matchesCharacter: true,
      matchesPhrase: true,
      cleanOriginalClip: true,
      matches: true,
      reason: 'Portuguese dub.',
    }) as unknown as typeof fetch;

    expect(await service.check(sampleInput)).toMatchObject({
      status: 'rejected',
      language: 'portuguese',
    });

    service.fetchOverride = openRouterReply({
      heard: 'What a drag',
      language: 'english',
      matchesCharacter: true,
      matchesPhrase: false,
      cleanOriginalClip: true,
      matches: false,
      reason: 'Wrong quote: says what a drag instead of Shadow Possession.',
    }) as unknown as typeof fetch;

    expect(await service.check(sampleInput)).toMatchObject({
      status: 'rejected',
    });
  });

  it('returns unchecked and never throws when the provider fails', async () => {
    const service = new MediaAudioCheckService(config(ON) as never);
    service.fetchOverride = jest.fn(async () => ({
      ok: false,
      status: 503,
    })) as unknown as typeof fetch;

    expect(await service.check(sampleInput)).toEqual({ status: 'unchecked' });
  });

  it('sends a wiki Ogg clip to OpenRouter as ogg', async () => {
    const service = new MediaAudioCheckService(config(ON) as never);
    const fetchStub = openRouterReply({ matches: false });
    service.fetchOverride = fetchStub as never;
    await service.check({ ...sampleInput, mimetype: 'audio/ogg' });
    const body = JSON.parse(
      (fetchStub.mock.calls[0] as unknown as [string, { body: string }])[1].body,
    );
    expect(body.messages[0].content[1].input_audio.format).toBe('ogg');
  });
});
