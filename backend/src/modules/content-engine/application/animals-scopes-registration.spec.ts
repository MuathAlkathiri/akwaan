import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import { planFamilyBank } from '../domain/family-bank';
import { AuthoringContextService } from './authoring-context.service';
import { CANONICAL_SCOPE_ALIASES } from './authoring-target-aliases';
import { QASSA_ATHAR_FAMILY_KEY } from '../domain/qassa-athar-authoring';

/**
 * The three Animals Scopes that passed Gate 1 on 2026-12-12 (owner):
 * «البحر» (`marine`), «الطيور» (`birds`) and `desert`, shown as «البادية».
 *
 * This pins what each can do: it resolves for the Shared Core and for the
 * Signature, which draws only its own family (D-138), its picture families answer exactly the animals the owner
 * approved, with the names `ANGLES.md` version 2 gives (less what the owner
 * or the coordinator refused), and its banks are the entries Families wrote,
 * each carrying the sources' own words. `wild` has its own spec
 * (`animals-world-registration.spec.ts`).
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
/**
 * A Scope's animals as Data handed them on. Since D-138 the played list is
 * published Content Items; these files are the reviewed source they were
 * written from.
 */
const animalsFile = (scopeKey: string) =>
  resolve(
    ROOT,
    `docs/content/scopes/animals/${scopeKey}/data/${scopeKey}-game-list.json`,
  );
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;

const SHARED_CORE = ['read-your-opponent', 'closest', 'bomb'] as const;

interface ScopeCase {
  scopeKey: 'marine' | 'birds' | 'desert';
  aliases: string[];
  pictures: string[];
  closeUps: string[];
  /** Names the owner or the coordinator refused for a picture answer. */
  refused: Record<string, string[]>;
  myths: string[];
  numbers: Array<[string, number]>;
  /** Text families added 2026-12-19 (D-142); `animals-researched-banks.spec.ts` pins them. */
  researched: string[];
  /** Ceiling-free open families added 2026-12-20 (fact-verified by engine). */
  openFamilies: string[];
}

const SHARED_OPEN_FAMILIES = [
  'animal-clue-card',
  'animal-photo-open',
  'body-superpowers',
  'which-animal-can',
  'life-cycle-numbers',
  'body-counts-open',
  'animal-colour-recall',
  // The owner's new families (2026-12-26).
  'weight-line',
  'strongest',
  'not-one-of-them',
  'other-names',
  'young-animal',
];

/** Dropped by the owner (2026-12-26). */
const DROPPED = [
  'myth-buster-open',
  'habitat-and-life',
  'natural-records-open',
  // Merged into `body-superpowers`: the same idea.
  'survival-and-defense',
];

