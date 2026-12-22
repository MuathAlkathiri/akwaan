import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';

/**
 * The answers a picture family may have, with every name each one is
 * accepted under, as the Scope's catalog lists them (`"answers"` on the
 * family).
 *
 * The model names the subject; the engine looks the subject up here and
 * writes the catalog's names over the model's. Animals/wild round 2: the
 * catalog line was in the prompt and the model still left out «ذيب»,
 * «الذيب», «الذئب الرمادي» for the wolf, «دب الباندا» for the panda and four
 * of the kangaroo's names. The owner's names are the owner's ruling, not a
 * suggestion for the model to pick from.
 *
 * Each entry may also say how to search for its picture (`search`, the
 * species' common English name) and under which templates it is one of the
 * Scope's very easy pictures (`veryEasy`), which sets the item's difficulty.
 *
 * Opt-in: a family without `answers` keeps the model's names and difficulty.
 */
export interface FamilyAnswerEntry {
  /** The answer as the catalog heads it («الذئب»). */
  answer: string;
  /** Every other name accepted for it, Arabic and English. */
  accepted: string[];
  /** The plain English name a picture search is asked with. */
  search?: string;
  /** Variant keys under which this answer's picture is very easy. */
  veryEasy?: string[];
  /**
   * The part a close-up of this answer must show, in English, for the
   * vision check («the horn on its snout»). Animals/wild round 3: a rhino
   * close-up of an eye and muddy skin passed as `clear` for an alt text
   * that named the horn, because nothing asked whether the horn was there.
   */
  closeUpPart?: string;
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

/** Accepted answers a match item may carry (`COMBO_MAX_ACCEPTED_ANSWERS`). */
const MAX_NAMES = 10;

/**
 * The entry's names, the head first, each spelling once. Spellings the
 * matcher folds together («ذئب» and «ذيب») are both kept: the owner's ruling
 * is written in the list, not left to the normalizer (review, round 2).
 * The stored draft keeps the first of them (`withDistinctAcceptedAnswers`);
 * the matcher still takes the others.
 */
export function catalogAcceptedAnswers(entry: FamilyAnswerEntry): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const name of [entry.answer, ...entry.accepted]) {
    const key = name.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    names.push(key);
  }
  return names;
}

export function parseFamilyAnswers(
  raw: unknown,
  family: { variantKeys: readonly string[] },
): { entries: FamilyAnswerEntry[] } | { error: string } {
  if (!Array.isArray(raw) || raw.length === 0)
    return { error: 'answers must be a non-empty array' };
  const entries: FamilyAnswerEntry[] = [];
  const owner = new Map<string, string>();
  for (const [index, item] of raw.entries()) {
    const at = `answers[${index}]`;
    const value = (item ?? {}) as Record<string, unknown>;
    const answer = text(value.answer);
    const accepted = Array.isArray(value.accepted)
      ? value.accepted.map(text)
      : [];
    if (!answer || accepted.some((name) => !name))
      return { error: `${at} needs an answer and a list of accepted names` };
    const search = text(value.search);
    if (value.search !== undefined && !search)
      return { error: `${at} (${answer}) has an empty search name` };
    const closeUpPart = text(value.closeUpPart);
    if (value.closeUpPart !== undefined && !closeUpPart)
      return { error: `${at} (${answer}) has an empty closeUpPart` };
    const veryEasy = Array.isArray(value.veryEasy)
      ? value.veryEasy.map(text)
      : value.veryEasy === undefined
        ? []
        : null;
    if (
      !veryEasy ||
      veryEasy.some((key) => !key || !family.variantKeys.includes(key))
    )
      return {
        error: `${at} (${answer}) names a veryEasy variant the family does not have`,
      };
    const entry: FamilyAnswerEntry = {
      answer,
      accepted: accepted as string[],
      ...(search ? { search } : {}),
      ...(veryEasy.length ? { veryEasy: veryEasy as string[] } : {}),
      ...(closeUpPart ? { closeUpPart } : {}),
    };
    const names = catalogAcceptedAnswers(entry);
    if (names.length > MAX_NAMES)
      return { error: `${at} (${answer}) has more than ${MAX_NAMES} names` };
    // One name, one animal: a name two entries share could not tell the
    // engine which of them the model meant.
    for (const name of names) {
      const key = normalizeAnswer(name);
      const other = owner.get(key);
      if (other && other !== answer)
        return {
          error: `«${name}» is accepted for both ${other} and ${answer}`,
        };
      owner.set(key, answer);
    }
    entries.push(entry);
  }
  return { entries };
}

export type CatalogAnswerMatch =
  | { status: 'matched'; entry: FamilyAnswerEntry }
  | { status: 'unknown' }
  | { status: 'ambiguous'; answers: string[] };

/** Which catalog entry the model's accepted answers name. */
export function matchCatalogAnswer(
  acceptedAnswers: readonly unknown[],
  entries: readonly FamilyAnswerEntry[],
): CatalogAnswerMatch {
  const given = new Set(
    acceptedAnswers
      .filter((answer): answer is string => typeof answer === 'string')
      .map(normalizeAnswer)
      .filter(Boolean),
  );
  const hits = entries.filter((entry) =>
    catalogAcceptedAnswers(entry).some((name) =>
      given.has(normalizeAnswer(name)),
    ),
  );
  if (hits.length === 1) return { status: 'matched', entry: hits[0] };
  if (hits.length === 0) return { status: 'unknown' };
  return { status: 'ambiguous', answers: hits.map((entry) => entry.answer) };
}

export type CatalogDifficulty = 'easy' | 'medium' | 'hard';

/**
 * The difficulty the catalog gives a picture: `easy` exactly when the answer
 * is very easy under this template; otherwise the model's `medium` or
 * `hard`, and `medium` in place of an `easy` the catalog does not grant.
 */
export function catalogDifficulty(
  entry: FamilyAnswerEntry,
  variantKey: string | undefined,
  given: unknown,
): CatalogDifficulty {
  if (variantKey && entry.veryEasy?.includes(variantKey)) return 'easy';
  return given === 'hard' ? 'hard' : 'medium';
}

export const CATALOG_ANSWER_NOT_LISTED = 'CATALOG_ANSWER_NOT_LISTED';
export const CATALOG_ANSWER_AMBIGUOUS = 'CATALOG_ANSWER_AMBIGUOUS';

/** What the engine records on the candidate about the lookup. */
export interface CatalogAnswerStamp {
  status: CatalogAnswerMatch['status'];
  answer?: string;
  candidates?: string[];
}
