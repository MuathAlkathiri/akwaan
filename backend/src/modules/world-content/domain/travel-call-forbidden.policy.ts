import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';

/**
 * Whether a traveller's message says one of the place's forbidden words.
 *
 * Whole words only: «بيزا» is caught inside «وبيزا» and «ب ي ز ا», and never
 * inside «بيتزا». Spelling is folded the way every typed answer is, so tashkeel,
 * hamza and capitals hide nothing.
 */
export interface ForbiddenWord {
  /** What the traveller reads, and what they are told they wrote. */
  label: string;
  /** Every spelling compared. */
  forms: string[];
}

/** The article, which «ل» swallows an alif of: «القاهرة», «للقاهرة». */
const withoutArticle = (word: string): string =>
  /^(ال|لل)./u.test(word) ? word.slice(2) : word;

/** A word as written, and with what Arabic hangs on its front taken off. */
function readingsOf(word: string): ReadonlySet<string> {
  const bases = [word];
  if (/^[وفبلك]./u.test(word)) bases.push(word.slice(1));
  // «وبالقاهرة»: joined to the sentence, then to the place.
  if (/^[وف][بلك]./u.test(word)) bases.push(word.slice(2));
  // The way people write «على ال» and «هذي ال»: «عالقاهرة», «وهالقاهرة».
  const spoken = /^[وف]?[عه](ال.*)$/u.exec(word);
  if (spoken) bases.push(spoken[1]);
  return new Set(bases.flatMap((base) => [base, withoutArticle(base)]));
}

const wordsOf = (text: string): string[] =>
  normalizeAnswer(text).split(' ').filter(Boolean);

/** Any mark put inside a word: «ب.ي.ز.ا», «بي/زا», «بي،زا», «new_york». */
const JOINERS = /[^\p{L}\p{M}\p{N}]/gu;

/** Letters typed one by one, read as every word they could be spelling. */
function spelledOut(words: readonly string[]): string[] {
  const found: string[] = [];
  let run: string[] = [];
  for (const word of [...words, '']) {
    if ([...word].length === 1) {
      run.push(word);
      continue;
    }
    for (let start = 0; start < run.length; start += 1)
      for (let end = start + 2; end <= run.length; end += 1)
        found.push(run.slice(start, end).join(''));
    run = [];
  }
  return found;
}

export function findForbidden(
  text: string,
  words: readonly ForbiddenWord[],
): string | null {
  const chunks = text.split(/\s+/u).filter(Boolean);
  const written = chunks.flatMap(wordsOf);
  const inARow = written.map(readingsOf);
  const alone = [
    ...written,
    ...spelledOut(written),
    ...chunks.flatMap((chunk) => wordsOf(chunk.replace(JOINERS, ''))),
  ].map(readingsOf);

  const says = (form: string): boolean => {
    const parts = wordsOf(form);
    if (!parts.length) return false;
    const bare = parts.map(withoutArticle);
    const joined = [parts.join(''), bare.join('')];
    return (
      alone.some((readings) => joined.some((word) => readings.has(word))) ||
      inARow.some((_, start) =>
        bare.every((part, step) => inARow[start + step]?.has(part)),
      )
    );
  };
  return (
    words.find((word) => [word.label, ...word.forms].some(says))?.label ?? null
  );
}
