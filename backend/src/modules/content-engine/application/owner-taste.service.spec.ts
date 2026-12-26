import { ConflictException, BadRequestException } from '@nestjs/common';
import { FIRST_TASTE_NOTES } from '../domain/owner-taste-notes';
import { OwnerTasteService } from './owner-taste.service';

type Row = Record<string, any>;

const at = (row: unknown, path: string): any =>
  path.split('.').reduce<any>((value, key) => value?.[key], row);
const matches = (row: Row, query: Row): boolean =>
  Object.entries(query).every(([path, wanted]) => {
    const value = at(row, path);
    if (wanted?.$in) return wanted.$in.includes(value);
    if (wanted?.$nin) return !wanted.$nin.includes(value);
    if (wanted?.$type) return typeof value === wanted.$type;
    // Dates by their time: a cloned one is of another realm under Jest.
    return typeof wanted === 'object'
      ? Number(value) === Number(wanted)
      : value === wanted;
  });

/** Sorted and limited like the database, on the one field the reads sort by. */
function collection(rows: Row[]) {
  const query = (read: () => Row[]) => {
    let found = read;
    const chain: Row = {
      sort: (by: Row) => {
        const [[path, way]] = Object.entries(by);
        const before = found;
        found = () =>
          [...before()].sort(
            (a, b) => way * (Number(at(a, path)) - Number(at(b, path))),
          );
        return chain;
      },
      limit: (count: number) => {
        const before = found;
        found = () => before().slice(0, count);
        return chain;
      },
      lean: () => chain,
      exec: async () => structuredClone(found()),
    };
    return chain;
  };
  return {
    rows,
    find: jest.fn((filter: Row = {}) =>
      query(() => rows.filter((row) => matches(row, filter))),
    ),
    findOne: jest.fn((filter: Row) => ({
      lean: () => ({
        exec: async () =>
          structuredClone(rows.find((row) => matches(row, filter)) ?? null),
      }),
    })),
    create: jest.fn(async (row: Row) => {
      if (rows.some((known) => known.worldKey === row.worldKey))
        throw Object.assign(new Error('E11000'), { code: 11000 });
      rows.push(row);
    }),
    updateOne: jest.fn((filter: Row, update: Row) => ({
      exec: async () => {
        const row = rows.find((known) => matches(known, filter));
        if (row) Object.assign(row, update.$set);
        return { matchedCount: row ? 1 : 0 };
      },
    })),
  };
}

let clock = 0;
const question = (
  jobId: string,
  familyKey: string,
  ar: string,
  decision: Row & { reviewStatus?: string } = {},
): Row => {
  const { reviewStatus = 'approved', ...rest } = decision;
  clock += 1;
  return {
    candidateId: `c${clock}`,
    jobId,
    reviewStatus,
    reviewDecision: { decidedAt: new Date(clock * 1000), ...rest },
    authoring: {
      assignedSlot: { familyKey, familyNameAr: `نوع ${familyKey}` },
    },
    draft: {
      prompt: { ar },
      answerPayload: { mode: 'match', acceptedAnswers: [`جواب ${ar}`] },
    },
  };
};
const rejected = (reason: string, over: Row = {}) => ({
  reviewStatus: 'rejected',
  reasonCode: 'LOW_QUALITY',
  explanation: reason,
  ...over,
});

const JOBS: Row[] = [
  { _id: 'football-1', worldKey: 'football', mechanicKey: 'closest' },
  // The World's former key, on an older batch.
  { _id: 'football-0', worldKey: 'test', mechanicKey: 'closest' },
  { _id: 'football-bomb', worldKey: 'football', mechanicKey: 'bomb' },
  { _id: 'food-1', worldKey: 'food', mechanicKey: 'closest' },
];
function setup(candidates: Row[] = [], notes: Row[] = []) {
  const models = {
    candidates: collection(candidates),
    jobs: collection(JOBS),
    notes: collection(notes),
  };
  const service = new OwnerTasteService(
    models.candidates as never,
    models.jobs as never,
    models.notes as never,
  );
  return { ...models, service };
}
const football = (familyKeys = ['f'], mechanicKey = 'closest') => ({
  worldKey: 'football',
  mechanicKey,
  familyKeys,
});

