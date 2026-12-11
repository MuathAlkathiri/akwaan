import { ConfigService } from '@nestjs/config';
import {
  measureVoiceActivity,
  scoreVoiceMimic,
  settleHeadToHead,
  transcriptSimilarity,
  VoiceMimicJudgeService,
  VoiceMimicJudgeUnavailableError,
} from './voice-mimic-judge.service';

function makeConfig(values: Record<string, string | undefined>): ConfigService {
  return {
    get: <T = unknown>(key: string): T | undefined =>
      values[key] as T | undefined,
  } as unknown as ConfigService;
}

const SAMPLE_RATE = 16000;

/** 16-bit mono PCM WAV from a per-sample generator in [-1, 1]. */
function makeWav(seconds: number, sample: (i: number) => number): Buffer {
  const count = Math.round(seconds * SAMPLE_RATE);
  const dataSize = count * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < count; i += 1) {
    const value = Math.max(-1, Math.min(1, sample(i)));
    buf.writeInt16LE(Math.round(value * 32767), 44 + i * 2);
  }
  return buf;
}

let seed = 7;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647 - 0.5;
};

/** Quiet room tone with 1.5 s of loud, pitched "voice" in the middle. */
const voicedTake = () =>
  makeWav(3, (i) => {
    const t = i / SAMPLE_RATE;
    const room = noise() * 0.004;
    return t > 0.7 && t < 2.2
      ? room + 0.35 * Math.sin(2 * Math.PI * 220 * t)
      : room;
  });
const silentTake = () => makeWav(3, () => 0);
const hissTake = () => makeWav(3, () => noise() * 0.6);

function openRouterReply(payload: Record<string, unknown>) {
  return {
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(payload) } }],
    }),
  };
}

/** Answers the transcription call and the comparison call by their prompt. */
function routeByPrompt(
  transcribe: Record<string, unknown>,
  compare: Record<string, unknown>,
) {
  return jest.fn(async (_url: string, init: { body: string }) => {
    const body = JSON.parse(init.body) as {
      messages: Array<{ content: Array<{ type: string; text?: string }> }>;
    };
    const prompt = body.messages[0].content[0].text ?? '';
    return openRouterReply(
      prompt.includes('ONE short recording') ? transcribe : compare,
    );
  });
}

describe('measureVoiceActivity', () => {
  it('finds the voiced stretch of a take', () => {
    const activity = measureVoiceActivity(voicedTake())!;
    expect(activity.durationMs).toBe(3000);
    expect(activity.voicedMs).toBeGreaterThan(1200);
    expect(activity.voicedMs).toBeLessThan(1800);
  });

  it('finds no voice in digital silence', () => {
    expect(measureVoiceActivity(silentTake())!.voicedMs).toBe(0);
  });

  it('does not mistake steady hiss for a voice', () => {
    expect(measureVoiceActivity(hissTake())!.voicedMs).toBeLessThan(500);
  });

  it('returns null for audio it cannot read', () => {
    expect(measureVoiceActivity(Buffer.from('not a wav at all'))).toBeNull();
  });
});

describe('transcriptSimilarity', () => {
  it('ignores case, punctuation and Arabic spelling variants', () => {
    expect(
      transcriptSimilarity(
        'Believe it, I am going to be Hokage',
        'believe it! i am going to be hokage.',
      ),
    ).toBe(1);
    expect(
      transcriptSimilarity('أنا راح أصير هوكاجي', 'انا راح اصير هوكاجي'),
    ).toBe(1);
  });

  it('scores different words low', () => {
    expect(
      transcriptSimilarity(
        'I really like pizza with cold water',
        'Believe it, I am going to be Hokage',
      ),
    ).toBeLessThan(0.5);
  });
});

