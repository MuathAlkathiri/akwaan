import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { FACE_SUBJECTS } from '../domain/football/player-faces';
import {
  MediaLibraryService,
  libraryKey,
  storedEntryKeys,
} from './media-library.service';

const actor = { id: 'admin-1', email: 'admin@example.test' } as never;
const ASSET = {
  url: `/uploads/world-content/content-items/engine-${'a'.repeat(64)}.png`,
  mimetype: 'image/png',
  width: 600,
  height: 600,
  sha256: 'a'.repeat(64),
};
const file = { buffer: Buffer.from('png') };
const ASKING = {
  scopeKey: 'premier-league',
  mechanicKey: 'bomb',
  context: {
    purpose: 'gameplay' as const,
    realm: null,
    framing: null,
    photographOnly: false,
  },
};

const chain = <T>(value: T) => {
  const query = {
    sort: () => query,
    limit: () => query,
    lean: () => query,
    exec: async () => value,
  };
  return query;
};

const build = (
  options: {
    existing?: Record<string, unknown> | null;
    ingest?: Record<string, unknown>;
    findThrows?: boolean;
    /** Rows `find` answers with, in the order the database gives them. */
    rows?: Record<string, unknown>[];
    deleted?: number;
    /** Undefined means no provider is switched on. */
    discovery?: Record<string, unknown>[];
  } = {},
) => {
  const entries = {
    find: jest.fn(() => {
      if (options.findThrows) throw new Error('db down');
      return chain(
        options.rows ?? (options.existing ? [options.existing] : []),
      );
    }),
    findOne: jest.fn(() => {
      if (options.findThrows) throw new Error('db down');
      return chain(options.existing ?? null);
    }),
    create: jest.fn(async (doc: Record<string, unknown>) => ({
      toObject: () => ({ _id: 'entry-1', ...doc }),
    })),
    deleteOne: jest.fn(() => chain({ deletedCount: options.deleted ?? 1 })),
  };
  const ingestion = {
    ingestBytes: jest.fn(
      async () => options.ingest ?? { status: 'resolved', asset: ASSET },
    ),
    ingestRemote: jest.fn(
      async () => options.ingest ?? { status: 'resolved', asset: ASSET },
    ),
  };
  const discovery = {
    isAvailable: jest.fn(() => options.discovery !== undefined),
    discover: jest.fn(async () => ({
      candidates: options.discovery ?? [],
      reports: [],
    })),
  };
  const service = new MediaLibraryService(
    entries as never,
    ingestion as never,
    discovery as never,
  );
  return { service, entries, ingestion, discovery };
};

describe('libraryKey', () => {
  it('treats spellings of one name as one key', () => {
    expect(libraryKey('Leicester City F.C.')).toBe(
      libraryKey('Leicester City FC'),
    );
    expect(libraryKey("N'Golo Kanté")).toBe(libraryKey("N'Golo Kante"));
    expect(libraryKey('نادي ليستر سيتي')).toBe(libraryKey('ليستر سيتي'));
  });

  it('keeps different subjects apart', () => {
    expect(libraryKey('Manchester City')).not.toBe(
      libraryKey('Manchester United'),
    );
  });

  /**
   * 2026-12-13: «قراند 3» and «قراند 4» both keyed «قراند», and "GTA V" keyed
   * "gta", so GTA IV and V were refused as duplicates of GTA III and a GTA IV
   * question could have been handed GTA III's cover.
   */
  it.each([
    ['قراند 3', 'قراند 4'],
    ['GTA V', 'GTA'],
    ['GTA V', 'GTA IV'],
    ['Grand Theft Auto V', 'Grand Theft Auto IV'],
    ['Grand Theft Auto V', 'Grand Theft Auto'],
    ['Grand Theft Auto III', 'Grand Theft Auto IV'],
    ['Final Fantasy X', 'Final Fantasy'],
    ['FIFA 2', 'FIFA 3'],
  ])('keeps %s and %s apart by their number', (a, b) => {
    expect(libraryKey(a)).not.toBe(libraryKey(b));
  });

  it('reads Arabic-Indic digits as the digits they are', () => {
    expect(libraryKey('قراند ٣')).toBe(libraryKey('قراند 3'));
    expect(libraryKey('قراند ٣')).not.toBe(libraryKey('قراند ٤'));
    expect(libraryKey('كأس العالم ٢٠٢٢')).toBe(libraryKey('كأس العالم 2022'));
  });

  it('still ignores a person’s initial', () => {
    expect(libraryKey('J. Smith')).toBe(libraryKey('Smith'));
    // An initial that happens to be a numeral letter is still an initial.
    expect(libraryKey('I. Rakitić')).toBe(libraryKey('Rakitic'));
    expect(libraryKey('V. van Dijk')).toBe(libraryKey('van Dijk'));
    expect(libraryKey('Leicester City F.C.')).toBe(
      libraryKey('Leicester City'),
    );
  });
});

