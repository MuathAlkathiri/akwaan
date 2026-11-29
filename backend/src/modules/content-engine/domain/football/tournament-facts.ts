import { createHash } from 'crypto';
import {
  TournamentMatch,
  TournamentRecord,
  tournamentForScope,
} from './tournament-matches';
import { WORLD_CUP_GROUPS } from '../football-groups';

/**
 * Questions assembled from a tournament's matches.
 *
 * What a bracket adds over a cup's single final is the question «who knocked
 * them out» — which needs to know that a match eliminated somebody. A
 * third-place match and a final do not: the loser of one went home either
 * way, and the loser of the other is a runner-up, not a side knocked out.
 */

export const TOURNAMENT_FACT_FAMILIES = [
  'knockout-opponent',
  'knockout-eliminator',
  'match-scoreline',
  'shootout-score',
  'edition-winner',
  'group-qualifiers',
  'opponent-recall',
] as const;

export type TournamentFactFamily = (typeof TOURNAMENT_FACT_FAMILIES)[number];

export const TOURNAMENT_FACT_VARIANTS: Record<
  TournamentFactFamily,
  readonly string[]
> = {
  'knockout-opponent': ['r16', 'qf', 'sf', 'final'],
  'knockout-eliminator': ['r16', 'qf', 'sf', 'upset'],
  'match-scoreline': ['final', 'rout', 'draw', 'tight'],
  'shootout-score': ['r16', 'qf', 'final', 'wide'],
  'edition-winner': ['recent', 'classic', 'penalties', 'host'],
  'group-qualifiers': ['expected', 'upset', 'tight', 'host'],
  'opponent-recall': ['world-cup', 'asian-final', 'upset', 'heavy'],
};

export const isTournamentFactFamily = (
  key: string | null | undefined,
): key is TournamentFactFamily =>
  (TOURNAMENT_FACT_FAMILIES as readonly string[]).includes(key ?? '');

const digest = (seed: string): Buffer =>
  createHash('sha256').update(seed).digest();

const pick = <T>(items: readonly T[], seed: string): T =>
  items[digest(seed).readUInt32BE(0) % items.length];

