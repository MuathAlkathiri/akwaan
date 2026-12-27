import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ENGINE_MEDIA_VISION_MODEL } from '../domain/content-engine.constants';
import { resolveEngineMediaFlags } from '../domain/engine-media-flags';
import { EnginePricingService } from '../domain/engine-pricing.service';
import {
  bombClipLocatePrompt,
  bombClipVerifyPrompt,
  chooseBombClipWindow,
  clipIsClearOfAnswers,
  type BombClipMode,
  type BombClipWindow,
} from '../domain/bomb-clip';
import { EngineBudgetService } from './engine-budget.service';

/**
 * `google/gemini-2.5-flash` was the default until OpenRouter retired it: every
 * listen answered HTTP 404 and a whole «من أول نغمة» batch came back without
 * sound (staging job 6b1b048483296ae0aca79bc7, 2026-12-10). The voice judge
 * moved to this model on 2026-12-06 for the same reason.
 */
const DEFAULT_OPENROUTER_AUDIO_MODEL = 'google/gemini-3.8-flash';
/** Asked when the first model is gone (HTTP 404): an alias that follows the current Flash. */
const FALLBACK_OPENROUTER_AUDIO_MODEL = '~google/gemini-flash-latest';
const DEFAULT_GEMINI_AUDIO_MODEL = 'gemini-3.8-flash';
const AUDIO_PROMPT_TOKENS = 1_200;
/**
 * Gemini counts thinking against the output limit and returns empty text when
 * thinking uses it all; 3.8 Flash thinks by default. The voice judge lost
 * verdicts at 600 (2026-12-08) and settled on this.
 */
const AUDIO_MAX_OUTPUT_TOKENS = 2048;
const AUDIO_CHECK_TIMEOUT_MS = 18_000;
/** A few minutes of a song take longer to hear than a 30-second preview. */
const audioCheckTimeoutFor = (audio: Buffer): number =>
  Math.min(
    90_000,
    AUDIO_CHECK_TIMEOUT_MS + Math.floor(audio.length / (512 * 1024)) * 15_000,
  );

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

interface ListenInput {
  jobId?: string;
  reservationKey: string;
  audioBytes: Buffer;
  mimetype: 'audio/mpeg' | 'audio/wav' | 'audio/ogg';
  clipTitle: string;
}

export interface SongPartLocateInput extends ListenInput {
  songTitle: string;
  artist: string;
  /** The part players sing, as the question's author described it. */
  partCue: string;
  referenceTranscript?: string;
  /** Length of the clip being heard, so a window past its end is refused. */
  previewSeconds: number;
}

export interface SongPartLocateResult {
  status: 'located' | 'rejected' | 'unchecked';
  startSeconds?: number;
  durationSeconds?: number;
  heard?: string;
  reason?: string;
}

export interface VocalStartInput extends ListenInput {
  songTitle: string;
  artist: string;
  previewSeconds: number;
}

export interface VocalStartResult {
  /** `silent`: no voice is sung anywhere in the clip. */
  status: 'located' | 'silent' | 'unchecked';
  /** Seconds from the clip's start to the first sung word. */
  startSeconds?: number;
  heard?: string;
}

/**
 * Reads where the singing begins. Unreadable is "unchecked"; a clip the
 * listener says holds no voice at all is "silent".
 */
export function interpretVocalStart(
  raw: string,
  previewSeconds: number,
): VocalStartResult {
  const parsed = parseJsonObject(raw);
  if (!parsed || typeof parsed.vocals !== 'boolean') {
    return { status: 'unchecked' };
  }
  const heard =
    typeof parsed.heard === 'string' ? parsed.heard.trim().slice(0, 200) : '';
  const notes = heard ? { heard } : {};
  if (!parsed.vocals) return { status: 'silent', ...notes };
  const start = Number(parsed.firstVocalSeconds);
  if (!Number.isFinite(start) || start < 0 || start >= previewSeconds) {
    return { status: 'unchecked', ...notes };
  }
  return { status: 'located', startSeconds: start, ...notes };
}

export interface VoiceClipInput {
  jobId?: string;
  reservationKey: string;
  audioBytes: Buffer;
  clipTitle: string;
  characterOrSource: string;
}

export interface VoiceClipResult {
  status: 'checked' | 'unchecked';
  voiceOk?: boolean;
  note?: string;
}

const VOICE_CLIP_NOTE_MAX = 160;