describe('storedEntryKeys', () => {
  it('recomputes a named row from every name it answers to', () => {
    expect(
      storedEntryKeys({
        kind: 'work-or-scene',
        name: 'Grand Theft Auto IV',
        nameAr: 'قراند ٤',
        aliases: ['GTA IV', 'GTA 4'],
      }).sort(),
    ).toEqual(
      [
        libraryKey('Grand Theft Auto IV'),
        libraryKey('قراند 4'),
        libraryKey('GTA IV'),
        libraryKey('GTA 4'),
      ].sort(),
    );
  });

  it('recomputes a tagged car photo from its tag, and leaves an untagged one on its name', () => {
    const vehicle = {
      tagStatus: 'tagged',
      identityKey: 'bmw|3 series|e30',
      make: 'BMW',
      model: '3 Series',
      generation: 'E30',
    };
    expect(
      storedEntryKeys({
        kind: 'vehicle-photo',
        name: 'vehicle-photo:x',
        vehicle,
      }),
    ).toEqual([
      'bmw|3 series|e30',
      libraryKey('BMW 3 Series'),
      libraryKey('BMW 3 Series E30'),
    ]);
    expect(libraryKey('BMW 3 Series')).toBe('3 bmw series');
    expect(
      storedEntryKeys({
        kind: 'vehicle-photo',
        name: 'vehicle-photo:y',
        vehicle: { ...vehicle, tagStatus: 'rejected' },
      }),
    ).toEqual(['vehicle-photo:y']);
  });
});

describe('asking the archive for a player', () => {
  /**
   * A nickname is not a person to a picture archive. «Piazza» came back as six
   * Italian squares and a cart wheel; «Félix» as a Portuguese forward, a map
   * of where the name is common, and a photographer who died in 1910 (owner,
   * 2026-12-01). Phrases are searched in order until the limit fills, so the
   * bare name never reached a second phrase to be rescued by.
   */
  it('says the man is a footballer before it says his name', async () => {
    const { service, discovery } = build({ discovery: [] });
    await service.suggestions('بياتسا', 'person');
    const [query] = discovery.discover.mock.calls[0] as unknown as [
      { leadPhrases?: string[]; subject: string },
    ];
    expect(query.leadPhrases).toEqual(['Piazza footballer']);
    // The bare name still runs, after it: a name that needed no help fills
    // the rest of the page from it.
    expect(query.subject).toBe('Piazza');
  });

  it('leaves a subject that is not a person alone', async () => {
    const { service, discovery } = build({ discovery: [] });
    await service.suggestions('Leicester City F.C.', 'club-or-brand-mark');
    const [query] = discovery.discover.mock.calls[0] as unknown as [
      { leadPhrases?: string[] },
    ];
    expect(query.leadPhrases).toBeUndefined();
  });
});

