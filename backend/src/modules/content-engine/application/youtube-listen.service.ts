import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  type CandidateAudioIntent,
  isVoiceClipIntent,
} from '../domain/candidate-media-intent';
import {
  ENGINE_YOUTUBE_LISTEN_API_KEY,
  ENGINE_YOUTUBE_LISTEN_MODEL,
} from '../domain/content-engine.constants';
import { resolveEngineMediaFlags } from '../domain/engine-media-flags';
import { EnginePricingService } from '../domain/engine-pricing.service';
import { youtubeVideoIdOf } from '../infrastructure/youtube-song-search.provider';
import { EngineBudgetService } from './engine-budget.service';
import {
  parseJsonObject,
  SONG_PART_MAX_SECONDS,
  SONG_PART_MIN_SECONDS,
} from './media-audio-check.service';

/** The first half of the price key: `gemini/gemini-3.8-flash`. */
export const YOUTUBE_LISTEN_PROVIDER = 'gemini';
const DEFAULT_MODEL = 'gemini-3.8-flash';

/** How many of a slot's results are heard, best ranked first. */
const MAX_RECORDINGS = 3;
/** How far into each recording the model listens. */
const LISTEN_SECONDS = 600;
/** A طرب recording opens with minutes of music before the first word. */
const LONG_RECORDING_SECONDS = 1200;
const LONG_LISTEN_SECONDS = 900;
/** One frame in ten seconds: the picture is not wanted, and it is billed. */
const FRAMES_PER_SECOND = 0.1;
/** Measured at 31 a second in the trial of 2026-12-25; reserved with room. */
const TOKENS_PER_SECOND = 40;
const PROMPT_TOKENS = 1_500;
/** Gemini counts its thinking against this limit. */
const MAX_OUTPUT_TOKENS = 4_096;
const TIMEOUT_MS = 150_000;
const BUSY_PAUSE_MS = 8_000;
const MIN_CONFIDENCE = 0.6;

/** The trial found starts exact and ends early, so the clip gets both. */
const EARLY_START_SECONDS = 0.5;
const LATE_END_SECONDS = 0.7;
/** What an opening may run past the longest bid, to finish its line. */
const OPENING_EXTRA_SECONDS = 4;
const SOUND_MIN_SECONDS = 1;
const SOUND_MAX_SECONDS = 8;

export interface ListenBrief {
  /** What to find, in the model's own instructions. */
  want: string;
  minSeconds: number;
  maxSeconds: number;
  /**
   * `opening`: a length the game sets, so a short line is run on and a long
   * one is cut. `line` and `sound` must fit as they are; a `sound` may have
   * no words.
   */
  kind: 'opening' | 'line' | 'sound';
}

export interface YoutubeListenInput {
  jobId?: string;
  reservationKey: string;
  recordings: readonly {
    downloadUrl: string;
    title: string;
    durationSeconds?: number;
  }[];
  brief: ListenBrief;
  /** Titles that must not be heard in the clip. */
  avoidTitles?: readonly string[];
}

export type YoutubeListenResult =
  | {
      status: 'chosen';
      downloadUrl: string;
      startSeconds: number;
      durationSeconds: number;
      words: string;
    }
  /** Nothing was heard: no key, no budget, or no answer. */
  | { status: 'unheard' }
  /** An answer came, and it is not one to act on. */
  | { status: 'unsure' }
  /** The model heard them all, and none is the original recording. */
  | { status: 'not-original' };

/** `MM:SS.s` or `H:MM:SS.s` as seconds; anything else is not a time. */
export function parseRecordingTime(value: unknown): number | null {
  const match =
    typeof value === 'string'
      ? /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d(?:\.\d+)?)$/.exec(value.trim())
      : null;
  if (!match) return null;
  return (
    Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3])
  );
}

/** What this slot's challenge needs from a recording, and how long. */
export function listenBriefOf(intent: CandidateAudioIntent): ListenBrief {
  const about = `${intent.subject}${intent.subjectAr ? ` («${intent.subjectAr}»)` : ''}`;
  const titles = intent.avoidSungTitles ?? [];
  if (intent.songPreview && intent.openingClipSeconds) {
    const seconds = intent.openingClipSeconds;
    return {
      kind: 'opening',
      minSeconds: seconds,
      maxSeconds: seconds + OPENING_EXTRA_SECONDS,
      want: [
        `the song ${about}. The clip is about ${seconds} recognisable seconds of the lead singer SINGING (skip a long instrumental introduction and applause), starting exactly at the beginning of a sung line and ending when a line has been sung to its last sound.`,
        ...(titles.length
          ? [
              `Players must name the song, so its title must NOT be sung anywhere in the clip, in any form: ${titles.map((title) => `«${title}»`).join(' / ')}.`,
            ]
          : []),
      ].join(' '),
    };
  }
  if (intent.songPreview) {
    return {
      kind: 'line',
      minSeconds: SONG_PART_MIN_SECONDS,
      maxSeconds: SONG_PART_MAX_SECONDS,
      want: `the song ${about}. The clip is this part of it: ${intent.cue}. It is one sung line of ${SONG_PART_MIN_SECONDS} to ${SONG_PART_MAX_SECONDS} seconds that players can sing back, starting exactly on its first word and ending when its last word has been sung to the end.`,
    };
  }
  const voice = isVoiceClipIntent(intent);
  return {
    kind: 'sound',
    minSeconds: SOUND_MIN_SECONDS,
    maxSeconds: SOUND_MAX_SECONDS,
    want: `this sound: ${intent.cue}. It belongs to ${about}, from ${intent.sourceContext}. ${
      voice
        ? 'The clip is one complete spoken line by that one voice, with no other speaker over it and as little music as possible'
        : 'The clip is that sound alone, clean and easy to recognise, with nobody talking over it'
    }, at most ${SOUND_MAX_SECONDS} seconds, from its first moment to its last.`,
  };
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    video: { type: 'INTEGER' },
    start: { type: 'STRING' },
    end: { type: 'STRING' },
    words: { type: 'STRING' },
    is_original: { type: 'BOOLEAN' },
    confidence: { type: 'NUMBER' },
  },
  required: ['video', 'start', 'end', 'words', 'is_original', 'confidence'],
};

