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

/**
 * Everyday words, folded, whose first letter only looks like a prefix:
 * «بكرة» (tomorrow) is not «ب» and «كرة», nor «كباب» «ك» and «باب».
 */
const NEVER_SPLIT: ReadonlySet<string> = new Set(['بكره', 'فكره', 'كباب']);

/** A word as written, and with what Arabic hangs on its front taken off. */
function readingsOf(word: string): ReadonlySet<string> {
  if (NEVER_SPLIT.has(word.replace(/^[وف]?(?:ال)?(?=.{4})/u, '')))
    return new Set([word]);
  const bases = [word];
  if (/^[وفبلك]./u.test(word)) bases.push(word.slice(1));
  // «وبالقاهرة»: joined to the sentence, then to the place.
  if (/^[وف][بلك]./u.test(word)) bases.push(word.slice(2));
  // The way people write «على ال» and «هذي ال»: «عالقاهرة», «وهالقاهرة».
  const spoken = /^[وف]?[عه](ال.*)$/u.exec(word);
  if (spoken) bases.push(spoken[1]);
  return new Set(bases.flatMap((base) => [base, withoutArticle(base)]));
}

/**
 * Folded words with their article still on. The folding takes «ال» off the
 * front of a text, so a word goes in front of it and comes off again.
 */
const wordsOf = (text: string): string[] =>
  normalizeAnswer(`x ${text.replace(/^\s*the\s+/iu, '')}`)
    .split(' ')
    .slice(1)
    .filter(Boolean);

/** «ألمع», «ألمانيا»: that «ال» is the word's own. «مع» is another word. */
const OWN_AL = /^[أإآ]ل/u;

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
    const own = form
      .split(/[^\p{L}\p{M}\p{N}]+/u)
      .filter(Boolean)
      .map((word) => OWN_AL.test(word));
    const bare = parts.map((part, index) =>
      own[index] ? part : withoutArticle(part),
    );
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
