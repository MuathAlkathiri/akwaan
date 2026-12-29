import {
  computeFamilyCatalogDigest,
  parseFamilyBlock,
} from './canonical-families';
import type { CanonicalFamily } from './canonical-family.types';
import { parseFactRecipe } from './fact-recipe';

const FAMILY = { answerModes: ['multiple_choice'], variantKeys: ['origin'] };
const QUERY = [{ q: '{name}', country: 'sa', language: 'ar' }];
const RECIPE = {
  kind: 'fixed',
  subject: 'a brand',
  search: { discover: [{ q: 'ماركات' }], confirm: QUERY, known: QUERY },
  sources: { first: ['wikipedia.org'], refuse: ['tiktok.com'] },
  asks: [
    {
      variant: 'origin',
      find: 'the country it comes from',
      value: 'country',
      prompt: 'ماركة {name} من أي دولة؟',
      reason: '{name} من {value}',
    },
  ],
  accept: { sources: 2 },
  known: { kinds: ['saudi-news', 'saudi-official'], atLeast: 1 },
};
const errorOf = (raw: unknown, family = FAMILY) => {
  const parsed = parseFactRecipe(raw, family);
  return 'error' in parsed ? parsed.error : null;
};

const block = (extra: object) =>
  parseFamilyBlock(
    `\`\`\`akwaan-families\n${JSON.stringify({
      version: 1,
      scope: 'kashkool.brands',
      families: [
        {
          familyKey: 'brand-country',
          name: 'الماركة من وين؟',
          description: 'بلد الماركة.',
          mechanicFit: { 'read-your-opponent': 'EXCELLENT' },
          answerModes: ['multiple_choice'],
          evidenceType: 'none',
          variants: [{ key: 'origin', name: 'بلدها', brief: 'بلد الماركة' }],
          ...extra,
        },
      ],
    })}\n\`\`\``,
    'KNOWLEDGE.md',
    { worldKey: 'kashkool', scopeKey: 'brands' },
  ) as CanonicalFamily[];

describe('a search recipe', () => {
  it('is read as the catalog wrote it', () => {
    expect(errorOf(RECIPE)).toBeNull();
    expect(block({ factRecipe: RECIPE })[0].factRecipe).toEqual(RECIPE);
  });

  it.each([
    ['one source', { accept: { sources: 1 } }],
    ['no evidence that players know it', { known: undefined }],
    ['an unknown field', { extra: 1 }],
    [
      'a template that does not exist',
      { asks: [{ ...RECIPE.asks[0], variant: 'x' }] },
    ],
    ['a changing fact with no other look', { kind: 'changing' }],
    [
      'a trend known by one kind of evidence',
      {
        kind: 'changing',
        accept: { sources: 2, recheckDays: 90 },
      },
    ],
    [
      'a subject in the search that finds subjects',
      { search: { ...RECIPE.search, discover: QUERY } },
    ],
    ['a year to walk to and none in its searches', { oldestYear: 2016 }],
    [
      'a country code that is a word',
      { search: { ...RECIPE.search, known: [{ q: 'x', country: 'saudi' }] } },
    ],
    [
      'months to search and no year to begin from',
      {
        search: {
          ...RECIPE.search,
          discoverMonthly: [{ q: '{month} {year}' }],
        },
      },
    ],
    [
      'a monthly search that names no month',
      {
        oldestYear: 2020,
        search: {
          ...RECIPE.search,
          discover: [{ q: 'x {year}' }],
          discoverMonthly: [{ q: 'x {year}' }],
        },
      },
    ],
    [
      'posts as the only evidence',
      { known: { kinds: ['saudi-news', 'saudi-social'], atLeast: 1 } },
    ],
    [
      'a neighbour that is no country we show',
      {
        asks: [
          {
            ...RECIPE.asks[0],
            near: [['فرنسا', 'ألمانيا', 'إيطاليا', 'أطلانطس']],
            nearReason: '{value}',
          },
        ],
      },
    ],
    ['words for a form it does not have', { formWords: { toy: ['trend'] } }],
    ['an own line for a form it does not have', { ownLine: ['song'] }],
    [
      'two questions nobody could tell apart',
      { asks: [RECIPE.asks[0], { ...RECIPE.asks[0], find: 'its city' }] },
    ],
  ])('is refused with %s', (_what, change) => {
    expect(errorOf({ ...RECIPE, ...change })).not.toBeNull();
    expect(() => block({ factRecipe: { ...RECIPE, ...change } })).toThrow(
      /factRecipe/,
    );
  });

  it('a computed value goes on «مين أقرب» only', () => {
    const computed = {
      kind: 'computed',
      dataset: 'airport-distances',
      asks: [
        {
          variant: 'origin',
          value: 'number',
          unit: 'كيلو',
          prompt: 'كم كيلو بين {from} و{to}؟',
        },
      ],
    };
    expect(
      errorOf(computed, { ...FAMILY, answerModes: ['closest'] }),
    ).toBeNull();
    expect(errorOf(computed)).toContain('closest');
  });

  it('a computed choice goes on «اقرأ خصمك» only', () => {
    const computed = {
      kind: 'computed',
      dataset: 'calling-codes',
      asks: [{ variant: 'origin', value: 'text', prompt: '{name} وين؟' }],
    };
    expect(errorOf(computed)).toBeNull();
    expect(
      errorOf(computed, { ...FAMILY, answerModes: ['closest'] }),
    ).toContain('multiple_choice');
    expect(
      errorOf({
        ...computed,
        asks: [{ ...computed.asks[0], value: 'number' }],
      }),
    ).not.toBeNull();
  });

  it('changes the digest of its own catalog, and of no other', () => {
    const without = block({})[0];
    expect(without).not.toHaveProperty('factRecipe');
    expect(computeFamilyCatalogDigest([without])).not.toBe(
      computeFamilyCatalogDigest(block({ factRecipe: RECIPE })),
    );
  });
});
