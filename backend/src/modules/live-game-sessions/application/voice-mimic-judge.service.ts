import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFile } from 'fs/promises';
import { extname, join, resolve, sep } from 'path';

export interface VoiceMimicJudgeInput {
  referenceAudioUrl?: string | null;
  referenceAudioBuffer?: Buffer;
  referenceMimeType?: string;
  attemptBuffer: Buffer;
  attemptMimeType: string;
  clipKind: 'speech' | 'sound-effect';
  promptAr?: string;
  targetTranscript?: string;
  attemptDurationMs?: number;
}

export interface VoiceMimicJudgeResult {
  score: number; // integer 0..100
  commentAr: string; // concise Saudi Arabic 1-liner (<= 140 chars)
  /**
   * `ai` when the audio model judged the take; `dsp-fallback` when the take
   * was refused on its measured signal alone (silence, noise, too short).
   */
  source: 'ai' | 'dsp-fallback';
}

export interface VoiceMimicHeadToHeadInput {
  referenceAudioUrl?: string | null;
  referenceAudioBuffer?: Buffer;
  referenceMimeType?: string;
  first: { buffer: Buffer; mimeType: string };
  second: { buffer: Buffer; mimeType: string };
  clipKind: 'speech' | 'sound-effect';
  promptAr?: string;
}

/** Which take the model heard as closer to the original, when it is sure. */
export type VoiceMimicHeadToHeadWinner = 'first' | 'second';

/**
 * Line the second take's score up with the head-to-head verdict. Only the
 * second score moves, before anybody has seen either: both appear together at
 * the reveal. A verdict the scores already agree with changes nothing.
 */
export function settleHeadToHead(input: {
  firstScore: number;
  secondScore: number;
  winner: VoiceMimicHeadToHeadWinner | null;
}): number {
  const { firstScore, secondScore, winner } = input;
  if (winner === 'second' && secondScore <= firstScore) {
    return Math.min(100, firstScore + 1);
  }
  if (winner === 'first' && secondScore >= firstScore) {
    return Math.max(0, firstScore - 1);
  }
  return secondScore;
}

/**
 * No audio model could judge the take. The caller must not record a score:
 * a number invented without listening is exactly the bug this replaces (every
 * loud take used to score up to 92 when the model was unreachable).
 */
export class VoiceMimicJudgeUnavailableError extends Error {
  constructor() {
    super('No voice-mimic judge is reachable');
    this.name = 'VoiceMimicJudgeUnavailableError';
  }
}

type SupportedOpenRouterAudioFormat = 'wav' | 'mp3' | 'webm' | 'mp4' | 'ogg';

const JUDGE_TIMEOUT_MS = 15_000;
const REFERENCE_FETCH_TIMEOUT_MS = 4_000;
const REFERENCE_MAX_BYTES = 2 * 1024 * 1024;
const MAX_COMMENT_LENGTH = 140;
/**
 * Measured on 2026-12-06 against generated reference/imitation clips:
 * separates a close imitation (≈80) from a flat one (≈50), wrong words (≤20)
 * and noise. `google/gemini-2.5-flash` is retired on OpenRouter (HTTP 404).
 */
const DEFAULT_OPENROUTER_MODELS = [
  'google/gemini-3.8-flash',
  '~google/gemini-flash-latest',
];
/**
 * Direct Gemini API, tried before OpenRouter: it is billed on its own Google
 * account, so content generation spending the OpenRouter balance can never
 * silence the game's judge (2026-12-07: every take failed with HTTP 402 once
 * the shared balance fell under OpenRouter's audio minimum). Same model the
 * scoring was calibrated on, then the rolling alias as a fallback.
 */
const DEFAULT_GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest'];
/**
 * Gemini counts thinking against the output limit and returns empty text when
 * thinking uses it all; 3.8 Flash thinks at "medium" by default. Room for the
 * thinking the calibration ran with, plus the short JSON verdict. The same
 * cap applies through OpenRouter: at 600 the 2026-12-08 playtest lost takes
 * to "unparseable JSON" — a verdict cut off mid-object after the thinking.
 */
const GEMINI_MAX_OUTPUT_TOKENS = 2048;