const tenth = (seconds: number): number => Math.round(seconds * 10) / 10;

/** Word by word, so «الأماكن» is found inside a line as «الاماكن». */
const spoken = (text: string): string =>
  ` ${text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .map(normalizeAnswer)
    .filter(Boolean)
    .join(' ')} `;

class ProviderRefusal extends Error {
  constructor(readonly httpStatus: number) {
    super(`Gemini HTTP ${httpStatus}`);
  }
}

/**
 * Listens to a slot's YouTube results by link, before anybody downloads them,
 * and says which one is the original and where the clip starts and ends.
 *
 * Google's own API only: it is the one route that takes a public YouTube link
 * with a start, an end and a frame rate. It has its own key, so switching it
 * on changes nothing else, and removing the key switches it off. A question
 * never depends on it: every doubt ends in «unsure» or «unheard», and the
 * reviewer chooses by hand as before.
 */
@Injectable()
export class YoutubeListenService {
  private readonly logger = new Logger(YoutubeListenService.name);

  constructor(
    private readonly config: ConfigService,
    @Optional() private readonly budget?: EngineBudgetService,
    @Optional() private readonly pricing?: EnginePricingService,
  ) {}

  /** Replaced in tests. */
  fetchOverride?: typeof fetch;
  pause: (ms: number) => Promise<void> = (ms) =>
    new Promise((done) => setTimeout(done, ms));

  private apiKey(): string | undefined {
    return (
      this.config.get<string>(ENGINE_YOUTUBE_LISTEN_API_KEY)?.trim() ||
      undefined
    );
  }

  private model(): string {
    return (
      this.config.get<string>(ENGINE_YOUTUBE_LISTEN_MODEL)?.trim() ||
      DEFAULT_MODEL
    );
  }

  isAvailable(): boolean {
    return (
      resolveEngineMediaFlags(this.config).enrichment && Boolean(this.apiKey())
    );
  }

  async listen(input: YoutubeListenInput): Promise<YoutubeListenResult> {
    // A result with no length may be a live stream: it has no end to stop at.
    const recordings = input.recordings
      .flatMap(({ downloadUrl, title, durationSeconds }) =>
        youtubeVideoIdOf(downloadUrl) && durationSeconds && durationSeconds > 0
          ? [
              {
                downloadUrl,
                title,
                durationSeconds,
                heardSeconds: Math.floor(
                  Math.min(
                    durationSeconds,
                    durationSeconds > LONG_RECORDING_SECONDS
                      ? LONG_LISTEN_SECONDS
                      : LISTEN_SECONDS,
                  ),
                ),
              },
            ]
          : [],
      )
      .slice(0, MAX_RECORDINGS);
    if (!recordings.length || !this.isAvailable()) return { status: 'unheard' };

    const answer = await this.ask(input, recordings);
    if (!answer) return { status: 'unheard' };
    return this.judge(input, recordings, answer);
  }

  private judge(
    input: YoutubeListenInput,
    recordings: readonly {
      downloadUrl: string;
      durationSeconds: number;
      heardSeconds: number;
    }[],
    answer: Record<string, unknown>,
  ): YoutubeListenResult {
    const unsure = { status: 'unsure' as const };
    if (answer.is_original === false) return { status: 'not-original' };
    const recording =
      typeof answer.video === 'number' ? recordings[answer.video - 1] : null;
    const start = parseRecordingTime(answer.start);
    const end = parseRecordingTime(answer.end);
    const words = typeof answer.words === 'string' ? answer.words.trim() : '';
    if (
      !recording ||
      answer.is_original !== true ||
      typeof answer.confidence !== 'number' ||
      answer.confidence < MIN_CONFIDENCE ||
      start === null ||
      end === null ||
      end <= start ||
      end > recording.heardSeconds + 1
    ) {
      return unsure;
    }
    const { kind, minSeconds, maxSeconds } = input.brief;
    if (kind !== 'sound' && !words) return unsure;
    const heard = spoken(words);
    if (
      (input.avoidTitles ?? []).some((title) => {
        const sung = spoken(title);
        return sung.trim() && heard.includes(sung);
      })
    ) {
      return unsure;
    }
    if (
      kind !== 'opening' &&
      (end - start < minSeconds || end - start > maxSeconds)
    ) {
      return unsure;
    }
    const startSeconds = tenth(Math.max(0, start - EARLY_START_SECONDS));
    const line = end + LATE_END_SECONDS - startSeconds;
    const durationSeconds = tenth(
      kind === 'opening'
        ? Math.min(maxSeconds, Math.max(minSeconds, line))
        : // The last word may end with the recording itself.
          Math.min(line, recording.durationSeconds - startSeconds),
    );
    if (startSeconds + durationSeconds > recording.durationSeconds) {
      return unsure;
    }
    return {
      status: 'chosen',
      downloadUrl: recording.downloadUrl,
      startSeconds,
      durationSeconds,
      words: words.slice(0, 300),
    };
  }

