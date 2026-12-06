import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ENGINE_MEDIA_VISION_MODEL } from '../domain/content-engine.constants';
import { resolveEngineMediaFlags } from '../domain/engine-media-flags';
import { EnginePricingService } from '../domain/engine-pricing.service';
import { EngineBudgetService } from './engine-budget.service';

const DEFAULT_OPENROUTER_AUDIO_MODEL = 'google/gemini-2.5-flash';
const DEFAULT_GEMINI_AUDIO_MODEL = 'gemini-2.5-flash';
const AUDIO_PROMPT_TOKENS = 1_200;
const AUDIO_MAX_OUTPUT_TOKENS = 400;
const AUDIO_CHECK_TIMEOUT_MS = 18_000;

/** OpenRouter's `input_audio.format` for each format the check accepts. */
const AUDIO_FORMATS = {
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
} as const;

const REJECTED_LANGUAGES = new Set(['portuguese', 'spanish', 'music']);

export interface MediaAudioCheckInput {
  jobId?: string;
  reservationKey: string;
  audioBytes: Buffer;
  mimetype: 'audio/mpeg' | 'audio/wav' | 'audio/ogg';
  clipTitle: string;
  promptAr: string;
  characterOrSource: string;
  referenceTranscript?: string;
  clipKind: 'speech' | 'sound-effect';
  audioCue: string;
  sourceContext: string;
}

export interface MediaAudioCheckResult {
  status: 'matched' | 'rejected' | 'unchecked';
  heard?: string;
  language?: string;
  reason?: string;
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed: unknown = JSON.parse(candidate);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Listens to a candidate MP3/WAV/Ogg clip with Gemini Audio before attaching
 * or offering it on any audio card — the audio counterpart to
 * `MediaVisualCheckService`.
 *
 * Blind keyword search on community soundboards mixes authentic Japanese anime
 * voice lines with Portuguese/Spanish dubs, 30s meme tracks, wrong characters,
 * and unrelated quotes. Only clips Gemini actually hears and confirms as clean,
 * authentic matches are accepted; everything else is dropped.
 */
@Injectable()
export class MediaAudioCheckService {
  private readonly logger = new Logger(MediaAudioCheckService.name);
  private readonly fetchImpl: typeof fetch;

  constructor(
    private readonly config: ConfigService,
    @Optional() private readonly budget?: EngineBudgetService,
    @Optional() private readonly pricing?: EnginePricingService,
  ) {
    this.fetchImpl = fetch;
  }

  /** Exposed for unit tests to inject a deterministic fetch stub. */
  fetchOverride?: typeof fetch;

  private get httpFetch(): typeof fetch {
    return this.fetchOverride ?? this.fetchImpl;
  }

  isAvailable(): boolean {
    if (!resolveEngineMediaFlags(this.config).enrichment) return false;
    const toggle = this.config
      .get<string>('ENGINE_MEDIA_AUDIO_CHECK_ENABLED')
      ?.trim()
      .toLowerCase();
    if (toggle && ['false', '0', 'no', 'off'].includes(toggle)) return false;
    return Boolean(this.openRouterKey() || this.geminiKey());
  }

  private openRouterKey(): string | undefined {
    return this.config.get<string>('OPENROUTER_API_KEY')?.trim() || undefined;
  }

  private geminiKey(): string | undefined {
    return this.config.get<string>('GEMINI_API_KEY')?.trim() || undefined;
  }

  private resolveOpenRouterModel(): string {
    const configured = this.config
      .get<string>('ENGINE_MEDIA_AUDIO_MODEL')
      ?.trim();
    if (configured) return configured;
    const vision = this.config.get<string>(ENGINE_MEDIA_VISION_MODEL)?.trim();
    if (vision && /^google\/gemini/i.test(vision)) return vision;
    const judge = this.config.get<string>('VOICE_MIMIC_JUDGE_MODEL')?.trim();
    if (judge && /^google\/gemini/i.test(judge)) return judge;
    return DEFAULT_OPENROUTER_AUDIO_MODEL;
  }

