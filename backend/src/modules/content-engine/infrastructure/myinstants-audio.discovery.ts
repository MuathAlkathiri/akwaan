import { Injectable } from '@nestjs/common';
import { ENGINE_AUDIO_MAX_BYTES } from './engine-audio-ingestion.service';

export const MYINSTANTS_AUDIO_PROVIDER = 'myinstants' as const;
const MYINSTANTS_ORIGIN = 'https://www.myinstants.com';
const MYINSTANTS_AUDIO_URL_PATTERN =
  /^https:\/\/www\.myinstants\.com\/media\/sounds\/[A-Za-z0-9._~%-]+\.mp3$/i;

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (compatible; AkwaanContentEngine/1.0; +https://playakwaan.com)';
const SEARCH_TIMEOUT_MS = 8_000;
const DOWNLOAD_TIMEOUT_MS = 10_000;
const MAX_LIMIT = 10;

const CUE_STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'to',
  'in',
  'on',
  'at',
  'by',
  'for',
  'with',
  'from',
  'as',
  'and',
  'or',
  'is',
  'are',
  'was',
  'his',
  'her',
  'their',
  'its',
  'during',
  'before',
  'after',
  'when',
  'while',
  'into',
  'out',
  'up',
  'about',
  'shouting',
  'shout',
  'screaming',
  'scream',
  'yelling',
  'yell',
  'saying',
  'says',
  'speaking',
  'voice',
  'line',
  'quote',
  'catchphrase',
  'phrase',
  'battle',
  'cry',
  'signature',
  'iconic',
  'famous',
  'classic',
  'attack',
  'jutsu',
  'technique',
  'move',
  'sound',
  'effect',
  'clip',
  'audio',
  'scene',
  'moment',
  'character',
  'anime',
  'japanese',
  'english',
  'arabic',
  'dub',
  'sub',
  'episode',
  'arc',
  'series',
  'laugh',
  'laughing',
  'laughter',
  'one',
  'piece',
  'naruto',
  'shippuden',
  'dragon',
  'ball',
  'demon',
  'slayer',
  'jujutsu',
  'kaisen',
  'attack',
  'titan',
  'bleach',
]);

const JUNK_TITLE_PATTERN =
  /\b(ringtone|remix|earrape|bass\s*boosted|phonk|tiktok|1\s*hour|10\s*hours|full\s*song|nightcore|slowed|reverb)\b/i;

export interface MyInstantsAudioFile {
  title: string;
  url: string;
  pageUrl: string;
  mimetype: 'audio/mpeg';
}

export interface MyInstantsAudioQuery {
  subject: string;
  cue?: string;
}

export interface MyInstantsAudioOptions {
  userAgent?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function isMyInstantsAudioUrl(url: string): boolean {
  return MYINSTANTS_AUDIO_URL_PATTERN.test(url.trim());
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10)),
    );
}

/**
 * Extracts Latin tokens suitable for MyInstants search. Drops stopwords and
 * tokens already present in the subject so the cue narrows the search to the
 * distinctive catchphrase (e.g. "Rasengan", "Room Shambles", "Oni Giri").
 */
