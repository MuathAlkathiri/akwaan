import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import { catalogAcceptedAnswers } from '../domain/catalog-answers';
import { planFamilyBank } from '../domain/family-bank';
import {
  familyModalityOf,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import { qassaAtharPayloadProblems } from '../../live-game-sessions/domain/qassa-athar-content';
import { QASSA_ATHAR_FAMILY_KEY } from '../domain/qassa-athar-authoring';
import { AuthoringContextService } from './authoring-context.service';
import {
  CANONICAL_SCOPE_ALIASES,
  CANONICAL_WORLD_ALIASES,
} from './authoring-target-aliases';

/**
 * The Animals World and its first Scope, «حيوانات البر» (`wild`). marine,
 * birds and desert have their own spec (`animals-scopes-registration.spec.ts`).
 *
 * The owner replaced the savanna with it on 2026-12-11: well-known animals
 * with one common Arabic name. This pins what `wild` can do today: the World
 * resolves for the Shared Core and for its Signature «خمّن المخفي», which
 * draws only its own family (D-138: the engine proposes animals),
 * the families of ANGLES v1 stand at the status their data allows, and the
 * catalog's banks match the files Data handed on
 * (`docs/content/scopes/animals/wild/data/`, DATA.md version 1) with the
 * coordinator's rulings.
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const KNOWLEDGE = resolve(
  ROOT,
  'ai/.opencode/skills/worlds/animals/scopes/wild/KNOWLEDGE.md',
);
const DATA = resolve(ROOT, 'docs/content/scopes/animals/wild/data');
/**
 * The wild animals as Data handed them on. Since D-138 the played list is
 * published Content Items (moved by `qassa-athar-legacy-v4`); this file is the
 * reviewed source those items were written from.
 */
const ANIMALS_FILE = resolve(DATA, 'wild-game-list.json');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;

const SHARED_CORE = ['read-your-opponent', 'closest', 'bomb'] as const;

interface ListAnimal {
  id: string;
  nameAr: string;
  scopeId: string;
  values: Record<string, string | number>;
  aliasesAr: string[];
}

describeIf('Animals World registration', () => {
  const manifest = existsSync(MANIFEST)
    ? (JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
        worlds: Record<string, { profile: string; scopes: string[] }>;
        scopes: Record<string, unknown>;
        mechanics: Record<string, unknown>;
      })
    : { worlds: {}, scopes: {}, mechanics: {} };
  const animalScopes = manifest.worlds.animals?.scopes ?? [];
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const wild = () =>
    service.resolveCanonicalFamiliesForScope({
      worldKey: 'animals',
      scopeKey: 'wild',
    });
  const family = (familyKey: string) =>
    wild().families.find((f) => f.familyKey === familyKey);
  const knowledge = () => readFileSync(KNOWLEDGE, 'utf8');
  const bank = (heading: string) => {
    const text = knowledge();
    const start = text.indexOf(`## بنك «${heading}»`);
    expect(start).toBeGreaterThan(-1);
    const end = text.indexOf('\n## ', start + 1);
    return text.slice(start, end === -1 ? undefined : end);
  };
  const list = () =>
    (
      JSON.parse(readFileSync(ANIMALS_FILE, 'utf8')) as {
        animals: ListAnimal[];
      }
    ).animals.map((a) =>
      // Published as `gazelle` (coordinator ruling).
      a.id === 'dorcas-gazelle' ? { ...a, id: 'gazelle' } : a,
    );
  const data = <T>(file: string): T =>
    JSON.parse(readFileSync(resolve(DATA, file), 'utf8')) as T;

  it('registers Animals with wild, marine, birds and desert, and savanna nowhere', () => {
    expect(manifest.worlds.animals?.profile).toBe(
      'ai/.opencode/skills/worlds/animals/WORLD.md',
    );
    // marine, birds and desert passed Gate 1 on 2026-12-12 (owner).
    expect(animalScopes).toEqual(['birds', 'desert', 'marine', 'wild']);
    expect(manifest.scopes['animals/savanna']).toBeUndefined();
    expect(CANONICAL_SCOPE_ALIASES.savanna).toBeUndefined();
  });

  it('gives the World and every Animals Scope an engine alias of its own key', () => {
    expect(CANONICAL_WORLD_ALIASES.animals).toEqual(
      expect.arrayContaining(['animals', 'الحيوانات', 'عالم الحيوانات']),
    );
    for (const scopeKey of animalScopes) {
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.[0]).toBe(scopeKey);
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.length).toBeGreaterThan(1);
    }
    expect(CANONICAL_SCOPE_ALIASES.wild).toEqual([
      'wild',
      'برّية',
      'برية',
      'حيوانات البر',
      'البر',
    ]);
  });

  it.each(SHARED_CORE)('resolves %s against wild', (mechanicKey) => {
    const context = service.resolve(
      { mechanicKey, worldKey: 'animals', scopeKey: 'wild' },
      { quiet: true },
    );
    expect(context.worldKey).toBe('animals');
    expect(context.scopeKey).toBe('wild');
  });

  it('no longer resolves the retired savanna key', () => {
    expect(() =>
      service.resolve(
        { mechanicKey: 'bomb', worldKey: 'animals', scopeKey: 'savanna' },
        { quiet: true },
      ),
    ).toThrow();
  });

  /**
   * «خمّن المخفي» (D-138): every animal is one Content Item the engine
   * proposes through the Scope's one family for it; no other family is
   * drawn for it, and that family is drawn for nothing else.
   */
  it('authors the Signature through its own family only', () => {
    expect(manifest.mechanics['qassa-athar']).toMatchObject({
      category: 'SIGNATURE',
      boundWorld: 'animals',
      status: 'AUTHORABLE',
    });
    const context = service.resolve(
      { mechanicKey: 'qassa-athar', worldKey: 'animals', scopeKey: 'wild' },
      { quiet: true },
    );
    expect(context.scopeKey).toBe('wild');
    for (const f of wild().families) {
      expect([f.familyKey, f.mechanicFit?.['qassa-athar']]).toEqual([
        f.familyKey,
        f.familyKey === QASSA_ATHAR_FAMILY_KEY ? 'EXCELLENT' : 'DO_NOT_FORCE',
      ]);
    }
    for (const mechanicKey of SHARED_CORE)
      expect(family(QASSA_ATHAR_FAMILY_KEY)?.mechanicFit?.[mechanicKey]).toBe(
        'DO_NOT_FORCE',
      );
    expect(family(QASSA_ATHAR_FAMILY_KEY)).toMatchObject({
      status: 'active',
      answerModes: ['match'],
    });
  });

  it('plans every slot of a qassa-athar batch on its own family', () => {
    const slots = allocateCreativeSlots({
      worldKey: 'animals',
      scopeKey: 'wild',
      mechanicKey: 'qassa-athar',
      count: 5,
      difficultyQuotas: { medium: 5 },
      catalog: wild(),
      seed: 'animals-wild-qassa-athar',
    }).slots;
    expect(slots).toHaveLength(5);
    expect(new Set(slots.map((slot) => slot.familyKey))).toEqual(
      new Set([QASSA_ATHAR_FAMILY_KEY]),
    );
  });

  /**
   * ANGLES v1: four families recommended; the lookalike stays paused (no
   * pair meets the owner's rule) and voice mimicry is paused by the
   * coordinator.
   */
  it('holds the families at the status ANGLES v1 gives them', () => {
    const statuses = Object.fromEntries(
      wild().families.map((f) => [f.familyKey, f.status]),
    );
    expect(statuses).toEqual({
      'animal-close-up': 'active',
      'animal-full-photo': 'active',
      'myth-or-fact': 'active',
      'animal-stat-estimate': 'active',
      'animal-lookalike': 'paused',
      'animal-voice-mimic': 'paused',
      'qassa-athar-animals': 'active',
      'animal-clue-card': 'active',
      'animal-photo-open': 'active',
      'animal-arabic-names': 'active',
      'survival-and-defense': 'active',
      'body-superpowers': 'active',
      'which-animal-can': 'active',
      'myth-buster-open': 'paused',
      'habitat-and-life': 'paused',
      'natural-records-open': 'paused',
      'weight-line': 'active',
      strongest: 'active',
      'not-one-of-them': 'active',
      'other-names': 'active',
      'young-animal': 'active',
      'animal-skin': 'active',
      'life-cycle-numbers': 'active',
      'body-counts-open': 'active',
      'animal-colour-recall': 'active',
    });
    for (const f of wild().families.filter((x) => x.status === 'paused'))
      expect(f.pausedReason).toBeTruthy();
  });

  it('offers every Shared Core mechanic at least one active family', () => {
    for (const mechanicKey of SHARED_CORE) {
      const offered = wild().families.filter(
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

  describe('the «خمّن المخفي» list', () => {
    it('holds eighteen wild animals, each a payload the game accepts', () => {
      const listed = list().filter((a) => a.scopeId === 'wild');
      expect(listed).toHaveLength(18);
      for (const animal of listed)
        expect([
          animal.id,
          qassaAtharPayloadProblems({
            variant: 'qassa-athar-animal',
            animalId: animal.id,
            values: animal.values,
          }),
        ]).toEqual([animal.id, []]);
    });

    it('applies the coordinator rulings', () => {
      const byId = new Map(list().map((a) => [a.id, a]));
      for (const id of ['western-gorilla', 'chimpanzee', 'red-kangaroo'])
        expect(byId.get(id)?.values.legs).toBe(2);
      expect(byId.get('tiger')?.values.weightKg).toBe(257);
      expect(byId.get('african-bush-elephant')?.values.weightKg).toBe(4050);
      expect(byId.get('gazelle')).toMatchObject({
        nameAr: 'الغزال',
        values: { weightKg: 16.5, habitat: 'desert' },
      });
    });

    it('moves the tiger and the giant panda out of jungle and keeps no savanna Scope', () => {
      const animals = list();
      expect(animals.find((a) => a.id === 'tiger')?.scopeId).toBe('wild');
      expect(animals.find((a) => a.id === 'giant-panda')?.scopeId).toBe('wild');
      expect(animals.filter((a) => a.scopeId === 'savanna')).toEqual([]);
      expect(new Set(animals.map((a) => a.id)).size).toBe(animals.length);
    });
  });

  /**
   * Owner, 2026-12-11: a close-up and a full photo of one animal are two
   * bomb questions, never both in one bomb. The catalog opts in by giving
   * each picture family its own presentation.
   */
  describe('the picture families', () => {
    const PICTURE_ANSWERS = [
      'الأسد',
      'النمر',
      'الذئب',
      'الدب',
      'الثعلب',
      'الضبع',
      'الفيل',
      'الزرافة',
      'الحمار الوحشي',
      'وحيد القرن',
      'الغوريلا',
      'القرد',
      'الكنغر',
      'الباندا',
      'التمساح',
      'الغزال',
    ];
    const CLOSE_UP = [
      'الحمار الوحشي',
      'الزرافة',
      'النمر',
      'الأسد',
      'الفيل',
      'وحيد القرن',
      'الكنغر',
      'الباندا',
      'التمساح',
    ];

    it('declares its presentations', () => {
      expect(family('animal-skin')?.subjectPresentation).toBe('close-up');
      expect(family('animal-close-up')?.subjectPresentation).toBe('close-up');
      expect(family('animal-full-photo')?.subjectPresentation).toBe(
        'full-photo',
      );
      for (const f of wild().families.filter(
        (x) =>
          !['animal-close-up', 'animal-full-photo', 'animal-skin'].includes(
            x.familyKey,
          ),
      ))
        expect(f.subjectPresentation).toBeUndefined();
    });

    it('sizes the close-up to its nine animals and the full photo to all sixteen', () => {
      expect(family('animal-close-up')?.capacity).toBe(CLOSE_UP.length);
      expect(family('animal-full-photo')?.capacity).toBe(
        PICTURE_ANSWERS.length,
      );
      const listed = list()
        .filter((a) => a.scopeId === 'wild')
        .map((a) => a.nameAr);
      for (const nameAr of PICTURE_ANSWERS) expect(listed).toContain(nameAr);
    });

    it('gives no close-up to the seven whose every part has a second answer', () => {
      const description = family('animal-close-up')?.description ?? '';
      expect(description).toContain(
        'الذئب والدب والثعلب والضبع والغوريلا والقرد والغزال ما لهم لقطة مقرّبة أبدًا',
      );
    });

    it.each(['animal-close-up', 'animal-full-photo'])(
      '%s keeps the photo rules: daylight, framing in the alt text, no white tiger, no spotted cat',
      (familyKey) => {
        const description = family(familyKey)?.description ?? '';
        expect(description).toContain('بضوء النهار');
        expect(description).toContain('altText');
        expect(description).toContain('أبدًا مو نمر أبيض');
        expect(description).toContain('الاسم الإنجليزي الشائع');
      },
    );

    /**
     * Round 2: a likely generated giraffe passed, and a zebra head passed as
     * "neck stripes". Both picture families take photographs only; the two
     * close-up templates whose part must fill the frame say so.
     */
    it('takes real photographs only, and a detail for pattern and feature', () => {
      for (const familyKey of ['animal-close-up', 'animal-full-photo'])
        expect(family(familyKey)?.photographOnly).toBe(true);
      const framing = Object.fromEntries(
        (family('animal-close-up')?.variants ?? []).map((v) => [
          v.key,
          v.pictureFraming,
        ]),
      );
      expect(framing).toEqual({
        pattern: 'detail',
        feature: 'detail',
        'face-detail': undefined,
      });
      for (const v of family('animal-full-photo')?.variants ?? [])
        expect(v.pictureFraming).toBeUndefined();
    });

    it('asks for a short search phrase, not a framed description', () => {
      for (const familyKey of ['animal-close-up', 'animal-full-photo']) {
        const description = family(familyKey)?.description ?? '';
        expect(description).toContain('عبارة بحث قصيرة');
        expect(description).not.toContain('whole body in frame');
      }
    });

    it('names the species the owner ruled for each full photo', () => {
      const description = family('animal-full-photo')?.description ?? '';
      for (const phrase of [
        'دب بني بس',
        'ثعلب أحمر',
        'ضبع مرقط',
        'القرد (شمبانزي)',
        'من جنس Gazella',
        'ما فيه قط منقّط جواب صورة',
      ])
        expect(description).toContain(phrase);
    });

    describe('accepted names', () => {
      const names = () => {
        const text = knowledge();
        const start = text.indexOf('**الأسماء المقبولة في القنبلة');
        return text.slice(start, text.indexOf('**ما ينقبل أبدًا', start));
      };
      const line = (nameAr: string) =>
        names()
          .split('\n')
          .find((l) => l.startsWith(`- ${nameAr}:`)) ?? '';

      it('lists an English common name for every picture answer', () => {
        for (const nameAr of PICTURE_ANSWERS)
          expect(line(nameAr)).toMatch(new RegExp(`^- ${nameAr}: [A-Z]`));
      });

      it('accepts the owner’s dialect names', () => {
        expect(line('الذئب')).toContain('ذيب');
        expect(line('الثعلب')).toContain('الحصني');
        expect(line('النمر')).toContain('ببر');
        expect(line('النمر')).toContain('تايقر');
      });

      it('accepts every alternative name the list gives', () => {
        for (const animal of list().filter((a) => a.scopeId === 'wild'))
          for (const alias of animal.aliasesAr)
            if (PICTURE_ANSWERS.includes(animal.nameAr))
              expect([animal.nameAr, line(animal.nameAr)]).toEqual([
                animal.nameAr,
                expect.stringContaining(alias),
              ]);
      });

      /**
       * Round 2: the model left out «ذيب», «دب الباندا» and four of the
       * kangaroo's names. The engine now writes them from `answers`, so
       * `answers` must be the prose line, name for name.
       */
      it.each(['animal-close-up', 'animal-full-photo'])(
        '%s lists every answer with exactly the names of its line',
        (familyKey) => {
          const entries = family(familyKey)?.answers ?? [];
          expect(entries).toHaveLength(family(familyKey)!.capacity!);
          for (const entry of entries) {
            const [english, arabic] = line(entry.answer)
              .replace(`- ${entry.answer}: `, '')
              .split(' · ');
            const listed = [...arabic.split('، '), ...english.split(', ')].map(
              (name) => name.trim(),
            );
            expect([entry.answer, [...entry.accepted].sort()]).toEqual([
              entry.answer,
              [...listed].sort(),
            ]);
            expect(entry.search).toMatch(/^[A-Z][a-z]+(?: [a-z]+)*$/);
          }
          const answers = entries.map((e) => e.answer);
          if (familyKey === 'animal-close-up')
            expect([...answers].sort()).toEqual([...CLOSE_UP].sort());
          else expect([...answers].sort()).toEqual([...PICTURE_ANSWERS].sort());
        },
      );

      it('accepts «ذيب», «دب الباندا» and every kangaroo name in the engine’s list', () => {
        const names = (familyKey: string, answer: string) =>
          catalogAcceptedAnswers(
            family(familyKey)!.answers!.find((e) => e.answer === answer)!,
          );
        expect(names('animal-full-photo', 'الذئب')).toEqual(
          expect.arrayContaining(['ذيب', 'الذيب', 'الذئب الرمادي']),
        );
        expect(names('animal-close-up', 'الباندا')).toContain('دب الباندا');
        expect(names('animal-full-photo', 'الكنغر')).toEqual(
          expect.arrayContaining([
            'كنغارو',
            'الكانجارو',
            'الكنغر الأحمر',
            'Kangaroo',
          ]),
        );
      });

      it('marks the catalog’s very easy pictures, and only those', () => {
        const veryEasy = (familyKey: string) =>
          Object.fromEntries(
            (family(familyKey)?.answers ?? [])
              .filter((e) => e.veryEasy?.length)
              .map((e) => [e.answer, e.veryEasy]),
          );
        expect(veryEasy('animal-close-up')).toEqual({
          'الحمار الوحشي': ['pattern'],
          الباندا: ['face-detail'],
          الفيل: ['feature'],
        });
        expect(veryEasy('animal-full-photo')).toEqual({
          الأسد: ['adult'],
          الفيل: ['adult'],
          الزرافة: ['adult'],
          'الحمار الوحشي': ['adult'],
          الباندا: ['adult'],
          الغوريلا: ['adult'],
        });
      });

      it('accepts no «Alligator» for the crocodile (review, round 3)', () => {
        expect(line('التمساح')).not.toContain('Alligator');
        for (const familyKey of ['animal-close-up', 'animal-full-photo'])
          expect(
            catalogAcceptedAnswers(
              family(familyKey)!.answers!.find((e) => e.answer === 'التمساح')!,
            ),
          ).not.toContain('Alligator');
      });

      it('names the part every close-up must show, the horn for the rhino (round 3)', () => {
        const parts = Object.fromEntries(
          (family('animal-close-up')?.answers ?? []).map((e) => [
            e.answer,
            e.closeUpPart,
          ]),
        );
        expect(parts['وحيد القرن']).toBe('the horn on the snout');
        for (const answer of CLOSE_UP) expect(parts[answer]).toBeTruthy();
        expect(
          (family('animal-full-photo')?.answers ?? []).some(
            (e) => e.closeUpPart,
          ),
        ).toBe(false);
      });

      it('holds the very easy standing photo to one per batch of three', () => {
        const adult = family('animal-full-photo')?.variants?.find(
          (v) => v.key === 'adult',
        );
        expect(adult?.batchShare).toBe(0.34);
        expect(
          family('animal-full-photo')?.variants?.find(
            (v) => v.key === 'in-action',
          )?.batchShare,
        ).toBeUndefined();
      });

      it('refuses «قرد» for the gorilla and leaves the rhino’s old names to the owner', () => {
        expect(line('الغوريلا')).not.toMatch(/قرد|شمبانزي/);
        expect(line('وحيد القرن')).not.toMatch(/الخرتيت|الكركدن/);
        expect(line('الأسد')).not.toContain('سبع');
        expect(line('القرد')).not.toContain('سعدان');
        expect(line('الغزال')).not.toContain('ريم');
      });
    });
  });

  describe('the myth-or-fact bank', () => {
    const pool = data<{
      items: Array<{
        id: string;
        status: string;
        sources: Array<{ url: string; wording: string }>;
      }>;
    }>('wild-data-myths.json');
    const entries = () => family('myth-or-fact')?.bank ?? [];
    /** Families, ANGLES §ن2.3: the bank's entries and the data each reads. */
    const SOURCE: Record<string, string> = {
      'lion-lionesses-hunt': 'mf-lioness-hunt',
      'zebra-black-skin': 'mf-zebra-skin-white',
      'hyena-hunts-its-food': 'mf-hyena-scavenger',
      'giraffe-seven-neck-vertebrae': 'mf-giraffe-7-vertebrae',
      'white-rhino-skin-colour': 'mf-white-rhino-colour',
      'rhino-horn-keratin': 'mf-rhino-horn-bone',
      'tiger-seeks-water': 'mf-tiger-swim',
      'kangaroo-newborn-size': 'mf-kangaroo-newborn',
      'crocodile-fixed-tongue': 'mf-croc-tongue',
    };

    it('holds the nine entries of Families’ version 2, the gorilla out', () => {
      expect(entries().map((e) => e.key)).toEqual(Object.keys(SOURCE));
      expect(family('myth-or-fact')?.capacity).toBe(9);
      const facts = bank('خرافة وإلا حقيقة').match(/^\d+\. \*\*/gm) ?? [];
      expect(facts).toHaveLength(9);
      expect(family('myth-or-fact')?.description).toContain('9 حقايق');
    });

    it('keeps the option rule, the zebra’s «رمادي فاتح» and the hyena-cats fact out', () => {
      const text = bank('خرافة وإلا حقيقة');
      const [asked, rawWithheld] = text.split('**محجوب');
      const withheld = rawWithheld.replace(/\s+/g, ' ');
      expect(text).toContain('**قاعدة الخيارات:**');
      expect(text).toContain('ممنوع «بني داكن»');
      expect(text).toContain('ممنوع «من بقايا صيد الأسود»');
      expect(text).toContain('بدون أي قيد مكان');
      expect(asked).not.toContain('**الغوريلا');
      expect(withheld).toContain('الغوريلا البرية');
      expect(withheld).toContain('الضبع أقرب للقطط');
      expect(withheld).toContain('الباندا العملاقة من عيلة الدببة');
      const byKey = Object.fromEntries(entries().map((e) => [e.key, e]));
      expect(byKey['zebra-black-skin'].options).toEqual([
        'أسود',
        'أبيض',
        'وردي',
        'رمادي فاتح',
      ]);
      expect(byKey['hyena-hunts-its-food'].prompt).toBe(
        'أغلب أكل الضبع المرقط من وين؟',
      );
      expect(byKey['hyena-hunts-its-food'].options).not.toContain(
        'من بقايا صيد الأسود',
      );
      expect(byKey['giraffe-seven-neck-vertebrae'].options).not.toContain('8');
      expect(entries().some((e) => /باندا|غوريلا/.test(e.brief))).toBe(false);
    });

    /**
     * Round 3: the gorilla question was saved with a hyena concept and hyena
     * claims. Every entry names its subject, and its claims are the data's
     * own quotes, word for word.
     */
    it('gives every entry a subject, four options, its reasons and the data’s quotes', () => {
      for (const entry of entries()) {
        expect(entry.prompt).toBeTruthy();
        expect(entry.options).toHaveLength(4);
        expect(entry.subject?.length).toBeGreaterThan(0);
        const item = pool.items.find((i) => i.id === SOURCE[entry.key])!;
        expect(item.status).toBe('verified');
        expect(entry.readings?.map((r) => [r.url, r.quote])).toEqual(
          item.sources.map((s) => [s.url, s.wording]),
        );
        if (entry.key !== 'zebra-black-skin')
          expect(entry.reasons).toHaveLength(3);
      }
    });
  });

  describe('the estimate bank', () => {
    const section = (heading: string) => {
      const text = bank('قدّر رقم الحيوان');
      const start = text.indexOf(`**${heading}`);
      expect(start).toBeGreaterThan(-1);
      return text.slice(start, text.indexOf('\n\n', start)).replace(/\n/g, ' ');
    };
    const LABEL: Record<string, string> = {
      lion: 'الأسد',
      tiger: 'النمر',
      'gray-wolf': 'الذئب',
      'spotted-hyena': 'الضبع المرقط',
      'african-bush-elephant': 'الفيل الأفريقي',
      giraffe: 'الزرافة',
      'plains-zebra': 'الحمار الوحشي',
      'white-rhinoceros': 'وحيد القرن الأبيض',
      'western-gorilla': 'الغوريلا',
      chimpanzee: 'الشمبانزي',
      cheetah: 'الفهد',
      hippopotamus: 'فرس النهر',
      'giant-panda': 'الباندا العملاقة',
      'red-fox': 'الثعلب الأحمر',
      'red-kangaroo': 'الكنغر الأحمر',
    };

    /**
     * Coordinator ruling, round 3: a number is usable only when a source
     * states it and no reputable source differs by more than ~10%. A midpoint
     * between two sources, or of a range, is a figure nobody states.
     */
    const GESTATION = [
      'lion',
      'tiger',
      'gray-wolf',
      'spotted-hyena',
      'african-bush-elephant',
      'giraffe',
      'white-rhinoceros',
      'western-gorilla',
      'chimpanzee',
      'cheetah',
      'hippopotamus',
      'red-kangaroo',
    ];
    const SPEED = ['spotted-hyena', 'giraffe'];
    const entries = () => family('animal-stat-estimate')?.bank ?? [];

    it('asks gestation of the twelve the coordinator ruled usable, the zebra withheld', () => {
      const [asked, withheld] = section('مدة الحمل').split('محجوب:');
      for (const id of GESTATION.filter((id) => id !== 'red-kangaroo'))
        expect(asked).toContain(
          `${LABEL[id]} ${entries().find((e) => e.key === `${id}-gestation`)!.correctValue}`,
        );
      // Coordinator: the kangaroo in days.
      expect(asked).toContain('الكنغر **33 يوم**');
      expect(asked).not.toContain('الحمار الوحشي');
      expect(withheld).toContain('الحمار الوحشي');
      expect(
        family('animal-stat-estimate')?.variants?.find(
          (v) => v.key === 'gestation',
        )?.brief,
      ).toContain('0 إلى 100 يوم');
    });

    it('withholds the bear, the panda, the fox, the crocodile and the gazelle', () => {
      const [asked, withheld] = section('مدة الحمل').split('محجوب:');
      for (const nameAr of ['الدب', 'الباندا', 'الثعلب', 'التمساح', 'الغزال']) {
        expect(asked).not.toContain(nameAr);
        expect(withheld).toContain(nameAr);
      }
      expect(family('animal-stat-estimate')?.description).toContain(
        'أي رقم عن الغزال',
      );
    });

    it('withholds every weight and pauses the weight template', () => {
      const [asked, withheld] = section('الوزن').split('محجوب:');
      expect(asked).toContain('(0)');
      for (const nameAr of [
        'الأسد',
        'الضبع المرقط',
        'الباندا العملاقة',
        'فرس النهر',
      ])
        expect(withheld).toContain(nameAr);
      expect(
        family('animal-stat-estimate')?.variants?.find(
          (v) => v.key === 'weight',
        ),
      ).toMatchObject({ status: 'paused' });
      expect(entries().some((e) => e.variant === 'weight')).toBe(false);
    });

    it('asks top speed of the hyena and the giraffe only; wolf, fox, kangaroo and cheetah withheld', () => {
      const [asked, withheld] = section('أقصى سرعة').split('محجوب:');
      for (const id of SPEED) expect(asked).toContain(`${LABEL[id]} 60`);
      for (const nameAr of ['الذئب', 'الثعلب', 'الكنغر', 'الفهد']) {
        expect(asked).not.toContain(nameAr);
        expect(withheld).toContain(nameAr);
      }
      expect(asked).not.toContain('62');
    });

    it('counts twelve gestations and two speeds', () => {
      expect(family('animal-stat-estimate')?.capacity).toBe(12 + 2);
    });

    /**
     * Round 2 drew two gestations and no speed; round 3 ruled gestation the
     * family's core: a batch of three is two gestations and one speed, the
     * speed template held to its share and drawn after gestation.
     */
    it('keeps gestation open and holds speed to a third of the batch', () => {
      const variants = family('animal-stat-estimate')?.variants ?? [];
      expect(variants.map((v) => v.key)).toEqual([
        'gestation',
        'weight',
        'top-speed',
      ]);
      expect(variants.find((v) => v.key === 'gestation')?.batchShare).toBe(
        undefined,
      );
      expect(variants.find((v) => v.key === 'top-speed')?.batchShare).toBe(
        0.34,
      );
      for (const v of variants) expect(v.share).toBeUndefined();
    });

    describe('the bank the engine draws from', () => {
      it('holds exactly the ruled entries, each with its number in the prose', () => {
        expect(
          entries()
            .map((e) => e.key)
            .sort(),
        ).toEqual(
          [
            ...GESTATION.map((id) => `${id}-gestation`),
            ...SPEED.map((id) => `${id}-top-speed`),
          ].sort(),
        );
        expect(entries()).toHaveLength(
          family('animal-stat-estimate')!.capacity!,
        );
        for (const id of SPEED)
          expect(
            entries().find((e) => e.key === `${id}-top-speed`)?.correctValue,
          ).toBe(60);
      });

      /**
       * Round 3: the kangaroo's 62 was sent to the fact check as «commonly
       * cited as about 62 km/h (ADW and San Diego Zoo)», which no page says.
       * Each number now carries the sources' own words, and they are what
       * the fact check reads; every reading is within 10% of the number.
       */
      it('carries at least two source readings per number, each within 10%', () => {
        const readings = data<{
          animals: Array<{
            id: string;
            needs: Record<
              string,
              {
                readings?: Array<{
                  url: string;
                  wording: string;
                  value: number | null;
                }>;
              }
            >;
          }>;
        }>('wild-data-stats.json');
        for (const entry of entries()) {
          expect(entry.readings!.length).toBeGreaterThanOrEqual(2);
          const id = entry.key.replace(/-(gestation|top-speed)$/, '');
          const measure = entry.variant === 'gestation' ? 'gestation' : 'speed';
          const recorded =
            readings.animals.find((a) => a.id === id)!.needs[measure]
              .readings ?? [];
          for (const reading of entry.readings!) {
            const row = recorded.find(
              (r) => r.url === reading.url && r.wording === reading.quote,
            );
            expect([entry.key, row]).toEqual([entry.key, expect.anything()]);
            if (id !== 'red-kangaroo')
              expect(
                Math.abs(row!.value! - entry.correctValue!) /
                  entry.correctValue!,
              ).toBeLessThanOrEqual(0.1);
          }
          expect(entry.subject?.length).toBeGreaterThan(0);
        }
      });

      it('gives every question its wording, «تقريبًا» included, and the kangaroo the short one', () => {
        for (const entry of entries())
          expect(entry.prompt).toMatch(/تقريبًا؟$/);
        expect(
          entries().find((e) => e.key === 'red-kangaroo-gestation'),
        ).toMatchObject({
          prompt: 'كم يوم تحمل أنثى الكنغر تقريبًا؟',
          slider: { min: 0, max: 100, step: 1, unit: 'يوم' },
        });
      });

      it('uses the sliders the bank names', () => {
        for (const entry of entries().filter((e) => e.variant === 'gestation'))
          if (entry.key !== 'red-kangaroo-gestation')
            expect(entry.slider).toEqual({
              min: 0,
              max: 24,
              step: 0.5,
              unit: 'شهر',
            });
        for (const entry of entries().filter((e) => e.variant === 'top-speed'))
          expect(entry.slider).toMatchObject({ min: 0, max: 120, step: 1 });
      });
    });
  });

  describe('the slot allocator', () => {
    const draw = (mechanicKey: string, count: number, seed = mechanicKey) =>
      allocateCreativeSlots({
        worldKey: 'animals',
        scopeKey: 'wild',
        mechanicKey,
        count,
        difficultyQuotas: { medium: count },
        catalog: wild(),
        seed: `animals-wild-${seed}`,
      }).slots;

    it('draws القنبلة from the active bomb families with valid media rules', () => {
      const slots = draw('bomb', 5);
      expect(slots).toHaveLength(5);
      for (const slot of slots) {
        expect([
          'animal-close-up',
          'animal-full-photo',
          'animal-photo-open',
          'animal-clue-card',
          'animal-arabic-names',
          'young-animal',
          'animal-skin',
        ]).toContain(slot.familyKey);
        if (
          !['animal-clue-card', 'animal-arabic-names'].includes(
            slot.familyKey ?? '',
          )
        ) {
          expect(slot.imageAcquisition).toBe('retrieve');
          expect(
            resolveMediaRequirements({
              mechanicKey: 'bomb',
              familyModality: familyModalityOf({ assignedSlot: slot }),
            }).some((r) => r.mediaType === 'image' && r.required),
          ).toBe(true);
        }
        expect(['partly-hidden', 'unusual-view']).not.toContain(
          slot.variantKey,
        );
      }
    });

    it('draws اقرأ خصمك beyond the 9-entry myth bank using the open families', () => {
      const slots = draw('read-your-opponent', 15);
      expect(slots).toHaveLength(15);
      for (const slot of slots) {
        expect([
          'myth-or-fact',
          'survival-and-defense',
          'body-superpowers',
          'which-animal-can',
          'strongest',
          'not-one-of-them',
          'other-names',
        ]).toContain(slot.familyKey);
      }
    });

    it('draws مين أقرب from the estimate, colour-hue, and open number families', () => {
      const slots = draw('closest', 8);
      expect(slots).toHaveLength(8);
      for (const slot of slots) {
        expect([
          'animal-stat-estimate',
          'animal-colour-recall',
          'weight-line',
          'life-cycle-numbers',
          'body-counts-open',
        ]).toContain(slot.familyKey);
        expect(slot.closestSliderMode).toBe(
          slot.familyKey === 'animal-colour-recall'
            ? 'colour-hue'
            : slot.familyKey === 'weight-line'
              ? 'between-anchors'
              : 'numeric-range',
        );
      }
    });

    it.each(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])(
      'draws two gestations and one speed in every three-question animal-stat-estimate batch, never a weight (seed %s)',
      (seed) => {
        const variants = allocateCreativeSlots({
          worldKey: 'animals',
          scopeKey: 'wild',
          mechanicKey: 'closest',
          count: 3,
          difficultyQuotas: { medium: 3 },
          catalog: {
            ...wild(),
            families: wild().families.filter(
              (f) => f.familyKey === 'animal-stat-estimate',
            ),
          },
          seed: `animals-wild-closest-${seed}`,
        }).slots.map((s) => s.variantKey);
        expect([...variants].sort()).toEqual(
          ['gestation', 'gestation', 'top-speed'].sort(),
        );
      },
    );

    it.each(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])(
      'draws at most one standing «adult» photo in a three-picture bomb, «في حركة» first (seed %s)',
      (seed) => {
        const slots = allocateCreativeSlots({
          worldKey: 'animals',
          scopeKey: 'wild',
          mechanicKey: 'bomb',
          count: 3,
          difficultyQuotas: { medium: 3 },
          catalog: {
            ...wild(),
            families: wild().families.filter(
              (f) => f.familyKey === 'animal-full-photo',
            ),
          },
          seed: `animals-wild-adult-${seed}`,
        }).slots;
        const variants = slots.map((s) => s.variantKey);
        expect(
          variants.filter((v) => v === 'adult').length,
        ).toBeLessThanOrEqual(1);
        expect(variants[0]).toBe('in-action');
      },
    );

    it('plans a bank entry for every bank-backed مين أقرب and اقرأ خصمك slot, never twice', () => {
      const bankCatalog = {
        ...wild(),
        families: wild().families.filter((f) => Boolean(f.bank?.length)),
      };
      for (const mechanicKey of ['closest', 'read-your-opponent']) {
        const slots = allocateCreativeSlots({
          worldKey: 'animals',
          scopeKey: 'wild',
          mechanicKey,
          count: 3,
          difficultyQuotas: { medium: 3 },
          catalog: bankCatalog,
          seed: `animals-wild-bank-${mechanicKey}`,
        }).slots;
        const { plans, unplanned } = planFamilyBank({
          families: wild().families,
          slots,
          seed: `animals-wild-bank-${mechanicKey}`,
        });
        expect(unplanned).toEqual([]);
        expect(plans.size).toBe(3);
        const keys = [...plans.values()].map((p) => p.entry.key);
        expect(new Set(keys).size).toBe(3);
        for (const [ordinal, plan] of plans)
          if (plan.entry.variant)
            expect(plan.entry.variant).toBe(slots[ordinal].variantKey);
      }
    });

    it('plans nothing for the picture families', () => {
      const { plans } = planFamilyBank({
        families: wild().families,
        slots: draw('bomb', 4),
        seed: 'animals-wild-bomb',
      });
      expect(plans.size).toBe(0);
    });
  });
});
