import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import { planFamilyBank } from '../domain/family-bank';
import { AuthoringContextService } from './authoring-context.service';

/**
 * The researched text banks of «البحر», «البادية» and «الطيور» (owner,
 * 2026-12-19, D-142): text questions may ask about more animals than the
 * Gate 1 lists, while the pictures keep theirs
 * (`animals-scopes-registration.spec.ts` pins those). Each family is its
 * dataset in `content-sources/animals/` word for word, for one challenge.
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;
const MECHANICS = [
  'qassa-athar',
  'bomb',
  'read-your-opponent',
  'closest',
] as const;

/** scope -> family -> [challenge, number of questions]. */
const BANKS: Record<string, Record<string, [string, number]>> = {
  marine: {
    'sea-body-numbers': ['closest', 24],
    'sea-limits': ['closest', 10],
    'sea-tricks': ['read-your-opponent', 24],
    'sea-surprises': ['read-your-opponent', 20],
  },
  desert: {
    'desert-numbers': ['closest', 15],
    'desert-limits': ['closest', 7],
    'desert-tricks': ['read-your-opponent', 22],
    'desert-truth': ['read-your-opponent', 13],
  },
  birds: {
    'birds-numbers-close': ['closest', 16],
    'birds-tricks': ['read-your-opponent', 26],
    'birds-stories': ['read-your-opponent', 11],
  },
};

interface Source {
  source: string;
  url: string;
  quote: string;
}
interface Row {
  key: string;
  template: string;
  prompt: string;
  subject: string[];
  options?: string[];
  reasons?: string[];
  wrongOptions?: { option: string; basis: string; source?: Source }[];
  value?: number;
  unit?: string;
  sources: Source[];
}
interface Dataset {
  sliders?: Record<string, { min: number; max: number; step: number }>;
  rows: Row[];
  withheld: { what: string; reason: string }[];
}

const data = (scope: string, family: string) =>
  JSON.parse(
    readFileSync(
      resolve(ROOT, `content-sources/animals/${scope}/${family}.json`),
      'utf8',
    ),
  ) as Dataset;
const site = (url: string) => {
  const host = new URL(url).hostname.replace(/^www\./, '');
  return host.endsWith('wikipedia.org') ? 'wikipedia.org' : host;
};
const CASES = Object.entries(BANKS).flatMap(([scope, families]) =>
  Object.entries(families).map(
    ([family, [mechanic, count]]) => [scope, family, mechanic, count] as const,
  ),
);