export function buildMyInstantsQueries(query: MyInstantsAudioQuery): string[] {
  const subject = query.subject.replace(/\s+/g, ' ').trim();
  if (!subject) return [];
  const rawSubjectWords = subject
    .split(/[^a-z0-9]+/i)
    .filter((w) => w.length >= 2);
  const subjectSet = new Set(rawSubjectWords.map((w) => w.toLowerCase()));
  const rawCueTokens = (query.cue ?? '')
    .split(/[^a-z0-9'-]+/i)
    .map((token) => token.replace(/^['-]+|['-]+$/g, ''))
    .filter((token) => token.length >= 2);
  const cueLowerSet = new Set(rawCueTokens.map((t) => t.toLowerCase()));

  // Prefer the part of the character's name the cue itself uses ("Naruto" in
  // "Naruto Uzumaki", "Zoro" in "Roronoa Zoro", "Luffy" in "Monkey D. Luffy").
  const mentionedSubjectWord = rawSubjectWords.find(
    (w) => w.length >= 3 && cueLowerSet.has(w.toLowerCase()),
  );

  const uniqueCue: string[] = [];
  const seenCue = new Set<string>();
  for (const token of rawCueTokens) {
    const key = token.toLowerCase();
    if (
      token.length < 3 ||
      CUE_STOPWORDS.has(key) ||
      subjectSet.has(key) ||
      seenCue.has(key)
    ) {
      continue;
    }
    seenCue.add(key);
    uniqueCue.push(token);
    if (uniqueCue.length >= 2) break;
  }

  const queries: string[] = [];
  const push = (phrase: string) => {
    const cleaned = phrase.replace(/\s+/g, ' ').trim();
    if (cleaned && !queries.includes(cleaned)) queries.push(cleaned);
  };

  if (uniqueCue.length > 0) {
    push(`${mentionedSubjectWord ?? subject} ${uniqueCue.join(' ')}`);
  }
  push(subject);
  if (
    mentionedSubjectWord &&
    mentionedSubjectWord.toLowerCase() !== subject.toLowerCase()
  ) {
    push(mentionedSubjectWord);
  }
  return queries;
}

/**
 * Parses `<div class="instant">` blocks from a MyInstants search HTML page.
 * Only direct `/media/sounds/*.mp3` files on `www.myinstants.com` are returned.
 */
export function parseMyInstantsSearchHtml(
  html: string,
  limit: number,
): MyInstantsAudioFile[] {
  const capped = Math.max(1, Math.min(limit, MAX_LIMIT));
  const results: MyInstantsAudioFile[] = [];
  const seenUrls = new Set<string>();

  const cardRegex = /<div class="instant"[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = cardRegex.exec(html)) !== null) {
    const block = match[1];
    const playMatch = /play\(\s*'(\/media\/sounds\/[^']+\.mp3)'/i.exec(block);
    const linkMatch =
      /<a\s+href="(\/[^"]+)"[^>]*class="[^"]*instant-link[^"]*"[^>]*>([\s\S]*?)$/i.exec(
        block,
      ) ??
      /<a\s+class="[^"]*instant-link[^"]*"[^>]*href="(\/[^"]+)"[^>]*>([\s\S]*?)$/i.exec(
        block,
      );
    if (!playMatch || !linkMatch) continue;

    const audioUrl = `${MYINSTANTS_ORIGIN}${playMatch[1]}`;
    if (!isMyInstantsAudioUrl(audioUrl) || seenUrls.has(audioUrl)) continue;

    const title = decodeHtmlEntities(linkMatch[2].replace(/<[^>]+>/g, ''))
      .replace(/\s+/g, ' ')
      .trim();
    if (!title || JUNK_TITLE_PATTERN.test(title)) continue;

    seenUrls.add(audioUrl);
    results.push({
      title,
      url: audioUrl,
      pageUrl: `${MYINSTANTS_ORIGIN}${linkMatch[1]}`,
      mimetype: 'audio/mpeg',
    });
    if (results.length >= capped) break;
  }

  return results;
}

@Injectable()
export class MyInstantsAudioDiscoveryProvider {
  private readonly userAgent: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: MyInstantsAudioOptions = {}) {
    this.userAgent = options.userAgent?.trim() || DEFAULT_USER_AGENT;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? SEARCH_TIMEOUT_MS;
  }

  async searchAudio(
    query: MyInstantsAudioQuery,
    options: { limit?: number } = {},
  ): Promise<MyInstantsAudioFile[]> {
    const limit = Math.max(1, Math.min(options.limit ?? 6, MAX_LIMIT));
    const phrases = buildMyInstantsQueries(query);
    if (phrases.length === 0) return [];

    const collected: MyInstantsAudioFile[] = [];
    const seen = new Set<string>();
    for (const phrase of phrases) {
      const remaining = limit - collected.length;
      if (remaining <= 0) break;
      const html = await this.fetchSearchPage(phrase);
      if (!html) continue;
      for (const file of parseMyInstantsSearchHtml(html, remaining + 2)) {
        if (seen.has(file.url)) continue;
        seen.add(file.url);
        collected.push(file);
        if (collected.length >= limit) break;
      }
    }
    return collected;
  }

  /**
   * Downloads a validated MyInstants MP3 clip server-side (bounded at 5 MB) so
   * the reviewer can attach a suggested clip without browser CORS failures.
   */
  async fetchAudioBytes(url: string): Promise<Buffer> {
    const trimmed = url.trim();
    if (!isMyInstantsAudioUrl(trimmed)) {
      throw new Error('AUDIO_SUGGESTION_URL_NOT_ALLOWED');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    try {
      const response = await this.fetchImpl(trimmed, {
        headers: { 'User-Agent': this.userAgent },
        redirect: 'error',
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const declaredLength = Number(response.headers.get('content-length') ?? 0);
      if (Number.isFinite(declaredLength) && declaredLength > ENGINE_AUDIO_MAX_BYTES) {
        throw new Error('AUDIO_SIZE_INVALID');
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length === 0 || bytes.length > ENGINE_AUDIO_MAX_BYTES) {
        throw new Error('AUDIO_SIZE_INVALID');
      }
      return bytes;
    } finally {
      clearTimeout(timer);
    }
  }

  private async fetchSearchPage(phrase: string): Promise<string | null> {
    const url = `${MYINSTANTS_ORIGIN}/en/search/?name=${encodeURIComponent(phrase)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(url, {
        headers: {
          'User-Agent': this.userAgent,
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: controller.signal,
      });
      if (!response.ok) return null;
      return await response.text();
    } finally {
      clearTimeout(timer);
    }
  }
}