describe('scoreVoiceMimic', () => {
  const base = {
    clipKind: 'speech' as const,
    hasHumanVoice: true,
    attemptTranscript: 'Believe it, I am going to be Hokage',
    referenceTranscript: 'Believe it! I am going to be Hokage!',
    isGenuineAttempt: true,
    commentAr: 'تعليق',
  };

  it('ranks a close imitation well above a flat one with the same words', () => {
    const close = scoreVoiceMimic({
      ...base,
      voice: 6,
      delivery: 7,
      rhythm: 8,
    });
    const flat = scoreVoiceMimic({ ...base, voice: 1, delivery: 2, rhythm: 3 });
    expect(close.score).toBeGreaterThanOrEqual(75);
    expect(flat.score).toBeLessThanOrEqual(55);
    expect(close.score - flat.score).toBeGreaterThanOrEqual(25);
  });

  it('caps wrong words, however good the tone', () => {
    const result = scoreVoiceMimic({
      ...base,
      attemptTranscript: 'I really like pizza with cold water today',
      voice: 9,
      delivery: 9,
      rhythm: 9,
    });
    expect(result.score).toBeLessThanOrEqual(30);
    expect(result.commentAr).toContain('الكلام');
  });

  it('accepts the authored target words as well as the heard reference', () => {
    const result = scoreVoiceMimic({
      ...base,
      referenceTranscript: 'dattebayo',
      targetTranscript: 'Believe it, I am going to be Hokage',
      voice: 7,
      delivery: 7,
      rhythm: 7,
    });
    expect(result.wordMatch).toBe(1);
  });

  it('caps a take that is not an attempt at this clip', () => {
    const result = scoreVoiceMimic({
      ...base,
      isGenuineAttempt: false,
      voice: 8,
      delivery: 8,
      rhythm: 8,
    });
    expect(result.score).toBeLessThanOrEqual(20);
  });

  it('scores a sound effect on performance alone', () => {
    const result = scoreVoiceMimic({
      ...base,
      clipKind: 'sound-effect',
      attemptTranscript: '',
      referenceTranscript: '',
      voice: 7,
      delivery: 7,
      rhythm: 7,
    });
    expect(result.score).toBe(70);
    expect(result.wordMatch).toBeNull();
  });
});

