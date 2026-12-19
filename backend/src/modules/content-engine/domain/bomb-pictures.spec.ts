import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { BombPictureService } from '../application/bomb-picture.service';
import {
  bombPictureAnswers,
  bombPictureFamilies,
  bombPictureEntityId,
  buildBombPictureCandidate,
  planBombPicture,
  readBombPictureFile,
  type BombPictureRecord,
} from './bomb-pictures';

const image = {
  url: 'https://upload.example.org/a.jpg',
  pageUrl: 'https://commons.example.org/File:a.jpg',
  licence: 'Public domain',
};
const record = (
  key: string,
  extra: Partial<BombPictureRecord> = {},
): BombPictureRecord => ({
  key,
  familyKey: 'food-photo',
  answerFirst: 'ar',
  kind: 'object',
  nameAr: `اسم ${key}`,
  nameEn: `Name ${key}`,
  aliases: [],
  prompt: 'وش اسم هالشوكولاتة؟',
  image,
  ...extra,
});

describe('bomb pictures', () => {
  it('drops a record with no picture, no name, or a repeated key', () => {
    const rows = readBombPictureFile({
      subjects: [
        record('a'),
        record('a'),
        {
          ...record('b'),
          image: { url: 'http://x', pageUrl: '', licence: '' },
        },
        { ...record('c'), nameAr: ' ' },
        record('d', { prompt: '' }),
        null,
      ],
    });
    expect(rows.map((row) => row.key)).toEqual(['a', 'd']);
    expect(rows[1].prompt).toBe('وش هذا؟');
    expect(readBombPictureFile({})).toEqual([]);
  });

  it('accepts Arabic first and never two names that grade the same', () => {
    const answers = bombPictureAnswers(
      record('kitkat', {
        nameAr: 'كيت كات',
        nameEn: 'Kit Kat',
        aliases: ['كتكات', 'kit kat', 'KitKat'],
      }),
    );
    expect(answers[0]).toBe('كيت كات');
    expect(answers).toContain('كتكات');
    expect(answers.filter((a) => a.toLowerCase() === 'kit kat')).toHaveLength(
      1,
    );
  });

  it('gives each slot of a batch its own subject and skips the library', () => {
    const records = ['a', 'b', 'c'].map((key) => record(key));
    const taken = new Set<string>();
    const used = new Set([bombPictureEntityId('food', 'snacks', 'b')]);
    const plan = () =>
      planBombPicture({
        worldKey: 'food',
        scopeKey: 'snacks',
        records,
        jobId: 'job-1',
        taken,
        used,
      });
    const drawn = [plan(), plan(), plan()];
    expect(
      drawn
        .slice(0, 2)
        .map((p) => p?.record.key)
        .sort(),
    ).toEqual(['a', 'c']);
    expect(drawn[2]).toBeNull();
  });

  it('builds the item from the record, whatever the model wrote', () => {
    const plan = planBombPicture({
      worldKey: 'food',
      scopeKey: 'snacks',
      records: [record('a', { aliases: ['A-bar'] })],
      jobId: 'job-1',
      taken: new Set(),
      used: new Set(),
    })!;
    const built = buildBombPictureCandidate({
      plan,
      draft: {
        prompt: { ar: 'سؤال الموديل' },
        answerPayload: { mode: 'match', acceptedAnswers: ['غلط'] },
      },
      authoring: {
        angle: 'identify',
        mediaIntent: {
          slotKey: 'item-image',
          subject: 'Something else',
          kind: 'person',
          mustNotShow: ['the wrapper'],
          altText: 'a broken chocolate bar',
        },
      },
    });
    expect(built.draft.prompt).toEqual({ ar: 'وش اسم هالشوكولاتة؟' });
    expect(built.draft.answerPayload).toEqual({
      mode: 'match',
      acceptedAnswers: ['اسم a', 'Name a', 'A-bar'],
    });
    expect(built.draft.metadata).toEqual({
      entityId: 'bomb-picture:food:snacks:a',
    });
    const intent = built.authoring.mediaIntent as Record<string, unknown>;
    expect(intent.subject).toBe('Name a');
    expect(intent.pinned).toEqual(image);
    expect(intent.kind).toBe('object');
    expect(intent.mustNotShow).toEqual(['the wrapper', 'Name a', 'اسم a']);
    expect(intent.altText).toBe('a broken chocolate bar');
    expect(built.authoring.angle).toBe('identify');
  });

  it('plans only Bomb picture slots, and nothing for a Scope with no list', () => {
    const service = new BombPictureService();
    const slots = [{ familyKey: 'food-photo' }, { familyKey: 'other' }];
    const snacks = service.planBatch({
      jobId: 'job-1',
      worldKey: 'food',
      scopeKey: 'snacks-baqala',
      mechanicKey: 'bomb',
      slots,
    });
    expect([...snacks.plans.keys()]).toEqual([0]);
    expect(snacks.unplanned).toEqual([]);
    for (const input of [
      { worldKey: 'food', scopeKey: 'no-such-scope', mechanicKey: 'bomb' },
      { worldKey: 'food', scopeKey: 'snacks-baqala', mechanicKey: 'closest' },
      { worldKey: '..', scopeKey: 'food', mechanicKey: 'bomb' },
    ]) {
      const none = service.planBatch({ jobId: 'job-1', slots, ...input });
      expect(none.plans.size + none.unplanned.length).toBe(0);
    }
  });

  it('reports the slots a used-up list cannot fill', () => {
    const service = new BombPictureService();
    const all = service.records('food', 'snacks-baqala');
    const result = service.planBatch({
      jobId: 'job-1',
      worldKey: 'food',
      scopeKey: 'snacks-baqala',
      mechanicKey: 'bomb',
      slots: [{ familyKey: 'food-photo' }, { familyKey: 'food-photo' }],
      usedEntityIds: all
        .slice(1)
        .map((r) => bombPictureEntityId('food', 'snacks-baqala', r.key)),
    });
    expect(result.plans.get(0)?.record.key).toBe(all[0].key);
    expect(result.unplanned).toEqual([1]);
  });

  it('holds the owner’s snack list: every record complete and distinct', () => {
    const raw = JSON.parse(
      readFileSync(
        join(
          __dirname,
          '../../../../../content-sources/food/snacks-baqala/bomb-pictures.json',
        ),
        'utf8',
      ),
    ) as {
      subjects: Array<{
        key: string;
        image: { url: string } | null;
        ownerNoPick?: string;
        ownerRejected?: boolean;
        retired?: string;
      }>;
    };
    const records = readBombPictureFile(raw);
    // Every subject with a picture is asked, none is dropped for another
    // reason; one with no picture is not asked, and the file says why.
    const pictured = raw.subjects.filter((row) => row.image);
    expect(records.map((row) => row.key)).toEqual(
      pictured.map((row) => row.key),
    );
    expect(new Set(raw.subjects.map((row) => row.key)).size).toBe(
      raw.subjects.length,
    );
    for (const row of raw.subjects.filter(({ image }) => !image)) {
      expect([
        row.key,
        Boolean(row.ownerNoPick || row.ownerRejected || row.retired),
      ]).toEqual([row.key, true]);
    }
    for (const row of pictured) {
      expect(row.image!.url).toMatch(/^https:\/\/media\.playakwaan\.com\//);
    }
    expect(records.length).toBeGreaterThanOrEqual(26);
    const firstNames = new Set<string>();
    for (const row of records) {
      const answers = bombPictureAnswers(row);
      expect(answers.length).toBeGreaterThanOrEqual(2);
      expect(row.prompt.endsWith('؟')).toBe(true);
      expect(firstNames.has(answers[0])).toBe(false);
      firstNames.add(answers[0]);
    }
  });
  describe('any family (2026-12-18, Resident Evil)', () => {
    const subject = (
      key: string,
      family: string,
      extra: Record<string, unknown> = {},
    ) => ({
      key,
      family,
      nameAr: `اسم ${key}`,
      nameEn: `Name ${key}`,
      aliases: [],
      prompt: 'وش اسم هذا الغرض؟',
      image,
      ...extra,
    });
    const reFile = {
      families: ['inventory-items', 'character-picture', 'which-entry'],
      answerFirst: 'en',
      subjects: [
        subject('item-a', 'inventory-items'),
        subject('item-b', 'inventory-items', { kind: 'nonsense' }),
        subject('leon', 'character-picture', { kind: 'person' }),
        subject('re4-hud', 'which-entry', {
          kind: 'work-or-scene',
          answerFirst: 'ar',
        }),
        subject('unpicked', 'which-entry', {
          image: null,
          candidates: [image, image],
        }),
        subject('stray', 'food-photo'),
      ],
    };

    it('reads the families a file serves; a snack file with no list serves food-photo', () => {
      expect(bombPictureFamilies(reFile)).toEqual([
        'inventory-items',
        'character-picture',
        'which-entry',
      ]);
      expect(bombPictureFamilies({ subjects: [record('a')] })).toEqual([
        'food-photo',
      ]);
      expect(bombPictureFamilies({ subjects: [] })).toEqual([]);
      expect(bombPictureFamilies({ families: [], subjects: [] })).toEqual([]);
    });

    it('keeps each subject’s family and kind, and drops one not picked or not served', () => {
      const rows = readBombPictureFile(reFile);
      expect(rows.map((row) => [row.key, row.familyKey, row.kind])).toEqual([
        ['item-a', 'inventory-items', 'object'],
        ['item-b', 'inventory-items', 'object'],
        ['leon', 'character-picture', 'person'],
        ['re4-hud', 'which-entry', 'work-or-scene'],
      ]);
      expect(rows.map((row) => row.answerFirst)).toEqual([
        'en',
        'en',
        'en',
        'ar',
      ]);
      const snack = readBombPictureFile({ subjects: [record('a')] })[0];
      expect(snack.familyKey).toBe('food-photo');
      expect(snack.answerFirst).toBe('ar');
    });

    it('shows the English name first where players know it in English (D-124)', () => {
      const answers = bombPictureAnswers(
        record('red9', {
          nameEn: 'Red9',
          nameAr: 'ريد ناين',
          aliases: ['Red 9'],
          answerFirst: 'en',
        }),
      );
      expect(answers).toEqual(['Red9', 'ريد ناين', 'Red 9']);
    });

    it('draws a slot only from its own family and builds with the record’s kind', () => {
      const rows = readBombPictureFile(reFile);
      const taken = new Set<string>();
      const draw = (familyKey: string) =>
        planBombPicture({
          worldKey: 'video-games',
          scopeKey: 'resident-evil',
          records: rows,
          jobId: 'job-re',
          taken,
          used: new Set(),
          familyKey,
        });
      const character = draw('character-picture');
      expect(character?.record.key).toBe('leon');
      expect(draw('character-picture')).toBeNull();
      expect(draw('which-entry')?.record.key).toBe('re4-hud');
      expect(draw('which-entry')).toBeNull();
      expect(draw('food-photo')).toBeNull();
      const built = buildBombPictureCandidate({ plan: character! });
      const intent = built.authoring.mediaIntent as Record<string, unknown>;
      expect(intent.kind).toBe('person');
      expect(intent.pinned).toEqual(image);
      expect(
        (built.draft.answerPayload as { acceptedAnswers: string[] })
          .acceptedAnswers[0],
      ).toBe('Name leon');
    });

    it('plans every served family from the Scope file, and refuses rather than search when none is picked', () => {
      const root = mkdtempSync(join(tmpdir(), 'bomb-pictures-'));
      const dir = join(root, 'content-sources/video-games/resident-evil');
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        join(dir, 'bomb-pictures.json'),
        JSON.stringify({
          ...reFile,
          subjects: reFile.subjects.filter((row) => row.key !== 're4-hud'),
        }),
      );
      const service = new BombPictureService({
        get: (key: string) =>
          key === 'ENGINE_AUTHORING_ROOT' ? root : undefined,
      } as never);
      const result = service.planBatch({
        jobId: 'job-re',
        worldKey: 'video-games',
        scopeKey: 'resident-evil',
        mechanicKey: 'bomb',
        slots: [
          { familyKey: 'inventory-items' },
          { familyKey: 'character-picture' },
          { familyKey: 'which-entry' },
          { familyKey: 'missing-symbol' },
          { familyKey: 'inventory-items' },
          { familyKey: 'inventory-items' },
        ],
      });
      expect([...result.plans.keys()]).toEqual([0, 1, 4]);
      expect(result.plans.get(1)?.record.key).toBe('leon');
      expect(result.unplanned).toEqual([2, 5]);
      const other = service.planBatch({
        jobId: 'job-re',
        worldKey: 'video-games',
        scopeKey: 'resident-evil',
        mechanicKey: 'marhala',
        slots: [{ familyKey: 'inventory-items' }],
      });
      expect(other.plans.size + other.unplanned.length).toBe(0);
    });
  });
  it('holds the Resident Evil candidates: every subject named, served and waiting for the owner’s pick', () => {
    const raw = JSON.parse(
      readFileSync(
        join(
          __dirname,
          '../../../../../content-sources/video-games/resident-evil/bomb-pictures.json',
        ),
        'utf8',
      ),
    ) as {
      families: string[];
      subjects: Array<Record<string, unknown>>;
    };
    expect(bombPictureFamilies(raw)).toEqual([
      'inventory-items',
      'character-picture',
      'which-entry',
    ]);
    const keys = new Set<string>();
    for (const row of raw.subjects) {
      const key = String(row.key);
      expect(key).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(keys.has(key)).toBe(false);
      keys.add(key);
      expect(raw.families).toContain(row.family);
      expect(String(row.prompt).endsWith('؟')).toBe(true);
      const candidates = row.candidates as Array<Record<string, string>>;
      expect(candidates.length).toBeGreaterThanOrEqual(1);
      expect(candidates.length).toBeLessThanOrEqual(4);
      for (const candidate of candidates) {
        expect(candidate.url).toMatch(/^https:\/\//);
        expect(candidate.pageUrl).toMatch(/^https:\/\//);
        expect(candidate.licence).toBeTruthy();
      }
      const names = [row.nameEn, row.nameAr, ...(row.aliases as string[])];
      expect(names.length).toBeLessThanOrEqual(10);
    }
    // A picked subject is asked with its English name first (D-124), and its
    // picture is served from Akwaan's own media storage: a Fandom file is
    // refused to the server with HTTP 403 (prod job 6b247189, 2026-12-18).
    const records = readBombPictureFile(raw);
    expect(records).toHaveLength(raw.subjects.length);
    for (const record of records) {
      expect(record.answerFirst).toBe('en');
      expect(bombPictureAnswers(record)[0]).toBe(record.nameEn);
      expect(record.image.url).toMatch(/^https:\/\/media\.playakwaan\.com\//);
    }
  });
});