/** Reads the listener's verdict on a prepared clip. Unreadable is "unchecked". */
export function interpretVoiceClip(raw: string): VoiceClipResult {
  const parsed = parseJsonObject(raw);
  if (!parsed || typeof parsed.voiceOk !== 'boolean') {
    return { status: 'unchecked' };
  }
  const note =
    typeof parsed.note === 'string'
      ? parsed.note.trim().slice(0, VOICE_CLIP_NOTE_MAX)
      : '';
  return {
    status: 'checked',
    voiceOk: parsed.voiceOk,
    ...(note ? { note } : {}),
  };
}

export interface TitleFreeWindowInput extends VocalStartInput {
  /** Every name of the song; none may be sung inside the window. */
  titles: readonly string[];
  /** How long the window is: the auction ceiling. */
  windowSeconds: number;
}

export type SecondsSpan = readonly [number, number];

export interface SungSpansResult {
  /** `silent`: no voice sung anywhere; `unchecked`: the reply was unreadable. */
  status: 'heard' | 'silent' | 'unchecked';
  sung?: SecondsSpan[];
  titleSung?: SecondsSpan[];
  heard?: string;
}

export interface TitleFreeWindowResult {
  /**
   * `located`: a window with the singer and no sung title. `title-in-clip`:
   * singing was heard, but every window of that length sings the title.
   */
  status: 'located' | 'silent' | 'title-in-clip' | 'unchecked';
  startSeconds?: number;
  heard?: string;
}

function spansOf(raw: unknown, previewSeconds: number): SecondsSpan[] | null {
  if (!Array.isArray(raw)) return null;
  const spans: SecondsSpan[] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const start = Number(entry[0]);
    const end = Number(entry[1]);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    const from = Math.max(0, Math.min(start, end));
    const to = Math.min(previewSeconds, Math.max(start, end));
    if (to > from) spans.push([from, to]);
  }
  return spans;
}

/**
 * Reads where the singer sings and where the title is sung. Both lists are
 * required: a reply that does not say where the title is cannot clear a
 * window of it.
 */
export function interpretSungSpans(
  raw: string,
  previewSeconds: number,
): SungSpansResult {
  const parsed = parseJsonObject(raw);
  if (!parsed || typeof parsed.vocals !== 'boolean') {
    return { status: 'unchecked' };
  }
  const heard =
    typeof parsed.heard === 'string' ? parsed.heard.trim().slice(0, 200) : '';
  const notes = heard ? { heard } : {};
  if (!parsed.vocals) return { status: 'silent', ...notes };
  const sung = spansOf(parsed.sungSpans, previewSeconds);
  const titleSung = spansOf(parsed.titleSpans, previewSeconds);
  if (!sung?.length || !titleSung) return { status: 'unchecked', ...notes };
  return { status: 'heard', sung, titleSung, ...notes };
}

/** Seconds of singing a window must hold to count as the singer's voice. */
export const TITLE_FREE_MIN_SUNG_SECONDS = 2;
/** Room kept between the window and a sung title, for a listener's rounding. */
const TITLE_MARGIN_SECONDS = 0.5;

/**
 * The earliest window of `windowSeconds` that starts a second before a sung
 * phrase, holds at least two seconds of singing and overlaps no sung title.
 * Null when there is none: the song gets no clip (`SONG_TITLE_IN_CLIP`).
 */
export function chooseTitleFreeWindow(input: {
  previewSeconds: number;
  windowSeconds: number;
  sung: readonly SecondsSpan[];
  titleSung: readonly SecondsSpan[];
}): number | null {
  const length = Math.min(input.windowSeconds, input.previewSeconds);
  const latest = Math.max(0, input.previewSeconds - length);
  const overlap = (a: SecondsSpan, from: number, to: number) =>
    Math.max(0, Math.min(a[1], to) - Math.max(a[0], from));
  // A second before a sung phrase first, as the clip has always started;
  // then every half second, so a title sung right after a phrase begins does
  // not rule out the rest of that phrase.
  const phraseStarts = [
    ...new Set(
      input.sung.map(([from]) =>
        Math.max(0, Math.min(Math.floor(from - 1), Math.floor(latest))),
      ),
    ),
  ].sort((a, b) => a - b);
  const grid: number[] = [];
  for (let at = 0; at <= latest; at += 0.5) grid.push(at);
  for (const start of [...phraseStarts, ...grid]) {
    const end = start + length;
    const sung = input.sung.reduce(
      (sum, span) => sum + overlap(span, start, end),
      0,
    );
    if (sung < TITLE_FREE_MIN_SUNG_SECONDS) continue;
    const clean = input.titleSung.every(
      (span) =>
        overlap(
          [span[0] - TITLE_MARGIN_SECONDS, span[1] + TITLE_MARGIN_SECONDS],
          start,
          end,
        ) === 0,
    );
    if (clean) return start;
  }
  return null;
}

