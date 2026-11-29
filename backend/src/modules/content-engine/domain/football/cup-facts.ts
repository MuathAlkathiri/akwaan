import { createHash } from 'crypto';
import { CUP_RECORDS, CupFinal, CupRecord, cupForScope } from './cup-finals';

/**
 * Questions assembled from a cup's finals. Same principle as the league
 * composer: the answer and every wrong option come from the record, so the
 * item cannot be wrong about the world, and a family with nothing to ask
 * declines instead of inventing.
 */

export const CUP_FACT_FAMILIES = [
  'final-opponent',
  'final-scoreline',
  'final-shootout',
  'winner-by-edition',
  'final-venue',
] as const;

export type CupFactFamily = (typeof CUP_FACT_FAMILIES)[number];

export const CUP_FACT_VARIANTS: Record<CupFactFamily, readonly string[]> = {
  'final-opponent': ['recent', 'classic', 'repeat', 'first-time'],
  'final-scoreline': ['narrow', 'rout', 'draw', 'comeback'],
  'final-shootout': ['tight', 'long', 'classic', 'recent'],
  'winner-by-edition': ['recent', 'classic', 'upset', 'back-to-back'],
  'final-venue': ['stadium', 'city', 'country', 'twice'],
};

export const isCupFactFamily = (
  key: string | null | undefined,
): key is CupFactFamily =>
  (CUP_FACT_FAMILIES as readonly string[]).includes(key ?? '');

export interface ComposedCupItem {
  familyKey: CupFactFamily;
  variantKey: string;
  variant: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  concept: string;
  factualClaim: string;
  source: string;
}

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

const NAMES: Record<CupFactFamily, string> = {
  'final-opponent': 'الخصم في النهائي',
  'final-scoreline': 'نتيجة النهائي',
  'final-shootout': 'نتيجة الترجيح',
  'winner-by-edition': 'بطل النسخة',
  'final-venue': 'ملعب النهائي',
};

/** Finals a family can be asked about at all. */
const eligible = (cup: CupRecord, family: CupFactFamily): CupFinal[] =>
  cup.finals.filter((final) => {
    if (family === 'final-scoreline') return Boolean(final.score);
    if (family === 'final-shootout') return Boolean(final.shootout);
    if (family === 'final-venue') return Boolean(final.venue && final.city);
    return true;
  });

function withinVariant(
  finals: CupFinal[],
  variant: string,
): CupFinal[] {
  const narrow = (test: (final: CupFinal) => boolean): CupFinal[] => {
    const kept = finals.filter(test);
    return kept.length ? kept : finals;
  };
  if (variant === 'recent') return narrow((f) => Number(f.edition) >= 2010);
  if (variant === 'classic') return narrow((f) => Number(f.edition) < 2010);
  if (variant === 'draw')
    return narrow((f) => Boolean(f.shootout) || f.score?.split('-')[0] === f.score?.split('-')[1]);
  if (variant === 'rout')
    return narrow((f) => {
      const [a, b] = (f.score ?? '').split('-').map(Number);
      return Number.isFinite(a) && Math.abs(a - b) >= 3;
    });
  if (variant === 'narrow')
    return narrow((f) => {
      const [a, b] = (f.score ?? '').split('-').map(Number);
      return Number.isFinite(a) && Math.abs(a - b) === 1;
    });
  return finals;
}

/** The name the cup carried that year. */
const cupName = (cup: CupRecord, final: CupFinal): string =>
  final.calledThen ?? cup.name;

export function composeCupFact(
  familyKey: CupFactFamily,
  seed: string,
  scopeKey?: string,
  variantKey?: string,
): ComposedCupItem | undefined {
  const cup = cupForScope(scopeKey);
  if (!cup) return undefined;

  const variants = CUP_FACT_VARIANTS[familyKey];
  const variant =
    variantKey && variants.includes(variantKey)
      ? variantKey
      : pick(variants, `${seed}:variant`);

  const pool = withinVariant(eligible(cup, familyKey), variant);
  if (!pool.length) return undefined;
  const final = pick(pool, `${seed}:final`);
  const named = cupName(cup, final);
  const clubs = [
    ...new Set(cup.finals.flatMap((f) => [f.winner, f.opponent])),
  ];

  // The venue family asks the ground or the city by its variant, because one
  // picture of a final answers both and they are different questions.
  const asksCity = familyKey === 'final-venue' && variant === 'city';

  const [prompt, answer, wrongPool, claim] =
    familyKey === 'final-opponent'
      ? [
          `مين واجه ${final.winner} في نهائي ${named} ${final.edition}؟`,
          final.opponent,
          clubs,
          `واجه ${final.winner} فريق ${final.opponent} في نهائي ${named} ${final.edition}.`,
        ]
      : familyKey === 'winner-by-edition'
        ? [
            `مين فاز بنهائي ${named} ${final.edition}؟`,
            final.winner,
            clubs,
            `${final.winner} فاز بنهائي ${named} ${final.edition} على ${final.opponent}.`,
          ]
        : familyKey === 'final-scoreline'
          ? [
              `كم كم انتهى نهائي ${named} ${final.edition}${final.shootout ? ' قبل الترجيح' : ''}؟`,
              final.score!,
              [...new Set(cup.finals.map((f) => f.score).filter(Boolean))] as string[],
              `انتهى نهائي ${named} ${final.edition} بين ${final.winner} و${final.opponent} بنتيجة ${final.score}.`,
            ]
          : familyKey === 'final-shootout'
            ? [
                `كم كم انتهى ترجيح نهائي ${named} ${final.edition}؟`,
                final.shootout!,
                // This cup's own shootouts are too few to furnish three
                // wrong options — the Super Cup has three distinct scores in
                // all — so the pool is every shootout recorded in European
                // finals here. Each is still a real one.
                ([...new Set(
                  CUP_RECORDS.flatMap((record) =>
                    record.finals.map((f) => f.shootout),
                  ).filter(Boolean),
                )] as string[]),
                `حُسم نهائي ${named} ${final.edition} بركلات الترجيح ${final.shootout} لصالح ${final.winner}.`,
              ]
            : asksCity
              ? [
                  `في أي مدينة صار نهائي ${named} ${final.edition}؟`,
                  final.city!,
                  [...new Set(cup.finals.map((f) => f.city).filter(Boolean))] as string[],
                  `أقيم نهائي ${named} ${final.edition} في مدينة ${final.city}.`,
                ]
              : [
                  `في أي ملعب صار نهائي ${named} ${final.edition}؟`,
                  final.venue!,
                  [...new Set(cup.finals.map((f) => f.venue).filter(Boolean))] as string[],
                  `أقيم نهائي ${named} ${final.edition} على ملعب ${final.venue}.`,
                ];

  const wrong = shuffled(
    (wrongPool as string[]).filter((x) => x !== answer),
    `${seed}:wrong`,
  ).slice(0, 3);
  if (wrong.length < 3) return undefined;

  const ordered = shuffled([answer, ...wrong], `${seed}:order`);
  const options = ordered.map((label, index) => ({
    id: `o${index + 1}`,
    label,
  }));

  return {
    familyKey,
    variantKey: variant,
    variant: NAMES[familyKey],
    prompt,
    options,
    correctOptionId: options[ordered.indexOf(answer)].id,
    concept: `${cup.scopeKey}:${familyKey}${asksCity ? ':city' : ''}:${final.edition}`,
    factualClaim: claim,
    source: cup.source,
  };
}
