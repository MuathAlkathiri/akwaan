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

/**
 * Short voice-mimic clips are 1.5–10 seconds (~20–180 KB at 128–192 kbps MP3).
 * Clips outside this band are almost always corrupted fragments or 25–30s meme
 * tracks and are skipped before auditioning with Gemini Audio.
 */
export const MYINSTANTS_MIN_CLIP_BYTES = 4_000;
export const MYINSTANTS_MAX_AUDITION_BYTES = 220_000;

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
  'crying',
  'cry',
  'voice',
  'line',
  'quote',
  'catchphrase',
  'phrase',
  'battle',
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

const JUNK_OR_FOREIGN_DUB_PATTERN =
  /\b(ringtone|remix|earrape|bass\s*boosted|phonk|tiktok|1\s*hour|10\s*hours|full\s*song|nightcore|slowed|reverb|sexy|hentai|moan|lo-?fi|amv|opening|ending|theme|instrumental|piano|guitar|cover|parody|compilation|voce|você|nunca\s+vou|aqui\s+viene|golpe\s+frontal|dublado|doblaje|español|espanol|portugues|português|pt-br|latino|castellano|brasil|brasileiro|gyanchod)\b/i;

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

function extractMatchTokens(query: MyInstantsAudioQuery): {
  subjectWords: string[];
  mentionedSubjectWord?: string;
  cueWords: string[];
} {
  const subject = query.subject.replace(/\s+/g, ' ').trim();
  const subjectWords = subject
    .split(/[^a-z0-9]+/i)
    .filter((w) => w.length >= 2);
  const subjectSet = new Set(subjectWords.map((w) => w.toLowerCase()));
  const rawCueTokens = (query.cue ?? '')
    .split(/[^a-z0-9'-]+/i)
    .map((token) => token.replace(/^['-]+|['-]+$/g, ''))
    .filter((token) => token.length >= 2);
  const cueLowerSet = new Set(rawCueTokens.map((t) => t.toLowerCase()));

  const mentionedSubjectWord = subjectWords.find(
    (w) => w.length >= 3 && cueLowerSet.has(w.toLowerCase()),
  );

  const cueWords: string[] = [];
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
    cueWords.push(token);
    if (cueWords.length >= 2) break;
  }
  return { subjectWords, mentionedSubjectWord, cueWords };
}

/**
 * Builds high-precision search phrases for MyInstants:
 * 1. `<character> <catchphrase>` (e.g. "Kakashi Raikiri", "Sasuke Chidori")
 * 2. `<catchphrase>` alone when distinctive (>= 5 chars, e.g. "Chidori",
 *    "Shinra Tensei", "Rasengan", "Yohohoho") — catches iconic Japanese clips
 *    that omit the character's surname in the title
 * 3. `<full subject>` (e.g. "Nico Robin", "Roronoa Zoro")
 */
export function buildMyInstantsQueries(query: MyInstantsAudioQuery): string[] {
  const subject = query.subject.replace(/\s+/g, ' ').trim();
  if (!subject) return [];
  const { mentionedSubjectWord, cueWords } = extractMatchTokens(query);

  const queries: string[] = [];
  const push = (phrase: string) => {
    const cleaned = phrase.replace(/\s+/g, ' ').trim();
    if (cleaned && !queries.includes(cleaned)) queries.push(cleaned);
  };

  if (cueWords.length > 0) {
    push(`${mentionedSubjectWord ?? subject} ${cueWords.join(' ')}`);
    const cuePhrase = cueWords.join(' ');
    if (cuePhrase.length >= 5) {
      push(cuePhrase);
    }
  }
  push(subject);
  return queries;
}

/**
 * Guards against MyInstants's fuzzy fallback returning completely unrelated
 * buttons ("Fakyu", "Mr Fussy", "naruto sexy" for Sasuke) when a query has no
 * exact hits. Every kept result must name at least one meaningful subject or
 * catchphrase token in its title or MP3 filename.
 */
export function isRelevantMyInstantsFile(
  file: Pick<MyInstantsAudioFile, 'title' | 'url'>,
  query: MyInstantsAudioQuery,
): boolean {
  const haystack = `${file.title} ${file.url.split('/').pop() ?? ''}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ');
  if (JUNK_OR_FOREIGN_DUB_PATTERN.test(haystack)) return false;

  const { subjectWords, cueWords } = extractMatchTokens(query);
  const meaningfulTokens = [...cueWords, ...subjectWords]
    .map((t) => t.toLowerCase())
    .filter((t) => t.length >= 4 || t === 'law' || t === 'dio' || t === 'ora');
  if (meaningfulTokens.length === 0) return true;

  const hasCue = cueWords.some(
    (t) => t.length >= 4 && haystack.includes(t.toLowerCase()),
  );
  const hasSubject = subjectWords.some(
    (t) =>
      (t.length >= 4 || t.toLowerCase() === 'law') &&
      haystack.includes(t.toLowerCase()),
  );
  return hasCue || hasSubject;
}

/**
 * Parses `<div class="instant">` blocks from a MyInstants search HTML page.
 * Only direct `/media/sounds/*.mp3` files on `www.myinstants.com` are returned.
 */
export function parseMyInstantsSearchHtml(
  html: string,
  limit: number,
  query?: MyInstantsAudioQuery,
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
    if (!title || JUNK_OR_FOREIGN_DUB_PATTERN.test(title)) continue;

    const candidate: MyInstantsAudioFile = {
      title,
      url: audioUrl,
      pageUrl: `${MYINSTANTS_ORIGIN}${linkMatch[1]}`,
      mimetype: 'audio/mpeg',
    };
    if (query && !isRelevantMyInstantsFile(candidate, query)) continue;

    seenUrls.add(audioUrl);
    results.push(candidate);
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
      for (const file of parseMyInstantsSearchHtml(html, remaining + 3, query)) {
        if (seen.has(file.url)) continue;
        seen.add(file.url);
        collected.push(file);
        if (collected.length >= limit) break;
      }
    }
    return collected;
  }

  /**
   * Downloads a validated MyInstants MP3 clip server-side (bounded at `maxBytes`)
   * for auditioning or reviewer attachment without browser CORS failures.
   */
  async fetchAudioBytes(
    url: string,
    options: { maxBytes?: number } = {},
  ): Promise<Buffer> {
    const trimmed = url.trim();
    if (!isMyInstantsAudioUrl(trimmed)) {
      throw new Error('AUDIO_SUGGESTION_URL_NOT_ALLOWED');
    }
    const maxBytes = Math.min(
      options.maxBytes ?? ENGINE_AUDIO_MAX_BYTES,
      ENGINE_AUDIO_MAX_BYTES,
    );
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
      if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
        throw new Error('AUDIO_SIZE_INVALID');
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length === 0 || bytes.length > maxBytes) {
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
