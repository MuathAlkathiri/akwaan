import {
  BRAND_FACTS,
  brandFact,
  FACT_NOW,
  FACT_SCOPE,
  FACT_WORLD,
  factFamily,
} from '../testing/engine-facts.fixture';
import type {
  CanonicalFamily,
  CanonicalFamilyCatalog,
} from './canonical-family.types';
import { familyCapacity } from './creative-slot-allocator';
import { computedFacts } from './computed-facts';
import type { EngineFact } from './engine-facts';
import { factEntries, withFactBanks } from './fact-bank';
import { familyBankEntityId, planFamilyBank } from './family-bank';
import { familyRoomLeft } from './family-room-left';

const RYO = 'read-your-opponent';
const catalogOf = (...families: CanonicalFamily[]): CanonicalFamilyCatalog => ({
  version: 1,
  worldKey: FACT_WORLD,
  scopeKey: FACT_SCOPE,
  families,
  digest: 'd',
  structuredSources: [],
});
const fed = (facts: readonly EngineFact[], over = {}) =>
  withFactBanks(catalogOf(factFamily('brand-country', over)), facts)
    .families[0];

describe('questions from stored facts', () => {
  it('a brand is asked with four countries of the store, each reason its own', () => {
    const entries = factEntries(factFamily('brand-country'), BRAND_FACTS);
    expect(entries).toHaveLength(5);
    const [first] = entries;
    expect(first).toMatchObject({
      key: 'fact-se',
      prompt: 'ماركة تيستا من أي دولة؟',
      subject: ['تيستا'],
      once: true,
    });
    expect(first.options![0]).toBe('السويد');
    expect(new Set(first.options).size).toBe(4);
    first.reasons!.forEach((reason, at) =>
      expect(reason).toMatch(new RegExp(`^\\S+ من ${first.options![at + 1]}$`)),
    );
    expect(first.readings).toHaveLength(2);
  });

  describe('with believable neighbours', () => {
    const WEST = ['ألمانيا', 'إيطاليا', 'فرنسا', 'أمريكا', 'بريطانيا'];
    const GULF = ['السعودية', 'الإمارات', 'الكويت', 'قطر'];
    const family = factFamily('brand-country');
    const [ask] = family.factRecipe!.asks;
    family.factRecipe = {
      ...family.factRecipe!,
      asks: [
        {
          ...ask,
          near: [WEST, GULF],
          nearReason: '{value} لها ماركات معروفة، بس هذي مو منها.',
        },
      ],
    };
    const optionsOf = (facts: EngineFact[]) =>
      factEntries(family, facts)[0].options!;

    it('a sports brand is never offered beside a Gulf country, stored or not', () => {
      const facts = [
        brandFact('تيستا', 'ألمانيا', 'de'),
        brandFact('نوفارا', 'السعودية', 'sa'),
        brandFact('كيرمو', 'الإمارات', 'ae'),
        brandFact('بلانكو', 'فرنسا', 'fr'),
      ];
      const [german] = factEntries(family, facts);
      expect(german.options![0]).toBe('ألمانيا');
      expect(german.options!.every((one) => WEST.includes(one))).toBe(true);
      // What another fact proves comes first, with its own reason.
      expect(german.options![1]).toBe('فرنسا');
      expect(german.reasons![0]).toBe('بلانكو من فرنسا');
      expect(german.reasons![1]).toContain('لها ماركات معروفة');
      expect(factEntries(family, facts)[1].options).toEqual(
        expect.arrayContaining(GULF),
      );
    });

    it('a country in no group takes the first group’s', () => {
      expect(
        optionsOf([brandFact('تيستا', 'تركيا', 'tr')])
          .slice(1)
          .every((one) => WEST.includes(one)),
      ).toBe(true);
    });

    it('one its own pages name is still never offered', () => {
      const fact = brandFact('تيستا', 'ألمانيا', 'de');
      fact.sources[0].quote = 'تيستا الألمانية تملكها شركة فرنسية';
      expect(optionsOf([fact])).not.toContain('فرنسا');
    });
  });

  it('a name that starts with the question’s word says it once', () => {
    const [entry] = factEntries(factFamily('brand-country'), [
      brandFact('ماركة تيستا', 'السويد', 'se'),
      ...BRAND_FACTS.slice(1),
    ]);
    expect(entry.prompt).toBe('ماركة تيستا من أي دولة؟');
  });

  it('a country its own sources name is never a wrong option', () => {
    const owned = brandFact('تيستا', 'السويد', 'se', {
      sources: [
        {
          name: 'example.org',
          url: 'https://example.org/x',
          quote: 'Testa is a Swedish company owned by a Japanese group',
          readAt: FACT_NOW,
        },
      ],
    });
    const [entry] = factEntries(factFamily('brand-country'), [
      owned,
      ...BRAND_FACTS.slice(1),
    ]);
    expect(entry.options).not.toContain('اليابان');
    // With no other country to put in its place, there is no question.
    expect(
      factEntries(factFamily('brand-country'), [
        owned,
        ...BRAND_FACTS.slice(1, 4),
      ]).map(({ key }) => key),
    ).not.toContain('fact-se');
  });

  it('a distance is the code’s number, on a slider that holds it', () => {
    const family = factFamily('airport-distance');
    const facts = computedFacts(family.factRecipe!, {
      worldKey: FACT_WORLD,
      scopeKey: FACT_SCOPE,
      familyKey: family.familyKey,
      now: FACT_NOW,
    });
    const entries = factEntries(family, facts);
    // The catalog's own rules take every one of them.
    expect(entries).toHaveLength(facts.length);
    const far = entries.find(({ key }) => key === 'ruh-jfk')!;
    expect(far.prompt).toBe('كم كيلو بين الرياض ونيويورك بخط مستقيم؟');
    expect(far.correctValue).toBe(10480);
    expect(far.slider!.unit).toBe('كيلو');
    expect(far.readings![0].source).toBe('OurAirports');
  });
});

