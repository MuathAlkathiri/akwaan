import { createHash } from 'crypto';
import { LeagueRecord, LeagueSeason, leagueForScope } from './league-seasons';

/**
 * Questions assembled from a league's recorded seasons.
 *
 * Unlike every other composer in the engine this one draws nothing; it is a
 * composer all the same, and for the same reason: the question and its answer
 * come from one row, so the item cannot disagree with the world. The wrong
 * options are real too — other champions, other scorers — never invented, so
 * a player who knows the league can rule them out by knowing, not by spotting
 * the odd one.
 */

export const LEAGUE_FACT_FAMILIES = [
  'season-champion',
  'season-runner-up',
  'season-top-scorer',
  'top-scorer-club',
  'season-goals-choice',
] as const;

export type LeagueFactFamily = (typeof LEAGUE_FACT_FAMILIES)[number];

/** The eras a slot may ask for; the seed chooses when it asks for none. */
export const LEAGUE_FACT_VARIANTS: Record<
  LeagueFactFamily,
  readonly string[]
> = {
  'season-champion': ['nineties', 'two-thousands', 'recent', 'surprise'],
  'season-runner-up': ['nineties', 'two-thousands', 'recent', 'close-race'],
  'season-top-scorer': ['nineties', 'two-thousands', 'recent', 'repeat'],
  'top-scorer-club': ['same-club', 'moved', 'mid-table', 'champion'],
  'season-goals-choice': ['nineties', 'two-thousands', 'recent', 'record'],
};

export const isLeagueFactFamily = (
  key: string | null | undefined,
): key is LeagueFactFamily =>
  (LEAGUE_FACT_FAMILIES as readonly string[]).includes(key ?? '');

export interface ComposedFactItem {
  familyKey: LeagueFactFamily;
  variantKey: string;
  variant: string;
  prompt: string;
  /** Four options for a named answer; absent for a tally. */
  options?: { id: string; label: string }[];
  correctOptionId?: string;
  /** The number for a tally; absent for a named answer. */
  value?: number;
  slider?: { min: number; max: number; step: number };
  concept: string;
  factualClaim: string;
  source: string;
}

const digest = (seed: string): Buffer =>
  createHash('sha256').update(seed).digest();

const pick = <T>(items: readonly T[], seed: string): T =>
  items[digest(seed).readUInt32BE(0) % items.length];