/** A take with less real voice than this is not an attempt. */
export const VOICE_MIMIC_MIN_VOICED_MS = 500;
/** Below this the words were wrong, whatever the tone: the take is capped. */
const WORD_MATCH_GATE = 0.5;
const WRONG_WORDS_SCORE_CAP = 30;
const NOT_AN_ATTEMPT_SCORE_CAP = 20;
const NO_VOICE_SCORE_CAP = 5;

const COMMENT_NO_VOICE = 'ما وصلنا صوت! قرّب المايك وارفع صوتك.';
const COMMENT_WRONG_WORDS = 'الكلام مو نفس المقطع! ركّز على الكلمات.';
const COMMENT_NOT_ATTEMPT = 'هذا مو تقليد للمقطع، جرّب تقلده صح!';

function mimeFromExtension(filePath: string): string {
  switch (extname(filePath).toLowerCase()) {
    case '.wav':
      return 'audio/wav';
    case '.mp3':
      return 'audio/mpeg';
    case '.m4a':
    case '.mp4':
      return 'audio/mp4';
    case '.ogg':
    case '.opus':
      return 'audio/ogg';
    case '.webm':
    default:
      return 'audio/webm';
  }
}

function normalizeMimeType(mimeType?: string | null): string {
  const base = (mimeType ?? '').split(';')[0].trim().toLowerCase();
  if (base.startsWith('audio/')) return base;
  return 'audio/webm';
}

export function audioFormatFromMime(
  mimeType?: string | null,
): SupportedOpenRouterAudioFormat {
  const base = normalizeMimeType(mimeType);
  if (base.includes('wav')) return 'wav';
  if (base.includes('mpeg') || base.includes('mp3')) return 'mp3';
  if (base.includes('mp4') || base.includes('m4a') || base.includes('aac')) {
    return 'mp4';
  }
  if (base.includes('ogg') || base.includes('opus')) return 'ogg';
  return 'webm';
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function clampTen(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(10, n));
}

function fallbackCommentForScore(score: number): string {
  if (score <= 20) return 'بعيد عن الأصل، جرّب مرة ثانية!';
  if (score <= 45) return 'فيه شبه بسيط، تحتاج تركيز أكثر على النبرة.';
  if (score <= 65) return 'قريب! النبرة تحتاج لمسة أخيرة.';
  if (score <= 85) return 'أداء قوي! جبت الجو والنبرة.';
  return 'إبداع! كأنه الأصل.';
}

function sanitizeComment(comment: unknown, score: number): string {
  if (typeof comment !== 'string') return fallbackCommentForScore(score);
  const cleaned = comment.replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallbackCommentForScore(score);
  if (cleaned.length <= MAX_COMMENT_LENGTH) return cleaned;
  return `${cleaned.slice(0, MAX_COMMENT_LENGTH - 1).trimEnd()}…`;
}

export function parseJsonObject(
  rawText: string,
): Record<string, unknown> | null {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) return null;
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const candidates = [unfenced];
  const firstBrace = unfenced.indexOf('{');
  const lastBrace = unfenced.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(unfenced.slice(firstBrace, lastBrace + 1));
  }
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Try next candidate.
    }
  }
  return null;
}

/* ------------------------------------------------------------------------ */
/* Signal: what the microphone actually captured, measured, not judged.      */
/* ------------------------------------------------------------------------ */

function isWavBuffer(buffer: Buffer): boolean {
  return (
    buffer.length >= 44 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  );
}

export interface VoiceActivity {
  durationMs: number;
  voicedMs: number;
  peakDb: number;
}

/**
 * Voice activity of a 16-bit PCM WAV take: 20 ms frames whose loudness stands
 * clearly above the take's own noise floor. Steady hiss raises the floor with
 * it, so noise alone is not voice; digital silence has no frames at all.
 * Null when the buffer is not a PCM16 WAV this can read.
 */
