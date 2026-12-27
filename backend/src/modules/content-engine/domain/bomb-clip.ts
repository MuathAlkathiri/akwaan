import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { BOMB_MAX_CLIP_SECONDS } from '../../world-content/domain/bomb-content.policy';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';

/**
 * القنبلة's sound questions (owner, 2026-12-27): Music World only, three
 * seconds at most, only what people know from those seconds. The sound is cut
 * from a clip a person already approved for a live «من أول نغمة» question of
 * the same Scope; nothing new is searched for.
 */
export const BOMB_CLIP_FAMILIES = {
  /** An ordinary song: name it. */
  'song-clip': { mode: 'recognise', promptAr: 'وش اسم الأغنية؟' },
  /** «سبيستون» only: name the cartoon. */
  'theme-clip': { mode: 'recognise', promptAr: 'الشارة من أي كرتون؟' },
  /** «سبيستون» only: the clip stops just before the last word. */
  'theme-last-word': { mode: 'before-word', promptAr: 'كمّل الشارة' },
} as const;

export type BombClipFamilyKey = keyof typeof BOMB_CLIP_FAMILIES;
export type BombClipMode = 'recognise' | 'before-word';

export const BOMB_CLIP_FAMILY_KEYS = Object.keys(
  BOMB_CLIP_FAMILIES,
) as BombClipFamilyKey[];

export const isBombClipSlot = (
  mechanicKey: string | undefined,
  familyKey: string | null | undefined,
): familyKey is BombClipFamilyKey =>
  mechanicKey === BOMB_SLUG &&
  typeof familyKey === 'string' &&
  (BOMB_CLIP_FAMILY_KEYS as string[]).includes(familyKey);

/** The library identity of a clip question: one source, one question. */
export const bombClipEntityId = (
  mode: BombClipMode,
  sourceId: string,
): string => `bomb-clip:${mode}:${sourceId}`;

/** Shorter is a noise, not a line someone can finish. */
export const BOMB_CLIP_MIN_SECONDS = 1;
/** Kept clear around a sung answer, for the listener's rounding. */
const ANSWER_MARGIN_SECONDS = 0.5;
/** Kept between the clip's end and the hidden word. */
const WORD_MARGIN_SECONDS = 0.15;

export type BombClipFailure =
  | 'BOMB_CLIP_UNCHECKED'
  | 'BOMB_CLIP_NOT_RECOGNISABLE'
  | 'BOMB_CLIP_ANSWER_HEARD'
  | 'BOMB_CLIP_LINE_NOT_FOUND';

export type BombClipWindow =
  | { status: 'located'; startSeconds: number; seconds: number }
  | { status: 'refused'; reason: BombClipFailure };

const refused = (reason: BombClipFailure): BombClipWindow => ({
  status: 'refused',
  reason,
});
const hundredth = (value: number): number => Math.round(value * 100) / 100;

function spans(raw: unknown): Array<[number, number]> | null {
  if (!Array.isArray(raw)) return null;
  const read = raw.map((entry): [number, number] | null => {
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const [from, to] = entry.map(Number);
    return Number.isFinite(from) && Number.isFinite(to) && to >= from
      ? [from, to]
      : null;
  });
  return read.every((entry) => entry !== null)
    ? (read as Array<[number, number]>)
    : null;
}

const touches = (
  span: readonly [number, number],
  from: number,
  to: number,
  margin: number,
): boolean => span[0] - margin < to && span[1] + margin > from;

/**
 * The window a clip is cut at, out of what the listener reported. Everything
 * unreadable, doubtful or outside the recording is refused, never repaired.
 */
export function chooseBombClipWindow(
  heard: Record<string, unknown> | null,
  mode: BombClipMode,
  sourceSeconds: number,
): BombClipWindow {
  const answers = spans(heard?.answerSpans);
  if (!heard || !answers) return refused('BOMB_CLIP_UNCHECKED');

  if (mode === 'before-word') {
    if (heard.lineFound !== true) return refused('BOMB_CLIP_LINE_NOT_FOUND');
    const lineStart = heard.lineStartSeconds;
    const wordStart = heard.wordStartSeconds;
    if (
      typeof lineStart !== 'number' ||
      typeof wordStart !== 'number' ||
      lineStart < 0 ||
      wordStart > sourceSeconds
    ) {
      return refused('BOMB_CLIP_UNCHECKED');
    }
    const end = wordStart - WORD_MARGIN_SECONDS;
    const start = Math.max(lineStart, end - BOMB_MAX_CLIP_SECONDS);
    if (!(end - start >= BOMB_CLIP_MIN_SECONDS))
      return refused('BOMB_CLIP_LINE_NOT_FOUND');
    // The word itself begins where the clip ends, so no margin is kept here:
    // the cut clip is listened to again.
    if (answers.some((span) => touches(span, start, end, 0)))
      return refused('BOMB_CLIP_ANSWER_HEARD');
    return {
      status: 'located',
      startSeconds: hundredth(start),
      seconds: hundredth(end - start),
    };
  }

  if (!Array.isArray(heard.windows)) return refused('BOMB_CLIP_UNCHECKED');
  const length = Math.min(BOMB_MAX_CLIP_SECONDS, sourceSeconds);
  const known = heard.windows
    .filter(
      (window): window is { startSeconds: number } =>
        (window as { recognisedBy?: unknown } | null)?.recognisedBy ===
          'most' &&
        typeof (window as { startSeconds?: unknown }).startSeconds ===
          'number' &&
        (window as { startSeconds: number }).startSeconds >= 0,
    )
    .map((window) => window.startSeconds)
    .filter((start) => start + length <= sourceSeconds + 0.05);
  if (!known.length) return refused('BOMB_CLIP_NOT_RECOGNISABLE');
  const clean = known.find((start) =>
    answers.every(
      (span) => !touches(span, start, start + length, ANSWER_MARGIN_SECONDS),
    ),
  );
  return clean === undefined
    ? refused('BOMB_CLIP_ANSWER_HEARD')
    : { status: 'located', startSeconds: hundredth(clean), seconds: length };
}

