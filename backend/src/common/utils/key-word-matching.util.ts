import { editDistance } from './answer-matching.util';
import { normalizeAnswer } from './answer-normalization.util';

/**
 * Judging a typed proverb by its key words (owner, 2026-12-25).
 *
 * Nobody types a proverb the way it is written: «القرد في عين أمه غزال» is
 * right however its small words are put, so long as «قرد» and «غزال» are both
 * there. An item that carries key words is judged by them after its accepted
 * answers; an item that carries none is judged exactly as it always was.
 *
 * Each entry is one word that must be there, and may name other forms of it
 * after a bar: `قط|قطة|بس`.
 */

/** A shorter word has no room for a typo: «فار» and «نار» are two words. */
const TYPO_FROM_LETTERS = 4;
/** Room for how people say it, none for a list of every animal they know. */
const EXTRA_WORDS = 2;

const formsOf = (keyWord: string): string[] =>
  keyWord.split('|').map(normalizeAnswer).filter(Boolean);

/** The word itself, and without the small letters Arabic joins to its front. */
const readingsOf = (word: string): string[] => [
  word,
  ...[/^ال/, /^[وفبكل]/, /^[وفبك]ال/, /^لل/]
    .map((front) => word.replace(front, ''))
    .filter((rest) => rest !== word && [...rest].length >= 2),
];

/** Whether the item's key words are usable at all: two or more, none blank. */
export const areKeyWordsValid = (keyWords: unknown): keyWords is string[] =>
  Array.isArray(keyWords) &&
  keyWords.length >= 2 &&
  keyWords.length <= 5 &&
  keyWords.every(
    (keyWord) =>
      typeof keyWord === 'string' &&
      formsOf(keyWord).length > 0 &&
      formsOf(keyWord).every((form) => !/[\s\p{Nd}]/u.test(form)),
  );

/**
 * Whether every key word is in what was typed, in any order. One typo is
 * forgiven, in one word of four letters or more.
 */
export function holdsKeyWords(
  typed: string,
  keyWords: readonly string[],
  acceptedAnswers: readonly string[],
): boolean {
  if (!areKeyWordsValid(keyWords)) return false;
  const words = normalizeAnswer(typed).split(' ').filter(Boolean);
  const longest = Math.max(
    0,
    ...acceptedAnswers.map(
      (answer) => normalizeAnswer(answer).split(' ').length,
    ),
  );
  if (words.length > longest + EXTRA_WORDS) return false;
  const place = (
    at: number,
    free: readonly string[],
    typos: number,
  ): boolean => {
    if (at === keyWords.length) return true;
    const forms = formsOf(keyWords[at]);
    return free.some((word, index) => {
      const cost = costOf(word, forms);
      return (
        cost <= typos &&
        place(
          at + 1,
          free.filter((_, other) => other !== index),
          typos - cost,
        )
      );
    });
  };
  return place(0, words, 1);
}

/** 0 the word, 1 the word with a typo, Infinity another word. */
function costOf(word: string, forms: readonly string[]): number {
  const readings = readingsOf(word);
  if (readings.some((reading) => forms.includes(reading))) return 0;
  return readings.some((reading) =>
    forms.some(
      (form) =>
        [...form].length >= TYPO_FROM_LETTERS &&
        editDistance(form, reading, 1) === 1,
    ),
  )
    ? 1
    : Infinity;
}
