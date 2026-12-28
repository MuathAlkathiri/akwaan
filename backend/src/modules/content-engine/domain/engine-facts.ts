import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import type { FactKind, SaudiEvidenceKind } from './fact-recipe';
import { isSameName } from './thing-names';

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

/**
 * What a refused fact was refused on, so the reason can be found without
 * paying for the pages again.
 */
export interface FactTrail {
  /** The pages tried, in order: `read`, or why each was not. */
  pages: Array<{ url: string; result: string }>;
  /** What the reader model answered; null when it was not asked, or failed. */
  reading: Record<string, unknown> | null;
  /** Social results seen, which are never opened. */
  social: number;
}

/**
 * The version of the rules that judge a fact. One refused under older rules is
 * looked at again when a search names it.
 */
export const FACT_RULES = 2;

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
  /** When it spread, proved; not when the thing was made. */
  year: number | null;
  month: number | null;
  /** When the thing itself was made or came out. */
  madeYear?: number | null;
  difficulty: 'easy' | 'medium';
  sources: FactSource[];
  saudi: FactSaudiEvidence[];
  status: FactStatus;
  reason: FactReason | null;
  checkedAt: Date;
  /** A changing fact is not asked after this until it is looked at again. */
  recheckAt: Date | null;
  /** On a fact that is not confirmed. */
  trail?: FactTrail | null;
  /** The rules it was judged by; absent on the first ones. */
  rules?: number;
}

/** One spelling of a name, to compare two. */
export const factName = (name: string): string => normalizeAnswer(name);

export const factKeyOf = (familyKey: string, name: string): string =>
  `fact-${createHash('sha256')
    .update(`${familyKey}|${factName(name)}`)
    .digest('hex')
    .slice(0, 16)}`;

/** Whether a stored fact is about a thing of one of these names. */
export const isSameSubject = (
  fact: Pick<EngineFact, 'names' | 'aliases'>,
  names: readonly string[],
): boolean =>
  [...fact.names, ...fact.aliases].some((own) =>
    names.some((name) => isSameName(own, name)),
  );

/** Refused by older rules, and not for its topic or by a person. */
export const mayLookAgain = ({
  status,
  reason,
  rules,
}: Pick<EngineFact, 'status' | 'reason' | 'rules'>): boolean =>
  status !== 'confirmed' &&
  (rules ?? 1) < FACT_RULES &&
  !['ADMIN', 'BANNED_TOPIC', 'ALREADY_ASKED'].includes(reason ?? '');

/** Confirmed, answered and not overdue for another look. */
export const isAskable = (fact: EngineFact, now: Date): boolean =>
  fact.status === 'confirmed' &&
  fact.value !== null &&
  (fact.recheckAt === null || fact.recheckAt > now);