/** A sung part shorter than this is not worth imitating; longer is a verse. */
export const SONG_PART_MIN_SECONDS = 3;
export const SONG_PART_MAX_SECONDS = 8;

/**
 * Reads the song verdict. Only a clip heard as the requested song AND
 * holding the part, with a window inside the clip, is located; the window is
 * held to 3–8 seconds. Anything unreadable is "unchecked", not "rejected".
 */
export function interpretSongPart(
  raw: string,
  previewSeconds: number,
): SongPartLocateResult {
  const parsed = parseJsonObject(raw);
  if (
    !parsed ||
    typeof parsed.isRequestedSong !== 'boolean' ||
    typeof parsed.containsPart !== 'boolean'
  ) {
    return { status: 'unchecked' };
  }
  const heard =
    typeof parsed.heard === 'string' ? parsed.heard.trim().slice(0, 200) : '';
  const reason =
    typeof parsed.reason === 'string' ? parsed.reason.trim().slice(0, 240) : '';
  const notes = { ...(heard ? { heard } : {}), ...(reason ? { reason } : {}) };
  if (!parsed.isRequestedSong || !parsed.containsPart) {
    return { status: 'rejected', ...notes };
  }
  const start = Number(parsed.startSeconds);
  const end = Number(parsed.endSeconds);
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end <= start ||
    start >= previewSeconds
  ) {
    return {
      status: 'rejected',
      ...notes,
      reason: reason || 'no usable window',
    };
  }
  let duration = Math.min(end, previewSeconds) - start;
  duration = Math.min(SONG_PART_MAX_SECONDS, duration);
  if (duration < SONG_PART_MIN_SECONDS) {
    // Too short as heard: widen to the minimum when the clip has room.
    if (start + SONG_PART_MIN_SECONDS > previewSeconds) {
      return { status: 'rejected', ...notes, reason: 'part too short' };
    }
    duration = SONG_PART_MIN_SECONDS;
  }
  return {
    status: 'located',
    startSeconds: Math.round(start * 100) / 100,
    durationSeconds: Math.round(duration * 100) / 100,
    ...notes,
  };
}

export interface MediaAudioCheckResult {
  status: 'matched' | 'rejected' | 'unchecked';
  heard?: string;
  language?: string;
  reason?: string;
}

