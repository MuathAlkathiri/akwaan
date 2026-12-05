/**
 * Answer autocomplete — matching what a player types against a suggestion pool.
 *
 * Generic: any challenge whose runtime projects `answerInput: "autocomplete"`
 * and `answerChoicesJson` can use it (see `readAnswerChoices`). The server never
 * says which choice is correct; this only decides which names to *show*.
 */

export interface AnswerChoice {
  key: string;
  label: string;
  forms: string[];
}

/** Fewer typed characters than this (after normalization) shows nothing. */
export const ANSWER_AUTOCOMPLETE_MIN_CHARS = 2;
/** At most this many suggestions at once. */
export const ANSWER_AUTOCOMPLETE_MAX_RESULTS = 5;

const ARABIC_MARKS = /[ً-ٰٟۖ-ۭـ]/g;
const LATIN_MARKS = /[̀-ͯ]/g;

/**
 * Fold the differences a player should never be punished for: case, Latin
 * accents, Arabic harakat and tatweel, and the hamza / taa-marbuta / alef-maqsura
 * spellings people use interchangeably.
 */
export function normalizeForMatch(value: string): string {
  return value
    .normalize("NFD")
    .replace(LATIN_MARKS, "")
    .normalize("NFC")
    .replace(ARABIC_MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The consonant skeleton: the normalized text without the long vowels
 * ا و ي, so «اتا» still reaches «ايتاتشي» when the player skipped a vowel.
 */
export function skeletonOf(normalized: string): string {
  return normalized.replace(/[اوي]/g, "");
}

/**
 * The suggestions for what has been typed so far.
 *
 * A choice matches when the typed text is a prefix of any of its forms, or —
 * failing that — when the typed skeleton is a prefix of a form's skeleton.
 * Direct matches rank before skeleton-only ones, then shorter labels first,
 * then the pool's own order. Nothing is shown under two typed characters.
 */
export function matchAnswerChoices(
  typed: string,
  choices: readonly AnswerChoice[],
  limit = ANSWER_AUTOCOMPLETE_MAX_RESULTS,
): AnswerChoice[] {
  const query = normalizeForMatch(typed);
  if (Array.from(query).length < ANSWER_AUTOCOMPLETE_MIN_CHARS) return [];
  const querySkeleton = skeletonOf(query);
  const ranked: Array<{ choice: AnswerChoice; rank: number; index: number }> =
    [];
  choices.forEach((choice, index) => {
    const forms = [choice.label, ...choice.forms].map(normalizeForMatch);
    if (forms.some((form) => form.startsWith(query))) {
      ranked.push({ choice, rank: 0, index });
    } else if (
      querySkeleton &&
      forms.some((form) => skeletonOf(form).startsWith(querySkeleton))
    ) {
      ranked.push({ choice, rank: 1, index });
    }
  });
  return ranked
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Array.from(a.choice.label).length - Array.from(b.choice.label).length ||
        a.index - b.index,
    )
    .slice(0, limit)
    .map((entry) => entry.choice);
}

/**
 * Read a runtime projection's suggestion pool, or `undefined` when the open
 * question takes free text.
 */
export function readAnswerChoices(
  state: Record<string, unknown>,
): AnswerChoice[] | undefined {
  if (state.answerInput !== "autocomplete") return undefined;
  if (typeof state.answerChoicesJson !== "string") return undefined;
  try {
    const parsed = JSON.parse(state.answerChoicesJson) as unknown;
    if (!Array.isArray(parsed)) return undefined;
    const choices = parsed.filter(
      (choice): choice is AnswerChoice =>
        !!choice &&
        typeof choice.key === "string" &&
        typeof choice.label === "string" &&
        Array.isArray(choice.forms),
    );
    return choices.length ? choices : undefined;
  } catch {
    return undefined;
  }
}