  async check(input: MediaAudioCheckInput): Promise<MediaAudioCheckResult> {
    if (!this.isAvailable()) return { status: 'unchecked' };
    const openRouterKey = this.openRouterKey();
    const geminiKey = this.geminiKey();
    const model = this.resolveOpenRouterModel();

    let reservationId: string | undefined;
    if (
      openRouterKey &&
      input.jobId &&
      this.budget &&
      this.pricing?.has('openrouter', model)
    ) {
      reservationId = `${input.jobId}:media-audio:${input.reservationKey}`;
      try {
        await this.budget.reserve({
          reservationId,
          jobId: input.jobId,
          stage: 'media_audio',
          provider: 'openrouter',
          model,
          expected: {
            promptTokens: AUDIO_PROMPT_TOKENS,
            maxOutputTokens: AUDIO_MAX_OUTPUT_TOKENS,
          },
        });
      } catch {
        return { status: 'unchecked' };
      }
    }

    const prompt = this.buildPrompt(input);
    let reply: {
      text: string;
      usage?: { promptTokens?: number; completionTokens?: number };
    } | null = null;
    try {
      if (openRouterKey) {
        reply = await this.askOpenRouter(openRouterKey, model, prompt, input);
      } else if (geminiKey) {
        const geminiModel = model.startsWith('google/')
          ? model.replace(/^google\//, '')
          : DEFAULT_GEMINI_AUDIO_MODEL;
        reply = await this.askGemini(geminiKey, geminiModel, prompt, input);
      }
    } catch (error) {
      if (reservationId && this.budget) {
        await this.budget
          .settle({ reservationId, providerRejected: true })
          .catch(() => undefined);
      }
      this.logger.warn(
        `audio audition failed (${input.clipTitle}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return { status: 'unchecked' };
    }

    if (reservationId && this.budget) {
      await this.budget
        .settle({
          reservationId,
          usage: reply?.usage ?? {
            promptTokens: AUDIO_PROMPT_TOKENS,
            completionTokens: 120,
          },
        })
        .catch(() => undefined);
    }

    if (!reply?.text) return { status: 'unchecked' };
    return this.interpretVerdict(reply.text);
  }

  private buildPrompt(input: MediaAudioCheckInput): string {
    return [
      'You are auditioning a candidate reference audio clip for an Arabic trivia game about anime, games and entertainment. Players either hear the clip and name who or what it is, or hear it and imitate it.',
      'Listen carefully to the attached audio clip and verify whether it is a clean, authentic match for the requested prompt.',
      '',
      `Question (Arabic): ${input.promptAr}`,
      `Requested character / source: ${input.characterOrSource}`,
      ...(input.referenceTranscript
        ? [`Expected line / cry: ${input.referenceTranscript}`]
        : []),
      `Clip kind: ${input.clipKind}`,
      `Audio cue: ${input.audioCue}`,
      `Source context: ${input.sourceContext}`,
      `Candidate filename/title: ${input.clipTitle}`,
      '',
      'Strict acceptance rules (ALL must hold for matches=true):',
      '1. matchesCharacter: The voice/sound genuinely matches the requested character/source (NEVER accept a different character, e.g. Naruto or Jiraiya when Sasuke was requested).',
      '2. matchesPhrase: The clip actually delivers the requested line, jutsu shout, laugh, or sound effect (NEVER accept a completely different quote, random chatter, or unrelated dialogue).',
      '3. cleanOriginalClip: It is a clean, short (roughly 1–10 seconds) authentic original clip: the original voice (Japanese for anime, the official voice for a game), an iconic SFX, or Arabic. Reject Portuguese/Spanish/fan dubs, background music tracks, meme songs, earrape/heavy distortion, sexual/inappropriate clips, or mostly silent audio.',
      '4. matches: true ONLY when matchesCharacter, matchesPhrase, AND cleanOriginalClip are ALL true.',
      '',
      'Reply with JSON ONLY (no markdown, no extra text):',
      '{"heard":"brief transcription or description of what you actually hear","language":"japanese|english|arabic|portuguese|spanish|sfx|music|other","matchesCharacter":false,"matchesPhrase":false,"cleanOriginalClip":false,"matches":false,"reason":"one short sentence"}',
    ].join('\n');
  }

  private interpretVerdict(raw: string): MediaAudioCheckResult {
    const parsed = parseJsonObject(raw);
    if (!parsed || typeof parsed.matches !== 'boolean') {
      return { status: 'unchecked' };
    }
    const heard =
      typeof parsed.heard === 'string' ? parsed.heard.trim().slice(0, 200) : '';
    const language =
      typeof parsed.language === 'string'
        ? parsed.language.trim().toLowerCase()
        : '';
    const reason =
      typeof parsed.reason === 'string'
        ? parsed.reason.trim().slice(0, 240)
        : '';

    const allConfirmed =
      parsed.matches === true &&
      parsed.matchesCharacter === true &&
      parsed.matchesPhrase === true &&
      parsed.cleanOriginalClip === true &&
      !REJECTED_LANGUAGES.has(language);

    return {
      status: allConfirmed ? 'matched' : 'rejected',
      ...(heard ? { heard } : {}),
      ...(language ? { language } : {}),
      ...(reason ? { reason } : {}),
    };
  }

  private async askOpenRouter(
    apiKey: string,
    model: string,
    prompt: string,
    input: MediaAudioCheckInput,
  ): Promise<{
    text: string;
    usage?: { promptTokens?: number; completionTokens?: number };
  } | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AUDIO_CHECK_TIMEOUT_MS);
    try {
      const response = await this.httpFetch(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://playakwaan.com',
            'X-Title': 'Akwaan Content Engine Audio Audition',
          },
          body: JSON.stringify({
            model,
            temperature: 0,
            max_tokens: AUDIO_MAX_OUTPUT_TOKENS,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: prompt },
                  {
                    type: 'input_audio',
                    input_audio: {
                      data: input.audioBytes.toString('base64'),
                      format: AUDIO_FORMATS[input.mimetype],
                    },
                  },
                ],
              },
            ],
          }),
          signal: controller.signal,
        },
      );
      if (!response.ok) {
        throw new Error(`OpenRouter HTTP ${response.status}`);
      }
      const data = (await response.json()) as {
        choices?: Array<{
          message?: { content?: string | Array<{ text?: string }> };
        }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const content = data.choices?.[0]?.message?.content;
      const text =
        typeof content === 'string'
          ? content
          : Array.isArray(content)
            ? content.map((part) => part.text ?? '').join('\n')
            : '';
      return {
        text,
        usage: {
          promptTokens: data.usage?.prompt_tokens,
          completionTokens: data.usage?.completion_tokens,
        },
      };
    } finally {
      clearTimeout(timer);
    }
  }

  private async askGemini(
    apiKey: string,
    model: string,
    prompt: string,
    input: MediaAudioCheckInput,
  ): Promise<{ text: string } | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AUDIO_CHECK_TIMEOUT_MS);
    try {
      const response = await this.httpFetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'x-goog-api-key': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: input.mimetype,
                      data: input.audioBytes.toString('base64'),
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: AUDIO_MAX_OUTPUT_TOKENS,
              responseMimeType: 'application/json',
            },
          }),
          signal: controller.signal,
        },
      );
      if (!response.ok) {
        throw new Error(`Gemini HTTP ${response.status}`);
      }
      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? '')
          .join('\n') ?? '';
      return { text };
    } finally {
      clearTimeout(timer);
    }
  }
}