describe('a store-fed family', () => {
  it('opens with its facts, whatever number it was given', () => {
    const family = fed(BRAND_FACTS);
    expect(family).toMatchObject({ status: 'active', storeFed: true });
    expect(family.capacity).toBeUndefined();
    expect(familyCapacity(family, { familyCapacityPerVariant: 1 }, RYO)).toBe(
      Infinity,
    );
    // The template without facts is closed, not left to a model.
    expect(family.variants!.map(({ status }) => status)).toEqual([
      undefined,
      'paused',
    ]);
  });

  it('is closed with no facts, even one the file keeps open', () => {
    expect(fed([])).toMatchObject({ status: 'paused', storeFed: true });
    const recipe = {
      ...factFamily('brand-country').factRecipe!,
      opensWithFacts: undefined,
    };
    const open = {
      status: 'active',
      pausedReason: undefined,
      factRecipe: recipe,
    };
    expect(fed([], open).status).toBe('paused');
    expect(fed(BRAND_FACTS, open).status).toBe('active');
  });

  it('a batch approved before its facts were stopped is refused, not written from memory', () => {
    const slots = [{ familyKey: 'brand-country', variantKey: 'origin' }];
    for (const family of [fed([]), factFamily('brand-country')])
      expect(
        planFamilyBank({ families: [family], slots, seed: 'job' }).unplanned,
      ).toEqual([0]);
  });

  it('one the owner paused stays paused', () => {
    const recipe = {
      ...factFamily('brand-country').factRecipe!,
      opensWithFacts: undefined,
    };
    expect(fed(BRAND_FACTS, { factRecipe: recipe }).status).toBe('paused');
  });

  it('leaves a catalog without recipes alone', () => {
    const catalog = catalogOf(
      factFamily('brand-country', { factRecipe: undefined }),
    );
    expect(withFactBanks(catalog, BRAND_FACTS)).toBe(catalog);
  });

  it('has as much room as facts not asked, and stops with none', () => {
    const family = fed(BRAND_FACTS);
    const ids = BRAND_FACTS.map(({ key }) =>
      familyBankEntityId(family.familyKey, key),
    );
    const room = (used: string[]) =>
      familyRoomLeft({
        family,
        mechanicKey: RYO,
        scopeKey: FACT_SCOPE,
        used: new Set(used),
      })!.total;
    expect(room([])).toBe(5);
    expect(room(ids.slice(0, 2))).toBe(3);
    expect(room(ids)).toBe(0);
    const draw = (used: string[]) =>
      planFamilyBank({
        families: [family],
        slots: [{ familyKey: family.familyKey, variantKey: 'origin' }],
        seed: 'job',
        used: new Set(used),
        mechanicKey: RYO,
      });
    expect(draw(ids.slice(1)).plans.get(0)!.entry.key).toBe('fact-se');
    // Used up: refused, never a repeat, in a manual batch too.
    expect(draw(ids)).toMatchObject({ unplanned: [0] });
  });
});
