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
  commentAr: string; // concise funny Saudi Arabic 1-liner (<= 140 chars)
  source: 'ai' | 'dsp-fallback';
}

type SupportedOpenRouterAudioFormat = 'wav' | 'mp3' | 'webm' | 'mp4' | 'ogg';

const JUDGE_TIMEOUT_MS = 12_000;
const REFERENCE_FETCH_TIMEOUT_MS = 4_000;
const REFERENCE_MAX_BYTES = 2 * 1024 * 1024;
const MAX_COMMENT_LENGTH = 140;
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const DEFAULT_OPENROUTER_MODEL = 'google/gemini-2.5-flash';

function normalizeMimeType(mimeType?: string | null): string {
  const base = (mimeType ?? '').split(';')[0].trim().toLowerCase();
  if (base.startsWith('audio/')) return base;
  return 'audio/webm';
}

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

function fallbackCommentForScore(score: number): string {
  if (score <= 15) {
    return 'الصوت كان هادي بزيادة، المايك ما لقطك زين!';
  }
  if (score <= 40) {
    return 'محاولة لطيفة بس يبيلها شوي حماس أكثر!';
  }
  if (score <= 65) {
    return 'والله قريب! النبرة حلوة وتحتاج لمسة أخيرة!';
  }
  if (score <= 85) {
    return 'أداء رهيب! جبت الجو والنبرة صح!';
  }
  return 'إبداع مو طبيعي! كأنك الأصل بالضبط!';
}

function sanitizeComment(comment: unknown, score: number): string {
  if (typeof comment !== 'string') return fallbackCommentForScore(score);
  const cleaned = comment.replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallbackCommentForScore(score);
  if (cleaned.length <= MAX_COMMENT_LENGTH) return cleaned;
  return `${cleaned.slice(0, MAX_COMMENT_LENGTH - 1).trimEnd()}…`;
}

function parseJudgeJson(
  rawText: string,
): { score: number; commentAr: string } | null {
  const trimmed = rawText.trim();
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
      const parsed = JSON.parse(candidate) as {
        score?: unknown;
        commentAr?: unknown;
      };
      const numericScore =
        typeof parsed.score === 'number'
          ? parsed.score
          : typeof parsed.score === 'string'
            ? Number(parsed.score)
            : Number.NaN;
      if (!Number.isFinite(numericScore)) continue;
      const score = clampScore(numericScore);
      return {
        score,
        commentAr: sanitizeComment(parsed.commentAr, score),
      };
    } catch {
      // Try next candidate.
    }
  }
  return null;
}

function isWavBuffer(buffer: Buffer): boolean {
  return (
    buffer.length >= 44 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  );
}

function analyzeWavSignal(buffer: Buffer): {
  rms: number;
  activeRatio: number;
  durationMs: number | null;
} {
  let dataOffset = 44;
  let dataSize = buffer.length - 44;
  let byteRate = 0;

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 8 + 12 <= buffer.length) {
      byteRate = buffer.readUInt32LE(offset + 8 + 8);
    } else if (chunkId === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(chunkSize, buffer.length - dataOffset);
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  const sampleCount = Math.floor(Math.max(0, dataSize) / 2);
  if (sampleCount === 0) {
    return { rms: 0, activeRatio: 0, durationMs: null };
  }

  const stride = Math.max(1, Math.floor(sampleCount / 8000));
  let sumSq = 0;
  let active = 0;
  let counted = 0;
  for (let i = 0; i < sampleCount; i += stride) {
    const sample = buffer.readInt16LE(dataOffset + i * 2) / 32768;
    sumSq += sample * sample;
    if (Math.abs(sample) > 0.015) active += 1;
    counted += 1;
  }

  const rms = counted > 0 ? Math.sqrt(sumSq / counted) : 0;
  const activeRatio = counted > 0 ? active / counted : 0;
  const durationMs =
    byteRate > 0 ? Math.round((dataSize / byteRate) * 1000) : null;
  return { rms, activeRatio, durationMs };
}

