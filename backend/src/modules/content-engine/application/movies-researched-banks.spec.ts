import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import { planFamilyBank } from '../domain/family-bank';
import { AuthoringContextService } from './authoring-context.service';

/**
 * The researched text banks of the four Movies Scopes (2026-12-20): moments,
 * reasons, rules and numbers a player remembers from watching. Each family is
 * its dataset in `content-sources/movies/` word for word, for one challenge.
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;
const MECHANICS = ['laqatha', 'bomb', 'read-your-opponent', 'closest'] as const;

/** scope -> family -> [challenge, number of questions]. */
const BANKS: Record<string, Record<string, [string, number]>> = {
  'movies-mix': {
    'mix-why': ['read-your-opponent', 27],
    'mix-moments': ['read-your-opponent', 12],
    'mix-rules': ['read-your-opponent', 10],
    'mix-numbers': ['closest', 23],
  },
  'disney-pixar': {
    'dp-why': ['read-your-opponent', 18],
    'dp-moments': ['read-your-opponent', 13],
    'dp-rules': ['read-your-opponent', 11],
    'dp-numbers': ['closest', 26],
  },
  superheroes: {
    'hero-why': ['read-your-opponent', 17],
    'hero-moments': ['read-your-opponent', 18],
    'hero-rules': ['read-your-opponent', 14],
    'hero-numbers': ['closest', 27],
  },
  fantasy: {
    'fan-why': ['read-your-opponent', 16],
    'fan-moments': ['read-your-opponent', 20],
    'fan-rules': ['read-your-opponent', 13],
    'fan-numbers': ['closest', 25],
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
      resolve(ROOT, `content-sources/movies/${scope}/${family}.json`),
      'utf8',
    ),
  ) as Dataset;
const site = (url: string) => {
  const host = new URL(url).hostname.replace(/^www\./, '');
  for (const one of ['wikipedia.org', 'fandom.com'])
    if (host.endsWith(one)) return one;
  return host;
};
/**
 * The slider shows its unit before anyone answers. Arabic uses the plural only
 * from 3 to 10, so «سنوات» on a 0 to 90 slider gives the range away: every unit
 * stays singular whatever the answer is. A new unit is added here, singular.
 */
const SINGULAR_UNITS = new Set([
  '%',
  'أخ',
  'أخ وأخت',
  'أسبوع',
  'أسير',
  'ألف دولار',
  'بلوك',
  'بيضة',
  'تجربة',
  'ثانية',
  'جرو',
  'حاملة',
  'خاتم',
  'خصم',
  'درجة',
  'دقيقة',
  'دولار',
  'دولة',
  'رجل',
  'رصاصة',
  'روح',
  'ساعة',
  'سجن',
  'سنة',
  'سيد',
  'شخص',
  'صندوق',
  'طريقة',
  'عنكبوت',
  'فأر',
  'فارس',
  'قارورة',
  'قبيلة',
  'قدم',
  'قزم',
  'قانون',
  'قطعة',
  'قيراط',
  'كلب',
  'لبس',
  'لورد',
  'ماخ',
  'مرة',
  'مسمار',
  'مقاتل',
  'مملكة',
  'ميل',
  'نجمة',
  'هدية',
  'يوم',
]);

const CASES = Object.entries(BANKS).flatMap(([scope, families]) =>
  Object.entries(families).map(
    ([family, [mechanic, count]]) => [scope, family, mechanic, count] as const,
  ),
);

