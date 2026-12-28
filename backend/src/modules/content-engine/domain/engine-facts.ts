import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import type { FactKind, SaudiEvidenceKind } from './fact-recipe';

/**
 * - `confirmed`: enough independent pages say so; the only kind asked.
 * - `single-source`: one page says so.
 * - `disputed`: pages give different answers.
 * - `stopped`: not to be asked, with the reason.
 */
export const FACT_STATUSES = [
  'confirmed',
  'single-source',
  'disputed',
  'stopped',
] as const;
export type FactStatus = (typeof FACT_STATUSES)[number];

/** Why a fact is not confirmed. */
export const FACT_REASONS = {
  BANNED_TOPIC: 'موضوع ممنوع',
  FORM_UNCLEAR: 'ما انعرف وش شكله بالضبط',
  NAME_NOT_FOUND: 'اسمه ما طلع في الصفحات',
  NO_PROOF: 'ما فيه جملة تثبت المعلومة',
  NO_ARABIC: 'الجواب ما لقيناه مكتوب بالعربي',
  ONE_SOURCE: 'مصدر واحد بس',
  SOURCES_DISAGREE: 'المصادر مختلفة',
  NOT_KNOWN_HERE: 'ما فيه دليل كافي إنه معروف في السعودية',
  ANSWER_IN_NAME: 'الجواب مكتوب في اسمه',
  ALREADY_ASKED: 'السؤال موجود في السكوب',
  ADMIN: 'وقفها الأدمن',
} as const;
export type FactReason = keyof typeof FACT_REASONS;

export interface FactSource {
  name: string;
  url: string;
  /** The words of the page that prove it, as they stand on the page. */
  quote: string;
  /** The value, as that page writes it. */
  value?: string;
  readAt: Date;
}

export interface FactSaudiEvidence {
  kind: SaudiEvidenceKind;
  name: string;
  url: string;
  quote: string;
}

export interface EngineFact {
  worldKey: string;
  scopeKey: string;
  familyKey: string;
  /** Unique in the family, and the key of its bank entry. */
  key: string;
  kind: FactKind;
  /** The template it is asked with. */
  variant: string;
  /** What it is about, as players read it: a brand, or two cities. */
  names: string[];
  /** Other spellings of the same thing, never shown. */
  aliases: string[];
  form: string | null;
  /** The answer as players read it; null while nothing proves one. */
  value: string | number | null;
  /** What makes two answers the same one: a country code, or the words. */
  valueKey: string | null;
  year: number | null;
  month: number | null;
  difficulty: 'easy' | 'medium';
  sources: FactSource[];
  saudi: FactSaudiEvidence[];
  status: FactStatus;
  reason: FactReason | null;
  checkedAt: Date;
  /** A changing fact is not asked after this until it is looked at again. */
  recheckAt: Date | null;
}

/** One spelling of a name, to compare two. */
export const factName = (name: string): string => normalizeAnswer(name);

export const factKeyOf = (familyKey: string, name: string): string =>
  `fact-${createHash('sha256')
    .update(`${familyKey}|${factName(name)}`)
    .digest('hex')
    .slice(0, 16)}`;

/** Whether a stored fact is about a thing of one of these names. */
export function isSameSubject(
  fact: Pick<EngineFact, 'names' | 'aliases'>,
  names: readonly string[],
): boolean {
  const own = new Set([...fact.names, ...fact.aliases].map(factName));
  return names.some((name) => own.has(factName(name)));
}

/** Confirmed, answered and not overdue for another look. */
export const isAskable = (fact: EngineFact, now: Date): boolean =>
  fact.status === 'confirmed' &&
  fact.value !== null &&
  (fact.recheckAt === null || fact.recheckAt > now);