/** Fisher-Yates over a seeded stream, so the same seed deals the same cards. */
function shuffled<T>(items: readonly T[], seed: string): T[] {
  const out = [...items];
  const bytes = digest(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = bytes[i % bytes.length] % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const startYear = (season: string): number => Number(season.slice(0, 4));

const era = (season: string): string => {
  const year = startYear(season);
  if (year < 2000) return 'nineties';
  if (year < 2010) return 'two-thousands';
  return 'recent';
};

/**
 * '2015-16' reads as '2015-2016'. The end year is the start year plus one,
 * not the start's century glued to the stored digits: that produced
 * «موسم 1999-1900» for 1999-00, because the century had turned over.
 */
const seasonLabel = (season: string): string =>
  `${startYear(season)}-${startYear(season) + 1}`;

/** Seasons a family can be asked about at all. */
function eligible(
  league: LeagueRecord,
  family: LeagueFactFamily,
): LeagueSeason[] {
  return league.seasons.filter((season) => {
    if (family === 'season-runner-up') return Boolean(season.runnerUp);
    if (family === 'season-champion') return true;
    return Boolean(season.topScorer);
  });
}

/** Narrow by era where the variant names one; fall back rather than fail. */
function withinVariant(
  seasons: LeagueSeason[],
  family: LeagueFactFamily,
  variant: string,
): LeagueSeason[] {
  if (['nineties', 'two-thousands', 'recent'].includes(variant)) {
    const inEra = seasons.filter((season) => era(season.season) === variant);
    return inEra.length ? inEra : seasons;
  }
  if (variant === 'record') {
    // The tallies a player argues about.
    const big = seasons.filter((season) => (season.topScorer?.goals ?? 0) >= 30);
    return big.length ? big : seasons;
  }
  if (variant === 'champion') {
    const atChampion = seasons.filter(
      (season) => season.topScorer?.club === season.champion,
    );
    return atChampion.length ? atChampion : seasons;
  }
  if (variant === 'mid-table') {
    const outside = seasons.filter(
      (season) =>
        season.topScorer &&
        season.topScorer.club !== season.champion &&
        season.topScorer.club !== season.runnerUp,
    );
    return outside.length ? outside : seasons;
  }
  return seasons;
}

const FAMILY_NAMES: Record<LeagueFactFamily, string> = {
  'season-champion': 'بطل الموسم',
  'season-runner-up': 'وصيف الموسم',
  'season-top-scorer': 'هداف الموسم',
  'top-scorer-club': 'نادي الهداف',
  'season-goals-choice': 'أهداف الهداف',
};

/** The pool a family's wrong options are drawn from: real, and from here. */
function distractorPool(
  league: LeagueRecord,
  family: LeagueFactFamily,
): string[] {
  const all = league.seasons;
  if (family === 'season-top-scorer') {
    return [...new Set(all.map((x) => x.topScorer?.name).filter(Boolean))] as string[];
  }
  if (family === 'top-scorer-club') {
    return [
      ...new Set([
        ...all.map((x) => x.champion),
        ...all.map((x) => x.runnerUp),
        ...all.map((x) => x.topScorer?.club),
      ].filter(Boolean)),
    ] as string[];
  }
  return [
    ...new Set([...all.map((x) => x.champion), ...all.map((x) => x.runnerUp)].filter(Boolean)),
  ] as string[];
}

/**
 * Builds one question. Returns undefined when the Scope holds no league or
 * the family has nothing to ask about — a composer that invents a filler
 * question is worse than one that declines.
 */
export function composeLeagueFact(
  familyKey: LeagueFactFamily,
  seed: string,
  scopeKey?: string,
  variantKey?: string,
): ComposedFactItem | undefined {
  const league = leagueForScope(scopeKey);
  if (!league) return undefined;

  const variants = LEAGUE_FACT_VARIANTS[familyKey];
  const variant =
    variantKey && variants.includes(variantKey)
      ? variantKey
      : pick(variants, `${seed}:variant`);

  const pool = withinVariant(eligible(league, familyKey), familyKey, variant);
  if (!pool.length) return undefined;
  const season = pick(pool, `${seed}:season`);
  const label = seasonLabel(season.season);
  const scorer = season.topScorer;

  const common = {
    familyKey,
    variantKey: variant,
    variant: FAMILY_NAMES[familyKey],
    concept: `${league.scopeKey}:${familyKey}:${season.season}`,
    source: league.source,
  };

  // A tally is answered on a slider; the bounds come from what this league
  // has actually seen, widened a little so the true value is never an end.
  if (familyKey === 'season-goals-choice') {
    if (!scorer) return undefined;
    const tallies = league.seasons
      .map((x) => x.topScorer?.goals)
      .filter((g): g is number => typeof g === 'number');
    return {
      ...common,
      prompt: `كم هدف سجّل ${scorer.name} في موسم ${label}؟`,
      value: scorer.goals,
      slider: {
        min: Math.max(0, Math.min(...tallies) - 5),
        max: Math.max(...tallies) + 5,
        step: 1,
      },
      factualClaim: `سجّل ${scorer.name} ${scorer.goals} هدفًا مع ${scorer.club} في موسم ${label} من ${league.name}، وكان هدّاف الموسم.`,
    };
  }

  const [prompt, answer, claim] =
    familyKey === 'season-champion'
      ? [
          `مين بطل ${league.name} موسم ${label}؟`,
          season.champion,
          `${season.champion} بطل ${league.name} موسم ${label}.`,
        ]
      : familyKey === 'season-runner-up'
        ? [
            `مين كان وصيف ${league.name} موسم ${label}؟`,
            season.runnerUp!,
            `${season.runnerUp} أنهى ${league.name} موسم ${label} في المركز الثاني خلف ${season.champion}.`,
          ]
        : familyKey === 'season-top-scorer'
          ? [
              `مين هداف ${league.name} موسم ${label}؟`,
              scorer!.name,
              `${scorer!.name} هدّاف ${league.name} موسم ${label} بـ${scorer!.goals} هدفًا.`,
            ]
          : [
              `مع أي نادٍ كان ${scorer!.name} هدافًا موسم ${label}؟`,
              scorer!.club,
              `كان ${scorer!.name} مع ${scorer!.club} حين صار هدّاف ${league.name} موسم ${label}.`,
            ];

  const wrong = shuffled(
    distractorPool(league, familyKey).filter((x) => x !== answer),
    `${seed}:wrong`,
  ).slice(0, 3);
  // Three real alternatives or nothing: a question with two options is a
  // different mechanic, not a thinner version of this one.
  if (wrong.length < 3) return undefined;

  const ordered = shuffled([answer, ...wrong], `${seed}:order`);
  const options = ordered.map((label_, index) => ({
    id: `o${index + 1}`,
    label: label_,
  }));

  return {
    ...common,
    prompt,
    options,
    correctOptionId: options[ordered.indexOf(answer)].id,
    factualClaim: claim,
  };
}
