import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { ConfigService } from '@nestjs/config';
import { computedFacts } from '../domain/computed-facts';
import type { EngineFact } from '../domain/engine-facts';
import { withFactBanks } from '../domain/fact-bank';
import { brandFact } from '../testing/engine-facts.fixture';
import { AuthoringContextService } from './authoring-context.service';

const ROOT = resolve(__dirname, '../../../../..');
const describeIf = existsSync(join(ROOT, 'ai/.opencode/skills'))
  ? describe
  : describe.skip;

/** The store-fed families of design 2026-12-28, as the catalog has them. */
describeIf('كشكول families with a search recipe', () => {
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const catalogOf = (scopeKey: string) =>
    service.resolveCanonicalFamiliesForScope({
      worldKey: 'kashkool',
      scopeKey,
    });
  const familyOf = (
    scopeKey: string,
    familyKey: string,
    facts?: readonly EngineFact[],
  ) => {
    const catalog = catalogOf(scopeKey);
    return (facts ? withFactBanks(catalog, facts) : catalog).families.find(
      (family) => family.familyKey === familyKey,
    )!;
  };
  const wordsIn = (text: string) => text.split(/\s+/).length;

  it('are these, and no other family has one', () => {
    expect(
      [
        'aviation',
        'brands',
        'trends',
        'tech',
        'inventions',
        'space-nature',
        'ramadan',
      ]
        .flatMap((scopeKey) => catalogOf(scopeKey).families)
        .filter((family) => family.factRecipe)
        .map(({ familyKey, factRecipe, status }) => [
          familyKey,
          factRecipe!.kind,
          status,
        ]),
    ).toEqual([
      ['airport-code-city', 'computed', 'paused'],
      ['airport-distance', 'computed', 'paused'],
      ['brand-country', 'fixed', 'paused'],
      ['trend-story', 'changing', 'active'],
      ['who-calls', 'computed', 'paused'],
      ['your-weight-there', 'computed', 'paused'],
    ]);
  });

  it('distances open by themselves with what the code worked out', () => {
    const address = {
      worldKey: 'kashkool',
      scopeKey: 'aviation',
      familyKey: 'airport-distance',
    };
    const facts = computedFacts(
      familyOf('aviation', 'airport-distance').factRecipe!,
      { ...address, now: new Date() },
    );
    const family = familyOf('aviation', 'airport-distance', facts);
    expect(family.status).toBe('active');
    expect(family.bank).toHaveLength(facts.length);
    for (const { prompt } of family.bank!)
      expect(wordsIn(prompt!)).toBeLessThanOrEqual(12);
  });

  it.each([
    ['aviation', 'airport-code-city', ['ticket', 'trip']],
    ['tech', 'who-calls', ['who-calls', 'which-code']],
    ['space-nature', 'your-weight-there', ['your-weight', 'you-lift']],
  ])(
    '%s/%s: every fact the code works out makes a question',
    (scopeKey, familyKey, templates) => {
      const facts = computedFacts(familyOf(scopeKey, familyKey).factRecipe!, {
        worldKey: 'kashkool',
        scopeKey,
        familyKey,
        now: new Date(),
      });
      const family = familyOf(scopeKey, familyKey, facts);
      expect(family.status).toBe('active');
      expect(family.bank).toHaveLength(facts.length);
      expect(
        family
          .variants!.filter(({ status }) => status !== 'paused')
          .map(({ key }) => key),
      ).toEqual(templates);
      for (const { prompt, options, slider, correctValue } of family.bank!) {
        expect(prompt).not.toMatch(/[{}!]/);
        expect(wordsIn(prompt!)).toBeLessThanOrEqual(11);
        if (options) expect(new Set(options).size).toBe(4);
        else {
          expect(correctValue).toBeGreaterThan(slider!.min);
          expect(correctValue).toBeLessThan(slider!.max);
        }
      }
    },
  );

  it('brands open with enough facts, and ask in the family’s words', () => {
    const facts = [
      ['تيستا', 'السويد', 'se'],
      ['نوفارا', 'اليابان', 'jp'],
      ['كيرمو', 'إيطاليا', 'it'],
      ['بلانكو', 'فرنسا', 'fr'],
      ['كاديا', 'السعودية', 'sa'],
    ].map(([name, value, key]) => brandFact(name, value, key));
    const family = familyOf('brands', 'brand-country', facts);
    expect(family.status).toBe('active');
    expect(family.bank!.map(({ prompt }) => prompt)).toContain(
      'تيستا من أي دولة؟',
    );
    for (const { subject, options } of family.bank!)
      if (subject![0] !== 'كاديا') expect(options).not.toContain('السعودية');
  });

  it('trends need two kinds of Saudi evidence, three when they are old, and no year is closed', () => {
    const { known, accept, oldestYear } = familyOf(
      'trends',
      'trend-story',
    ).factRecipe!;
    expect(known).toMatchObject({ atLeast: 2, older: { atLeast: 3 } });
    expect(accept).toEqual({ sources: 2, recheckDays: 90 });
    expect(oldestYear).toBeLessThanOrEqual(2005);
  });

  it('a trend family with no fact asks nothing while the store is on', () => {
    expect(familyOf('trends', 'trend-story', []).status).toBe('paused');
  });

  it('every question is short and calm', () => {
    for (const family of [
      familyOf('brands', 'brand-country'),
      familyOf('trends', 'trend-story'),
    ])
      for (const { prompt, reason } of family.factRecipe!.asks) {
        expect(wordsIn(prompt)).toBeLessThanOrEqual(9);
        expect(`${prompt}${reason}`).not.toContain('!');
      }
  });

  describe('the forms of a trend', () => {
    const recipe = familyOf('trends', 'trend-story').factRecipe!;

    it('each has a question of its own, and most have a lively one', () => {
      for (const form of [
        'dance',
        'sound',
        'food or drink',
        'photo style or filter',
        'beauty or fashion look',
        'decoration theme',
      ])
        expect(recipe.forms).toContain(form);
      const first = recipe.forms!.map(
        (form) => recipe.asks.find((ask) => ask.forms!.includes(form))!.variant,
      );
      expect(
        first.filter((variant) => variant.startsWith('what-')).length,
      ).toBeGreaterThan(recipe.forms!.length / 2);
    });

    it('wrong options are the answers of the same question only', () => {
      const trend = (form: string, variant: string, at: number) =>
        brandFact(
          `ترند ${form} ${at}`,
          `جواب ${form} ${at}`,
          `${form.replace(/ /g, '-')}-${at}`,
          {
            scopeKey: 'trends',
            familyKey: 'trend-story',
            form,
            variant,
          },
        );
      const facts = [1, 2, 3, 4].flatMap((at) => [
        trend('food or drink', 'what-is-in-it', at),
        trend('decoration theme', 'what-is-in-it', at),
        trend('dance', 'what-people-do', at),
      ]);
      const { bank, variants } = familyOf('trends', 'trend-story', facts);
      expect(bank).toHaveLength(12);
      for (const { subject, options } of bank!) {
        const form = subject![0].replace(/^ترند | \d$/g, '');
        expect(options!.every((option) => option.includes(form))).toBe(true);
      }
      expect(
        variants!
          .filter(({ status }) => status !== 'paused')
          .map(({ key }) => key)
          .sort(),
      ).toEqual(['what-is-in-it', 'what-people-do']);
    });

    it('the new templates stay closed while the store is off', () => {
      expect(
        familyOf('trends', 'trend-story')
          .variants!.filter(({ status }) => status === 'paused')
          .map(({ key }) => key),
      ).toEqual(['what-people-do', 'what-is-in-it']);
    });

    it('a trend of posts has a form, which its sentence must call a trend', () => {
      expect(recipe.forms).toContain('social media trend');
      expect(recipe.formWords!['social media trend']).toContain('trend');
      expect(recipe.ownLine).toEqual(['song']);
      expect(recipe.known!.kinds).toContain('saudi-social');
    });

    it('asks whether it is known here as a trend, not by its bare name', () => {
      for (const { q } of recipe.search!.known) expect(q).toMatch(/^ترند/);
    });

    it('searches months, and more than one language', () => {
      expect(
        recipe.search!.discoverMonthly!.map(({ language }) => language),
      ).toEqual(['ar', 'en']);
    });
  });
});