describe('what a batch is told about the owner’s taste', () => {
  it('takes favourites from the whole World, for this challenge only', async () => {
    const { service } = setup([
      question('football-0', 'f', 'قديم', { favourite: true }),
      question('football-1', 'f', 'جديد', { favourite: true }),
      question('football-1', 'g', 'نوع ثاني', { favourite: true }),
      question('football-1', 'f', 'مقبول بس'),
      question('football-bomb', 'f', 'تحدي ثاني', { favourite: true }),
      question('food-1', 'f', 'عالم ثاني', { favourite: true }),
      question('football-1', 'f', 'رجعت عنه', {
        favourite: true,
        reviewStatus: 'pending',
      }),
    ]);
    const { taste, avoid } = await service.forBatch(football());
    expect(taste.favourites).toEqual([
      { familyKey: 'f', question: 'جديد' },
      { familyKey: 'f', question: 'قديم' },
      { familyKey: 'g', question: 'نوع ثاني' },
    ]);
    // A family with a favourite needs no weaker examples.
    expect(taste.approvals).toEqual([]);
    expect(avoid).toEqual(['جديد', 'قديم', 'نوع ثاني']);
  });

  it('falls back to three plain approvals a family', async () => {
    const { service } = setup(
      [1, 2, 3, 4].map((n) => question('football-1', 'f', `س${n}`)),
    );
    const { taste, avoid } = await service.forBatch(football(['f', 'h']));
    expect(taste.approvals.map((one) => one.question)).toEqual([
      'س4',
      'س3',
      'س2',
    ]);
    expect(avoid).toEqual(['س4', 'س3', 'س2']);
  });

  it('brings the newest taste rejections of other families', async () => {
    const { service } = setup([
      question('football-1', 'g', 'ممل ١', rejected('ممل')),
      question('football-1', 'g', 'غلط', rejected('غلط')),
      question('football-1', 'g', 'مكرر', {
        ...rejected('ممل'),
        reasonCode: 'DUPLICATE',
      }),
      question('football-1', 'f', 'نفس النوع', rejected('ممل')),
      question('football-1', 'h', 'سهل ١', rejected('سهل', { note: 'مكشوف' })),
    ]);
    const { taste } = await service.forBatch(football());
    expect(taste.otherRejections).toEqual([
      { familyKey: 'h', question: 'سهل ١', reason: 'سهل', note: 'مكشوف' },
      { familyKey: 'g', question: 'ممل ١', reason: 'ممل' },
    ]);
  });

  it('shows the answer too where the picture is the question', async () => {
    const { service } = setup([
      question('football-bomb', 'f', 'من هذا؟', { favourite: true }),
    ]);
    const { taste, avoid } = await service.forBatch(football(['f'], 'bomb'));
    expect(taste.favourites[0].question).toBe('من هذا؟ — جواب من هذا؟');
    expect(avoid).toEqual(['جواب من هذا؟']);
  });

  it('uses the first notes until one is saved, and never another World’s', async () => {
    const saved = {
      worldKey: 'food',
      text: 'ملاحظة الأكل',
      updatedAt: new Date(),
    };
    const { service } = setup([], [saved]);
    const footballNotes = (await service.forBatch(football())).taste.notes;
    expect(footballNotes).toEqual([
      FIRST_TASTE_NOTES.all,
      FIRST_TASTE_NOTES.football,
    ]);
    const food = await service.forBatch({ ...football(), worldKey: 'food' });
    expect(food.taste.notes).toEqual([FIRST_TASTE_NOTES.all, 'ملاحظة الأكل']);
    // A World known by its former key is the same World.
    const old = await service.forBatch({ ...football(), worldKey: 'test' });
    expect(old.taste.notes).toEqual(footballNotes);
  });

  it('loses a hint, never the batch, when a read fails', async () => {
    const broken = setup([
      question('football-1', 'f', 'سؤال', { favourite: true }),
    ]);
    broken.notes.find.mockImplementation(() => {
      throw new Error('down');
    });
    const withoutNotes = await broken.service.forBatch(football());
    expect(withoutNotes.taste.notes).toEqual([]);
    expect(withoutNotes.taste.favourites).toHaveLength(1);

    const noJobs = setup();
    noJobs.jobs.find.mockImplementation(() => {
      throw new Error('down');
    });
    const withoutExamples = await noJobs.service.forBatch(football());
    expect(withoutExamples.taste.favourites).toEqual([]);
    expect(withoutExamples.taste.notes).toHaveLength(2);
  });
});

