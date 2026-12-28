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

/** The three families of design 2026-12-28 stage 1, as the catalog has them. */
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

  it('one of each kind, and no other family has one', () => {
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
      ['airport-distance', 'computed', 'paused'],
      ['brand-country', 'fixed', 'paused'],
      ['trend-story', 'changing', 'active'],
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

  it('brands open with enough facts, and ask in the family’s words', () => {
    const facts = [
      ['تيستا', 'السويد', 'se'],
      ['نوفارا', 'اليابان', 'jp'],
      ['كيرمو', 'إيطاليا', 'it'],
      ['بلانكو', 'فرنسا', 'fr'],
    ].map(([name, value, key]) => brandFact(name, value, key));
    const family = familyOf('brands', 'brand-country', facts);
    expect(family.status).toBe('active');
    expect(family.bank!.map(({ prompt }) => prompt)).toContain(
      'ماركة تيستا من أي دولة؟',
    );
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
});