export function measureVoiceActivity(buffer: Buffer): VoiceActivity | null {
  if (!isWavBuffer(buffer)) return null;
  let offset = 12;
  let sampleRate = 0;
  let channels = 1;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 24 <= buffer.length) {
      channels = buffer.readUInt16LE(offset + 10) || 1;
      sampleRate = buffer.readUInt32LE(offset + 12);
      bitsPerSample = buffer.readUInt16LE(offset + 22);
    } else if (chunkId === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(chunkSize, buffer.length - dataOffset);
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  if (dataOffset < 0 || bitsPerSample !== 16 || sampleRate <= 0) return null;

  const frameStride = channels * 2;
  const totalFrames = Math.floor(dataSize / frameStride);
  const durationMs = Math.round((totalFrames / sampleRate) * 1000);
  const windowSize = Math.max(1, Math.round(sampleRate * 0.02));
  const levels: number[] = [];
  let peak = 0;
  for (let start = 0; start + windowSize <= totalFrames; start += windowSize) {
    let sumSq = 0;
    for (let i = start; i < start + windowSize; i += 1) {
      const sample = buffer.readInt16LE(dataOffset + i * frameStride) / 32768;
      sumSq += sample * sample;
      const magnitude = Math.abs(sample);
      if (magnitude > peak) peak = magnitude;
    }
    const rms = Math.sqrt(sumSq / windowSize);
    levels.push(rms > 0 ? 20 * Math.log10(rms) : -120);
  }
  const peakDb = peak > 0 ? 20 * Math.log10(peak) : -120;
  if (levels.length === 0) return { durationMs, voicedMs: 0, peakDb };

  const sorted = [...levels].sort((a, b) => a - b);
  const noiseFloor = sorted[Math.floor(sorted.length * 0.15)];
  const threshold = Math.max(-50, noiseFloor + 12);
  const voicedFrames = levels.filter((level) => level >= threshold).length;
  // A take that never rises meaningfully above quiet is not a voice.
  const voicedMs = peakDb < -38 ? 0 : voicedFrames * 20;
  return { durationMs, voicedMs, peakDb };
}

/* ------------------------------------------------------------------------ */
/* Words: compared in code, never left to the model's impression.           */
/* ------------------------------------------------------------------------ */

