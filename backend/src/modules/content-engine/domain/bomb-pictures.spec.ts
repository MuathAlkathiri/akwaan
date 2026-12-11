import { readFileSync } from 'fs';
import { join } from 'path';
import { BombPictureService } from '../application/bomb-picture.service';
import {
  bombPictureAnswers,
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
const record = (key: string, extra: Partial<BombPictureRecord> = {}) => ({
  key,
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
    ) as { subjects: unknown[] };
    const records = readBombPictureFile(raw);
    expect(records).toHaveLength(raw.subjects.length);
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
});