function shuffled<T>(items: readonly T[], seed: string): T[] {
  const out = [...items];
  const bytes = digest(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = bytes[i % bytes.length] % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const NAMES: Record<TournamentFactFamily, string> = {
  'knockout-opponent': 'الخصم في الدور',
  'knockout-eliminator': 'من أقصى من',
  'match-scoreline': 'نتيجة مباراة',
  'shootout-score': 'نتيجة الترجيح',
  'edition-winner': 'بطل النسخة',
  'group-qualifiers': 'المتأهل من المجموعة',
  'opponent-recall': 'الخصم',
};

/** A match that sent somebody home. */
const eliminates = (match: TournamentMatch): boolean =>
  Boolean(match.winner) &&
  match.round !== 'النهائي' &&
  match.round !== 'مباراة المركز الثالث' &&
  match.round !== 'دور المجموعات';

const ROUND_OF: Record<string, string> = {
  r16: 'دور الـ16',
  qf: 'ربع النهائي',
  sf: 'نصف النهائي',
  final: 'النهائي',
};

function eligible(
  record: TournamentRecord,
  family: TournamentFactFamily,
): TournamentMatch[] {
  // «مين واجه X في هذا الدور» only has one answer in a knockout, where a
  // side plays once. In a group it has three, and the question would be
  // unanswerable however the options fell.
  if (family === 'knockout-opponent' || family === 'opponent-recall') {
    return record.matches.filter((match) => match.round !== 'دور المجموعات');
  }
  if (family === 'knockout-eliminator') return record.matches.filter(eliminates);
  if (family === 'shootout-score')
    return record.matches.filter((match) => match.shootout);
  if (family === 'edition-winner')
    return record.matches.filter((match) => match.round === 'النهائي');
  return [...record.matches];
}

function withinVariant(
  matches: TournamentMatch[],
  variant: string,
): TournamentMatch[] {
  const narrow = (test: (m: TournamentMatch) => boolean): TournamentMatch[] => {
    const kept = matches.filter(test);
    return kept.length ? kept : matches;
  };
  if (ROUND_OF[variant]) return narrow((m) => m.round === ROUND_OF[variant]);
  if (variant === 'rout')
    return narrow((m) => {
      const [a, b] = m.score.split('-').map(Number);
      return Number.isFinite(a) && Math.abs(a - b) >= 3;
    });
  if (variant === 'tight')
    return narrow((m) => {
      const [a, b] = m.score.split('-').map(Number);
      return Number.isFinite(a) && Math.abs(a - b) === 1;
    });
  if (variant === 'draw' || variant === 'penalties' || variant === 'wide')
    return narrow((m) => Boolean(m.shootout));
  if (variant === 'asian-final') return narrow((m) => m.edition.includes('كأس آسيا'));
  if (variant === 'world-cup') return narrow((m) => m.edition.includes('مونديال'));
  if (variant === 'heavy')
    return narrow((m) => {
      const [a, b] = m.score.split('-').map(Number);
      return Number.isFinite(a) && Math.abs(a - b) >= 3;
    });
  return matches;
}

/** Sides that were in the same round: real alternatives, never invented. */
const sameRound = (record: TournamentRecord, match: TournamentMatch): string[] => {
  const here = record.matches
    .filter((m) => m.edition === match.edition && m.round === match.round)
    .flatMap((m) => [m.home, m.away]);
  // A late round holds too few sides to furnish three wrong options, so it
  // widens to everyone who reached the knockout of that edition — each of
  // them genuinely still in the tournament.
  if (new Set(here).size >= 5) return here;
  const edition = record.matches
    .filter((m) => m.edition === match.edition)
    .flatMap((m) => [m.home, m.away]);
  if (new Set(edition).size >= 5) return edition;
  // An edition that is a single match — an Asian Cup final in a national
  // team's record — leaves two sides and no alternatives at all. The last
  // resort is everyone in the record: every one of them a side this team
  // really met.
  return record.matches.flatMap((m) => [m.home, m.away]);
};

export function composeTournamentFact(
  familyKey: TournamentFactFamily,
  seed: string,
  scopeKey?: string,
  variantKey?: string,
):
  | {
      familyKey: TournamentFactFamily;
      variantKey: string;
      variant: string;
      prompt: string;
      options: { id: string; label: string }[];
      correctOptionId: string;
      concept: string;
      factualClaim: string;
      source: string;
    }
  | undefined {
  const record = tournamentForScope(scopeKey);
  if (!record) return undefined;

  const variants = TOURNAMENT_FACT_VARIANTS[familyKey];
  const variant =
    variantKey && variants.includes(variantKey)
      ? variantKey
      : pick(variants, `${seed}:variant`);

  // The group family reads the tables rather than the bracket.
  if (familyKey === 'group-qualifiers') {
    const groups = WORLD_CUP_GROUPS;
    if (!groups.length || record.scopeKey !== 'world-cup') return undefined;
    const group = pick(groups, `${seed}:group`);
    const [first, second, third, fourth] = group.table.map((row) => row.team);
    const answer = `${first} و${second}`;
    const wrong = shuffled(
      [`${first} و${third}`, `${second} و${third}`, `${first} و${fourth}`, `${third} و${fourth}`],
      `${seed}:wrong`,
    ).slice(0, 3);
    const ordered = shuffled([answer, ...wrong], `${seed}:order`);
    const options = ordered.map((label, index) => ({ id: `o${index + 1}`, label }));
    return {
      familyKey,
      variantKey: variant,
      variant: NAMES[familyKey],
      prompt: `مين تأهل من مجموعة ${first} في مونديال ${group.host} ${group.year}؟`,
      options,
      correctOptionId: options[ordered.indexOf(answer)].id,
      concept: `${record.scopeKey}:${familyKey}:${group.year}:${group.letter}`,
      factualClaim: `تأهل ${first} و${second} من المجموعة ${group.letter} في مونديال ${group.host} ${group.year}.`,
      source: record.source,
    };
  }

  const pool = withinVariant(eligible(record, familyKey), variant);
  if (!pool.length) return undefined;
  const match = pick(pool, `${seed}:match`);
  const loser = match.winner === match.home ? match.away : match.home;
  // The side a question is asked about: the Scope's own team where it has
  // one, so «ضد مين لعب الأخضر» never comes out as «ضد مين لعبت السويد».
  const subject =
    record.subject && [match.home, match.away].includes(record.subject)
      ? record.subject
      : match.home;
  const other = subject === match.home ? match.away : match.home;

  const scores = [...new Set(record.matches.map((m) => m.score))];
  const shootouts = [...new Set(record.matches.map((m) => m.shootout).filter(Boolean))] as string[];

  const [prompt, answer, wrongPool, claim] =
    familyKey === 'knockout-opponent' || familyKey === 'opponent-recall'
      ? [
          `مين واجه ${subject} في ${match.round} ب${match.edition}؟`,
          other,
          sameRound(record, match),
          `واجه ${subject} فريق ${other} في ${match.round} ب${match.edition}.`,
        ]
      : familyKey === 'knockout-eliminator'
        ? [
            `مين أقصى ${loser} من ${match.round} ب${match.edition}؟`,
            match.winner!,
            sameRound(record, match),
            `أقصى ${match.winner} فريق ${loser} من ${match.round} ب${match.edition}.`,
          ]
        : familyKey === 'edition-winner'
          ? [
              `مين فاز بنهائي ${match.edition}؟`,
              match.winner!,
              sameRound(record, match),
              `${match.winner} فاز بنهائي ${match.edition} على ${loser}.`,
            ]
          : familyKey === 'shootout-score'
            ? [
                `كم كم انتهى ترجيح مباراة ${match.home} و${match.away} في ${match.round} ب${match.edition}؟`,
                match.shootout!,
                shootouts,
                `حُسمت مباراة ${match.home} و${match.away} في ${match.round} ب${match.edition} بركلات الترجيح ${match.shootout}.`,
              ]
            : [
                match.round === 'النهائي'
                  ? `كم كم انتهى نهائي ${match.edition}${match.shootout ? ' قبل الترجيح' : ''}؟`
                  : `كم كم انتهت مباراة ${match.home} و${match.away} في ${match.round} ب${match.edition}${match.shootout ? ' قبل الترجيح' : ''}؟`,
                match.score,
                scores,
                `انتهت مباراة ${match.home} و${match.away} في ${match.round} ب${match.edition} بنتيجة ${match.score}.`,
              ];

  const wrong = shuffled(
    [...new Set(wrongPool as string[])].filter((x) => x && x !== answer),
    `${seed}:wrong`,
  ).slice(0, 3);
  if (wrong.length < 3) return undefined;

  const ordered = shuffled([answer, ...wrong], `${seed}:order`);
  const options = ordered.map((label, index) => ({ id: `o${index + 1}`, label }));

  return {
    familyKey,
    variantKey: variant,
    variant: NAMES[familyKey],
    prompt,
    options,
    correctOptionId: options[ordered.indexOf(answer)].id,
    // Both sides, not just the first: a national team is always the home
    // name in its own record, so three group matches of one edition would
    // otherwise share one identity and read as duplicates of each other.
    concept: `${record.scopeKey}:${familyKey}:${match.edition}:${match.round}:${match.home}:${match.away}`,
    factualClaim: claim,
    source: record.source,
  };
}