export function normalizeTranscript(text: string): string {
  return (text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

/** 0..1 similarity of two transcripts, by characters after normalisation. */
export function transcriptSimilarity(attempt: string, target: string): number {
  const a = normalizeTranscript(attempt);
  const b = normalizeTranscript(target);
  if (!a || !b) return 0;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

/* ------------------------------------------------------------------------ */
/* Prompts                                                                    */
/* ------------------------------------------------------------------------ */

const SCRIPT_RULE =
  'Write words in the script of the language spoken; write Japanese in Latin romaji.';

export function buildTranscribePrompt(): string {
  return [
    'You will hear ONE short recording made on a phone microphone. Report only what is actually audible in it.',
    'Return ONLY JSON: {"hasHumanVoice": boolean, "transcript": "<exact words spoken, empty string if none>"}',
    'If the recording is silent, hiss, static or background noise with no human voice, hasHumanVoice must be false and transcript must be "".',
    'Never guess words that are not clearly audible. Vocal sounds that are not words (laughs, screams, effects) count as human voice with an empty transcript.',
    SCRIPT_RULE,
  ].join('\n');
}

export function buildComparePrompt(input: {
  clipKind: 'speech' | 'sound-effect';
  promptAr?: string;
  hasReferenceAudio: boolean;
}): string {
  return [
    'You are a strict, impartial judge for a voice-imitation party game.',
    input.hasReferenceAudio
      ? 'You receive two audio clips: first the ORIGINAL reference clip, then the PLAYER attempt to imitate it.'
      : 'You receive the PLAYER attempt only; judge it against the challenge description.',
    ...(input.promptAr
      ? [`Challenge description (Arabic): "${input.promptAr}"`]
      : []),
    input.clipKind === 'speech'
      ? 'The clip is SPEECH: the player must say the same words in the same voice and manner.'
      : 'The clip is a SOUND EFFECT: the player must reproduce the same sound with their voice.',
    'Players are amateurs and most attempts are mediocre. Do not be generous.',
    '',
    'Return ONLY JSON with these fields:',
    '- "referenceTranscript": exact words spoken in the ORIGINAL ("" if no words).',
    '- "isGenuineAttempt": true only if the player audibly tried to reproduce THIS clip. false for silence, noise, music, unrelated talk, or a different sound.',
    '- "voice": 0-10, how close the voice character is (pitch, timbre, gender/age impression, character voice).',
    '- "delivery": 0-10, how close the emotion, energy, emphasis and intonation contour are.',
    '- "rhythm": 0-10, how close the pacing, timing, pauses and length are.',
    '- "commentAr": one short playful Saudi-dialect Arabic line (max 100 chars) that honestly reflects how close it was. No insults.',
    '',
    'Scale: 0-2 nothing alike; 3-4 weak; 5-6 recognisable but clearly different; 7-8 close; 9-10 nearly indistinguishable (rare).',
    SCRIPT_RULE,
  ].join('\n');
}

export function buildHeadToHeadPrompt(input: {
  clipKind: 'speech' | 'sound-effect';
  promptAr?: string;
  hasReferenceAudio: boolean;
}): string {
  return [
    'You are the judge of a voice-imitation party game. Two players imitated the same clip.',
    input.hasReferenceAudio
      ? 'You receive the ORIGINAL reference clip, then TAKE 1, then TAKE 2.'
      : 'You receive TAKE 1, then TAKE 2; judge them against the challenge description.',
    ...(input.promptAr
      ? [`Challenge description (Arabic): "${input.promptAr}"`]
      : []),
    input.clipKind === 'speech'
      ? 'The clip is SPEECH: the closer take says the same words in the closer voice, emotion and timing.'
      : 'The clip is a SOUND EFFECT: the closer take reproduces the sound more faithfully.',
    'Listen to both takes fully before deciding. Ignore microphone quality, loudness and which take came first.',
    'Return ONLY JSON: {"closer": 1 or 2}',
  ].join('\n');
}

/* ------------------------------------------------------------------------ */
/* Scoring: one formula, in code                                             */
/* ------------------------------------------------------------------------ */

export interface VoiceMimicVerdictParts {
  clipKind: 'speech' | 'sound-effect';
  hasHumanVoice: boolean;
  attemptTranscript: string;
  referenceTranscript: string;
  targetTranscript?: string;
  isGenuineAttempt: boolean;
  voice: number;
  delivery: number;
  rhythm: number;
  commentAr?: string;
}

export function scoreVoiceMimic(parts: VoiceMimicVerdictParts): {
  score: number;
  commentAr: string;
  wordMatch: number | null;
} {
  const performance =
    (clampTen(parts.voice) * 0.4 +
      clampTen(parts.delivery) * 0.35 +
      clampTen(parts.rhythm) * 0.25) /
    10;

  let wordMatch: number | null = null;
  let score: number;
  let gateComment: string | null = null;

  if (parts.clipKind === 'speech') {
    const targets = [parts.targetTranscript, parts.referenceTranscript].filter(
      (value): value is string => Boolean(value && normalizeTranscript(value)),
    );
    wordMatch = targets.length
      ? Math.max(
          ...targets.map((target) =>
            transcriptSimilarity(parts.attemptTranscript, target),
          ),
        )
      : null;
    // Without any known words the clip is judged on performance alone.
    score =
      wordMatch === null
        ? 100 * performance
        : 100 * (0.6 * performance + 0.4 * wordMatch);
    if (wordMatch !== null && wordMatch < WORD_MATCH_GATE) {
      if (score > WRONG_WORDS_SCORE_CAP) gateComment = COMMENT_WRONG_WORDS;
      score = Math.min(score, WRONG_WORDS_SCORE_CAP);
    }
  } else {
    score = 100 * performance;
  }

  if (!parts.isGenuineAttempt) {
    if (score > NOT_AN_ATTEMPT_SCORE_CAP) gateComment = COMMENT_NOT_ATTEMPT;
    score = Math.min(score, NOT_AN_ATTEMPT_SCORE_CAP);
  }
  if (!parts.hasHumanVoice) {
    gateComment = COMMENT_NO_VOICE;
    score = Math.min(score, NO_VOICE_SCORE_CAP);
  }

  const finalScore = clampScore(score);
  return {
    score: finalScore,
    commentAr: gateComment ?? sanitizeComment(parts.commentAr, finalScore),
    wordMatch,
  };
}

type AudioPart = { buffer: Buffer; mimeType: string };

interface JudgeProvider {
  name: string;
  ask(
    prompt: string,
    clips: Array<{ label: string; audio: AudioPart }>,
  ): Promise<Record<string, unknown> | null>;
}

@Injectable()
export class VoiceMimicJudgeService {
  private readonly logger = new Logger(VoiceMimicJudgeService.name);

  constructor(private readonly config: ConfigService) {}

  /**
   * Judge one take. Throws `VoiceMimicJudgeUnavailableError` when no audio
   * model answered: a take is never scored without being listened to.
   */
  async judge(input: VoiceMimicJudgeInput): Promise<VoiceMimicJudgeResult> {
    if (
      !Buffer.isBuffer(input.attemptBuffer) ||
      input.attemptBuffer.length === 0
    ) {
      return { score: 0, commentAr: COMMENT_NO_VOICE, source: 'dsp-fallback' };
    }

    const activity = measureVoiceActivity(input.attemptBuffer);
    if (activity && activity.voicedMs < VOICE_MIMIC_MIN_VOICED_MS) {
      return { score: 0, commentAr: COMMENT_NO_VOICE, source: 'dsp-fallback' };
    }

    const referenceAudio = await this.resolveReferenceAudio(input);
    const attempt: AudioPart = {
      buffer: input.attemptBuffer,
      mimeType: input.attemptMimeType,
    };

    const comparePrompt = buildComparePrompt({
      clipKind: input.clipKind,
      promptAr: input.promptAr,
      hasReferenceAudio: Boolean(referenceAudio),
    });
    const compareClips = [
      ...(referenceAudio
        ? [{ label: 'ORIGINAL reference clip:', audio: referenceAudio }]
        : []),
      { label: 'PLAYER attempt:', audio: attempt },
    ];
    // A model occasionally answers with broken JSON; one retry of the call
    // that failed is cheaper than dropping to the next model.
    const askTwice = async (
      provider: JudgeProvider,
      prompt: string,
      clips: Array<{ label: string; audio: AudioPart }>,
    ) => (await provider.ask(prompt, clips)) ?? provider.ask(prompt, clips);

    for (const provider of this.providers()) {
      const [heard, compared] = await Promise.all([
        askTwice(provider, buildTranscribePrompt(), [
          { label: 'Recording:', audio: attempt },
        ]),
        askTwice(provider, comparePrompt, compareClips),
      ]);
      if (!heard || !compared) continue;

      const verdict = scoreVoiceMimic({
        clipKind: input.clipKind,
        // The measured signal outranks the model's hearing: a model shown
        // silence has been seen to "hear" words in it.
        hasHumanVoice: activity ? true : heard.hasHumanVoice === true,
        attemptTranscript:
          typeof heard.transcript === 'string' ? heard.transcript : '',
        referenceTranscript:
          typeof compared.referenceTranscript === 'string'
            ? compared.referenceTranscript
            : '',
        targetTranscript: input.targetTranscript,
        isGenuineAttempt: compared.isGenuineAttempt === true,
        voice: clampTen(compared.voice),
        delivery: clampTen(compared.delivery),
        rhythm: clampTen(compared.rhythm),
        commentAr:
          typeof compared.commentAr === 'string'
            ? compared.commentAr
            : undefined,
      });
      this.logger.log(
        `voice-mimic judged by ${provider.name}: score=${verdict.score} words=${verdict.wordMatch === null ? '-' : verdict.wordMatch.toFixed(2)} genuine=${compared.isGenuineAttempt === true} v/d/r=${clampTen(compared.voice)}/${clampTen(compared.delivery)}/${clampTen(compared.rhythm)} voicedMs=${activity?.voicedMs ?? '-'}`,
      );
      return {
        score: verdict.score,
        commentAr: verdict.commentAr,
        source: 'ai',
      };
    }

    this.logger.error('voice-mimic judge unavailable: every provider failed');
    throw new VoiceMimicJudgeUnavailableError();
  }

  /**
   * Listen to both teams' takes side by side and say which is closer to the
   * original. Scoring each take on its own put close takes on model noise:
   * one would land 49, the other 53, whichever was nearer. The model hears
   * the pair twice, in both orders, and a verdict counts only when both
   * orders agree, which cancels its lean towards the first or last clip.
   * Returns null when the model is unsure or unreachable: the independent
   * scores then stand.
   */
  async compareTakes(
    input: VoiceMimicHeadToHeadInput,
  ): Promise<VoiceMimicHeadToHeadWinner | null> {
    if (!input.first.buffer.length || !input.second.buffer.length) return null;
    const referenceAudio = await this.resolveReferenceAudio({
      referenceAudioUrl: input.referenceAudioUrl,
      referenceAudioBuffer: input.referenceAudioBuffer,
      referenceMimeType: input.referenceMimeType,
      attemptBuffer: input.second.buffer,
      attemptMimeType: input.second.mimeType,
      clipKind: input.clipKind,
    });
    const prompt = buildHeadToHeadPrompt({
      clipKind: input.clipKind,
      promptAr: input.promptAr,
      hasReferenceAudio: Boolean(referenceAudio),
    });
    const clipsInOrder = (one: AudioPart, two: AudioPart) => [
      ...(referenceAudio
        ? [{ label: 'ORIGINAL reference clip:', audio: referenceAudio }]
        : []),
      { label: 'TAKE 1:', audio: one },
      { label: 'TAKE 2:', audio: two },
    ];
    const closerOf = (reply: Record<string, unknown> | null) => {
      const closer = Number(reply?.closer);
      return closer === 1 || closer === 2 ? closer : null;
    };

    for (const provider of this.providers()) {
      const [asSaid, swapped] = await Promise.all([
        provider.ask(prompt, clipsInOrder(input.first, input.second)),
        provider.ask(prompt, clipsInOrder(input.second, input.first)),
      ]);
      const forward = closerOf(asSaid);
      const backward = closerOf(swapped);
      if (forward === null || backward === null) continue;
      const winner: VoiceMimicHeadToHeadWinner | null =
        forward === 1 && backward === 2
          ? 'first'
          : forward === 2 && backward === 1
            ? 'second'
            : null;
      this.logger.log(
        `voice-mimic head-to-head by ${provider.name}: ${winner ?? 'unsure'} (orders ${forward}/${backward})`,
      );
      return winner;
    }
    this.logger.warn('voice-mimic head-to-head unavailable: scores stand');
    return null;
  }

  private providers(): JudgeProvider[] {
    const providers: JudgeProvider[] = [];
    // The game's own OpenRouter key, so its balance is not the content
    // engine's: on 2026-12-07 generation spent the shared balance under
    // OpenRouter's audio minimum and every take failed. Falls back to the
    // shared key while the game's own is not set.
    const openRouterKey =
      this.config.get<string>('VOICE_MIMIC_OPENROUTER_API_KEY')?.trim() ||
      this.config.get<string>('OPENROUTER_API_KEY')?.trim();
    const geminiKey = this.config.get<string>('GEMINI_API_KEY')?.trim();
    const configured = this.config
      .get<string>('VOICE_MIMIC_JUDGE_MODEL')
      ?.trim();
    const configuredGemini = this.config
      .get<string>('VOICE_MIMIC_GEMINI_MODEL')
      ?.trim();
    if (geminiKey) {
      const models = configuredGemini
        ? [
            configuredGemini,
            ...DEFAULT_GEMINI_MODELS.filter((m) => m !== configuredGemini),
          ]
        : DEFAULT_GEMINI_MODELS;
      for (const model of models) {
        providers.push({
          name: `gemini:${model}`,
          ask: (prompt, clips) =>
            this.askGemini(geminiKey, model, prompt, clips),
        });
      }
    }
    if (openRouterKey) {
      const models = configured
        ? [
            configured,
            ...DEFAULT_OPENROUTER_MODELS.filter((m) => m !== configured),
          ]
        : DEFAULT_OPENROUTER_MODELS;
      for (const model of models) {
        providers.push({
          name: `openrouter:${model}`,
          ask: (prompt, clips) =>
            this.askOpenRouter(openRouterKey, model, prompt, clips),
        });
      }
    }
    return providers;
  }

  private async askOpenRouter(
    apiKey: string,
    model: string,
    prompt: string,
    clips: Array<{ label: string; audio: AudioPart }>,
  ): Promise<Record<string, unknown> | null> {
    const content: Array<Record<string, unknown>> = [
      { type: 'text', text: prompt },
    ];
    for (const clip of clips) {
      content.push({ type: 'text', text: clip.label });
      content.push({
        type: 'input_audio',
        input_audio: {
          data: clip.audio.buffer.toString('base64'),
          format: audioFormatFromMime(clip.audio.mimeType),
        },
      });
    }
    return this.postJson(
      `OpenRouter ${model}`,
      'https://openrouter.ai/api/v1/chat/completions',
      {
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://playakwaan.com',
        'X-Title': 'Akwaan Voice Mimic Judge',
      },
      {
        model,
        temperature: 0,
        max_tokens: GEMINI_MAX_OUTPUT_TOKENS,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content }],
      },
      (data) => {
        const message = (
          data as {
            choices?: Array<{
              message?: { content?: string | Array<{ text?: string }> };
            }>;
          }
        ).choices?.[0]?.message?.content;
        return typeof message === 'string'
          ? message
          : Array.isArray(message)
            ? message.map((part) => part.text ?? '').join('\n')
            : '';
      },
    );
  }

  private async askGemini(
    apiKey: string,
    model: string,
    prompt: string,
    clips: Array<{ label: string; audio: AudioPart }>,
  ): Promise<Record<string, unknown> | null> {
    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    for (const clip of clips) {
      parts.push({ text: clip.label });
      parts.push({
        inlineData: {
          mimeType: normalizeMimeType(clip.audio.mimeType),
          data: clip.audio.buffer.toString('base64'),
        },
      });
    }
    return this.postJson(
      `Gemini ${model}`,
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      { 'x-goog-api-key': apiKey },
      {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
          responseMimeType: 'application/json',
        },
      },
      (data) =>
        (
          (
            data as {
              candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
              }>;
            }
          ).candidates?.[0]?.content?.parts ?? []
        )
          .map((part) => part.text ?? '')
          .join('\n'),
    );
  }

  private async postJson(
    label: string,
    url: string,
    headers: Record<string, string>,
    body: unknown,
    extractText: (data: unknown) => string,
  ): Promise<Record<string, unknown> | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), JUDGE_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        this.logger.warn(
          `${label} voice-mimic judge returned HTTP ${response.status}: ${detail.slice(0, 200)}`,
        );
        return null;
      }
      const parsed = parseJsonObject(extractText(await response.json()));
      if (!parsed) {
        this.logger.warn(
          `${label} voice-mimic judge returned unparseable JSON`,
        );
      }
      return parsed;
    } catch (error) {
      this.logger.warn(
        `${label} voice-mimic judge failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private async resolveReferenceAudio(
    input: VoiceMimicJudgeInput,
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    if (
      Buffer.isBuffer(input.referenceAudioBuffer) &&
      input.referenceAudioBuffer.length > 0 &&
      input.referenceAudioBuffer.length <= REFERENCE_MAX_BYTES
    ) {
      return {
        buffer: input.referenceAudioBuffer,
        mimeType: normalizeMimeType(input.referenceMimeType ?? 'audio/mpeg'),
      };
    }

    const url = input.referenceAudioUrl?.trim();
    if (!url) return null;

    if (url.startsWith('/uploads/')) {
      const local = await this.readLocalUpload(url);
      if (local) return local;
      const publicBase = this.config
        .get<string>('BACKEND_PUBLIC_URL')
        ?.trim()
        ?.replace(/\/+$/, '');
      if (publicBase) {
        return this.fetchRemoteAudio(`${publicBase}${url}`);
      }
      return null;
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
      return this.fetchRemoteAudio(url);
    }

    return null;
  }

  private async readLocalUpload(
    relativeUrl: string,
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    try {
      const uploadsRoot = resolve(
        this.config.get<string>('UPLOADS_DIR') ??
          join(process.cwd(), 'uploads'),
      );
      const subPath = decodeURIComponent(relativeUrl.slice('/uploads/'.length));
      const targetPath = resolve(uploadsRoot, subPath);
      if (
        targetPath !== uploadsRoot &&
        !targetPath.startsWith(`${uploadsRoot}${sep}`)
      ) {
        return null;
      }
      const buffer = await readFile(targetPath);
      if (buffer.length === 0 || buffer.length > REFERENCE_MAX_BYTES) {
        return null;
      }
      return { buffer, mimeType: mimeFromExtension(targetPath) };
    } catch {
      return null;
    }
  }

  private async fetchRemoteAudio(
    url: string,
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      REFERENCE_FETCH_TIMEOUT_MS,
    );
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return null;
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.length === 0 || buffer.length > REFERENCE_MAX_BYTES) {
        return null;
      }
      const contentType = response.headers.get('content-type');
      return {
        buffer,
        mimeType: contentType?.startsWith('audio/')
          ? normalizeMimeType(contentType)
          : mimeFromExtension(url),
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
