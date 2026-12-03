import { editDistance } from './answer-matching.util';
import { normalizeAnswer } from './answer-normalization.util';

/**
 * Is what a player *said* one of an item's accepted answers?
 *
 * القنبلة is answered out loud, against a clock, in a loud room, and a speech
 * engine is not a typist. Playtests marked right answers wrong because the
 * engine and the author spelled the same thing differently, or because the
 * player wrapped the name in a word or two ("هذا ميسي"). The exact policy in
 * `answer-matching.util` is right for typing and stays untouched; this sits
 * beside it for speech only.
 *
 * Accepted, in order:
 *
 * 1. Equal after `normalizeAnswer` plus the spoken folds below — digits in any
 *    script, number words, hamza seats, and spacing inside compound names.
 * 2. The accepted answer said inside a short sentence: its words appear, in
 *    order and together, in what was heard, with at most `MAX_EXTRA_WORDS` around
 *    them. A long sentence is not an answer — it is someone reading a list.
 * 3. A spelling difference: same word count, every word that differs is at least
 *    `FUZZY_FROM_LENGTH` letters long and one edit away. Short words and
 *    anything with a digit stay exact, because there one letter is another thing.
 *
 * Server-side only. The matched answer must never reach a player before the
 * item resolves.
 */

const MAX_EXTRA_WORDS = 3;
const FUZZY_FROM_LENGTH = 5;

const DIGITS: Record<string, string> = Object.fromEntries(
  [...'٠١٢٣٤٥٦٧٨٩']
    .map((digit, value) => [digit, String(value)])
    .concat([...'۰۱۲۳۴۵۶۷۸۹'].map((digit, value) => [digit, String(value)])),
);

/** Spoken numbers a recogniser writes as words. Already through `normalizeAnswer`. */
const NUMBER_WORDS: Record<string, string> = {
  صفر: '0',
  واحد: '1',
  واحده: '1',
  اثنين: '2',
  اثنان: '2',
  ثنين: '2',
  ثلاث: '3',
  ثلاثه: '3',
  اربع: '4',
  اربعه: '4',
  خمس: '5',
  خمسه: '5',
  ست: '6',
  سته: '6',
  سبع: '7',
  سبعه: '7',
  ثمان: '8',
  ثمانيه: '8',
  ثماني: '8',
  تسع: '9',
  تسعه: '9',
  عشر: '10',
  عشره: '10',
};

export function normalizeSpokenAnswer(value: string): string {
  const base = normalizeAnswer(
    value.replace(/[٠-٩۰-۹]/g, (digit) => DIGITS[digit] ?? digit),
  )
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    .replace(/ء/g, '');
  return base
    .split(' ')
    .filter(Boolean)
    .map((word) => NUMBER_WORDS[word] ?? word)
    .join(' ');
}

const words = (value: string) => value.split(' ').filter(Boolean);
const hasDigit = (value: string) => /\d/.test(value);

function containsInOrder(heard: string[], answer: string[]): boolean {
  if (!answer.length || heard.length < answer.length) return false;
  if (heard.length - answer.length > MAX_EXTRA_WORDS) return false;
  for (let start = 0; start + answer.length <= heard.length; start += 1) {
    if (answer.every((word, offset) => heard[start + offset] === word)) {
      return true;
    }
  }
  return false;
}

function withinSpellingDifference(heard: string[], answer: string[]): boolean {
  if (heard.length !== answer.length) return false;
  let differs = 0;
  for (let index = 0; index < answer.length; index += 1) {
    const expected = answer[index];
    const said = heard[index];
    if (expected === said) continue;
    if (hasDigit(expected) || hasDigit(said)) return false;
    if ([...expected].length < FUZZY_FROM_LENGTH) return false;
    if (editDistance(expected, said, 1) > 1) return false;
    differs += 1;
  }
  return differs > 0;
}

/**
 * The first of `heard` that matches, and which accepted answer it matched.
 * `heard` is the recogniser's ranked readings, best first; a typed answer is a
 * list of one.
 */
export function matchSpokenAnswer(
  heard: readonly string[],
  acceptedAnswers: readonly string[],
): { heard: string; acceptedIndex: number } | undefined {
  const accepted = acceptedAnswers.map(normalizeSpokenAnswer);
  const acceptedCompact = accepted.map((answer) => answer.replace(/ /g, ''));
  const acceptedWords = accepted.map(words);
  const passes: Array<(said: string, saidWords: string[]) => number> = [
    (said) => {
      const exact = accepted.indexOf(said);
      if (exact !== -1) return exact;
      return said ? acceptedCompact.indexOf(said.replace(/ /g, '')) : -1;
    },
    (_said, saidWords) =>
      acceptedWords.findIndex((answer) => containsInOrder(saidWords, answer)),
    (_said, saidWords) =>
      acceptedWords.findIndex((answer) =>
        withinSpellingDifference(saidWords, answer),
      ),
  ];
  const readings = heard
    .map((raw) => ({ raw, said: normalizeSpokenAnswer(String(raw ?? '')) }))
    .filter((reading) => reading.said);
  // Strictest pass first across every reading, so a looser match on the best
  // reading never beats an exact match on the second.
  for (const pass of passes) {
    for (const reading of readings) {
      const index = pass(reading.said, words(reading.said));
      if (index !== -1) return { heard: reading.raw, acceptedIndex: index };
    }
  }
  return undefined;
}