const CASES: ScopeCase[] = [
  {
    scopeKey: 'marine',
    aliases: ['marine', 'بحرية', 'البحر'],
    pictures: [
      'الحوت',
      'الدلفين',
      'القرش',
      'الأخطبوط',
      'السلحفاة',
      'حصان البحر',
      'الفقمة',
      'قنديل البحر',
      'نجم البحر',
    ],
    closeUps: [
      'السلحفاة',
      'الأخطبوط',
      'الحوت',
      'الدلفين',
      'حصان البحر',
      'القرش',
    ],
    refused: {
      القرش: ['جرجور'],
      السلحفاة: ['حمسة'],
      'حصان البحر': ['فرس البحر'],
      الفقمة: ['عجل البحر'],
    },
    myths: [
      'sperm-whale-ambergris',
      'blue-whale-eats-krill',
      'dolphin-half-brain-sleep',
      'shark-teeth-replaced',
      'shark-cartilage-skeleton',
      'octopus-three-hearts',
      'octopus-blue-blood',
      'turtle-shell-is-bone',
      'sea-turtle-salt-tears',
      'sea-turtle-sand-temperature',
      'seahorse-male-pregnancy',
      'jellyfish-no-brain',
    ],
    numbers: [
      ['bottlenose-dolphin-gestation', 12],
      ['humpback-whale-gestation', 11],
      ['green-turtle-incubation-days', 60],
      ['leatherback-dive-depth', 1280],
      ['great-white-teeth', 300],
    ],
    researched: [
      'sea-body-numbers',
      'sea-limits',
      'sea-tricks',
      'sea-surprises',
    ],
    openFamilies: [...SHARED_OPEN_FAMILIES, 'animal-skin'],
  },
  {
    scopeKey: 'birds',
    aliases: ['birds', 'طيور', 'الطيور'],
    pictures: [
      'الصقر',
      'النسر',
      'البومة',
      'الطاووس',
      'النعامة',
      'البطريق',
      'الببغاء',
      'الحمامة',
      'الهدهد',
      'الفلامنجو',
      'الديك',
      'البطة',
      'الغراب',
      'نقّار الخشب',
      'النورس',
    ],
    closeUps: [
      'الطاووس',
      'الهدهد',
      'الفلامنجو',
      'الببغاء',
      'البومة',
      'الديك',
      'البطة',
      'الصقر',
      'النسر',
      'البطريق',
      'النعامة',
      'نقّار الخشب',
    ],
    refused: {
      الصقر: ['شاهين'],
      النسر: ['عقاب'],
      الببغاء: ['درّة', 'ماكاو', 'Macaw'],
      // Only «دجاجة» was approved (coordinator, 2026-12-12).
      الديك: ['دجاج'],
      الفلامنجو: ['نحّام'],
      البطة: ['خضاري', 'Mallard'],
    },
    myths: [
      'owl-head-270',
      'ostrich-head-in-nest',
      'ostrich-eye-vs-brain',
      'penguins-southern-half',
      'flamingo-ankle-not-knee',
      'pigeon-crop-milk',
      'parrot-two-toes-back',
      'peahen-no-train',
      'rooster-crows-any-time',
    ],
    numbers: [
      ['chicken-incubation', 21],
      ['bald-eagle-incubation', 35],
      ['barn-owl-incubation', 30],
      ['ostrich-top-speed', 70],
      ['ostrich-height-record', 2.7],
      ['emperor-penguin-deepest-recorded-dive', 564],
    ],
    researched: ['birds-numbers-close', 'birds-tricks', 'birds-stories'],
    openFamilies: [...SHARED_OPEN_FAMILIES, 'animal-arabic-names'],
  },
  {
    scopeKey: 'desert',
    aliases: ['desert', 'صحراوية', 'البادية', 'الصحراء'],
    pictures: [
      'الجمل',
      'المها',
      'الضب',
      'القنفذ',
      'العقرب',
      'الأفعى',
      'الأرنب',
      'الحصان',
      'الماعز',
      'الخروف',
      'الجراد',
    ],
    closeUps: ['الجمل', 'المها', 'الضب', 'القنفذ', 'العقرب', 'الأفعى'],
    refused: {
      الحصان: ['خيل', 'فرس'],
      الماعز: ['عنز', 'معز', 'تيس'],
      الخروف: ['نعجة', 'كبش'],
      المها: ['الوضيحي'],
      الجراد: ['جرادة', 'جندب'],
      الضب: ['ورل'],
    },
    myths: [
      'scorpion-uv-glow',
      'camel-three-eyelids',
      'sheep-lower-incisors-only',
      'horse-sleep-standing',
      'scorpion-live-birth-back',
      'snake-tongue-smell',
      'hare-leveret-born-furred',
    ],
    numbers: [
      ['horse-gestation', 11],
      ['sheep-gestation', 5],
      ['hare-gestation-days', 42],
      ['camel-top-speed-burst', 65],
    ],
    researched: [
      'desert-numbers',
      'desert-limits',
      'desert-tricks',
      'desert-truth',
    ],
    openFamilies: [
      ...SHARED_OPEN_FAMILIES,
      'animal-arabic-names',
      'animal-skin',
    ],
  },
];

/** A name as the matcher compares it: normalized, «ال» off every word. */
const bare = (name: string) =>
  normalizeAnswer(name)
    .split(' ')
    .map((word) => word.replace(/^ال(?=[؀-ۿ]{2})/u, ''))
    .join(' ');

