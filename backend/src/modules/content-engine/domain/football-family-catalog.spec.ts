import { readFileSync } from 'fs';
import { resolve } from 'path';
import { allocateCreativeSlots } from './creative-slot-allocator';
import {
  computeFamilyCatalogDigest,
  parseFamilyBlock,
  validateFamilyCatalogParity,
} from './canonical-families';
import { planFamilyBank } from './family-bank';

const ROOT = resolve(__dirname, '../../../../..');
const MECHANICS = ['top-5', 'read-your-opponent', 'bomb', 'closest'] as const;

type Source = { source: string; url: string; quote: string };
type Row = {
  key: string;
  template: string;
  verdict: string;
  bank: boolean;
  prompt: string;
  options?: string[];
  reasons?: string[];
  wrongOptions?: { option: string; basis: string; source?: Source }[];
  value?: number;
  unit?: string;
  sources: Source[];
};
type Dataset = {
  sliders?: Record<string, { min: number; max: number; step: number }>;
  rows: Row[];
  withheld: { what: string; reason: string }[];
};

/** The researched banks (owner, 2026-12-19): family and its one challenge. */
const SCOPES: Record<string, [string, 'read-your-opponent' | 'closest'][]> = {
  'world-cup': [
    ['cup-moments', 'read-your-opponent'],
    ['cup-arab', 'read-your-opponent'],
    ['cup-symbols', 'read-your-opponent'],
    ['cup-2026', 'read-your-opponent'],
    ['cup-numbers', 'closest'],
  ],
  'football-legends': [
    ['legend-moments', 'read-your-opponent'],
    ['legend-nicknames', 'read-your-opponent'],
    ['legend-gulf', 'read-your-opponent'],
    ['legend-numbers', 'closest'],
  ],
};
const CASES = Object.entries(SCOPES).flatMap(([scope, families]) =>
  families.map(([key, mechanic]) => [scope, key, mechanic] as const),
);

/** One draw per Scope and challenge. */
const DRAWS = Object.keys(SCOPES).flatMap((scope) =>
  (['read-your-opponent', 'closest'] as const).map(
    (mechanic) => [scope, mechanic] as const,
  ),
);

const load = (scope: string) => {
  const source = `ai/.opencode/skills/worlds/football/scopes/${scope}/KNOWLEDGE.md`;
  const families = parseFamilyBlock(
    readFileSync(resolve(ROOT, source), 'utf8'),
    source,
    { worldKey: 'football', scopeKey: scope },
  );
  return {
    source,
    version: 1 as const,
    families,
    structuredSources: [source],
    digest: computeFamilyCatalogDigest(families),
    worldKey: 'football',
    scopeKey: scope,
  };
};
const family = (scope: string, key: string) =>
  load(scope).families.find((entry) => entry.familyKey === key)!;
const dataset = (scope: string, key: string) =>
  JSON.parse(
    readFileSync(
      resolve(ROOT, `content-sources/football/${scope}/${key}.json`),
      'utf8',
    ),
  ) as Dataset;

/** Paused in the owner's review of every family (2026-12-26). */
const DROPPED = new Set(['football-legends/legend-numbers']);

