import { createHash } from 'crypto';
import {
  RANKED_TABLES,
  RankedTable,
  rankedTableProblems,
} from './ranked-tables';
import { SEASON_TABLES } from './season-tables';

/** The hand-written all-time tables, then the generated season ones. */
const ALL_TABLES: readonly RankedTable[] = [...RANKED_TABLES, ...SEASON_TABLES];

/**
 * توب ٥, composed from a ranked table the engine holds.
 *
 * The mechanic's contract wants five entries holding ranks 1..5 with no
 * repeat, five traps, an objective basis, a source and an as-of date. A model
 * asked for that would invent the ranking and invent a URL to go under it,
 * which is the one thing a football Scope may not carry — so the engine reads
 * a table it already has and the model writes nothing at all.
 *
 * The traps are the sixth to tenth rows of the same table: a name that nearly
 * made the five, not a stranger. That is what makes the choice cost something.
 */
export const TOP5_FACT_FAMILIES = [
  'top5-winners',
  'top5-scorers',
  'top5-ballon-dor',
  'top5-appearances',
  'top5-stadium-size',
  'top5-transfer-fees',
  'top5-trophies',
  // One completed season of one competition, read off its final table.
  // Approved 2026-11-30.
  'top5-season-points',
  'top5-season-wins',
  'top5-season-goals-for',
  'top5-season-goals-against',
  'top5-season-goal-difference',
] as const;

export type Top5FactFamily = (typeof TOP5_FACT_FAMILIES)[number];

export const isTop5FactFamily = (
  familyKey: string | null | undefined,
): familyKey is Top5FactFamily =>
  (TOP5_FACT_FAMILIES as readonly string[]).includes(familyKey ?? '');

export interface ComposedTop5Entry {
  id: string;
  label: string;
  rank: number | null;
  /** «71 هدف», shown only when the card is revealed. */
  valueLabel: string;
}

export interface ComposedTop5Item {
  familyKey: Top5FactFamily;
  variantKey: string;
  variant: string;
  concept: string;
  factualClaim: string;
  source: string;
  payload: {
    variant: 'keep-or-give';
    title: string;
    instruction: string;
    rankingBasis: string;
    sourceLabel: string;
    sourceUrl: string;
    asOfDate: string;
    entries: ComposedTop5Entry[];
  };
}

/** A stable number from a seed, for a shuffle a recovered job can repeat. */
const rankOf = (seed: string, value: string): string =>
  createHash('sha256').update(`${seed}:${value}`).digest('hex');

/**
 * The catalogue angle a table answers. A hand-written table names its own; the
 * season pack is generated without one, and a season's angle follows from its
 * family: the scorers of one season (one edition, in the Champions League), or
 * the only angle a club-season family has.
 */
export const top5AngleOf = (table: RankedTable): string | undefined => {
  if (table.variantKey || !SEASON_TABLES.includes(table)) {
    return table.variantKey;
  }
  if (table.familyKey !== 'top5-scorers') return 'one-season';
  return table.scopeKey === 'champions-league' ? 'one-edition' : 'season';
};

/**
 * Every table that answers for this family in this Scope, in a fixed order,
 * without those of the angles the catalogue has paused.
 */
export const top5TablesFor = (
  familyKey: string,
  scopeKey: string | undefined,
  pausedVariantKeys: readonly string[] = [],
): readonly RankedTable[] =>
  ALL_TABLES.filter(
    (table) =>
      table.familyKey === familyKey &&
      table.scopeKey === scopeKey &&
      !pausedVariantKeys.includes(top5AngleOf(table) ?? ''),
  );

/**
 * One of them, chosen by the slot's seed.
 *
 * A family holds up to sixteen seasons, so picking the first would make
 * fifteen of them unreachable — which is what `find` did until 2026-11-30,
 * when the season pack arrived and turned one table per family into many.
 */
export const top5TableFor = (
  familyKey: string,
  scopeKey: string | undefined,
  seed = '',
  pausedVariantKeys: readonly string[] = [],
): RankedTable | null => {
  const tables = top5TablesFor(familyKey, scopeKey, pausedVariantKeys);
  if (!tables.length) return null;
  const digest = createHash('sha256').update(`${familyKey}:${seed}`).digest();
  return tables[digest.readUInt32BE(0) % tables.length];
};

/**
 * Ten entries from one table: five ranked, five traps, in a seeded order.
 *
 * Declines rather than patches. A table that ties inside its first five, or
 * whose fifth ties with its sixth, cannot carry unique ranks — and a Top 5
 * whose ranks are not unique has no reveal and no ownership, so the slot is
 * better left undrawn than filled with a card that cannot be played.
 */
export function composeTop5Fact(
  familyKey: string,
  seed: string,
  scopeKey?: string,
  pausedVariantKeys: readonly string[] = [],
): ComposedTop5Item | null {
  if (!isTop5FactFamily(familyKey)) return null;
  const table = top5TableFor(familyKey, scopeKey, seed, pausedVariantKeys);
  if (!table) return null;
  if (rankedTableProblems(table).length) return null;

  const ranked = table.entries.slice(0, 5).map((entry, index) => ({
    id: `r${index + 1}`,
    label: entry.label,
    rank: index + 1,
    value: entry.value,
  }));
  const traps = table.entries.slice(5, 10).map((entry, index) => ({
    id: `t${index + 1}`,
    label: entry.label,
    rank: null,
    value: entry.value,
  }));

  // Handed out in a seeded order, so the five that count are not the first
  // five a team sees.
  const entries = [...ranked, ...traps].sort((a, b) =>
    rankOf(seed, a.id) < rankOf(seed, b.id) ? -1 : 1,
  );

  return {
    familyKey,
    variantKey: table.key,
    variant: table.title,
    concept: `top5:${table.key}:${table.asOf}`,
    source: table.source,
    factualClaim: `${table.rankingBasis}. حتى ${table.asOf}: ${ranked
      .map(
        (entry) => `${entry.rank}. ${entry.label} ${entry.value} ${table.unit}`,
      )
      .join('، ')}. والخمسة الباقية في البطاقة خارج الخمسة الأوائل: ${traps
      .map((entry) => `${entry.label} ${entry.value}`)
      .join('، ')}.`,
    payload: {
      variant: 'keep-or-give',
      title: table.title,
      instruction: `اختر من تظن أنه ضمن الخمسة الأوائل. خمسة من العشرة خارج القائمة.`,
      rankingBasis: `${table.rankingBasis} (حتى ${table.asOf})`,
      sourceLabel: table.sourceLabel,
      sourceUrl: table.source,
      asOfDate: table.asOf,
      entries: entries.map((entry) => ({
        id: entry.id,
        label: entry.label,
        rank: entry.rank,
        valueLabel: `${entry.value} ${table.unit}`,
      })),
    },
  };
}