  private prompt(want: string): string {
    return [
      'Listen to the SOUND of these recordings. Do not answer from their titles.',
      `I need ${want}`,
      'Choose the one best recording: the original one, clean sound, never a cover, a remix, a reaction, a karaoke or a crowd recording.',
      'video is its number. is_original is false when none of them is the original recording of what I need.',
      'Give start and end as MM:SS.s counted from the start of that video, to a tenth of a second. end is after the last sound of the last word, never in the middle of it.',
      'words is what is heard between them, in its own language. confidence is from 0 to 1.',
    ].join('\n');
  }

  /** One paid question under the job's budget; null when nothing came back. */
  private async ask(
    input: YoutubeListenInput,
    recordings: readonly {
      downloadUrl: string;
      title: string;
      heardSeconds: number;
    }[],
  ): Promise<Record<string, unknown> | null> {
    const model = this.model();
    if (
      !input.jobId ||
      !this.budget ||
      !this.pricing?.has(YOUTUBE_LISTEN_PROVIDER, model)
    ) {
      this.logger.warn(
        `youtube listening skipped: no job, budget or price for ${YOUTUBE_LISTEN_PROVIDER}/${model}`,
      );
      return null;
    }
    const heard = recordings.reduce((sum, one) => sum + one.heardSeconds, 0);
    const expected = {
      promptTokens: PROMPT_TOKENS + heard * TOKENS_PER_SECOND,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    };
    const reservationId = `${input.jobId}:youtube-listen:${input.reservationKey}`;
    try {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: 'media_audio',
        provider: YOUTUBE_LISTEN_PROVIDER,
        model,
        expected,
      });
    } catch (error) {
      this.logger.warn(
        `youtube listening not paid for: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
    const settle = (
      outcome: Omit<
        Parameters<EngineBudgetService['settle']>[0],
        'reservationId'
      >,
    ) =>
      this.budget!.settle({ reservationId, ...outcome }).catch(() => undefined);

    const body = JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            ...recordings.flatMap((one, index) => [
              { text: `Video ${index + 1}: ${one.title}` },
              {
                fileData: { fileUri: one.downloadUrl },
                videoMetadata: {
                  startOffset: '0s',
                  endOffset: `${one.heardSeconds}s`,
                  fps: FRAMES_PER_SECOND,
                },
              },
            ]),
            { text: this.prompt(input.brief.want) },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
        mediaResolution: 'MEDIA_RESOLUTION_LOW',
      },
    });
    try {
      let reply: Awaited<ReturnType<YoutubeListenService['post']>>;
      try {
        reply = await this.post(model, body);
      } catch (error) {
        const busy =
          error instanceof ProviderRefusal &&
          (error.httpStatus === 429 || error.httpStatus >= 500);
        if (!busy) throw error;
        await this.pause(BUSY_PAUSE_MS);
        reply = await this.post(model, body);
      }
      await settle(
        reply.usage?.promptTokenCount
          ? {
              usage: {
                promptTokens: reply.usage.promptTokenCount,
                completionTokens: reply.usage.candidatesTokenCount ?? 0,
                reasoningTokens: reply.usage.thoughtsTokenCount ?? 0,
              },
            }
          : {},
      );
      return parseJsonObject(reply.text);
    } catch (error) {
      // Only an answer that says no is free; anything else may be billed.
      await settle(
        error instanceof ProviderRefusal
          ? { providerRejected: true }
          : { timedOut: true },
      );
      this.logger.warn(
        `youtube listening failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  private async post(
    model: string,
    body: string,
  ): Promise<{
    text: string;
    usage?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      thoughtsTokenCount?: number;
    };
  }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await (this.fetchOverride ?? fetch)(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'x-goog-api-key': this.apiKey()!,
            'Content-Type': 'application/json',
          },
          body,
          signal: controller.signal,
        },
      );
      if (!response.ok) throw new ProviderRefusal(response.status);
      const data = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        usageMetadata?: {
          promptTokenCount?: number;
          candidatesTokenCount?: number;
          thoughtsTokenCount?: number;
        };
      };
      return {
        text:
          data.candidates?.[0]?.content?.parts
            ?.map((part) => part.text ?? '')
            .join('') ?? '',
        usage: data.usageMetadata,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