describe('VoiceMimicJudgeService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const input = (attemptBuffer: Buffer) => ({
    attemptBuffer,
    attemptMimeType: 'audio/wav',
    clipKind: 'speech' as const,
    referenceAudioBuffer: Buffer.alloc(2048, 1),
    referenceMimeType: 'audio/mpeg',
  });

  it('scores silence 0 without asking any model', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'k' }),
    );
    const result = await service.judge(input(silentTake()));
    expect(result).toEqual(
      expect.objectContaining({ score: 0, source: 'dsp-fallback' }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('transcribes the take alone and compares it with the reference', async () => {
    const fetchMock = routeByPrompt(
      {
        hasHumanVoice: true,
        transcript: 'Believe it, I am going to be Hokage',
      },
      {
        referenceTranscript: 'Believe it! I am going to be Hokage!',
        isGenuineAttempt: true,
        voice: 6,
        delivery: 7,
        rhythm: 8,
        commentAr: 'قريب مرة!',
      },
    );
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'k' }),
    );

    const result = await service.judge(input(voicedTake()));

    expect(result.source).toBe('ai');
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.commentAr).toBe('قريب مرة!');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const bodies = fetchMock.mock.calls.map(
      ([, init]) =>
        JSON.parse((init as { body: string }).body) as {
          model: string;
          messages: Array<{ content: Array<{ type: string }> }>;
        },
    );
    const audioCounts = bodies
      .map(
        (body) =>
          body.messages[0].content.filter((p) => p.type === 'input_audio')
            .length,
      )
      .sort();
    // The transcription never sees the reference; the comparison sees both.
    expect(audioCounts).toEqual([1, 2]);
    expect(bodies[0].model).toBe('google/gemini-3.8-flash');
    // Room for the model's thinking before the JSON verdict.
    expect(
      (bodies[0] as unknown as { max_tokens: number }).max_tokens,
    ).toBeGreaterThanOrEqual(2048);
  });

  it('falls through to the next model when one is unavailable', async () => {
    const fetchMock = jest.fn(async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body) as {
        model: string;
        messages: Array<{ content: Array<{ text?: string }> }>;
      };
      if (body.model === 'google/gemini-3.8-flash') {
        return { ok: false, status: 404, text: async () => 'gone' };
      }
      return openRouterReply(
        (body.messages[0].content[0].text ?? '').includes('ONE short recording')
          ? { hasHumanVoice: true, transcript: 'Believe it' }
          : {
              referenceTranscript: 'Believe it',
              isGenuineAttempt: true,
              voice: 5,
              delivery: 5,
              rhythm: 5,
            },
      );
    });
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'k' }),
    );
    const result = await service.judge(input(voicedTake()));
    expect(result.source).toBe('ai');
    expect(result.score).toBe(70);
  });

  it('refuses to invent a score when no model answers', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 404,
      text: async () => 'gone',
    })) as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'k' }),
    );
    await expect(service.judge(input(voicedTake()))).rejects.toBeInstanceOf(
      VoiceMimicJudgeUnavailableError,
    );
  });

  it('refuses to invent a score when no key is configured', async () => {
    const service = new VoiceMimicJudgeService(makeConfig({}));
    await expect(service.judge(input(voicedTake()))).rejects.toBeInstanceOf(
      VoiceMimicJudgeUnavailableError,
    );
  });

  it('uses the Gemini API when only GEMINI_API_KEY is set', async () => {
    const fetchMock = jest.fn(async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body) as {
        contents: Array<{ parts: Array<{ text?: string }> }>;
      };
      const prompt = body.contents[0].parts[0].text ?? '';
      const payload = prompt.includes('ONE short recording')
        ? { hasHumanVoice: true, transcript: 'Believe it' }
        : {
            referenceTranscript: 'Believe it',
            isGenuineAttempt: true,
            voice: 8,
            delivery: 8,
            rhythm: 8,
          };
      return {
        ok: true,
        json: async () => ({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(payload) }] } },
          ],
        }),
      };
    });
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ GEMINI_API_KEY: 'g' }),
    );
    const result = await service.judge(input(voicedTake()));
    expect(result.score).toBe(88);
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      'generativelanguage.googleapis.com',
    );
  });

  it('asks Gemini first when both keys are set, so the OpenRouter balance cannot silence it', async () => {
    const fetchMock = jest.fn(async (url: string, init: { body: string }) => {
      if (!url.includes('generativelanguage.googleapis.com')) {
        throw new Error(`unexpected call to ${url}`);
      }
      const body = JSON.parse(init.body) as {
        contents: Array<{ parts: Array<{ text?: string }> }>;
        generationConfig: { maxOutputTokens: number };
      };
      // Thinking counts against this limit on Gemini 3.8 Flash.
      expect(body.generationConfig.maxOutputTokens).toBeGreaterThanOrEqual(
        2048,
      );
      const prompt = body.contents[0].parts[0].text ?? '';
      const payload = prompt.includes('ONE short recording')
        ? { hasHumanVoice: true, transcript: 'Believe it' }
        : {
            referenceTranscript: 'Believe it',
            isGenuineAttempt: true,
            voice: 8,
            delivery: 8,
            rhythm: 8,
          };
      return {
        ok: true,
        json: async () => ({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(payload) }] } },
          ],
        }),
      };
    });
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ GEMINI_API_KEY: 'g', OPENROUTER_API_KEY: 'k' }),
    );
    const result = await service.judge(input(voicedTake()));
    expect(result.score).toBe(88);
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      'models/gemini-3.8-flash:generateContent',
    );
  });

  it('falls back to OpenRouter when Gemini refuses', async () => {
    const fetchMock = jest.fn(async (url: string, init: { body: string }) => {
      if (url.includes('generativelanguage.googleapis.com')) {
        return { ok: false, status: 402, text: async () => 'no credit' };
      }
      const body = JSON.parse(init.body) as {
        messages: Array<{ content: Array<{ text?: string }> }>;
      };
      return openRouterReply(
        (body.messages[0].content[0].text ?? '').includes('ONE short recording')
          ? { hasHumanVoice: true, transcript: 'Believe it' }
          : {
              referenceTranscript: 'Believe it',
              isGenuineAttempt: true,
              voice: 5,
              delivery: 5,
              rhythm: 5,
            },
      );
    });
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ GEMINI_API_KEY: 'g', OPENROUTER_API_KEY: 'k' }),
    );
    const result = await service.judge(input(voicedTake()));
    expect(result.source).toBe('ai');
    expect(result.score).toBe(70);
  });

  it("uses the game's own OpenRouter key before the content engine's", async () => {
    const fetchMock = jest.fn(
      async (
        _url: string,
        init: { body: string; headers: Record<string, string> },
      ) => {
        const body = JSON.parse(init.body) as {
          messages: Array<{ content: Array<{ text?: string }> }>;
        };
        return openRouterReply(
          (body.messages[0].content[0].text ?? '').includes(
            'ONE short recording',
          )
            ? { hasHumanVoice: true, transcript: 'Believe it' }
            : {
                referenceTranscript: 'Believe it',
                isGenuineAttempt: true,
                voice: 5,
                delivery: 5,
                rhythm: 5,
              },
        );
      },
    );
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({
        OPENROUTER_API_KEY: 'engine-key',
        VOICE_MIMIC_OPENROUTER_API_KEY: 'game-key',
      }),
    );
    await service.judge(input(voicedTake()));
    const auth = fetchMock.mock.calls.map(
      ([, init]) => (init as { headers: Record<string, string> }).headers,
    );
    expect(JSON.stringify(auth)).toContain('game-key');
    expect(JSON.stringify(auth)).not.toContain('engine-key');
  });
});

