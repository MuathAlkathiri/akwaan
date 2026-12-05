import { ConfigService } from '@nestjs/config';
import {
  buildVoiceMimicPrompt,
  scoreFallbackDsp,
  VoiceMimicJudgeService,
} from './voice-mimic-judge.service';

function makeConfig(values: Record<string, string | undefined>): ConfigService {
  return {
    get: <T = unknown>(key: string): T | undefined =>
      values[key] as T | undefined,
  } as unknown as ConfigService;
}

function makeRichAudioBuffer(size = 8192): Buffer {
  const buf = Buffer.alloc(size);
  for (let i = 0; i < size; i += 1) {
    // Deterministic high-entropy pseudo-audio bytes.
    buf[i] = (i * 73 + ((i * i) % 251) + 19) & 0xff;
  }
  return buf;
}

function makeSilentWavBuffer(sampleCount = 8000): Buffer {
  const dataSize = sampleCount * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(8000, 24); // sampleRate
  buf.writeUInt32LE(16000, 28); // byteRate
  buf.writeUInt16LE(2, 32); // blockAlign
  buf.writeUInt16LE(16, 34); // bitsPerSample
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

describe('VoiceMimicJudgeService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('uses Gemini direct REST API when GEMINI_API_KEY is configured', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    score: 88,
                    commentAr: 'يا ساتر! جبت نبرة المعلّق بالحرف!',
                  }),
                },
              ],
            },
          },
        ],
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new VoiceMimicJudgeService(
      makeConfig({
        GEMINI_API_KEY: 'gem-test-key',
        OPENROUTER_API_KEY: 'or-should-not-be-used',
      }),
    );

    const result = await service.judge({
      referenceAudioBuffer: makeRichAudioBuffer(2048),
      referenceMimeType: 'audio/mpeg',
      attemptBuffer: makeRichAudioBuffer(4096),
      attemptMimeType: 'audio/webm;codecs=opus',
      clipKind: 'speech',
      promptAr: 'قلّد صوت المعلّق',
      targetTranscript: 'جووول عالمي!',
      attemptDurationMs: 3200,
    });

    expect(result).toEqual({
      score: 88,
      commentAr: 'يا ساتر! جبت نبرة المعلّق بالحرف!',
      source: 'ai',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain(
      'generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    );
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'gem-test-key',
    );
    const parsedBody = JSON.parse(String(init.body)) as {
      contents: Array<{ parts: Array<Record<string, unknown>> }>;
      generationConfig: { responseSchema: unknown };
    };
    const inlineParts = parsedBody.contents[0].parts.filter(
      (part) => 'inlineData' in part,
    );
    expect(inlineParts).toHaveLength(2);
    expect(parsedBody.generationConfig.responseSchema).toBeDefined();
  });

  it('uses OpenRouter with input_audio blocks when only OPENROUTER_API_KEY is set', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content:
                '```json\n{"score": 76, "commentAr": "والله قريب جداً من المؤثر!"}\n```',
            },
          },
        ],
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new VoiceMimicJudgeService(
      makeConfig({
        OPENROUTER_API_KEY: 'or-test-key',
        VOICE_MIMIC_JUDGE_MODEL: 'google/gemini-2.5-flash',
      }),
    );

    const result = await service.judge({
      referenceAudioBuffer: makeRichAudioBuffer(1024),
      referenceMimeType: 'audio/mpeg',
      attemptBuffer: makeRichAudioBuffer(4096),
      attemptMimeType: 'audio/webm;codecs=opus',
      clipKind: 'sound-effect',
      promptAr: 'قلّد صوت صفارة الحكم',
      attemptDurationMs: 2500,
    });

    expect(result).toEqual({
      score: 76,
      commentAr: 'والله قريب جداً من المؤثر!',
      source: 'ai',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer or-test-key',
    );
    const body = JSON.parse(String(init.body)) as {
      model: string;
      messages: Array<{ content: Array<Record<string, unknown>> }>;
    };
    expect(body.model).toBe('google/gemini-2.5-flash');
    const audioBlocks = body.messages[0].content.filter(
      (block) => block.type === 'input_audio',
    ) as Array<{ input_audio: { format: string; data: string } }>;
    expect(audioBlocks).toHaveLength(2);
    expect(audioBlocks[0].input_audio.format).toBe('mp3');
    expect(audioBlocks[1].input_audio.format).toBe('webm');
  });

  it('builds distinct rubrics for speech vs sound-effect prompts', () => {
    const speechPrompt = buildVoiceMimicPrompt({
      clipKind: 'speech',
      promptAr: 'قلّد جملة الكابتن',
      targetTranscript: 'هيا بنا نلعب!',
      hasReferenceAudio: true,
    });
    expect(speechPrompt).toContain('60%');
    expect(speechPrompt).toContain('40%');
    expect(speechPrompt).toContain('هيا بنا نلعب!');

    const sfxPrompt = buildVoiceMimicPrompt({
      clipKind: 'sound-effect',
      promptAr: 'قلّد صوت المحرك',
      hasReferenceAudio: true,
    });
    expect(sfxPrompt).toContain('100%');
    expect(sfxPrompt).not.toContain('40%');
  });

  it('falls back cleanly to deterministic DSP scorer on API timeout, HTTP error, or malformed JSON', async () => {
    const attempt = makeRichAudioBuffer(10_000);

    // 1. Network error / timeout
    global.fetch = jest
      .fn()
      .mockRejectedValue(new DOMException('Aborted', 'AbortError')) as unknown as typeof fetch;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'or-key' }),
    );
    const onTimeout = await service.judge({
      attemptBuffer: attempt,
      attemptMimeType: 'audio/webm',
      clipKind: 'speech',
      attemptDurationMs: 3500,
    });
    expect(onTimeout.source).toBe('dsp-fallback');
    expect(Number.isInteger(onTimeout.score)).toBe(true);
    expect(onTimeout.score).toBeGreaterThan(20);
    expect(onTimeout.score).toBeLessThanOrEqual(100);
    expect(onTimeout.commentAr.length).toBeGreaterThan(0);

    // 2. Unparseable JSON response -> identical deterministic fallback score
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'not valid json at all' } }],
      }),
    }) as unknown as typeof fetch;
    const onMalformed = await service.judge({
      attemptBuffer: attempt,
      attemptMimeType: 'audio/webm',
      clipKind: 'speech',
      attemptDurationMs: 3500,
    });
    expect(onMalformed).toEqual(onTimeout);

    // 3. No keys configured at all -> identical deterministic fallback score
    const noKeyService = new VoiceMimicJudgeService(makeConfig({}));
    const onNoKey = await noKeyService.judge({
      attemptBuffer: attempt,
      attemptMimeType: 'audio/webm',
      clipKind: 'speech',
      attemptDurationMs: 3500,
    });
    expect(onNoKey).toEqual(onTimeout);
  });

  it('scores silent / zeroed buffers very low in local DSP fallback', () => {
    const silentRaw = Buffer.alloc(8192, 0);
    const silentRawResult = scoreFallbackDsp(silentRaw, undefined, 3000);
    expect(silentRawResult.source).toBe('dsp-fallback');
    expect(silentRawResult.score).toBeLessThanOrEqual(15);

    const silentWav = makeSilentWavBuffer(8000);
    const silentWavResult = scoreFallbackDsp(silentWav, undefined, 1000);
    expect(silentWavResult.source).toBe('dsp-fallback');
    expect(silentWavResult.score).toBeLessThanOrEqual(15);

    const emptyResult = scoreFallbackDsp(Buffer.alloc(0), undefined, 0);
    expect(emptyResult.score).toBe(0);
  });
});
