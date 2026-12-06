import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  aliasesForScope,
  AnswerAliasKind,
  isAnswerAliasKind,
  validateAliasEntry,
} from './answer-alias.policy';

/**
 * Answer autocomplete — a typed answer chosen from a name library.
 *
 * Generic, not owned by any one challenge. When a question's answer is a named
 * entity in the World's «الإجابات البديلة» library, the answering phone can be
 * offered a text box with suggestions instead of free typing, and the answer is
 * judged by the chosen library key rather than by spelling (owner decision
 * D-102, design 2026-12-05).
 *
 * A challenge adopts it in three steps, all pure:
 *  1. At launch, read the World's library (`AnswerAliasCatalogReader
 *     .autocompleteLibrary`) and call `buildAnswerAutocomplete` for each
 *     question. `undefined` means "keep free text" — always a safe fallback.
 *  2. Keep the returned `answerKey` server-side; project only `choices`
 *     (see live-game-sessions/domain/answer-autocomplete.ts).
 *  3. Judge `{ answerKey }` submissions with `judgeAnswerKey`.
 *
 * Linking a question to its entry needs no manual work: an explicit key on the
 * item is used when present, otherwise the item's accepted answers are matched
 * against the library forms and the link is used only when exactly one entry
 * matches.
 */

/** One library row as autocomplete needs it. */
export interface AnswerLibraryEntry {
  canonicalKey: string;
  forms: readonly string[];
  /** Absent or empty: the name applies to the whole World. */
  scopeIds?: readonly string[];
  kind?: string;
}

/** What a phone is shown for one suggestion. Never marks the correct one. */
export interface AnswerChoice {
  key: string;
  label: string;
  forms: string[];
}

export interface AnswerAutocompleteQuestion {
  answerKey: string;
  choices: AnswerChoice[];
}

/**
 * Fewer names than this and the list itself gives the answer away, so the
 * question stays on free text.
 */
export const ANSWER_AUTOCOMPLETE_MIN_POOL = 8;

const ARABIC = /[؀-ۿ]/;

/** The name a phone shows: the first Arabic form, else the first form. */
export function answerChoiceLabel(forms: readonly string[]): string {
  return (forms.find((form) => ARABIC.test(form)) ?? forms[0] ?? '').trim();
}

export type AnswerLibraryResolution =
  | { status: 'resolved'; entry: AnswerLibraryEntry; by: 'key' | 'answers' }
  | { status: 'unknown-key' }
  | { status: 'ambiguous'; keys: string[] }
  | { status: 'unmatched' };

/**
 * Which library entry a question's answer is.
 *
 * An explicit key wins when the library holds it. Without one, every accepted
 * answer is normalized and compared against every entry's forms; the link holds
 * only when exactly one entry matches — two candidates means the library cannot
 * tell which name is meant, and guessing would judge players against the wrong
 * key.
 */
export function resolveAnswerLibraryEntry(
  question: { answerKey?: unknown; acceptedAnswers: readonly string[] },
  library: readonly AnswerLibraryEntry[],
): AnswerLibraryResolution {
  const usable = library.filter((entry) => !validateAliasEntry(entry).length);
  if (typeof question.answerKey === 'string' && question.answerKey.trim()) {
    const key = normalizeAnswer(question.answerKey);
    const entry = usable.find((candidate) => candidate.canonicalKey === key);
    return entry
      ? { status: 'resolved', entry, by: 'key' }
      : { status: 'unknown-key' };
  }
  const answers = new Set(
    question.acceptedAnswers.map(normalizeAnswer).filter(Boolean),
  );
  const matches = usable.filter((entry) =>
    entry.forms.some((form) => answers.has(normalizeAnswer(form))),
  );
  if (matches.length === 1)
    return { status: 'resolved', entry: matches[0], by: 'answers' };
  if (matches.length > 1)
    return {
      status: 'ambiguous',
      keys: matches.map((entry) => entry.canonicalKey).sort(),
    };
  return { status: 'unmatched' };
}

function appliesToScope(entry: AnswerLibraryEntry, scopeId: string): boolean {
  return !entry.scopeIds?.length || entry.scopeIds.includes(scopeId);
}

/**
 * The suggestion pool for one question, or `undefined` to keep free text.
 *
 * The pool is every library name of the answer's kind that applies to the
 * question's Scope (World-wide names included). It is sorted by key, so its
 * order says nothing about which name is correct. A name without a kind, or a
 * pool smaller than `ANSWER_AUTOCOMPLETE_MIN_POOL`, falls back to free text.
 */
export function buildAnswerAutocomplete(input: {
  answerKey?: unknown;
  /** The kind the item declares, if any; must agree with the library's. */
  answerKind?: unknown;
  acceptedAnswers: readonly string[];
  scopeId: string;
  library: readonly AnswerLibraryEntry[];
  minPool?: number;
}): AnswerAutocompleteQuestion | undefined {
  // Resolve among this Scope's names only: the same name in another Scope is
  // another character, not an ambiguity.
  const library = aliasesForScope(input.library, input.scopeId);
  const resolution = resolveAnswerLibraryEntry(input, library);
  if (resolution.status !== 'resolved') return undefined;
  const { entry } = resolution;
  const kind = entry.kind;
  if (!isAnswerAliasKind(kind)) return undefined;
  if (input.answerKind !== undefined && input.answerKind !== kind)
    return undefined;
  if (!appliesToScope(entry, input.scopeId)) return undefined;
  const pool = library.filter(
    (candidate) =>
      candidate.kind === (kind as AnswerAliasKind) &&
      appliesToScope(candidate, input.scopeId) &&
      !validateAliasEntry(candidate).length,
  );
  if (pool.length < (input.minPool ?? ANSWER_AUTOCOMPLETE_MIN_POOL))
    return undefined;
  const choices = pool
    .map((candidate) => ({
      key: candidate.canonicalKey,
      label: answerChoiceLabel(candidate.forms),
      forms: candidate.forms.map((form) => form.trim()),
    }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return { answerKey: entry.canonicalKey, choices };
}

/** Longest explicit answer key an item may carry (same as a Combo answer). */
export const ANSWER_KEY_MAX_LENGTH = 120;

/**
 * Shape rules for the optional explicit link an item may carry in
 * `mechanicPayload.answerKey` / `mechanicPayload.answerKind`. Both are
 * optional: an item without them is linked through its answers, or plays as
 * free text. Whether the key exists in the library is a launch-time question —
 * the library can change after the item is saved, and a missing key only ever
 * falls back to free text.
 */
export function answerKeyPayloadProblems(
  payload: Record<string, unknown> | undefined,
): string[] {
  const problems: string[] = [];
  const key = payload?.answerKey;
  const kind = payload?.answerKind;
  if (key !== undefined) {
    if (
      typeof key !== 'string' ||
      !key ||
      key.length > ANSWER_KEY_MAX_LENGTH ||
      key !== normalizeAnswer(key)
    ) {
      problems.push('answerKey must be a normalized library key');
    }
  }
  if (kind !== undefined) {
    if (!isAnswerAliasKind(kind))
      problems.push('answerKind is not a known kind');
    else if (key === undefined) problems.push('answerKind needs an answerKey');
  }
  return problems;
}