function analyzeGenericBytes(buffer: Buffer): {
  entropy: number;
  normalizedStdDev: number;
  nonZeroRatio: number;
} {
  const len = buffer.length;
  if (len === 0) {
    return { entropy: 0, normalizedStdDev: 0, nonZeroRatio: 0 };
  }
  const stride = Math.max(1, Math.floor(len / 8192));
  const counts = new Uint32Array(256);
  let sum = 0;
  let nonZero = 0;
  let n = 0;
  for (let i = 0; i < len; i += stride) {
    const byte = buffer[i];
    counts[byte] += 1;
    sum += byte;
    if (byte !== 0) nonZero += 1;
    n += 1;
  }
  const mean = sum / n;
  let varianceSum = 0;
  let entropy = 0;
  for (let b = 0; b < 256; b += 1) {
    const c = counts[b];
    if (c === 0) continue;
    const p = c / n;
    entropy -= p * Math.log2(p);
    const diff = b - mean;
    varianceSum += c * diff * diff;
  }
  const stdDev = Math.sqrt(varianceSum / n);
  return {
    entropy,
    normalizedStdDev: stdDev / 128,
    nonZeroRatio: nonZero / n,
  };
}

/**
 * Deterministic local DSP fallback scorer used when no AI provider key is
 * configured or when the upstream AI call times out / fails. Never throws.
 */
export function scoreFallbackDsp(
  attemptBuffer: Buffer,
  referenceBuffer?: Buffer,
  attemptDurationMs?: number,
): VoiceMimicJudgeResult {
  if (!Buffer.isBuffer(attemptBuffer) || attemptBuffer.length < 64) {
    return {
      score: 0,
      commentAr: fallbackCommentForScore(0),
      source: 'dsp-fallback',
    };
  }

  let activityScore = 0;
  let isSilent = false;
  let inferredDurationMs: number | null = null;

  if (isWavBuffer(attemptBuffer)) {
    const wav = analyzeWavSignal(attemptBuffer);
    inferredDurationMs = wav.durationMs;
    if (wav.rms < 0.005 || wav.activeRatio < 0.02) {
      isSilent = true;
      activityScore = Math.round(wav.rms * 1000);
    } else {
      const energyPart = Math.min(1, wav.rms / 0.18) * 35;
      const activityPart = Math.min(1, wav.activeRatio / 0.55) * 30;
      activityScore = Math.round(energyPart + activityPart);
    }
  } else {
    const stats = analyzeGenericBytes(attemptBuffer);
    if (
      stats.entropy < 1.2 ||
      stats.normalizedStdDev < 0.02 ||
      stats.nonZeroRatio < 0.05
    ) {
      isSilent = true;
      activityScore = Math.round(stats.entropy * 4);
    } else {
      const entropyPart = Math.min(1, stats.entropy / 7.5) * 35;
      const spreadPart = Math.min(1, stats.normalizedStdDev / 0.55) * 20;
      const densityPart = Math.min(1, attemptBuffer.length / 24_000) * 10;
      activityScore = Math.round(entropyPart + spreadPart + densityPart);
    }
  }

  const durationMs =
    typeof attemptDurationMs === 'number' &&
    Number.isFinite(attemptDurationMs) &&
    attemptDurationMs > 0
      ? attemptDurationMs
      : (inferredDurationMs ??
        Math.round((attemptBuffer.length / 6_000) * 1000));

  let durationScore = 0;
  if (durationMs < 400) {
    durationScore = Math.round((durationMs / 400) * 8);
  } else if (referenceBuffer && referenceBuffer.length >= 64) {
    let refDurationMs: number | null = null;
    if (isWavBuffer(referenceBuffer)) {
      refDurationMs = analyzeWavSignal(referenceBuffer).durationMs;
    }
    if (!refDurationMs || refDurationMs <= 0) {
      refDurationMs = Math.max(
        1000,
        Math.min(10_000, Math.round((referenceBuffer.length / 6_000) * 1000)),
      );
    }
    const ratio =
      Math.min(durationMs, refDurationMs) / Math.max(durationMs, refDurationMs);
    durationScore = Math.round(10 + ratio * 25);
  } else {
    // Ideal 2–6s performance window when reference duration is unknown.
    if (durationMs >= 2000 && durationMs <= 6000) {
      durationScore = 32;
    } else {
      const distanceMs =
        durationMs < 2000 ? 2000 - durationMs : durationMs - 6000;
      durationScore = Math.max(8, Math.round(32 - (distanceMs / 4000) * 24));
    }
  }

  const rawTotal = isSilent
    ? Math.min(12, activityScore)
    : Math.min(92, activityScore + durationScore);
  const score = clampScore(rawTotal);

  return {
    score,
    commentAr: fallbackCommentForScore(score),
    source: 'dsp-fallback',
  };
}