describe('football researched banks (owner, 2026-12-19)', () => {
  const allocate = (
    scope: string,
    mechanicKey: string,
    count: number,
    seed: string,
    families = load(scope).families,
  ) =>
    allocateCreativeSlots({
      worldKey: 'football',
      scopeKey: scope,
      mechanicKey,
      count,
      difficultyQuotas: { medium: count },
      catalog: {
        ...load(scope),
        families,
        digest: computeFamilyCatalogDigest(families),
      },
      seed,
    }).slots;

  it.each(CASES)(
    '%s/%s is its dataset word for word, for %s only',
    (scope, key, mechanicKey) => {
      const set = dataset(scope, key);
      const rows = set.rows.filter(
        (row) => row.verdict === 'verified' && row.bank,
      );
      const entry = family(scope, key);
      const bank = entry.bank!;
      expect(rows).toHaveLength(set.rows.length);
      expect(entry.status).toBe(
        DROPPED.has(`${scope}/${key}`) ? 'paused' : 'active',
      );
      expect(entry.evidenceType).toBe('none');
      for (const mechanic of MECHANICS)
        expect(entry.mechanicFit?.[mechanic]).toBe(
          mechanic === mechanicKey ? 'EXCELLENT' : 'DO_NOT_FORCE',
        );
      expect(
        bank.map((e) => [e.key, e.variant, e.prompt, e.options ?? null]),
      ).toEqual(
        rows.map((row) => [
          row.key,
          row.template,
          row.prompt,
          row.options ?? null,
        ]),
      );
      // Every template counts its own entries and can be paused alone.
      for (const variant of entry.variants!)
        expect(variant.capacity).toBe(
          bank.filter((e) => e.variant === variant.key).length,
        );
      expect(set.withheld.length).toBeGreaterThan(0);
      for (const held of set.withheld) expect(held.reason).toBeTruthy();
      for (const row of rows) {
        expect(row.prompt).not.toMatch(/[٠-٩]/);
        expect(bank.find((e) => e.key === row.key)!.readings).toEqual(
          row.sources,
        );
        expect(
          new Set(row.sources.map((reading) => new URL(reading.url).host)).size,
        ).toBeGreaterThanOrEqual(2);
        for (const reading of row.sources) {
          expect(reading.url).toMatch(/^https:/);
          expect(reading.quote).toBeTruthy();
        }
      }
    },
  );

  it.each(Object.keys(SCOPES))(
    '%s lists every family in both human-readable tables too',
    (scope) => {
      // Without its row the whole Scope refuses to load (PARITY_DRIFT).
      const { source, ...catalog } = load(scope);
      const report = validateFamilyCatalogParity(
        catalog,
        ['KNOWLEDGE.md', 'SCOPE.md'].map((file) => {
          const path = source.replace('KNOWLEDGE.md', file);
          return {
            slot: file,
            source: path,
            text: readFileSync(resolve(ROOT, path), 'utf8'),
          };
        }),
      );
      expect(report.tablesFound).toBe(2);
      expect(report.drifts).toEqual([]);
      expect(report.authoritativeFamilyCount).toBe(catalog.families.length);
    },
  );

  it('asks no question twice, inside a Scope or across the two', () => {
    const prompts = Object.keys(SCOPES).flatMap((scope) =>
      load(scope).families.flatMap((f) =>
        (f.bank ?? []).map((entry) => entry.prompt),
      ),
    );
    expect(new Set(prompts).size).toBe(prompts.length);
    const keys = CASES.flatMap(([scope, key]) =>
      dataset(scope, key).rows.map((row) => row.key),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it.each(CASES.filter(([, , mechanic]) => mechanic !== 'closest'))(
    '%s/%s gives four options and says why each wrong one is wrong',
    (scope, key) => {
      for (const row of dataset(scope, key).rows) {
        expect(new Set(row.options).size).toBe(4);
        expect(row.reasons).toHaveLength(3);
        // The question never spells its own answer.
        expect(row.prompt).not.toContain(row.options![0]);
        expect(row.wrongOptions?.map((wrong) => wrong.option)).toEqual(
          row.options!.slice(1),
        );
        for (const wrong of row.wrongOptions!)
          if (wrong.basis === 'evidence')
            expect(wrong.source?.url).toMatch(/^https:/);
          else expect(wrong.basis).toBeTruthy();
      }
    },
  );

  it.each([
    ['world-cup', 'cup-numbers'],
    ['football-legends', 'legend-numbers'],
  ])(
    '%s/%s keeps one slider per template, with every answer inside its ends',
    (scope, key) => {
      const set = dataset(scope, key);
      for (const entry of family(scope, key).bank!) {
        const row = set.rows.find((r) => r.key === entry.key)!;
        const { min, max, step } = set.sliders![row.template];
        expect(entry.slider).toEqual({ min, max, step, unit: row.unit });
        expect(entry.correctValue).toBe(row.value);
        expect(entry.correctValue).toBeGreaterThan(min);
        expect(entry.correctValue).toBeLessThan(max);
      }
    },
  );

  it.each(DRAWS)(
    '%s draws the new banks for %s beside the families that generate today',
    (scope, mechanicKey) => {
      const added = SCOPES[scope]
        .filter(([, mechanic]) => mechanic === mechanicKey)
        .map(([key]) => key)
        .filter((key) => !DROPPED.has(`${scope}/${key}`));
      const { families } = load(scope);
      const drawn = new Set<string>();
      for (let i = 0; i < 12; i += 1) {
        const seed = `${scope}-${mechanicKey}-${i}`;
        const slots = allocate(scope, mechanicKey, 10, seed);
        expect(slots).toHaveLength(10);
        for (const slot of slots) drawn.add(slot.familyKey);
        // A capped template stops at its share of the batch.
        for (const key of added)
          for (const variant of family(scope, key).variants!)
            if (variant.batchShare !== undefined)
              expect(
                slots.filter(
                  (slot) =>
                    slot.familyKey === key && slot.variantKey === variant.key,
                ).length,
              ).toBeLessThanOrEqual(
                Math.max(1, Math.floor(10 * variant.batchShare)),
              );
        const { unplanned } = planFamilyBank({
          families,
          slots,
          seed,
          mechanicKey,
        });
        expect(unplanned).toEqual([]);
      }
      for (const key of added) expect(drawn).toContain(key);
      expect([...drawn].some((key) => !added.includes(key))).toBe(true);
    },
  );
});