describeIf('Animals Scopes past Gate 1 (2026-12-12)', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
    worlds: Record<string, { scopes: string[] }>;
  };
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const list = (scopeKey: string) =>
    (
      JSON.parse(readFileSync(animalsFile(scopeKey), 'utf8')) as {
        animals: Array<{
          nameAr: string;
          scopeId: string;
          aliasesAr: string[];
        }>;
      }
    ).animals;

  describe.each(CASES)('$scopeKey', (scope) => {
    const catalog = () =>
      service.resolveCanonicalFamiliesForScope({
        worldKey: 'animals',
        scopeKey: scope.scopeKey,
      });
    const family = (familyKey: string) => {
      const found = catalog().families.find((f) => f.familyKey === familyKey);
      expect(found).toBeDefined();
      return found!;
    };

    it('is registered with its own engine aliases', () => {
      expect(manifest.worlds.animals.scopes).toContain(scope.scopeKey);
      expect(CANONICAL_SCOPE_ALIASES[scope.scopeKey]).toEqual(scope.aliases);
    });

    it.each(SHARED_CORE)('resolves %s', (mechanicKey) => {
      const context = service.resolve(
        { mechanicKey, worldKey: 'animals', scopeKey: scope.scopeKey },
        { quiet: true },
      );
      expect(context.scopeKey).toBe(scope.scopeKey);
    });

    it('authors the Signature through its own family only', () => {
      const context = service.resolve(
        {
          mechanicKey: 'qassa-athar',
          worldKey: 'animals',
          scopeKey: scope.scopeKey,
        },
        { quiet: true },
      );
      expect(context.scopeKey).toBe(scope.scopeKey);
      for (const f of catalog().families)
        expect([f.familyKey, f.mechanicFit?.['qassa-athar']]).toEqual([
          f.familyKey,
          f.familyKey === QASSA_ATHAR_FAMILY_KEY ? 'EXCELLENT' : 'DO_NOT_FORCE',
        ]);
      for (const mechanicKey of SHARED_CORE)
        expect(family(QASSA_ATHAR_FAMILY_KEY).mechanicFit?.[mechanicKey]).toBe(
          'DO_NOT_FORCE',
        );
    });

    it('holds its active families and pauses the lookalike and the voice mimic', () => {
      expect(
        Object.fromEntries(
          catalog().families.map((f) => [f.familyKey, f.status]),
        ),
      ).toEqual({
        'animal-close-up': 'active',
        'animal-full-photo': 'active',
        'myth-or-fact': 'active',
        'animal-stat-estimate': 'active',
        'animal-lookalike': 'paused',
        // The rooster has a clear clip; the others wait for one.
        'animal-voice-mimic': scope.scopeKey === 'birds' ? 'active' : 'paused',
        'qassa-athar-animals': 'active',
        ...Object.fromEntries(scope.researched.map((key) => [key, 'active'])),
        ...Object.fromEntries(scope.openFamilies.map((key) => [key, 'active'])),
        ...Object.fromEntries(DROPPED.map((key) => [key, 'paused'])),
      });
      for (const f of catalog().families.filter((x) => x.status === 'paused'))
        expect(f.pausedReason).toBeTruthy();
    });

    describe('the picture families', () => {
      it('answer exactly the approved animals, a close-up only where a part is allowed', () => {
        const answers = (key: string) =>
          (family(key).answers ?? []).map((a) => a.answer).sort();
        expect(answers('animal-full-photo')).toEqual(
          [...scope.pictures].sort(),
        );
        expect(answers('animal-close-up')).toEqual([...scope.closeUps].sort());
        for (const key of ['animal-close-up', 'animal-full-photo'])
          expect(family(key).capacity).toBe(family(key).answers?.length);
        for (const entry of family('animal-close-up').answers ?? [])
          expect(entry.closeUpPart).toBeTruthy();
      });

      it('take real photographs found by a short English search', () => {
        for (const key of ['animal-close-up', 'animal-full-photo']) {
          const f = family(key);
          expect(f.imageAcquisition).toBe('retrieve');
          expect(f.photographOnly).toBe(true);
          for (const entry of f.answers ?? [])
            expect(entry.search).toMatch(/^[A-Z][A-Za-z]*(?: [A-Za-z]+)*$/);
        }
      });

      it('accept no name the owner or the coordinator refused', () => {
        for (const key of ['animal-close-up', 'animal-full-photo'])
          for (const entry of family(key).answers ?? []) {
            const refused = (scope.refused[entry.answer] ?? []).map(bare);
            const accepted = [entry.answer, ...entry.accepted].map(bare);
            for (const name of refused) expect(accepted).not.toContain(name);
          }
      });

      it('accept every alternative name the «خمّن المخفي» list gives', () => {
        const entries = family('animal-full-photo').answers ?? [];
        for (const animal of list(scope.scopeKey).filter(
          (a) => a.scopeId === scope.scopeKey,
        )) {
          const entry = entries.find((e) => e.answer === animal.nameAr);
          if (!entry) continue; // words-only (الهامور)
          const accepted = [entry.answer, ...entry.accepted].map(bare);
          for (const alias of animal.aliasesAr)
            expect([animal.nameAr, accepted]).toEqual([
              animal.nameAr,
              expect.arrayContaining([bare(alias)]),
            ]);
        }
      });

      it('share no accepted name between two answers', () => {
        for (const key of ['animal-close-up', 'animal-full-photo']) {
          const owner = new Map<string, string>();
          for (const entry of family(key).answers ?? [])
            for (const name of [entry.answer, ...entry.accepted].map(bare)) {
              expect([name, owner.get(name) ?? entry.answer]).toEqual([
                name,
                entry.answer,
              ]);
              owner.set(name, entry.answer);
            }
        }
      });
    });

    describe('the banks', () => {
      it('ask myths only from the entries Families wrote, each with its sources’ words', () => {
        const bank = family('myth-or-fact').bank ?? [];
        expect(bank.map((e) => e.key)).toEqual(scope.myths);
        expect(family('myth-or-fact').capacity).toBe(scope.myths.length);
        for (const entry of bank) {
          expect(entry.options).toHaveLength(4);
          expect(entry.reasons).toHaveLength(3);
          expect(entry.subject?.length).toBeGreaterThan(0);
          expect(entry.prompt).toBeTruthy();
          expect(entry.readings?.length).toBeGreaterThan(0);
          for (const reading of entry.readings ?? [])
            expect(reading.url).toMatch(/^https:\/\//);
        }
      });

      it('ask numbers only from the bank, each read from at least one source', () => {
        const bank = family('animal-stat-estimate').bank ?? [];
        expect(bank.map((e) => [e.key, e.correctValue])).toEqual(scope.numbers);
        expect(family('animal-stat-estimate').capacity).toBe(
          scope.numbers.length,
        );
        for (const entry of bank) {
          expect(entry.prompt).toContain('تقريب');
          expect(entry.readings?.length).toBeGreaterThan(0);
        }
      });

      it.each(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])(
        'plans a different bank entry for every slot of a three-question bank-backed batch (seed %s)',
        (seed) => {
          const bankCatalog = {
            ...catalog(),
            families: catalog().families.filter((f) => Boolean(f.bank?.length)),
          };
          for (const mechanicKey of ['closest', 'read-your-opponent']) {
            const slots = allocateCreativeSlots({
              worldKey: 'animals',
              scopeKey: scope.scopeKey,
              mechanicKey,
              count: 3,
              difficultyQuotas: { medium: 3 },
              catalog: bankCatalog,
              seed: `animals-${scope.scopeKey}-${mechanicKey}-${seed}`,
            }).slots;
            const { plans, unplanned } = planFamilyBank({
              families: catalog().families,
              slots,
              seed: `animals-${scope.scopeKey}-bank-${mechanicKey}-${seed}`,
            });
            expect(unplanned).toEqual([]);
            expect(
              new Set([...plans.values()].map((p) => p.entry.key)).size,
            ).toBe(3);
          }
        },
      );
    });
  });

  it('keeps the starfish myth out of the marine bank until Data marks it verified', () => {
    const bank =
      service
        .resolveCanonicalFamiliesForScope({
          worldKey: 'animals',
          scopeKey: 'marine',
        })
        .families.find((f) => f.familyKey === 'myth-or-fact')?.bank ?? [];
    expect(bank.map((e) => e.key)).not.toContain(
      'starfish-eats-with-stomach-out',
    );
  });
});