export function parseJsonObject(raw: string): Record<string, unknown> | null {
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

  /**
   * The paid voice check on prepared clips has its own switch, off unless
   * set to true|1|yes|on, on top of the audio check being available.
   */
  isVoiceClipCheckEnabled(): boolean {
    const toggle = this.config
      .get<string>('ENGINE_VOICE_CLIP_CHECK_ENABLED')
      ?.trim()
      .toLowerCase();
    if (!toggle || !['true', '1', 'yes', 'on'].includes(toggle)) return false;
    return this.isAvailable();
  }

  /**
   * One question per prepared clip: is this a single character speaking a
   * line? Off, or any failure, is "unchecked" and never blocks the upload.
   */
  async checkVoiceClip(input: VoiceClipInput): Promise<VoiceClipResult> {
    if (!this.isVoiceClipCheckEnabled()) return { status: 'unchecked' };
    const text = await this.listen(
      { ...input, mimetype: 'audio/mpeg' },
      this.buildVoiceClipPrompt(input),
    );
    if (!text) return { status: 'unchecked' };
    return interpretVoiceClip(text);
  }

  private buildVoiceClipPrompt(input: VoiceClipInput): string {
    return [
      'You are checking a short audio clip for a voice-guessing game.',
      `Expected: ${input.characterOrSource} (clip title: ${input.clipTitle}).`,
      'Question: is this one character speaking a voice line, not music, combat noise, or a narrator over gameplay?',
      'Reply with JSON only, no other text:',
      '{"voiceOk":false,"heard":"what you hear","note":"سطر عربي قصير"}',
      'voiceOk is true only if a single character is clearly speaking. note is one short Arabic line saying why.',
    ].join('\n');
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
    const text = await this.listen(
      {
        jobId: input.jobId,
        reservationKey: input.reservationKey,
        audioBytes: input.audioBytes,
        mimetype: input.mimetype,
        clipTitle: input.clipTitle,
      },
      this.buildPrompt(input),
    );
    if (!text) return { status: 'unchecked' };
    return this.interpretVerdict(text);
  }

  /**
   * Listens to a song preview (MP3, usually Apple's 30 seconds) and finds the
   * window that holds the part a voice-mimic question asks players to sing.
   * The anime audition above would refuse any song outright, so songs get
   * their own question: is this the requested song by the requested artist,
   * in its original studio version, and where in the clip is that part?
   */
  async locateSongPart(
    input: SongPartLocateInput,
  ): Promise<SongPartLocateResult> {
    if (!this.isAvailable()) return { status: 'unchecked' };
    const text = await this.listen(input, this.buildSongPrompt(input));
    if (!text) return { status: 'unchecked' };
    return interpretSongPart(text, input.previewSeconds);
  }

  /**
   * من أول نغمة: where the voice comes in. A store preview often opens on a
   * long instrumental intro, and fifteen seconds of it is music with no song
   * to name (owner, 2026-12-08).
   */
  async locateVocalStart(input: VocalStartInput): Promise<VocalStartResult> {
    if (!this.isAvailable()) return { status: 'unchecked' };
    const text = await this.listen(input, this.buildVocalStartPrompt(input));
    if (!text) return { status: 'unchecked' };
    return interpretVocalStart(text, input.previewSeconds);
  }

  /**
   * «زمن الطيبين»: a window with the singer's voice and no sung title. In
   * طرب the title is the opening line and the refrain, so a clip from the
   * first sung word would hand the answer to anyone who bids two seconds.
   */
  async locateTitleFreeWindow(
    input: TitleFreeWindowInput,
  ): Promise<TitleFreeWindowResult> {
    if (!this.isAvailable()) return { status: 'unchecked' };
    const text = await this.listen(input, this.buildTitleFreePrompt(input));
    if (!text) return { status: 'unchecked' };
    const heard = interpretSungSpans(text, input.previewSeconds);
    const notes = heard.heard ? { heard: heard.heard } : {};
    if (heard.status !== 'heard') return { status: heard.status, ...notes };
    const start = chooseTitleFreeWindow({
      previewSeconds: input.previewSeconds,
      windowSeconds: input.windowSeconds,
      sung: heard.sung!,
      titleSung: heard.titleSung!,
    });
    return start === null
      ? { status: 'title-in-clip', ...notes }
      : { status: 'located', startSeconds: start, ...notes };
  }

  /**
   * القنبلة: the seconds of an approved clip its question plays. Unheard is
   * refused: no window is ever guessed.
   */
  async locateBombClip(
    input: ListenInput & {
      mode: BombClipMode;
      answers: readonly string[];
      line?: string;
      sourceSeconds: number;
    },
  ): Promise<BombClipWindow> {
    const text = this.isAvailable()
      ? await this.listen(
          input,
          bombClipLocatePrompt({ ...input, subject: input.clipTitle }),
        )
      : null;
    return chooseBombClipWindow(
      text ? parseJsonObject(text) : null,
      input.mode,
      input.sourceSeconds,
    );
  }

  /** Whether no answer is heard in a finished Bomb clip; null when unheard. */
  async bombClipIsClear(
    input: ListenInput & { answers: readonly string[] },
  ): Promise<boolean | null> {
    if (!this.isAvailable()) return null;
    const text = await this.listen(input, bombClipVerifyPrompt(input.answers));
    return clipIsClearOfAnswers(
      text ? parseJsonObject(text) : null,
      input.answers,
    );
  }

  private buildTitleFreePrompt(input: TitleFreeWindowInput): string {
    const seconds = Math.round(input.previewSeconds);
    return [
      "You are preparing a clip for an Arabic party game where players name a song from a few seconds of it, so the clip must not sing the song's title.",
      `The attached clip is a ${seconds}-second store preview of "${input.songTitle}" by ${input.artist}.`,
      `The song's title, in each form it goes by: ${input.titles.map((title) => `«${title}»`).join(' / ')}.`,
      'LISTEN and answer:',
      '1. sungSpans: every stretch where the lead singer is SINGING words (not instruments only, not a chorus alone), as [start, end] in seconds.',
      '2. titleSpans: every stretch where the title, or a distinctive word of it, is sung by anyone (ignore small words such as يا، في، من، على). An empty list only if the title is never sung in this clip.',
      `Seconds run from 0 to ${seconds}, to the nearest half second.`,
      'Reply with JSON ONLY (no markdown, no extra text):',
      '{"heard":"brief description of the clip","vocals":false,"sungSpans":[[0,0]],"titleSpans":[]}',
    ].join('\n');
  }

  private buildVocalStartPrompt(input: VocalStartInput): string {
    return [
      'You are preparing a clip for an Arabic party game where players name a song from its first seconds.',
      `The attached clip is a ${Math.round(input.previewSeconds)}-second store preview of "${input.songTitle}" by ${input.artist}.`,
      'LISTEN and answer: is a human voice SINGING anywhere in this clip (not only instruments, not humming in the background)? If so, at what second does the first sung word begin?',
      `firstVocalSeconds is measured from 0 to ${Math.round(input.previewSeconds)}, to the nearest half second.`,
      'Reply with JSON ONLY (no markdown, no extra text):',
      '{"heard":"brief description of the clip","vocals":false,"firstVocalSeconds":0}',
    ].join('\n');
  }

  /**
   * One audio question to Gemini, under the job's budget. Null when the
   * budget refuses, the call fails, or nothing came back — the caller treats
   * every one of those as "not heard".
   */
  private async listen(
    input: ListenInput,
    prompt: string,
  ): Promise<string | null> {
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
        return null;
      }
    }

    let reply: {
      text: string;
      usage?: { promptTokens?: number; completionTokens?: number };
    } | null = null;
    try {
      if (openRouterKey) {
        try {
          reply = await this.askOpenRouter(openRouterKey, model, prompt, input);
        } catch (error) {
          // A retired model answers 404 for every clip. One more try on the
          // alias keeps the batch's sound instead of losing all of it.
          const gone =
            error instanceof Error && /HTTP 404\b/.test(error.message);
          if (!gone || model === FALLBACK_OPENROUTER_AUDIO_MODEL) throw error;
          this.logger.warn(
            `audio model ${model} is gone (HTTP 404); asking ${FALLBACK_OPENROUTER_AUDIO_MODEL}`,
          );
          reply = await this.askOpenRouter(
            openRouterKey,
            FALLBACK_OPENROUTER_AUDIO_MODEL,
            prompt,
            input,
          );
        }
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
      return null;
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

    return reply?.text || null;
  }

  private buildSongPrompt(input: SongPartLocateInput): string {
    return [
      'You are auditioning a song preview for an Arabic party game. Players hear a short iconic part of a famous song and sing it back; an AI scores how close they get.',
      `The attached clip is a ${Math.round(input.previewSeconds)}-second preview downloaded from a music store.`,
      '',
      `Requested song: ${input.songTitle}`,
      `Requested artist: ${input.artist}`,
      `The part players must sing: ${input.partCue}`,
      ...(input.referenceTranscript
        ? [`Expected words of that part: ${input.referenceTranscript}`]
        : []),
      `Store listing: "${input.clipTitle}"`,
      '',
      'Answer three things by LISTENING, not from the listing:',
      '1. isRequestedSong: the voice and melody are the requested song by the requested artist, in its original studio version (NEVER a cover, remix, live take, karaoke or a different song with a similar title).',
      '2. containsPart: the requested part is clearly audible somewhere in this preview, sung, not only played by instruments.',
      `3. startSeconds / endSeconds: where that part starts and ends inside this clip, in seconds from 0 to ${Math.round(input.previewSeconds)}. Make the window 3 to 8 seconds long and start it on the first sung word of the part.`,
      '',
      'Reply with JSON ONLY (no markdown, no extra text):',
      '{"heard":"brief description of what is sung in the clip","isRequestedSong":false,"containsPart":false,"startSeconds":0,"endSeconds":0,"reason":"one short sentence"}',
    ].join('\n');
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
    input: ListenInput,
  ): Promise<{
    text: string;
    usage?: { promptTokens?: number; completionTokens?: number };
  } | null> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      audioCheckTimeoutFor(input.audioBytes),
    );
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
    input: ListenInput,
  ): Promise<{ text: string } | null> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      audioCheckTimeoutFor(input.audioBytes),
    );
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
