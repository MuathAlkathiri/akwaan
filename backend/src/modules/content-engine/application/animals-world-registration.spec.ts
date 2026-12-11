import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import {
  familyModalityOf,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import {
  AuthoringContextService,
  AuthoringContextUnavailableError,
} from './authoring-context.service';
import {
  CANONICAL_SCOPE_ALIASES,
  CANONICAL_WORLD_ALIASES,
} from './authoring-target-aliases';

/**
 * The Animals World and its first Scope, savanna (owner, 2026-12-11).
 *
 * Six Scopes are approved by name; only savanna has passed Gate 1, so it is
 * the only one registered. This pins what savanna can do today: the World
 * resolves for the Shared Core, its Signature «خمّن المخفي» draws no family,
 * the six Gate 1 families stand at the status their data allows, and the
 * catalog's banks match the files Data handed on
 * (`docs/content/scopes/animals/savanna/data/`, DATA.md version 3).
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const KNOWLEDGE = resolve(
  ROOT,
  'ai/.opencode/skills/worlds/animals/scopes/savanna/KNOWLEDGE.md',
);
const DATA = resolve(ROOT, 'docs/content/scopes/animals/savanna/data');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;

const SHARED_CORE = ['read-your-opponent', 'closest', 'bomb'] as const;

describeIf('Animals World registration', () => {
  const manifest = existsSync(MANIFEST)
    ? (JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
        worlds: Record<string, { profile: string; scopes: string[] }>;
        mechanics: Record<string, unknown>;
      })
    : { worlds: {}, mechanics: {} };
  const animalScopes = manifest.worlds.animals?.scopes ?? [];
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const savanna = () =>
    service.resolveCanonicalFamiliesForScope({
      worldKey: 'animals',
      scopeKey: 'savanna',
    });
  const family = (familyKey: string) =>
    savanna().families.find((f) => f.familyKey === familyKey);
  const knowledge = () => readFileSync(KNOWLEDGE, 'utf8');
  const bank = (heading: string) => {
    const text = knowledge();
    const start = text.indexOf(`## بنك «${heading}»`);
    expect(start).toBeGreaterThan(-1);
    const end = text.indexOf('\n## ', start + 1);
    return text.slice(start, end === -1 ? undefined : end);
  };

  it('registers Animals with savanna as its only Scope', () => {
    expect(manifest.worlds.animals?.profile).toBe(
      'ai/.opencode/skills/worlds/animals/WORLD.md',
    );
    expect(animalScopes).toEqual(['savanna']);
  });

  it('gives the World and every Animals Scope an engine alias of its own key', () => {
    expect(CANONICAL_WORLD_ALIASES.animals).toEqual(
      expect.arrayContaining(['animals', 'الحيوانات', 'عالم الحيوانات']),
    );
    for (const scopeKey of animalScopes) {
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.[0]).toBe(scopeKey);
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.length).toBeGreaterThan(1);
    }
    expect(CANONICAL_SCOPE_ALIASES.savanna).toContain('السافانا');
  });

  it.each(SHARED_CORE)('resolves %s against savanna', (mechanicKey) => {
    const context = service.resolve(
      { mechanicKey, worldKey: 'animals', scopeKey: 'savanna' },
      { quiet: true },
    );
    expect(context.worldKey).toBe('animals');
    expect(context.scopeKey).toBe('savanna');
  });

  /**
   * «خمّن المخفي» (D-136) plays from code and the reviewed animal list; the
   * engine generates nothing for it. It is not an authoring mechanic, so a
   * request for it is refused rather than written from a family.
   */
  it('never authors the Signature', () => {
    expect(manifest.mechanics['qassa-athar']).toBeUndefined();
    expect(() =>
      service.resolve(
        {
          mechanicKey: 'qassa-athar',
          worldKey: 'animals',
          scopeKey: 'savanna',
        },
        { quiet: true },
      ),
    ).toThrow(AuthoringContextUnavailableError);
    for (const f of savanna().families) {
      expect([f.familyKey, f.mechanicFit?.['qassa-athar']]).toEqual([
        f.familyKey,
        'DO_NOT_FORCE',
      ]);
    }
  });

  /**
   * Gate 1 (owner, 2026-12-11): six families. Voice mimicry waits for someone
   * to listen to the clips; the two parked families are not in the catalog.
   */
  it('holds the six Gate 1 families at the status their data allows', () => {
    const statuses = Object.fromEntries(
      savanna().families.map((f) => [f.familyKey, f.status]),
    );
    expect(statuses).toEqual({
      'animal-close-up': 'active',
      'animal-full-photo': 'active',
      'animal-lookalike': 'active',
      'myth-or-fact': 'active',
      'animal-stat-estimate': 'active',
      'animal-voice-mimic': 'paused',
    });
    expect(family('animal-voice-mimic')?.pausedReason).toContain('سمع');
    for (const f of savanna().families.filter((x) => x.status === 'paused'))
      expect(f.pausedReason).toBeTruthy();
  });

  it('offers every Shared Core mechanic at least one active family', () => {
    for (const mechanicKey of SHARED_CORE) {
      const offered = savanna().families.filter(
        (f) =>
          f.status === 'active' &&
          ['EXCELLENT', 'GOOD'].includes(f.mechanicFit?.[mechanicKey] ?? ''),
      );
      expect({ mechanicKey, offered: offered.length > 0 }).toEqual({
        mechanicKey,
        offered: true,
      });
    }
  });

  /**
   * «الشبيه» (Data v3): only the animals with three sourced wrong options are
   * answers, each with exactly the three options the sheet recommends, and
   * the twins never meet in one question.
   */
  describe('the lookalike bank', () => {
    const sheet = JSON.parse(
      readFileSync(resolve(DATA, 'savanna-data-lookalikes.json'), 'utf8'),
    ) as {
      animals: Array<{
        answerAr: string;
        usableOptionCount: number;
        recommendedOptions: string[];
      }>;
    };
    const entries = () =>
      bank('الشبيه')
        .split(/\n(?=\d+\. \*\*)/)
        .slice(1)
        .map((entry) => ({
          answer: /^\d+\. \*\*(.+?)\*\*/.exec(entry)![1],
          options: [...entry.matchAll(/^ {3}- ([^:]+):/gm)]
            .map((m) => m[1].trim())
            .filter((name) => name !== 'ممنوع'),
        }));

    it('carries the animals with three sourced options, and only those', () => {
      const ready = sheet.animals.filter((a) => a.usableOptionCount >= 3);
      expect(entries().map((e) => e.answer)).toEqual(
        ready.map((a) => a.answerAr),
      );
      expect(entries()).toHaveLength(6);
      expect(family('animal-lookalike')?.capacity).toBe(ready.length);
      for (const short of sheet.animals.filter(
        (a) => a.usableOptionCount < 3,
      )) {
        expect(entries().map((e) => e.answer)).not.toContain(short.answerAr);
      }
    });

    it("gives each answer exactly the sheet's recommended options", () => {
      for (const entry of entries()) {
        const sheetEntry = sheet.animals.find(
          (a) => a.answerAr === entry.answer,
        )!;
        expect([entry.answer, entry.options]).toEqual([
          entry.answer,
          sheetEntry.recommendedOptions,
        ]);
      }
    });

    it('never puts a twin in the same question', () => {
      const twins: Array<[string, string]> = [
        ['الهارتبيست', 'التوبي'],
        ['السبرينغبوك', 'غزال طومسون'],
      ];
      for (const entry of entries()) {
        for (const [a, b] of twins) {
          const other = entry.answer === a ? b : entry.answer === b ? a : null;
          if (other) expect(entry.options).not.toContain(other);
        }
      }
      expect(family('animal-lookalike')?.description).toContain(
        'ممنوع التوأمان',
      );
    });
  });

  describe('the myth-or-fact bank', () => {
    const pool = JSON.parse(
      readFileSync(resolve(DATA, 'savanna-data-myths-v3.json'), 'utf8'),
    ) as { poolSize: number; distinctAnimals: number };

    it('holds the whole confirmed pool and no more', () => {
      const facts = bank('خرافة وإلا حقيقة').match(/^\d+\. \*\*/gm) ?? [];
      expect(facts).toHaveLength(pool.poolSize);
      expect(family('myth-or-fact')?.capacity).toBe(pool.poolSize);
    });

    it('uses the wording Data recorded', () => {
      const text = bank('خرافة وإلا حقيقة');
      // The cause of the elephant's not jumping is unstudied.
      expect(text).toContain('الفيل ما يقدر يقفز');
      expect(text).toContain('بدون سبب');
      // Brown spots until about three months, per ADW.
      expect(text).toContain('بقع بنية على فرو رمادي لين عمر 3 شهور');
      // The lioness fact carries no habitat qualifier.
      expect(text).toContain('بدون أي قيد مكان');
      // The calf stands; running with the herd is unconfirmed.
      expect(text).toContain('الوقوف بس');
      expect(text).toContain('«فرس النهر يقتل أكثر من الأسد»');
    });
  });

  describe('the estimate bank', () => {
    const months = JSON.parse(
      readFileSync(resolve(DATA, 'savanna-data-gestation-months.json'), 'utf8'),
    ) as {
      items: Array<{
        nameAr: string;
        roundedHalfMonth: number;
        status: string;
      }>;
    };
    const gestation = () => {
      const text = bank('قدّر رقم الحيوان');
      const start = text.indexOf('**مدة الحمل');
      return text.slice(start, text.indexOf('**الوزن', start));
    };

    it('asks gestation only of the seven known animals, at the rule value', () => {
      const known = [
        'الأسد',
        'الفهد',
        'غزال طومسون',
        'النو الأزرق',
        'الزرافة',
        'وحيد القرن الأبيض',
        'الفيل الأفريقي',
      ];
      const asked = gestation().split('محجوب:')[0];
      for (const nameAr of known) {
        const item = months.items.find((i) => i.nameAr === nameAr)!;
        expect(item.status).toBe('usable');
        expect(asked).toContain(`${nameAr} ${item.roundedHalfMonth}`);
      }
      expect(asked).toContain('وحيد القرن الأبيض 17.5');
    });

    it('withholds the spotted hyena and the aardwolf', () => {
      const [asked, withheld] = gestation().split('محجوب:');
      for (const nameAr of ['الضبع المرقط', 'ذئب الأرض']) {
        expect(asked).not.toContain(nameAr);
        expect(withheld).toContain(nameAr);
      }
    });

    /**
     * DATA v4 speed cross-check: only the hyena (60) and the hippo (30) agree
     * across sources. Thomson's gazelle (60 to 90) and the white rhino (40 in
     * ADW and zoos, 48 to 64 elsewhere) are withheld (review round 1).
     */
    it('asks top speed only of the hyena and the hippo', () => {
      const text = bank('قدّر رقم الحيوان');
      const start = text.indexOf('**أقصى سرعة');
      const speeds = text.slice(start, text.indexOf('\n\n', start));
      const [asked, withheld] = speeds.split('محجوب:');
      expect(asked).toContain('الضبع المرقط\n60');
      expect(asked).toContain('فرس النهر 30');
      for (const nameAr of ['غزال طومسون', 'وحيد القرن الأبيض']) {
        expect(asked).not.toContain(nameAr);
        expect(withheld).toContain(nameAr);
      }
    });

    it('counts seven gestations, eleven weights and two speeds', () => {
      expect(family('animal-stat-estimate')?.capacity).toBe(7 + 11 + 2);
    });

    /**
     * Round 1 drew two speeds and no gestation: gestation carried a 0.3 share
     * and weight none, so weight was in every draw and gestation in a third.
     * Gestation now has no share (always drawn) and speed the smallest.
     */
    it('lets gestation carry the family and keeps speed rare', () => {
      const shares = Object.fromEntries(
        (family('animal-stat-estimate')?.variants ?? []).map((v) => [
          v.key,
          v.share,
        ]),
      );
      expect(shares.gestation).toBeUndefined();
      expect(shares['top-speed']).toBeLessThan(shares.weight!);
    });
  });

  describe('the myth-or-fact options', () => {
    it('states the nested-or-near option rule and replaces the two flagged distractors', () => {
      const text = bank('خرافة وإلا حقيقة');
      expect(text).toContain('**قاعدة الخيارات:**');
      expect(text).toContain('درجة قريبة منه');
      expect(text).toContain('وردي');
      expect(text).toContain('ممنوع «بني داكن»');
      expect(text).toContain('«من النمل الأبيض والحشرات»');
      expect(text).toContain('ممنوع «من بقايا صيد الأسود»');
    });
  });

  /**
   * Review round 1: the full-photo batch carried no English names while the
   * close-up batch did, and a head portrait passed as "the whole body".
   */
  describe('the picture families', () => {
    it.each(['animal-close-up', 'animal-full-photo'])(
      '%s asks for English common names and states its framing in the alt text',
      (familyKey) => {
        const description = family(familyKey)?.description ?? '';
        expect(description).toContain('الاسم الإنجليزي الشائع');
        expect(description).toContain('altText');
        expect(description).toContain('بضوء النهار');
      },
    );

    it('lists an English common name for every savanna animal', () => {
      const list = JSON.parse(
        readFileSync(
          resolve(
            ROOT,
            'backend/src/modules/live-game-sessions/domain/qassa-athar-animals.json',
          ),
          'utf8',
        ),
      ) as { animals: Array<{ nameAr: string; scopeId: string }> };
      const text = knowledge();
      const start = text.indexOf('**الأسماء المقبولة في القنبلة');
      const names = text.slice(start, text.indexOf('\n- ', start + 1));
      const savannaAnimals = list.animals.filter(
        (a) => a.scopeId === 'savanna',
      );
      expect(savannaAnimals).toHaveLength(18);
      for (const { nameAr } of savannaAnimals)
        expect(names).toMatch(new RegExp(`${nameAr}: [A-Z]`));
    });
  });

  describe('the slot allocator', () => {
    const draw = (mechanicKey: string, count: number) =>
      allocateCreativeSlots({
        worldKey: 'animals',
        scopeKey: 'savanna',
        mechanicKey,
        count,
        difficultyQuotas: { medium: count },
        catalog: savanna(),
        seed: `animals-savanna-${mechanicKey}`,
      }).slots;

    it('draws القنبلة from the two picture families, each with a required picture', () => {
      const slots = draw('bomb', 4);
      expect(slots).toHaveLength(4);
      for (const slot of slots) {
        expect(['animal-close-up', 'animal-full-photo']).toContain(
          slot.familyKey,
        );
        expect(slot.imageAcquisition).toBe('retrieve');
        expect(
          resolveMediaRequirements({
            mechanicKey: 'bomb',
            familyModality: familyModalityOf({ assignedSlot: slot }),
          }).some((r) => r.mediaType === 'image' && r.required),
        ).toBe(true);
      }
    });

    it('draws اقرأ خصمك from the lookalike and the myths, the lookalike with a picture', () => {
      const slots = draw('read-your-opponent', 6);
      expect(slots).toHaveLength(6);
      const keys = new Set(slots.map((s) => s.familyKey));
      expect([...keys].sort()).toEqual(['animal-lookalike', 'myth-or-fact']);
      for (const slot of slots.filter(
        (s) => s.familyKey === 'animal-lookalike',
      )) {
        expect(slot.imageAcquisition).toBe('retrieve');
        expect(
          resolveMediaRequirements({
            mechanicKey: 'read-your-opponent',
            familyModality: familyModalityOf({ assignedSlot: slot }),
          }).some((r) => r.mediaType === 'image' && r.required),
        ).toBe(true);
      }
      for (const slot of slots.filter((s) => s.familyKey === 'myth-or-fact'))
        expect(slot.variantKey).toBe('fix-the-myth');
    });

    it('draws مين أقرب from the estimate only, on the numeric slider', () => {
      const slots = draw('closest', 4);
      expect(slots).toHaveLength(4);
      for (const slot of slots) {
        expect(slot.familyKey).toBe('animal-stat-estimate');
        expect(slot.closestSliderMode).toBe('numeric-range');
        expect(slot.variantKey).not.toBe('weight-ratio');
      }
    });

    it.each(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])(
      'puts gestation in every three-question مين أقرب batch, and speed at most once (seed %s)',
      (seed) => {
        const slots = allocateCreativeSlots({
          worldKey: 'animals',
          scopeKey: 'savanna',
          mechanicKey: 'closest',
          count: 3,
          difficultyQuotas: { medium: 3 },
          catalog: savanna(),
          seed: `animals-savanna-closest-${seed}`,
        }).slots;
        const variants = slots.map((s) => s.variantKey);
        expect(variants).toContain('gestation');
        expect(variants.filter((v) => v === 'top-speed').length).toBeLessThan(
          2,
        );
      },
    );
  });
});