describe('MediaLibraryService', () => {
  it('stores the verified bytes and files the entry under every name it goes by', async () => {
    const { service, entries, ingestion } = build();
    const view = await service.add(
      {
        name: 'Leicester City F.C.',
        nameAr: 'ليستر سيتي',
        aliases: 'Leicester, The Foxes',
      },
      file,
      actor,
    );
    expect(ingestion.ingestBytes).toHaveBeenCalledWith({
      bytes: file.buffer,
      acquisition: 'upload',
      provenance: { provider: 'media-library' },
    });
    const [stored] = entries.create.mock.calls[0] as unknown as [
      Record<string, any>,
    ];
    expect(stored).toMatchObject({
      name: 'Leicester City F.C.',
      nameAr: 'ليستر سيتي',
      aliases: ['Leicester', 'The Foxes'],
      // A crest is the common case, so it is the default kind.
      kind: 'club-or-brand-mark',
      asset: ASSET,
      createdBy: 'admin-1',
    });
    expect(stored.keys).toEqual(
      expect.arrayContaining([
        libraryKey('Leicester City F.C.'),
        libraryKey('ليستر سيتي'),
        libraryKey('The Foxes'),
      ]),
    );
    expect(view).toMatchObject({ id: 'entry-1', name: 'Leicester City F.C.' });
  });

  it('refuses a second picture for a subject the library already answers to', async () => {
    const { service, ingestion } = build({
      existing: {
        _id: 'e',
        name: 'Leicester City F.C.',
        kind: 'club-or-brand-mark',
      },
    });
    await expect(
      service.add({ name: 'Leicester City FC' }, file, actor),
    ).rejects.toBeInstanceOf(ConflictException);
    // Nothing was stored for an upload that was going to be refused.
    expect(ingestion.ingestBytes).not.toHaveBeenCalled();
  });

  it('stores GTA IV beside GTA III: a sequel is not a duplicate', async () => {
    const gta3 = {
      _id: 'gta3',
      name: 'Grand Theft Auto III',
      kind: 'work-or-scene',
      keys: storedEntryKeys({
        kind: 'work-or-scene',
        name: 'Grand Theft Auto III',
        nameAr: 'قراند 3',
        aliases: ['GTA III'],
      }),
    };
    const { service, entries } = build();
    // The database's own `keys: { $in }` overlap, against the one stored row.
    entries.findOne.mockImplementation(((query: {
      kind: string;
      keys: { $in: string[] };
    }) =>
      chain(
        query.kind === gta3.kind &&
          query.keys.$in.some((key) => gta3.keys.includes(key))
          ? gta3
          : null,
      )) as never);

    await expect(
      service.add(
        {
          name: 'Grand Theft Auto IV',
          nameAr: 'قراند ٤',
          aliases: 'GTA IV',
          kind: 'work-or-scene',
        },
        file,
        actor,
      ),
    ).resolves.toMatchObject({ name: 'Grand Theft Auto IV' });
    // The same game under another spelling is still refused.
    await expect(
      service.add(
        { name: 'GTA III', nameAr: 'قراند ٣', kind: 'work-or-scene' },
        file,
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it.each([
    ['no name', { name: '  ' }, file],
    ['a name with nothing comparable in it', { name: 'F.C.' }, file],
    ['an unknown kind', { name: 'Arsenal', kind: 'meme' }, file],
    ['no file', { name: 'Arsenal' }, undefined],
  ])('refuses %s', async (_name, input, upload) => {
    const { service } = build();
    await expect(service.add(input, upload, actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('reports bytes that are not a usable image', async () => {
    const { service, entries } = build({
      ingest: { status: 'failed', failureReason: 'NOT_AN_IMAGE', detail: 'x' },
    });
    await expect(
      service.add({ name: 'Arsenal' }, file, actor),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(entries.create).not.toHaveBeenCalled();
  });

  it('finds an entry by any of the names asked for, within the kind', async () => {
    const { service, entries } = build({
      existing: {
        _id: 'e',
        name: 'Leicester City F.C.',
        kind: 'club-or-brand-mark',
        asset: ASSET,
        createdByEmail: 'a',
      },
    });
    const [found] = await service.findAll(
      ['Leicester City F.C.', 'نادي ليستر سيتي', undefined],
      'club-or-brand-mark',
      ASKING,
    );
    expect(found?.asset).toEqual(ASSET);
    expect(entries.find).toHaveBeenCalledWith({
      kind: 'club-or-brand-mark',
      keys: {
        $in: [libraryKey('Leicester City F.C.'), libraryKey('ليستر سيتي')],
      },
    });
  });

  it('prefers the row the earliest name asked for matches', async () => {
    const row = (name: string, url: string) => ({
      _id: name,
      name,
      kind: 'place',
      keys: [libraryKey(name)],
      asset: { ...ASSET, url },
      createdByEmail: 'a',
    });
    // The database answers the alias's row first; the main name still wins.
    const { service } = build({
      rows: [
        row('Starfish', 'https://cdn.example/starfish.png'),
        row('Starfish Island', 'https://cdn.example/starfish-island.png'),
      ],
    });
    const [found] = await service.findAll(
      ['Starfish Island', 'Starfish Island locator map', 'Starfish'],
      'place',
      ASKING,
    );
    expect(found?.name).toBe('Starfish Island');
    expect(found?.asset.url).toBe('https://cdn.example/starfish-island.png');
  });

  it('answers nothing, never throws, when it cannot look', async () => {
    expect(
      await build().service.findAll([undefined, ''], 'person', ASKING),
    ).toEqual([]);
    expect(
      await build({ findThrows: true }).service.findAll(
        ['Arsenal'],
        'person',
        ASKING,
      ),
    ).toEqual([]);
  });

  it('removes an entry, and says so when there is none', async () => {
    const id = 'a'.repeat(24);
    expect(await build().service.remove(id)).toEqual({ id });
    await expect(
      build({ deleted: 0 }).service.remove(id),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(build().service.remove('nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

/**
 * Suggestions: the licensed providers' pictures, offered for a choice.
 *
 * Thirty-three faces finish every lineup we hold, and before this they were
 * thirty-three hunts with no licence written down anywhere. The engine already
 * had the search — it filled القنبلة slots with it — and the library simply
 * did not ask.
 */
describe('offering the library a picture to adopt', () => {
  const found = (over: Record<string, unknown> = {}) => ({
    provider: 'wikimedia-commons',
    rank: 0,
    matchedPhrase: 'Kaká',
    title: 'Kaká in 2009',
    downloadUrl: 'https://upload.example.test/kaka-800.jpg',
    originalUrl: 'https://upload.example.test/kaka.jpg',
    pageUrl: 'https://commons.example.test/File:Kaka.jpg',
    width: 800,
    height: 1000,
    originalMimetype: 'image/jpeg',
    licence: { name: 'CC BY-SA 4.0', url: null, attributionRequired: true },
    author: 'A Photographer',
    ...over,
  });

  /** A player the recorded lineups actually name, read from the data. */
  const player = FACE_SUBJECTS.find((subject) => subject.latin)!;

  it('searches the Latin spelling, because Commons files the name that way', async () => {
    const { service, discovery } = build({ discovery: [found()] });
    const result = await service.suggestions(player.name);

    expect(result.phrase).toBe(player.latin);
    expect(discovery.discover).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: player.latin,
        // The Arabic name is still worth one phrase: some files carry it.
        alternatives: [player.name],
        kind: 'person',
      }),
    );
  });

  it('states the licence the provider stated, and where to read it', async () => {
    const { service } = build({ discovery: [found()] });
    const [suggestion] = (await service.suggestions(player.name)).suggestions;

    expect(suggestion.licenceNote).toContain('CC BY-SA 4.0');
    expect(suggestion.licenceNote).toContain('A Photographer');
    expect(suggestion.pageUrl).toBe(
      'https://commons.example.test/File:Kaka.jpg',
    );
  });

  it('says plainly that nothing is switched on, rather than "no pictures exist"', async () => {
    const { service, discovery } = build();
    const result = await service.suggestions(player.name);

    expect(result.available).toBe(false);
    expect(result.suggestions).toEqual([]);
    expect(discovery.discover).not.toHaveBeenCalled();
  });

  it('searches the name it was given for a subject no lineup names', async () => {
    const { service, discovery } = build({ discovery: [] });
    const result = await service.suggestions('شعار نادي الهلال', 'club-or-brand-mark');

    expect(result.phrase).toBe('شعار نادي الهلال');
    expect(discovery.discover).toHaveBeenCalledWith(
      expect.objectContaining({ alternatives: [], kind: 'club-or-brand-mark' }),
    );
  });

  it('refuses a kind the media contract does not know', async () => {
    const { service } = build({ discovery: [] });
    await expect(service.suggestions('Kaká', 'mascot')).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe('adopting a suggested picture', () => {
  const adopt = (over: Record<string, unknown> = {}) => ({
    name: 'كاكا',
    nameAr: 'كاكا',
    kind: 'person',
    url: 'https://upload.example.test/kaka-800.jpg',
    provider: 'wikimedia-commons',
    licenceNote: 'CC BY-SA 4.0 — by A Photographer — via wikimedia-commons',
    ...over,
  });

  it('downloads it through the guarded path and keeps its licence', async () => {
    const { service, ingestion, entries } = build();
    const entry = await service.adoptSuggestion(adopt(), actor);

    expect(ingestion.ingestRemote).toHaveBeenCalledWith({
      url: 'https://upload.example.test/kaka-800.jpg',
      provenance: {
        provider: 'wikimedia-commons',
        licenceNote:
          'CC BY-SA 4.0 — by A Photographer — via wikimedia-commons',
      },
    });
    // Never the upload path: a retrieved picture that records as an upload
    // loses the one thing adopting it was for.
    expect(ingestion.ingestBytes).not.toHaveBeenCalled();
    expect(entries.create).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'person', keys: [libraryKey('كاكا')] }),
    );
    expect(entry.asset).toEqual(ASSET);
  });

  it('refuses anything but an https address', async () => {
    const { service, ingestion } = build();
    for (const url of ['http://upload.example.test/x.jpg', 'file:///etc/passwd', '']) {
      await expect(
        service.adoptSuggestion(adopt({ url }), actor),
      ).rejects.toThrow(BadRequestException);
    }
    expect(ingestion.ingestRemote).not.toHaveBeenCalled();
  });

  it('holds to one picture per subject, as an upload does', async () => {
    const { service, ingestion } = build({
      existing: { name: 'كاكا', keys: [libraryKey('كاكا')] },
    });
    await expect(service.adoptSuggestion(adopt(), actor)).rejects.toThrow(
      ConflictException,
    );
    // Refused before the download: the clash is knowable without it.
    expect(ingestion.ingestRemote).not.toHaveBeenCalled();
  });

  it('reports a download that failed instead of writing a half entry', async () => {
    const { service, entries } = build({
      ingest: {
        status: 'failed',
        failureReason: 'MEDIA_RETRIEVAL_FAILED',
        detail: 'the provider returned HTTP 404',
      },
    });
    await expect(service.adoptSuggestion(adopt(), actor)).rejects.toThrow(
      UnprocessableEntityException,
    );
    expect(entries.create).not.toHaveBeenCalled();
  });
});