/**
 * Whether the finished clip is clear of its answer: the second listen, on
 * exactly the seconds the room will hear. The listener's own transcript counts
 * as much as its verdict.
 */
export function clipIsClearOfAnswers(
  heard: Record<string, unknown> | null,
  answers: readonly string[],
): boolean | null {
  if (
    !heard ||
    typeof heard.answerHeard !== 'boolean' ||
    typeof heard.words !== 'string'
  )
    return null;
  if (heard.answerHeard) return false;
  const words = ` ${foldWords(heard.words)} `;
  return !answers
    .map(foldWords)
    .some((answer) => answer && words.includes(` ${answer} `));
}

/** Word by word, so «ال» folds on every word and not only on the first. */
const foldWords = (text: string): string =>
  text
    .split(/[\s،,.؟?!:؛;«»"'()-]+/)
    .map(normalizeAnswer)
    .filter(Boolean)
    .join(' ');

/** What the listener is asked about the stored clip. */
export function bombClipLocatePrompt(input: {
  mode: BombClipMode;
  subject: string;
  answers: readonly string[];
  line?: string;
  sourceSeconds: number;
}): string {
  const seconds = input.sourceSeconds.toFixed(1);
  const names = input.answers.map((answer) => `«${answer}»`).join(' / ');
  if (input.mode === 'before-word') {
    return [
      'You are cutting a clip for an Arabic party game: players hear a line of a cartoon theme that stops just before its last word, and say that word.',
      `The attached clip is ${seconds} seconds of ${input.subject}.`,
      `The line: «${input.line ?? ''}», where ____ is the hidden word ${names}.`,
      'LISTEN and answer:',
      '1. lineFound: this exact line is clearly sung in the clip.',
      '2. lineStartSeconds: when its first word begins. wordStartSeconds: the exact moment the hidden word begins.',
      '3. answerSpans: every stretch where the hidden word is sung or spoken, as [start, end].',
      `Seconds run from 0 to ${seconds}, to the nearest tenth.`,
      'Reply with JSON ONLY:',
      '{"lineFound":false,"lineStartSeconds":0,"wordStartSeconds":0,"answerSpans":[]}',
    ].join('\n');
  }
  return [
    `You are cutting a ${BOMB_MAX_CLIP_SECONDS}-second clip for a fast Arabic party game: players name it from those seconds alone.`,
    `The attached clip is ${seconds} seconds of ${input.subject}.`,
    `The answers players may give: ${names}.`,
    'LISTEN and answer:',
    `1. windows: up to five ${BOMB_MAX_CLIP_SECONDS}-second windows, the most recognisable first (the famous melody, riff or hook). For each, recognisedBy says who would name it from that window alone: "most" (most people in Saudi Arabia and the Gulf who listen to this kind of music), "fans" (only its followers) or "few". Be strict: when in doubt, not "most".`,
    '2. answerSpans: every stretch where any of the answers, or a distinctive word of one, is sung or spoken, as [start, end]. An empty list only if none is ever heard.',
    `Seconds run from 0 to ${seconds}, to the nearest half second.`,
    'Reply with JSON ONLY:',
    '{"windows":[{"startSeconds":0,"recognisedBy":"few"}],"answerSpans":[]}',
  ].join('\n');
}

/** What the listener is asked about the clip that was cut. */
export function bombClipVerifyPrompt(answers: readonly string[]): string {
  return [
    'This short clip is a question in an Arabic party game. It must not give its own answer away.',
    `The answers: ${answers.map((answer) => `«${answer}»`).join(' / ')}.`,
    'LISTEN and write down every word sung or spoken in it, then say whether any of the answers, or the start of one, is heard.',
    'Reply with JSON ONLY:',
    '{"words":"","answerHeard":false}',
  ].join('\n');
}