describe('the owner’s notes', () => {
  it('reach the next batch once saved, and keep the five before', async () => {
    const { service, notes } = setup();
    let updatedAt: Date | null = null;
    for (let n = 1; n <= 7; n += 1) {
      updatedAt = (
        await service.save('football', `نسخة ${n}`, updatedAt, 'admin')
      ).updatedAt;
    }
    expect((await service.forBatch(football())).taste.notes[1]).toBe('نسخة 7');
    expect(notes.rows[0].updatedBy).toBe('admin');
    expect(notes.rows[0].previous.map(({ text }: Row) => text)).toEqual([
      'نسخة 6',
      'نسخة 5',
      'نسخة 4',
      'نسخة 3',
      'نسخة 2',
    ]);
  });

  it('keep the first note among the versions, and may be emptied', async () => {
    const { service, notes } = setup();
    await service.save('football', '  ', null, 'admin');
    expect(notes.rows[0].previous).toEqual([
      expect.objectContaining({ text: FIRST_TASTE_NOTES.football }),
    ]);
    expect((await service.forBatch(football())).taste.notes).toEqual([
      FIRST_TASTE_NOTES.all,
    ]);
  });

  it('are not written over a newer one', async () => {
    const { service } = setup();
    const { updatedAt } = await service.save('all', 'أول', null, 'admin');
    await expect(service.save('all', 'ثاني', null, 'x')).rejects.toThrow(
      ConflictException,
    );
    await expect(service.save('all', 'ثاني', new Date(0), 'x')).rejects.toThrow(
      ConflictException,
    );
    await expect(
      service.save('all', 'ثاني', updatedAt, 'x'),
    ).resolves.toBeDefined();
  });

  it('refuse a banned mention, a long text and a World that is not one', async () => {
    const { service, notes } = setup();
    for (const [worldKey, text] of [
      ['food', 'أكلات إسرائيل'],
      ['food', 'أ'.repeat(1201)],
      ['mars', 'أهلًا'],
    ])
      await expect(service.save(worldKey, text, null, 'x')).rejects.toThrow(
        BadRequestException,
      );
    expect(notes.rows).toEqual([]);
  });
});

describe('the page «ذوقي»', () => {
  it('counts each World, names what is mostly rejected and lists favourites', async () => {
    const { service } = setup([
      ...Array.from({ length: 9 }, (_, n) =>
        question('football-1', 'dull', `ممل ${n}`, rejected('ممل')),
      ),
      question('football-1', 'dull', 'زين'),
      question('football-0', 'f', 'يعجب', { favourite: true }),
      question('food-1', 'f', 'أكل'),
    ]);
    const { every, worlds } = await service.view();
    expect(every).toMatchObject({ worldKey: 'all', saved: false });
    const of = (key: string) =>
      worlds.find(({ worldKey }) => worldKey === key)!;
    expect(of('football')).toMatchObject({
      name: 'عالم كرة القدم',
      text: FIRST_TASTE_NOTES.football,
      saved: false,
      updatedAt: null,
      previous: [],
      accepted: 2,
      rejected: 9,
      favourites: 1,
      mostlyRejected: [
        { mechanicKey: 'closest', name: 'نوع dull', rejected: 9, decided: 10 },
      ],
      recentFavourites: [
        {
          candidateId: expect.any(String),
          question: 'يعجب',
          familyName: 'نوع f',
        },
      ],
    });
    expect(of('food')).toMatchObject({
      accepted: 1,
      rejected: 0,
      favourites: 0,
    });
    // Nothing decided and no note: no card yet.
    expect(of('cars')).toBeUndefined();
  });
});