export function buildVoiceMimicPrompt(input: {
  clipKind: 'speech' | 'sound-effect';
  promptAr?: string;
  targetTranscript?: string;
  hasReferenceAudio: boolean;
}): string {
  const rubric =
    input.clipKind === 'speech'
      ? [
          'معيار التقييم (كلام / عبارة صوتية — speech):',
          '- 60% على النبرة والأداء والحماس وتقليد أسلوب الصوت.',
          '- 40% على وضوح الكلمات والنطق مقارنة بالعبارة المستهدفة.',
          ...(input.targetTranscript
            ? [`- العبارة المستهدفة: "${input.targetTranscript}"`]
            : []),
        ].join('\n')
      : [
          'معيار التقييم (مؤثر صوتي — sound-effect):',
          '- 100% على النبرة وطبقة الصوت والطاقة والإيقاع ومدى الشبه بالمؤثر الصوتي الأصلي.',
        ].join('\n');

  const lines = [
    'أنت حكم ممتع وعادل في لعبة جماعية سعودية اسمها «تقليد الصوت».',
    input.hasReferenceAudio
      ? 'سيصلك المقطع المرجعي الأصلي ثم تسجيل محاولة اللاعب. قارن محاولة اللاعب بالمقطع المرجعي.'
      : 'سيصلك تسجيل محاولة اللاعب لتقليد الصوت المطلوب بناءً على الوصف.',
    ...(input.promptAr ? [`وصف التحدي: "${input.promptAr}"`] : []),
    rubric,
    'قواعد مهمة:',
    '- إذا كان التسجيل صامتاً أو فارغاً أو مجرد ضوضاء بدون محاولة حقيقية، أعطِ درجة منخفضة (0 إلى 15).',
    '- اكتب تعليقاً واحداً خفيف دم وودود باللهجة السعودية (commentAr) بحد أقصى 120 حرفاً بدون أي إساءة أو تجريح.',
    '- أعد النتيجة بصيغة JSON فقط بدون أي نص إضافي: {"score": <integer 0..100>, "commentAr": "<string>"}',
  ];

  return lines.join('\n');
}

@Injectable()
export class VoiceMimicJudgeService {
  private readonly logger = new Logger(VoiceMimicJudgeService.name);

  constructor(private readonly config: ConfigService) {}

  async judge(input: VoiceMimicJudgeInput): Promise<VoiceMimicJudgeResult> {
    if (!Buffer.isBuffer(input.attemptBuffer) || input.attemptBuffer.length === 0) {
      return scoreFallbackDsp(
        input.attemptBuffer,
        input.referenceAudioBuffer,
        input.attemptDurationMs,
      );
    }

    const referenceAudio = await this.resolveReferenceAudio(input);
    const geminiKey = this.config.get<string>('GEMINI_API_KEY')?.trim();
    const openRouterKey = this.config.get<string>('OPENROUTER_API_KEY')?.trim();

    if (geminiKey) {
      const geminiResult = await this.judgeWithGemini(
        geminiKey,
        input,
        referenceAudio,
      );
      if (geminiResult) return geminiResult;
    }

    if (openRouterKey) {
      const openRouterResult = await this.judgeWithOpenRouter(
        openRouterKey,
        input,
        referenceAudio,
      );
      if (openRouterResult) return openRouterResult;
    }

    return scoreFallbackDsp(
      input.attemptBuffer,
      referenceAudio?.buffer,
      input.attemptDurationMs,
    );
  }

