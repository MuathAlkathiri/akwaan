import { createHash } from 'crypto';
import { AwardRecord, AwardYear, awardForScope } from './award-years';

/**
 * Questions assembled from an award's years. The answer and every wrong
 * option come from the record, so a player who knows the award can rule the
 * others out by knowing rather than by spotting the odd name.
 */

export const AWARD_FACT_FAMILIES = ['ballon-dor', 'ballon-dor-club'] as const;

export type AwardFactFamily = (typeof AWARD_FACT_FAMILIES)[number];

export const AWARD_FACT_VARIANTS: Record<AwardFactFamily, readonly string[]> = {
  'ballon-dor': ['nineties', 'two-thousands', 'recent', 'first-time'],
  'ballon-dor-club': ['nineties', 'two-thousands', 'recent', 'after-move'],
};

export const isAwardFactFamily = (
  key: string | null | undefined,
): key is AwardFactFamily =>
  (AWARD_FACT_FAMILIES as readonly string[]).includes(key ?? '');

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

function withinVariant(years: readonly AwardYear[], variant: string): AwardYear[] {
  const narrow = (test: (y: AwardYear) => boolean): AwardYear[] => {
    const kept = years.filter(test);
    return kept.length ? kept : [...years];
  };
  if (variant === 'nineties') return narrow((y) => y.year < 2000);
  if (variant === 'two-thousands') return narrow((y) => y.year >= 2000 && y.year < 2010);
  if (variant === 'recent') return narrow((y) => y.year >= 2010);
  if (variant === 'first-time') {
    // The year a name appears for the first time.
    const seen = new Set<string>();
    const firsts: AwardYear[] = [];
    for (const year of [...years].sort((a, b) => a.year - b.year)) {
      if (!seen.has(year.player)) firsts.push(year);
      seen.add(year.player);
    }
    return firsts.length ? firsts : [...years];
  }
  if (variant === 'after-move') {
    // A year whose winner was at a different club from his previous win.
    const byPlayer = new Map<string, string>();
    const moved: AwardYear[] = [];
    for (const year of [...years].sort((a, b) => a.year - b.year)) {
      const before = byPlayer.get(year.player);
      if (before && before !== year.club) moved.push(year);
      byPlayer.set(year.player, year.club);
    }
    return moved.length ? moved : [...years];
  }
  return [...years];
}

export function composeAwardFact(
  familyKey: AwardFactFamily,
  seed: string,
  scopeKey?: string,
  variantKey?: string,
): {
  familyKey: AwardFactFamily;
  variantKey: string;
  variant: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  concept: string;
  factualClaim: string;
  source: string;
} | undefined {
  const award: AwardRecord | undefined = awardForScope(scopeKey);
  if (!award) return undefined;

  const variants = AWARD_FACT_VARIANTS[familyKey];
  const variant =
    variantKey && variants.includes(variantKey)
      ? variantKey
      : pick(variants, `${seed}:variant`);

  const pool = withinVariant(award.years, variant);
  if (!pool.length) return undefined;
  const year = pick(pool, `${seed}:year`);

  const asksClub = familyKey === 'ballon-dor-club';
  const answer = asksClub ? year.club : year.player;
  const prompt = asksClub
    ? `مع أي نادٍ كان ${year.player} لما أخذ ${award.name} سنة ${year.year}؟`
    : `مين أخذ ${award.name} سنة ${year.year}؟`;
  const wrongPool = [
    ...new Set(award.years.map((y) => (asksClub ? y.club : y.player))),
  ];

  const wrong = shuffled(
    wrongPool.filter((x) => x !== answer),
    `${seed}:wrong`,
  ).slice(0, 3);
  if (wrong.length < 3) return undefined;

  const ordered = shuffled([answer, ...wrong], `${seed}:order`);
  const options = ordered.map((label, index) => ({ id: `o${index + 1}`, label }));

  return {
    familyKey,
    variantKey: variant,
    variant: asksClub ? 'نادي صاحب الكرة الذهبية' : 'صاحب الكرة الذهبية',
    prompt,
    options,
    correctOptionId: options[ordered.indexOf(answer)].id,
    concept: `${award.scopeKey}:${familyKey}:${year.year}`,
    factualClaim: `${year.player} أخذ ${award.name} سنة ${year.year} وهو مع ${year.club}.`,
    source: award.source,
  };
}