describe('settleHeadToHead', () => {
  it('lifts the second take just past the first when it was closer', () => {
    expect(
      settleHeadToHead({ firstScore: 53, secondScore: 49, winner: 'second' }),
    ).toBe(54);
  });

  it('drops the second take just under the first when the first was closer', () => {
    expect(
      settleHeadToHead({ firstScore: 49, secondScore: 53, winner: 'first' }),
    ).toBe(48);
  });

  it('keeps scores that already agree with the verdict', () => {
    expect(
      settleHeadToHead({ firstScore: 40, secondScore: 70, winner: 'second' }),
    ).toBe(70);
    expect(
      settleHeadToHead({ firstScore: 70, secondScore: 40, winner: 'first' }),
    ).toBe(40);
  });

  it('keeps the score when the model was unsure', () => {
    expect(
      settleHeadToHead({ firstScore: 53, secondScore: 49, winner: null }),
    ).toBe(49);
  });

  it('stays inside 0..100', () => {
    expect(
      settleHeadToHead({ firstScore: 100, secondScore: 90, winner: 'second' }),
    ).toBe(100);
    expect(
      settleHeadToHead({ firstScore: 0, secondScore: 10, winner: 'first' }),
    ).toBe(0);
  });
});

describe('VoiceMimicJudgeService.compareTakes', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  const first = { buffer: Buffer.alloc(512, 1), mimeType: 'audio/wav' };
  const second = { buffer: Buffer.alloc(512, 2), mimeType: 'audio/wav' };
  const firstData = first.buffer.toString('base64');

  /** Answers as a model that hears `closer` as the better take, in any order. */
  function judgeWhoPrefers(closer: 'first' | 'second' | 'slot-1') {
    return jest.fn(async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body) as {
        messages: Array<{
          content: Array<{
            type: string;
            text?: string;
            input_audio?: { data: string };
          }>;
        }>;
      };
      const content = body.messages[0].content;
      const take1 = content[content.findIndex((p) => p.text === 'TAKE 1:') + 1];
      const firstInSlot1 = take1.input_audio?.data === firstData;
      const slot =
        closer === 'slot-1' ? 1 : (closer === 'first') === firstInSlot1 ? 1 : 2;
      return openRouterReply({ closer: slot });
    });
  }

  const ask = (service: VoiceMimicJudgeService) =>
    service.compareTakes({
      referenceAudioBuffer: Buffer.alloc(2048, 3),
      referenceMimeType: 'audio/mpeg',
      first,
      second,
      clipKind: 'speech',
    });

  it('names the closer take when both listening orders agree', async () => {
    const fetchMock = judgeWhoPrefers('second');
    global.fetch = fetchMock as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'k' }),
    );
    await expect(ask(service)).resolves.toBe('second');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('is unsure when the model just prefers whichever take came first', async () => {
    global.fetch = judgeWhoPrefers('slot-1') as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'k' }),
    );
    await expect(ask(service)).resolves.toBeNull();
  });

  it('is unsure when no model answers', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 402,
      text: async () => 'no credit',
      json: async () => ({}),
    })) as never;
    const service = new VoiceMimicJudgeService(
      makeConfig({ OPENROUTER_API_KEY: 'k' }),
    );
    await expect(ask(service)).resolves.toBeNull();
  });
});
