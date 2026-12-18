import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import type { ReviewedEquivalence } from '../../../common/utils/answer-collision-guard.util';

export const ANSWER_ALIAS_CATALOG_CEILING = 2_000;
export const ANSWER_ALIAS_MAX_FORMS = 12;

/**
 * What a library name names. Combo's answer suggestions only ever offer names
 * of one kind, so a character question never suggests a place.
 */
export const ANSWER_ALIAS_KINDS = [
  'character',
  'place',
  'ability',
  'item',
  'player',
  'team',
  'ingredient',
  'other',
] as const;
export type AnswerAliasKind = (typeof ANSWER_ALIAS_KINDS)[number];
/** More Scopes than this on one name is a World-wide name: leave scopeIds empty. */
export const ANSWER_ALIAS_MAX_SCOPES = 64;

export function isAnswerAliasKind(value: unknown): value is AnswerAliasKind {
  return (
    typeof value === 'string' &&
    (ANSWER_ALIAS_KINDS as readonly string[]).includes(value)
  );
}

export interface AnswerAliasEntry {
  canonicalKey: string;
  forms: readonly string[];
  reviewedEquivalences?: readonly ReviewedEquivalence[];
  /** The Scopes the name belongs to; none means every Scope of the World. */
  scopeIds?: readonly string[];
}

/**
 * Two library names can clash only where they both apply. The same name may
 * mean different characters in two Scopes (نيفا in Attack on Titan and in
 * Dragon Ball); a World-wide name applies to every Scope, so it overlaps all.
 */
export function aliasScopesOverlap(
  a: readonly string[] | undefined,
  b: readonly string[] | undefined,
): boolean {
  if (!a?.length || !b?.length) return true;
  return a.some((scopeId) => b.includes(scopeId));
}

/** The names that apply to one Scope: its own and the World-wide ones. */
export function aliasesForScope<T extends { scopeIds?: readonly string[] }>(
  entries: readonly T[],
  scopeId: string,
): T[] {
  return entries.filter(
    (entry) => !entry.scopeIds?.length || entry.scopeIds.includes(scopeId),
  );
}

export function validateAliasEntry(entry: AnswerAliasEntry): string[] {
  const problems: string[] = [];
  if (
    !Array.isArray(entry.forms) ||
    entry.forms.length < 1 ||
    entry.forms.length > ANSWER_ALIAS_MAX_FORMS
  ) {
    problems.push('forms must contain 1..12 answers');
    return problems;
  }
  if (
    entry.forms.some(
      (form) => typeof form !== 'string' || !normalizeAnswer(form),
    )
  ) {
    problems.push('forms must contain nonempty answers');
  }
  const normalized = entry.forms.map((form) =>
    typeof form === 'string' ? normalizeAnswer(form) : '',
  );
  if (new Set(normalized).size !== normalized.length) {
    problems.push('forms must be distinct after normalization');
  }
  if (
    typeof entry.canonicalKey !== 'string' ||
    !entry.canonicalKey ||
    entry.canonicalKey !== normalizeAnswer(entry.canonicalKey) ||
    !normalized.includes(entry.canonicalKey)
  ) {
    problems.push('canonicalKey must be a normalized form');
  }
  return problems;
}

export function expandAcceptedAnswers(
  accepted: readonly string[],
  entries: readonly AnswerAliasEntry[],
): { expanded: string[]; applied: string[] } {
  const originalKeys = new Set(accepted.map(normalizeAnswer).filter(Boolean));
  const acceptedKeys = new Set(originalKeys);
  const expanded = [...accepted];
  const applied: string[] = [];
  for (const entry of entries) {
    if (validateAliasEntry(entry).length) continue;
    const forms = entry.forms.map(normalizeAnswer);
    if (!forms.some((form) => originalKeys.has(form))) continue;
    applied.push(entry.canonicalKey);
    for (const form of entry.forms) {
      const key = normalizeAnswer(form);
      if (!acceptedKeys.has(key)) {
        acceptedKeys.add(key);
        expanded.push(form);
      }
    }
  }
  return { expanded, applied };
}
