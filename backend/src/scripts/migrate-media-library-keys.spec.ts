import { libraryKey } from '../modules/content-engine/application/media-library.service';
import { MediaLibraryRekey } from './migrate-media-library-keys';

/** The keys a row was given under the rule before 2026-12-13. */
const oldKey = (name: string) =>
  [
    ...new Set(
      name
        .normalize('NFD')
        .replace(/\p{M}+/gu, '')
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((token) => token.length > 1),
    ),
  ]
    .sort()
    .join(' ');

const fixture = () => {
  const rows: Array<{
    _id: string;
    kind: string;
    name: string;
    nameAr: string | null;
    aliases: string[];
    keys: string[];
  }> = [
    {
      _id: 'gta3',
      kind: 'work-or-scene',
      name: 'Grand Theft Auto III',
      nameAr: 'قراند 3',
      aliases: [],
      // "III" is three letters, so only the Arabic name's key was wrong.
      keys: [oldKey('Grand Theft Auto III'), oldKey('قراند 3')],
    },
    {
      _id: 'gta5',
      kind: 'work-or-scene',
      name: 'GTA V',
      nameAr: 'قراند ٥',
      aliases: [],
      keys: [oldKey('GTA V'), oldKey('قراند ٥')],
    },
    {
      _id: 'leicester',
      kind: 'club-or-brand-mark',
      name: 'Leicester City',
      nameAr: 'ليستر سيتي',
      aliases: [],
      keys: [libraryKey('Leicester City'), libraryKey('ليستر سيتي')],
    },
  ];
  const collection = {
    find: jest.fn(() => ({ toArray: async () => rows })),
    updateOne: jest.fn(
      async (filter: { _id: string }, update: { $set: { keys: string[] } }) => {
        const row = rows.find((candidate) => candidate._id === filter._id)!;
        row.keys = update.$set.keys;
        return { modifiedCount: 1 };
      },
    ),
  };
  const db = { collection: jest.fn(() => collection) } as never;
  return { rows, collection, db };
};

describe('media library re-key', () => {
  it('reports what it would change without writing on a dry run', async () => {
    const { db, collection } = fixture();
    const report = await new MediaLibraryRekey(db, false, 'fixture').run();
    expect(report.mode).toBe('DRY RUN');
    expect(report.scanned).toBe(3);
    expect(report.changed.map((row) => row.id).sort()).toEqual([
      'gta3',
      'gta5',
    ]);
    expect(report.changed.find((row) => row.id === 'gta5')).toMatchObject({
      before: ['gta', 'قراند'],
      after: ['gta v', '5 قراند'],
    });
    expect(report.sharedKeys).toEqual([]);
    expect(collection.updateOne).not.toHaveBeenCalled();
  });

  it('writes the new keys with --apply, and a second run changes nothing', async () => {
    const { db, rows } = fixture();
    const first = await new MediaLibraryRekey(db, true, 'fixture').run();
    expect(first.updated).toBe(2);
    expect(rows.find((row) => row._id === 'gta3')!.keys).toEqual([
      libraryKey('Grand Theft Auto III'),
      '3 قراند',
    ]);
    const second = await new MediaLibraryRekey(db, true, 'fixture').run();
    expect(second.changed).toEqual([]);
    expect(second.updated).toBe(0);
  });

  it('names rows of one kind that would answer to the same key', async () => {
    const { db, rows } = fixture();
    rows.push({
      _id: 'gta5-again',
      kind: 'work-or-scene',
      name: 'Grand Theft Auto V',
      nameAr: 'قراند 5',
      aliases: [],
      keys: [oldKey('Grand Theft Auto V')],
    });
    const report = await new MediaLibraryRekey(db, false, 'fixture').run();
    expect(report.sharedKeys).toEqual([
      {
        kind: 'work-or-scene',
        key: libraryKey('قراند 5'),
        names: ['GTA V', 'Grand Theft Auto V'],
      },
    ]);
  });
});
