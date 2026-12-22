import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
  computeFamilyCatalogDigest,
  parseFamilyBlock,
  validateFamilyCatalogParity,
} from './canonical-families';
import {
  allocateCreativeSlots,
  familyBankRoom,
} from './creative-slot-allocator';
import { planFamilyBank } from './family-bank';

const ROOT = resolve(__dirname, '../../../../..');
const MECHANICS = [
  'la-tahriqha',
  'read-your-opponent',
  'bomb',
  'closest',
] as const;
const SCOPES = ['restaurants-fast-food', 'sweets-coffee'] as const;
/**
 * The «من المنيو» banks (owner, 2026-12-22): Scope, family and its one
 * challenge. حلا وقهوة has no «مين أقرب» one: too few counts worth asking.
 */
const CASES = [
  ['restaurants-fast-food', 'menu-inside', 'read-your-opponent'],
  ['restaurants-fast-food', 'menu-count', 'closest'],
  ['sweets-coffee', 'menu-inside', 'read-your-opponent'],
] as const;

type Row = {
  key: string;
  template: string;
  difficulty: string;
  verdict: string;
  bank: boolean;
  checkedOn: string;
  subject: string[];
  prompt: string;
  options?: string[];
  reasons?: string[];
  value?: number;
  unit?: string;
  sources: { source: string; url: string; quote: string }[];
};
type Dataset = {
  sliders?: Record<string, { min: number; max: number; step: number }>;
  rows: Row[];
  withheld: { what: string; reason: string }[];
};

const load = (scope: string) => {
  const source = `ai/.opencode/skills/worlds/food/scopes/${scope}/KNOWLEDGE.md`;
  const text = readFileSync(resolve(ROOT, source), 'utf8');
  const families = parseFamilyBlock(text, source, {
    worldKey: 'food',
    scopeKey: scope,
  });
  return {
    text,
    catalog: {
      version: 1 as const,
      families,
      structuredSources: [source],
      digest: computeFamilyCatalogDigest(families),
      worldKey: 'food',
      scopeKey: scope,
    },
  };
};
const family = (scope: string, key: string) =>
  load(scope).catalog.families.find((entry) => entry.familyKey === key)!;
const dataset = (scope: string, key: string) =>
  JSON.parse(
    readFileSync(
      resolve(ROOT, `content-sources/food/${scope}/${key}.json`),
      'utf8',
    ),
  ) as Dataset;

describe('food «من المنيو» banks (owner, 2026-12-22)', () => {
  it.each(CASES)(
    '%s/%s is its dataset word for word, for %s only',
    (scope, key, mechanicKey) => {
      const set = dataset(scope, key);
      const entry = family(scope, key);
      const bank = entry.bank!;
      expect(entry.status).toBe('active');
      expect(entry.evidenceType).toBe('none');
      for (const mechanic of MECHANICS)
        expect(entry.mechanicFit?.[mechanic]).toBe(
          mechanic === mechanicKey ? 'EXCELLENT' : 'DO_NOT_FORCE',
        );
      expect(
        bank.map((e) => [
          e.key,
          e.variant,
          e.difficulty,
          e.subject,
          e.prompt,
          e.options,
          e.reasons,
          e.correctValue,
          e.readings,
        ]),
      ).toEqual(
        set.rows.map((row) => [
          row.key,
          row.template,
          row.difficulty,
          row.subject,
          row.prompt,
          row.options,
          row.reasons,
          row.value,
          row.sources,
        ]),
      );
      // The planner's room for the family is every row of its bank.
      expect(familyBankRoom(entry, mechanicKey)).toBe(set.rows.length);
      for (const variant of entry.variants!)
        expect(variant.capacity).toBe(
          bank.filter((e) => e.variant === variant.key).length,
        );
      for (const held of set.withheld) expect(held.reason).toBeTruthy();
      for (const row of set.rows) {
        expect([row.verdict, row.bank]).toEqual(['verified', true]);
        expect(row.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(row.prompt).not.toMatch(/[٠-٩]/);
        for (const reading of row.sources) {
          expect(reading.url).toMatch(/^https:/);
          expect(reading.quote).toBeTruthy();
        }
      }
    },
  );

  it.each(SCOPES)('%s lists its families in the human table too', (scope) => {
    // Without its row the whole Scope refuses to load (PARITY_DRIFT).
    const { text, catalog } = load(scope);
    const report = validateFamilyCatalogParity(catalog, [
      { slot: 'KNOWLEDGE.md', source: catalog.structuredSources[0], text },
    ]);
    expect(report.tablesFound).toBe(1);
    expect(report.drifts).toEqual([]);
  });

  it('asks no question twice, and never spells its own answer', () => {
    const rows = CASES.flatMap(([scope, key]) => dataset(scope, key).rows);
    expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length);
    expect(new Set(rows.map((row) => row.prompt)).size).toBe(rows.length);
    for (const row of rows.filter((r) => r.options)) {
      expect(new Set(row.options).size).toBe(4);
      expect(row.reasons).toHaveLength(3);
      expect(row.prompt).not.toContain(row.options![0]);
    }
  });

  it.each(CASES.filter(([, , mechanic]) => mechanic === 'closest'))(
    '%s keeps one slider, with every answer inside it',
    (scope) => {
      const set = dataset(scope, 'menu-count');
      family(scope, 'menu-count').bank!.forEach((entry, i) => {
        const row = set.rows[i];
        const { min, max, step } = set.sliders![row.template];
        expect(entry.slider).toEqual({ min, max, step, unit: row.unit });
        expect(entry.correctValue).toBeGreaterThan(min);
        expect(entry.correctValue).toBeLessThan(max);
      });
    },
  );

  it.each(CASES)(
    '%s draws %s for %s beside the families that generate today',
    (scope, key, mechanicKey) => {
      const { catalog } = load(scope);
      const drawn = new Set<string>();
      for (let i = 0; i < 12; i += 1) {
        const seed = `${scope}-${mechanicKey}-${i}`;
        const { slots } = allocateCreativeSlots({
          worldKey: 'food',
          scopeKey: scope,
          mechanicKey,
          count: 10,
          difficultyQuotas: { medium: 10 },
          catalog,
          seed,
        });
        expect(slots).toHaveLength(10);
        for (const slot of slots) drawn.add(slot.familyKey);
        const { unplanned } = planFamilyBank({
          families: catalog.families,
          slots,
          seed,
          mechanicKey,
        });
        expect(unplanned).toEqual([]);
      }
      expect(drawn).toContain(key);
      expect([...drawn].some((other) => other !== key)).toBe(true);
    },
  );
});