describeIf('Movies researched banks (2026-12-20)', () => {
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const catalog = (scopeKey: string) =>
    service.resolveCanonicalFamiliesForScope({ worldKey: 'movies', scopeKey });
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
        // Read aloud and on a phone: no option mixes the two scripts.
        expect(row.options!.join('')).not.toMatch(/[A-Za-z]/);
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
        if (row.unit === '%') expect([min, max]).toEqual([0, 100]);
        expect(entry.correctValue).toBeGreaterThan(min);
        expect(entry.correctValue).toBeLessThan(max);
      }
    },
  );

  it.each(Object.keys(BANKS))(
    '%s writes every unit in the singular, so it says nothing about the answer',
    (scope) => {
      const rows = [...Object.keys(BANKS[scope]), 'held-single-origin'].flatMap(
        (file) => data(scope, file).rows,
      );
      const bank = catalog(scope).families.flatMap((f) =>
        f.familyKey in BANKS[scope] ? (f.bank ?? []) : [],
      );
      const units = [
        ...rows.map((r) => [r.key, r.unit]),
        ...bank.map((e) => [e.key, e.slider?.unit]),
      ].filter(([, unit]) => unit !== undefined);
      expect(units.length).toBeGreaterThan(0);
      expect(units.filter(([, unit]) => !SINGULAR_UNITS.has(unit!))).toEqual(
        [],
      );
    },
  );

  /** Owner, 2026-12-22: «قلباً وقالباً» alone was not recognised. */
  it.each(Object.keys(BANKS))(
    '%s names each film the way people say it, and knows both names',
    (scope) => {
      const rows = [...Object.keys(BANKS[scope]), 'held-single-origin'].flatMap(
        (file) => data(scope, file).rows,
      );
      const unknown = rows.flatMap((row) => {
        const pair =
          /«([^»]+)» \(([^)]*[A-Za-z][^)]*)\)/.exec(row.prompt) ??
          /([A-Z][A-Za-z0-9 -]*) \(«([^»]+)»\)/.exec(row.prompt);
        const subject = row.subject.map(normalizeAnswer);
        return (pair?.slice(1) ?? [])
          .filter(
            (name) => !subject.some((s) => s.includes(normalizeAnswer(name))),
          )
          .map((name) => [row.key, name]);
      });
      expect(unknown).toEqual([]);
      for (const { prompt } of rows) {
        // A full stop, or a number, at the edge of an English name jumps to
        // its other side in Arabic text unless a mark (U+200E) holds it.
        expect(prompt).not.toMatch(/[A-Za-z]\.[)»]/);
        expect(prompt).not.toMatch(/\(\d+ [A-Za-z]/);
        if (scope === 'movies-mix' || scope === 'superheroes')
          expect(prompt).not.toMatch(/«(?:إي تي|أفاتار)»|فيلم إنديانا جونز/);
      }
    },
  );

  /** Owner, 2026-12-26: one short sentence, and foreign titles in English. */
  it.each(CASES)('%s/%s asks in nine words at most', (scope, key) => {
    const long = data(scope, key).rows.filter(({ prompt }) => {
      const words = prompt.replace(/«[^»]*[A-Za-z][^»]*»/g, 'T').split(' ');
      return words.length > 9 || /[.،]/.test(words.join(' '));
    });
    expect(long.map((row) => row.prompt)).toEqual([]);
  });

  it('asks no question twice in the four Movies Scopes', () => {
    const prompts = Object.keys(BANKS).flatMap((scope) =>
      catalog(scope).families.flatMap((f) =>
        (f.bank ?? [])
          .filter((e) => e.prompt)
          .map((e) => normalizeAnswer(e.prompt!)),
      ),
    );
    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it('asks each film in one Scope, and lists it there', () => {
    const owner = new Map<string, string>();
    for (const scope of Object.keys(BANKS)) {
      const { films } = JSON.parse(
        /```akwaan-films\n([\s\S]*?)\n```/.exec(
          readFileSync(
            resolve(
              ROOT,
              `ai/.opencode/skills/worlds/movies/scopes/${scope}/KNOWLEDGE.md`,
            ),
            'utf8',
          ),
        )![1],
      ) as { films: string[] };
      for (const film of films) owner.set(film, scope);
    }
    for (const [scope, key] of CASES)
      for (const row of data(scope, key).rows)
        expect([row.key, row.subject.map((name) => owner.get(name))]).toEqual([
          row.key,
          expect.arrayContaining([scope]),
        ]);
  });

  describe.each(Object.keys(BANKS))('%s batches', (scope) => {
    it.each(['closest', 'read-your-opponent'])(
      'a %s batch of 10 holds every cap, spreads the films and keeps the older bank in the draw',
      (mechanicKey) => {
        const { families } = catalog(scope);
        const seen = new Set<string>();
        for (let i = 0; i < 12; i += 1) {
          const seed = `${scope}-${mechanicKey}-${i}`;
          const { slots } = allocateCreativeSlots({
            worldKey: 'movies',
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
          const films = [...plans.values()].map((p) => p.entry.subject![0]);
          // The older families that invent have slots too, so only these count.
          expect(new Set(films).size).toBe(films.length);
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
