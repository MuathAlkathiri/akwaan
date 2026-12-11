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
import {
  AuthoringContextService,
  AuthoringContextUnavailableError,
} from './authoring-context.service';
import {
  CANONICAL_SCOPE_ALIASES,
  CANONICAL_WORLD_ALIASES,
} from './authoring-target-aliases';

/**
 * The Animals World and its one registered Scope, «حيوانات البر» (`wild`).
 *
 * The owner replaced the savanna with it on 2026-12-11: well-known animals
 * with one common Arabic name. This pins what `wild` can do today: the World
 * resolves for the Shared Core, its Signature «خمّن المخفي» draws no family,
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
const ANIMALS_FILE = resolve(
  ROOT,
  'backend/src/modules/live-game-sessions/domain/qassa-athar-animals.json',
);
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
    ).animals;
  const data = <T>(file: string): T =>
    JSON.parse(readFileSync(resolve(DATA, file), 'utf8')) as T;

  it('registers Animals with wild as its only Scope, and savanna nowhere', () => {
    expect(manifest.worlds.animals?.profile).toBe(
      'ai/.opencode/skills/worlds/animals/WORLD.md',
    );
    expect(animalScopes).toEqual(['wild']);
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
   * «خمّن المخفي» (D-136) plays from code and the reviewed animal list; the
   * engine generates nothing for it.
   */
  it('never authors the Signature', () => {
    expect(manifest.mechanics['qassa-athar']).toBeUndefined();
    expect(() =>
      service.resolve(
        { mechanicKey: 'qassa-athar', worldKey: 'animals', scopeKey: 'wild' },
        { quiet: true },
      ),
    ).toThrow(AuthoringContextUnavailableError);
    for (const f of wild().families) {
      expect([f.familyKey, f.mechanicFit?.['qassa-athar']]).toEqual([
        f.familyKey,
        'DO_NOT_FORCE',
      ]);
    }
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
    it('holds the eighteen wild animals Data listed, the gazelle as `gazelle`', () => {
      const handed = data<{ animals: ListAnimal[] }>('wild-game-list.json')
        .animals.map((a) =>
          a.id === 'dorcas-gazelle' ? { ...a, id: 'gazelle' } : a,
        )
        .map(({ id, nameAr, scopeId, values, aliasesAr }) => ({
          id,
          nameAr,
          scopeId,
          values,
          aliasesAr,
        }));
      const listed = list().filter((a) => a.scopeId === 'wild');
      expect(listed).toEqual(handed);
      expect(listed).toHaveLength(18);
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

    it('declares two different presentations', () => {
      expect(family('animal-close-up')?.subjectPresentation).toBe('close-up');
      expect(family('animal-full-photo')?.subjectPresentation).toBe(
        'full-photo',
      );
      for (const f of wild().families.filter(
        (x) => !['animal-close-up', 'animal-full-photo'].includes(x.familyKey),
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
      items: Array<{ id: string; animal: string; status: string }>;
    }>('wild-data-myths.json');
    // Data flagged three statements whose myth no source names; ANGLES keeps
    // the tiger and the gorilla as its own candidates, and the fox not.
    // Review round 2: the panda's common name «دب الباندا» gives its
    // statement away, so it reads nobody.
    const DROPPED = ['mf-fox-largest', 'mf-panda-bear'];

    it('holds the verified pool minus the fox and the panda, and no more', () => {
      const facts = bank('خرافة وإلا حقيقة').match(/^\d+\. \*\*/gm) ?? [];
      const kept = pool.items.filter(
        (item) => item.status === 'verified' && !DROPPED.includes(item.id),
      );
      expect(facts).toHaveLength(kept.length);
      expect(kept).toHaveLength(16);
    });

    it('withholds the fox and the panda statements and keeps the option rule from round 1', () => {
      const text = bank('خرافة وإلا حقيقة');
      const [asked, withheld] = text.split('**محجوب');
      expect(asked).not.toContain('**الثعلب');
      expect(asked).not.toContain('**الباندا');
      expect(withheld).toContain('الثعلب الأحمر أكبر الثعالب');
      expect(withheld).toContain('الباندا العملاقة من عيلة الدببة');
      expect(text).toContain('**قاعدة الخيارات:**');
      expect(text).toContain('درجة قريبة منه');
      expect(text).toContain('ممنوع «بني داكن»');
      expect(text).toContain('ممنوع «من بقايا صيد الأسود»');
      expect(text).toContain('بدون أي قيد مكان');
    });

    /**
     * Round 2: the model broke the option rule in two of three questions.
     * The family now draws only from its bank, whose options the engine
     * writes; the lion and the gorilla carry the reviewer's options.
     */
    it('draws only statements with a full fixed option set, the reviewer’s for the lion and the gorilla', () => {
      const entries = family('myth-or-fact')?.bank ?? [];
      expect(entries.map((e) => e.key)).toEqual([
        'lion-lionesses-hunt',
        'gorilla-plant-diet',
        'zebra-black-skin',
        'hyena-hunts-its-food',
        'giraffe-seven-neck-vertebrae',
      ]);
      expect(family('myth-or-fact')?.capacity).toBe(entries.length);
      for (const entry of entries) expect(entry.options).toHaveLength(4);
      const byKey = Object.fromEntries(entries.map((e) => [e.key, e]));
      expect(byKey['lion-lionesses-hunt']).toMatchObject({
        prompt: 'مين اللي يصيد أكثر في قطيع الأسود؟',
        options: [
          'اللبوات',
          'الذكر صاحب اللبدة',
          'الأشبال الكبيرة',
          'الذكور والإناث بالتساوي',
        ],
      });
      expect(byKey['gorilla-plant-diet'].options).toEqual([
        'النبات أساسًا: أوراق وسيقان',
        'لحم الحيوانات الصغيرة',
        'الحشرات',
        'السمك والبيض',
      ]);
      expect(byKey['zebra-black-skin'].options).not.toContain('بني داكن');
      expect(byKey['hyena-hunts-its-food'].options).not.toContain(
        'من بقايا صيد الأسود',
      );
      expect(byKey['giraffe-seven-neck-vertebrae'].options).not.toContain('8');
      expect(entries.some((e) => /باندا/.test(e.brief))).toBe(false);
    });
  });

  describe('the estimate bank', () => {
    const stats = data<{
      animals: Array<{
        id: string;
        needs: Record<string, { status: string; value: number | null }>;
      }>;
    }>('wild-data-stats.json');
    const need = (id: string, key: string) =>
      stats.animals.find((a) => a.id === id)!.needs[key];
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

    it('asks gestation of every verified month value, the rulings included', () => {
      const [asked] = section('مدة الحمل').split('محجوب:');
      const verified = [
        'lion',
        'tiger',
        'gray-wolf',
        'african-bush-elephant',
        'giraffe',
        'plains-zebra',
        'white-rhinoceros',
        'western-gorilla',
        'chimpanzee',
        'cheetah',
      ];
      for (const id of verified) {
        expect(need(id, 'gestation').status).toBe('verified');
        expect(asked).toContain(`${LABEL[id]} ${need(id, 'gestation').value}`);
      }
      // Coordinator: the ADW «4 months» is a rounding, the 324 days a typo.
      expect(asked).toContain('الضبع المرقط 3.5');
      expect(asked).toContain('فرس النهر 8');
      // Coordinator: the kangaroo in days.
      expect(asked).toContain('الكنغر **33 يوم**');
      expect(family('animal-stat-estimate')?.variants?.[0].brief).toContain(
        '0 إلى 100 يوم',
      );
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

    it('asks weight only of the animals Data verified, the zebra withheld', () => {
      const [asked, withheld] = section('الوزن').split('محجوب:');
      // Coordinator, round 2: the plains zebra's sources spread 22%.
      const WITHHELD = ['plains-zebra'];
      const verified = stats.animals.filter(
        (a) =>
          a.needs.weight?.status === 'verified' && !WITHHELD.includes(a.id),
      );
      expect(verified.map((a) => a.id).sort()).toEqual(
        ['giant-panda', 'hippopotamus', 'lion', 'spotted-hyena'].sort(),
      );
      for (const a of verified)
        expect(asked).toContain(`${LABEL[a.id]} ${a.needs.weight.value}`);
      for (const nameAr of [
        'النمر',
        'الفيل',
        'الزرافة',
        'الفهد',
        'الغزال',
        'الحمار الوحشي',
      ])
        expect(asked).not.toContain(nameAr);
      expect(withheld).toContain('الحمار الوحشي');
    });

    it('asks top speed only of the animals Data verified', () => {
      const [asked] = section('أقصى سرعة').split('محجوب:');
      const verified = stats.animals.filter(
        (a) => a.needs.speed?.status === 'verified',
      );
      expect(verified).toHaveLength(6);
      for (const a of verified)
        expect(asked).toContain(`${LABEL[a.id]} ${a.needs.speed.value}`);
      for (const nameAr of ['الحمار الوحشي', 'وحيد القرن', 'فرس النهر'])
        expect(asked).not.toContain(nameAr);
    });

    it('counts thirteen gestations, four weights and six speeds', () => {
      expect(family('animal-stat-estimate')?.capacity).toBe(13 + 4 + 6);
    });

    /**
     * Round 2 drew two gestations and no speed: a share lets a template
     * miss its turn. The rule is "no measure twice before the others", so
     * the three rotate with no share.
     */
    it('rotates the three measures with no share', () => {
      const variants = family('animal-stat-estimate')?.variants ?? [];
      expect(variants.map((v) => v.key)).toEqual([
        'gestation',
        'weight',
        'top-speed',
      ]);
      for (const v of variants) expect(v.share).toBeUndefined();
    });

    describe('the bank the engine draws from', () => {
      const entries = () => family('animal-stat-estimate')?.bank ?? [];
      const VALUE_IN_PROSE: Record<string, string> = {
        gestation: 'مدة الحمل',
        weight: 'الوزن',
        'top-speed': 'أقصى سرعة',
      };

      it('holds one entry per number in the prose bank, and the same number', () => {
        const counts = { gestation: 0, weight: 0, 'top-speed': 0 } as Record<
          string,
          number
        >;
        for (const entry of entries()) {
          counts[entry.variant!] += 1;
          const [asked] = section(VALUE_IN_PROSE[entry.variant!]).split(
            'محجوب:',
          );
          const id = entry.key.replace(/-(gestation|weight|top-speed)$/, '');
          if (id === 'red-kangaroo' && entry.variant === 'gestation') {
            expect(entry.correctValue).toBe(33);
            continue;
          }
          expect([entry.key, asked]).toEqual([
            entry.key,
            expect.stringContaining(`${LABEL[id]} ${entry.correctValue}`),
          ]);
        }
        expect(counts).toEqual({ gestation: 13, weight: 4, 'top-speed': 6 });
        expect(entries()).toHaveLength(
          family('animal-stat-estimate')!.capacity!,
        );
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
        const weightMax = Object.fromEntries(
          entries()
            .filter((e) => e.variant === 'weight')
            .map((e) => [e.key, e.slider?.max]),
        );
        expect(weightMax).toEqual({
          'lion-weight': 400,
          'spotted-hyena-weight': 150,
          'giant-panda-weight': 150,
          'hippopotamus-weight': 5000,
        });
        expect(entries().some((e) => e.key === 'plains-zebra-weight')).toBe(
          false,
        );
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
        expect(['partly-hidden', 'unusual-view']).not.toContain(
          slot.variantKey,
        );
      }
    });

    it('draws اقرأ خصمك from the myths only, at most as many as the bank holds', () => {
      const slots = draw('read-your-opponent', 5);
      expect(slots).toHaveLength(5);
      expect(() => draw('read-your-opponent', 6)).toThrow(
        'BATCH_EXCEEDS_FAMILY_ROOM',
      );
      for (const slot of slots) {
        expect(slot.familyKey).toBe('myth-or-fact');
        expect(slot.variantKey).toBe('fix-the-myth');
      }
    });

    it('draws مين أقرب from the estimate only, on the numeric slider', () => {
      const slots = draw('closest', 4);
      expect(slots).toHaveLength(4);
      for (const slot of slots) {
        expect(slot.familyKey).toBe('animal-stat-estimate');
        expect(slot.closestSliderMode).toBe('numeric-range');
      }
    });

    it.each(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])(
      'draws each measure once in every three-question مين أقرب batch (seed %s)',
      (seed) => {
        const variants = draw('closest', 3, `closest-${seed}`).map(
          (s) => s.variantKey,
        );
        expect([...variants].sort()).toEqual(
          ['gestation', 'top-speed', 'weight'].sort(),
        );
      },
    );

    it('plans a bank entry for every مين أقرب and اقرأ خصمك slot, never twice', () => {
      for (const mechanicKey of ['closest', 'read-your-opponent']) {
        const slots = draw(mechanicKey, 3, `bank-${mechanicKey}`);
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