  private async judgeWithGemini(
    apiKey: string,
    input: VoiceMimicJudgeInput,
    referenceAudio: { buffer: Buffer; mimeType: string } | null,
  ): Promise<VoiceMimicJudgeResult | null> {
    const configuredModel = this.config
      .get<string>('VOICE_MIMIC_JUDGE_MODEL')
      ?.trim();
    const model = configuredModel
      ? configuredModel.replace(/^google\//, '')
      : DEFAULT_GEMINI_MODEL;

    const prompt = buildVoiceMimicPrompt({
      clipKind: input.clipKind,
      promptAr: input.promptAr,
      targetTranscript: input.targetTranscript,
      hasReferenceAudio: Boolean(referenceAudio),
    });

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (referenceAudio) {
      parts.push({ text: 'المقطع المرجعي الأصلي:' });
      parts.push({
        inlineData: {
          mimeType: normalizeMimeType(referenceAudio.mimeType),
          data: referenceAudio.buffer.toString('base64'),
        },
      });
    }
    parts.push({ text: 'تسجيل محاولة اللاعب:' });
    parts.push({
      inlineData: {
        mimeType: normalizeMimeType(input.attemptMimeType),
        data: input.attemptBuffer.toString('base64'),
      },
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), JUDGE_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 256,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                score: { type: 'INTEGER' },
                commentAr: { type: 'STRING' },
              },
              required: ['score', 'commentAr'],
            },
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        this.logger.warn(
          `Gemini voice-mimic judge returned HTTP ${response.status}`,
        );
        return null;
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = (data.candidates?.[0]?.content?.parts ?? [])
        .map((part) => (typeof part.text === 'string' ? part.text : ''))
        .join('\n');
      const parsed = parseJudgeJson(rawText);
      if (!parsed) {
        this.logger.warn('Gemini voice-mimic judge returned unparseable JSON');
        return null;
      }
      return { ...parsed, source: 'ai' };
    } catch (error) {
      this.logger.warn(
        `Gemini voice-mimic judge failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private async judgeWithOpenRouter(
    apiKey: string,
    input: VoiceMimicJudgeInput,
    referenceAudio: { buffer: Buffer; mimeType: string } | null,
  ): Promise<VoiceMimicJudgeResult | null> {
    const model =
      this.config.get<string>('VOICE_MIMIC_JUDGE_MODEL')?.trim() ||
      DEFAULT_OPENROUTER_MODEL;

    const prompt = buildVoiceMimicPrompt({
      clipKind: input.clipKind,
      promptAr: input.promptAr,
      targetTranscript: input.targetTranscript,
      hasReferenceAudio: Boolean(referenceAudio),
    });

    const content: Array<Record<string, unknown>> = [
      { type: 'text', text: prompt },
    ];
    if (referenceAudio) {
      content.push({ type: 'text', text: 'المقطع المرجعي الأصلي:' });
      content.push({
        type: 'input_audio',
        input_audio: {
          data: referenceAudio.buffer.toString('base64'),
          format: audioFormatFromMime(referenceAudio.mimeType),
        },
      });
    }
    content.push({ type: 'text', text: 'تسجيل محاولة اللاعب:' });
    content.push({
      type: 'input_audio',
      input_audio: {
        data: input.attemptBuffer.toString('base64'),
        format: audioFormatFromMime(input.attemptMimeType),
      },
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), JUDGE_TIMEOUT_MS);

    try {
      const response = await fetch(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://akwaan.app',
            'X-Title': 'Akwaan Voice Mimic Judge',
          },
          body: JSON.stringify({
            model,
            temperature: 0.3,
            max_tokens: 256,
            response_format: { type: 'json_object' },
            messages: [{ role: 'user', content }],
          }),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        this.logger.warn(
          `OpenRouter voice-mimic judge returned HTTP ${response.status}`,
        );
        return null;
      }

      const data = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: string | Array<{ type?: string; text?: string }>;
          };
        }>;
      };
      const messageContent = data.choices?.[0]?.message?.content;
      const rawText =
        typeof messageContent === 'string'
          ? messageContent
          : Array.isArray(messageContent)
            ? messageContent
                .map((part) => (typeof part.text === 'string' ? part.text : ''))
                .join('\n')
            : '';
      const parsed = parseJudgeJson(rawText);
      if (!parsed) {
        this.logger.warn(
          'OpenRouter voice-mimic judge returned unparseable JSON',
        );
        return null;
      }
      return { ...parsed, source: 'ai' };
    } catch (error) {
      this.logger.warn(
        `OpenRouter voice-mimic judge failed: ${error instanceof Error ? error.message : String(error)}`,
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
        this.config.get<string>('UPLOADS_DIR') ?? join(process.cwd(), 'uploads'),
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
