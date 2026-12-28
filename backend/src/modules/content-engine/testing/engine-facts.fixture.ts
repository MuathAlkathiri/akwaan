import type { CanonicalFamily } from '../domain/canonical-family.types';
import { parseFamilyBlock } from '../domain/canonical-families';
import type { EngineFact } from '../domain/engine-facts';

/** Made-up brands and one real distance: no owner content is in a test. */
export const FACT_WORLD = 'kashkool';
export const FACT_SCOPE = 'brands';
export const FACT_NOW = new Date('2026-12-28T00:00:00Z');

const query = [{ q: '{name}', country: 'sa', language: 'ar' }];

export const BRAND_RECIPE = {
  kind: 'fixed',
  opensWithFacts: true,
  subject: 'a brand sold in Saudi Arabia',
  search: {
    discover: [
      { q: 'ماركات مشهورة في السعودية', country: 'sa', language: 'ar' },
    ],
    confirm: [{ q: '{english} brand country of origin' }],
    known: query,
  },
  sources: { first: ['wikipedia.org'], refuse: ['tiktok.com'] },
  asks: [
    {
      variant: 'origin',
      find: 'the country the brand comes from',
      value: 'country',
      prompt: 'ماركة {name} من أي دولة؟',
      reason: '{name} من {value}',
    },
  ],
  accept: { sources: 2 },
  known: { kinds: ['saudi-news', 'saudi-official'], atLeast: 1 },
};

export const DISTANCE_RECIPE = {
  kind: 'computed',
  opensWithFacts: true,
  dataset: 'airport-distances',
  asks: [
    {
      variant: 'straight-line',
      value: 'number',
      unit: 'كيلو',
      prompt: 'كم كيلو بين {from} و{to} بخط مستقيم؟',
    },
  ],
};

const family = (over: Record<string, unknown>) => ({
  description: 'سؤال من حقائق مخزنة.',
  playerSolve: 'فكّر واختر.',
  modality: 'text',
  evidenceType: 'none',
  scalability: 'HIGH',
  status: 'paused',
  pausedReason: 'تنفتح إذا صار لها حقائق.',
  ...over,
});

const FAMILIES = {
  'brand-country': family({
    familyKey: 'brand-country',
    name: 'الماركة من وين؟',
    mechanicFit: { 'read-your-opponent': 'EXCELLENT' },
    answerModes: ['multiple_choice'],
    variants: [
      { key: 'origin', name: 'بلدها', brief: 'بلد الماركة' },
      { key: 'other', name: 'ثاني', brief: 'قالب ما له حقائق' },
    ],
    capacity: 1,
    factRecipe: BRAND_RECIPE,
  }),
  'airport-distance': family({
    familyKey: 'airport-distance',
    name: 'كم بينهم؟',
    modality: 'numeric-estimation',
    closestSliderMode: 'numeric-range',
    mechanicFit: { closest: 'EXCELLENT' },
    answerModes: ['closest'],
    variants: [
      { key: 'straight-line', name: 'خط مستقيم', brief: 'المسافة بين مدينتين' },
    ],
    factRecipe: DISTANCE_RECIPE,
  }),
};

export function factFamily(
  familyKey: keyof typeof FAMILIES,
  over: Record<string, unknown> = {},
): CanonicalFamily {
  return (
    parseFamilyBlock(
      `\`\`\`akwaan-families\n${JSON.stringify({
        version: 1,
        scope: `${FACT_WORLD}.${FACT_SCOPE}`,
        families: [{ ...FAMILIES[familyKey], ...over }],
      })}\n\`\`\``,
      'KNOWLEDGE.md',
      { worldKey: FACT_WORLD, scopeKey: FACT_SCOPE },
    ) as CanonicalFamily[]
  )[0];
}

export function brandFact(
  name: string,
  value: string,
  valueKey: string,
  over: Partial<EngineFact> = {},
): EngineFact {
  return {
    worldKey: FACT_WORLD,
    scopeKey: FACT_SCOPE,
    familyKey: 'brand-country',
    key: `fact-${valueKey}`,
    kind: 'fixed',
    variant: 'origin',
    names: [name],
    aliases: [],
    form: null,
    value,
    valueKey,
    year: null,
    month: null,
    difficulty: 'easy',
    sources: [
      {
        name: 'wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Testa',
        quote: `${name} شركة تأسست هناك`,
        readAt: FACT_NOW,
      },
      {
        name: 'example.org',
        url: 'https://example.org/testa',
        quote: `كل شي عن ${name}`,
        readAt: FACT_NOW,
      },
    ],
    saudi: [],
    status: 'confirmed',
    reason: null,
    checkedAt: FACT_NOW,
    recheckAt: null,
    ...over,
  };
}

export const BRAND_FACTS: readonly EngineFact[] = [
  brandFact('تيستا', 'السويد', 'se'),
  brandFact('نوفارا', 'اليابان', 'jp'),
  brandFact('كيرمو', 'إيطاليا', 'it'),
  brandFact('بلانكو', 'فرنسا', 'fr'),
  brandFact('دوريكس', 'أمريكا', 'us'),
];