describeIf('Animals researched banks (owner, 2026-12-19, D-142)', () => {
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const catalog = (scopeKey: string) =>
    service.resolveCanonicalFamiliesForScope({ worldKey: 'animals', scopeKey });
  const family = (scope: string, key: string) =>
    catalog(scope).families.find((f) => f.familyKey === key)!;

  it.each(CASES)(
    '%s/%s is its dataset word for word, for %s only (%i questions)',
    (scope, key, mechanicKey, count) => {
      const set = data(scope, key);
      const f = family(scope, key);
      expect(f.status).toBe('active');
      expect(f.evidenceType).toBe('none');
      expect(f.imageAcquisition).toBeUndefined();
      for (const mechanic of MECHANICS)
        expect(f.mechanicFit?.[mechanic]).toBe(
          mechanic === mechanicKey ? 'EXCELLENT' : 'DO_NOT_FORCE',
        );
      expect(set.rows).toHaveLength(count);
      expect(
        f.bank!.map((e) => [
          e.key,
          e.variant,
          e.prompt,
          e.subject,
          e.options ?? null,
          e.correctValue ?? null,
          e.readings,
        ]),
      ).toEqual(
        set.rows.map((r) => [
          r.key,
          r.template,
          r.prompt,
          r.subject,
          r.options ?? null,
          r.value ?? null,
          r.sources,
        ]),
      );
      // Every template counts its own entries, so it can be paused alone.
      for (const variant of f.variants!)
        expect(variant.capacity).toBe(
          f.bank!.filter((e) => e.variant === variant.key).length,
        );
      for (const row of set.rows) {
        expect(row.prompt).not.toMatch(/[٠-٩]/);
        expect(
          new Set(row.sources.map((s) => site(s.url))).size,
        ).toBeGreaterThanOrEqual(2);
        for (const s of row.sources) expect(s.url).toMatch(/^https:/);
      }
      expect(set.withheld.length).toBeGreaterThan(0);
      for (const held of set.withheld) expect(held.reason).toBeTruthy();
    },
  );

  it.each(CASES.filter(([, , mechanic]) => mechanic === 'read-your-opponent'))(
    '%s/%s gives four options and says why each wrong one is wrong',
    (scope, key) => {
      for (const row of data(scope, key).rows) {
        expect(new Set(row.options).size).toBe(4);
        expect(row.reasons).toHaveLength(3);
        expect(row.prompt).not.toContain(row.options![0]);
        expect(row.wrongOptions?.map((w) => w.option)).toEqual(
          row.options!.slice(1),
        );
        for (const wrong of row.wrongOptions!)
          if (wrong.basis === 'evidence')
            expect(wrong.source?.url).toMatch(/^https:/);
          else expect(wrong.basis).toBeTruthy();
      }
    },
  );

  it.each(CASES.filter(([, , mechanic]) => mechanic === 'closest'))(
    '%s/%s keeps one slider per template, every answer inside its ends',
    (scope, key) => {
      const set = data(scope, key);
      for (const entry of family(scope, key).bank!) {
        const row = set.rows.find((r) => r.key === entry.key)!;
        const { min, max, step } = set.sliders![row.template];
        expect(entry.slider).toEqual({ min, max, step, unit: row.unit });
        expect(entry.correctValue).toBeGreaterThan(min);
        expect(entry.correctValue).toBeLessThan(max);
      }
    },
  );

  it('asks no question twice in the four animal Scopes', () => {
    const prompts = ['marine', 'desert', 'birds', 'wild'].flatMap((scope) =>
      catalog(scope).families.flatMap((f) =>
        // «مين الأثقل فيهم؟» is asked of many fours: the choices are part of it.
        (f.bank ?? []).map((e) =>
          normalizeAnswer(
            [e.prompt!, ...(e.options ? [...e.options].sort() : [])].join(' '),
          ),
        ),
      ),
    );
    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it('keeps each animal in one Scope', () => {
    const owner = new Map<string, string>();
    for (const [scope, key] of CASES)
      for (const row of data(scope, key).rows) {
        const name = row.subject[0];
        expect([name, owner.get(name) ?? scope]).toEqual([name, scope]);
        owner.set(name, scope);
      }
  });

  describe.each(Object.keys(BANKS))('%s batches', (scope) => {
    it.each(['closest', 'read-your-opponent'])(
      'a %s batch of 10 holds every cap, spreads the animals and keeps the older bank in the draw',
      (mechanicKey) => {
        const { families } = catalog(scope);
        const seen = new Set<string>();
        for (let i = 0; i < 12; i += 1) {
          const seed = `${scope}-${mechanicKey}-${i}`;
          const { slots } = allocateCreativeSlots({
            worldKey: 'animals',
            scopeKey: scope,
            mechanicKey,
            count: 10,
            difficultyQuotas: { medium: 10 },
            catalog: catalog(scope),
            seed,
          });
          expect(slots).toHaveLength(10);
          for (const f of families)
            for (const v of f.variants ?? [])
              if (v.batchShare)
                expect(
                  slots.filter(
                    (s) =>
                      s.familyKey === f.familyKey && s.variantKey === v.key,
                  ).length,
                ).toBeLessThanOrEqual(
                  Math.max(1, Math.ceil(v.batchShare * 10)),
                );
          const { plans, unplanned } = planFamilyBank({
            families,
            slots,
            seed,
            mechanicKey,
          });
          expect(unplanned).toEqual([]);
          const animals = [...plans.values()].map((p) => p.entry.subject![0]);
          expect(new Set(animals).size).toBeGreaterThanOrEqual(
            Math.min(7, Math.max(1, plans.size - 1)),
          );
          for (const s of slots) seen.add(s.familyKey!);
        }
        for (const f of families)
          if (
            f.status === 'active' &&
            f.mechanicFit?.[mechanicKey] === 'EXCELLENT'
          )
            expect(seen).toContain(f.familyKey);
      },
    );
  });
});
