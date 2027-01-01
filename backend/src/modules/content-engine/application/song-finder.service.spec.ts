import type { SongLibraryRecord } from '../domain/song-library';
import type { ChartRow } from '../domain/song-title-match';
import type { ArtistSong } from '../infrastructure/itunes-song-preview.discovery';
import { SongSiteRefused } from '../infrastructure/song-source.reader';
import { SongFinderService } from './song-finder.service';

const AYED = 77;
const PINS = {
  'saudi-music': {
    songs: [
      {
        key: 'ayed/pinned',
        artist: {
          name: 'Test Singer',
          nameAr: 'فنان تجربة',
          itunesName: 'Test Singer',
          artistId: AYED,
        },
        trackId: 1,
        titleAr: 'مثبتة',
        titleStore: 'Muthabbata',
        fame: 'icon',
        countryAr: 'السعودية',
        singleSinger: true,
      },
    ],
  },
};

const track = (trackId: number, trackName: string, over = {}): ArtistSong =>
  ({
    trackId,
    artistId: AYED,
    artistName: 'Test Singer',
    trackName,
    collectionName: `${trackName} - Single`,
    previewUrl: `https://audio-ssl.itunes.apple.com/${trackId}.m4a`,
    trackViewUrl: 'https://music.apple.com/x',
    releaseYear: 2020,
    genre: 'Khaleeji',
    ...over,
  }) as ArtistSong;

const lean = <T>(value: T) => ({ lean: () => ({ exec: async () => value }) });

function setup(input: {
  songs: ArtistSong[];
  chart?: ChartRow[];
  held?: Partial<SongLibraryRecord>[];
  deezerYear?: number | null;
  arabic?: Record<number, string>;
}) {
  const library: Record<string, unknown>[] = [];
  const singers: Record<string, unknown>[] = [];
  const jobs: unknown[] = [];
  const refused = new Set<string>();
  const reader = {
    ready: true,
    now: () => Date.UTC(2026, 11, 29),
    open: () => ({ refused, asked: 0 }),
    notesOf: () => [...refused].map((site) => `${site} ما رد`),
    chart: jest.fn(async () => input.chart ?? []),
    catalogue: jest.fn(async (_: unknown, id: number) =>
      id === AYED ? input.songs : [],
    ),
    arabicTitle: jest.fn(
      async (_: unknown, id: number) => input.arabic?.[id] ?? null,
    ),
    artistNamed: jest.fn(async (_: unknown, name: string) => [
      track(900, 'X', {
        artistId: 90,
        artistName: name,
        genre: 'Egyptian Pop',
      }),
    ]),
    videos: jest.fn(async () => []),
    deezerSongs: jest.fn(async (_: unknown, query: string) => [
      {
        title: query.replace('Test Singer ', ''),
        artist: 'Test Singer',
        albumId: 3,
      },
    ]),
    deezerAlbumYear: jest.fn(async () => input.deezerYear ?? null),
  };
  const upsert =
    (rows: Record<string, unknown>[]) =>
    (
      _: unknown,
      { $setOnInsert }: { $setOnInsert: Record<string, unknown> },
    ) => ({
      exec: async () => {
        rows.push($setOnInsert);
        return { upsertedCount: 1 };
      },
    });
  const finder = new SongFinderService(
    { find: () => lean(input.held ?? []), updateOne: upsert(library) } as never,
    { find: () => lean([]), updateOne: upsert(singers) } as never,
    {
      updateOne: (...args: unknown[]) => ({
        exec: async () => jobs.push(args),
      }),
    } as never,
    { firstNotePins: () => PINS, refresh: async () => undefined } as never,
    reader as never,
  );
  return { finder, reader, library, singers, jobs, refused };
}

const only = (finder: SongFinderService, key: string) => {
  finder.recipes = jest
    .requireActual('../domain/song-sources')
    .SONG_SOURCE_RECIPES.filter(
      (recipe: { key: string }) => recipe.key === key,
    );
};

describe('SongFinderService', () => {
  it('takes chart songs of checked singers, as `sourced`, with the evidence', async () => {
    const { finder, library } = setup({
      songs: [track(10, 'حبيبي'), track(11, 'ثانية')],
      chart: [
        { artist: 'Test Singer', title: 'حبيبي', days: 400, peak: 2 },
        { artist: 'Someone Else', title: 'غيرها', days: 900, peak: 1 },
      ],
      deezerYear: 2020,
    });
    only(finder, 'saudi-chart');
    const done = await finder.refill({ scopeKey: 'saudi-music', songs: 5 });
    expect(done).toMatchObject({ added: 1, dated: 1 });
    expect(library).toEqual([
      expect.objectContaining({
        trackId: 10,
        titleAr: 'حبيبي',
        status: 'sourced',
        fame: { source: 'saudi-chart', days: 400, peak: 2 },
        year: 2020,
        yearSource: 'store and deezer',
        foundBy: 'saudi-chart',
      }),
    ]);
  });

  it('leaves the year out when the second source does not agree', async () => {
    const { finder, library } = setup({
      songs: [track(10, 'حبيبي')],
      deezerYear: 2011,
    });
    only(finder, 'known-songs');
    await finder.refill({ scopeKey: 'saudi-music', songs: 1 });
    expect(library[0]).toMatchObject({ year: null, yearSource: null });
  });

  it('never takes a song again, a pin, a trend, a version or an unproven title', async () => {
    const { finder, library } = setup({
      songs: [
        track(1, 'مثبتة'),
        track(20, 'مرفوضة'),
        track(21, 'كوتو موتو'),
        track(22, 'حبيبي (Remix)'),
        track(23, 'Zaalan'),
        track(24, 'دعاء', { genre: 'Islamic' }),
        track(25, 'مقبولة'),
      ],
      held: [
        {
          trackId: 999,
          artistId: AYED,
          titleAr: 'مرفوضة',
          titleStore: 'Marfoda',
          alternates: [],
          singerAr: 'فنان تجربة',
          singerLatin: 'Test Singer',
        },
      ],
      arabic: { 23: 'شي ثاني' },
    });
    only(finder, 'known-songs');
    await finder.refill({ scopeKey: 'saudi-music', songs: 20 });
    expect(library.map(({ trackId }) => trackId)).toEqual([25]);
  });

  it('stops when it has enough', async () => {
    const { finder, library } = setup({
      songs: ['واحد', 'اثنين', 'ثلاثة', 'أربعة'].map((title, at) =>
        track(30 + at, title),
      ),
    });
    only(finder, 'known-songs');
    await finder.refill({ scopeKey: 'saudi-music', songs: 2 });
    expect(library).toHaveLength(2);
  });

  it('takes a song of each new singer before another of one it has', async () => {
    const { finder, reader, library } = setup({
      songs: ['واحد', 'اثنين', 'ثلاثة'].map((title, at) =>
        track(30 + at, title),
      ),
    });
    only(finder, 'known-songs');
    const read = reader.catalogue.getMockImplementation()!;
    // Everybody else on the Scope's list has two songs of their own.
    reader.catalogue.mockImplementation(async (session, id) =>
      id === AYED
        ? read(session, id)
        : ['أولى', 'ثانية'].map((title, at) =>
            track(id * 10 + at, title, { artistId: id }),
          ),
    );
    await finder.refill({ scopeKey: 'saudi-music', songs: 4 });
    const artists = library.map(({ artistId }) => artistId);
    expect(artists).toHaveLength(4);
    expect(new Set(artists).size).toBe(4);
    // The pin is a song of this one already.
    expect(artists).not.toContain(AYED);
  });

  it('writes a refusal on the batch and keeps what it found', async () => {
    const { finder, reader, library, jobs, refused } = setup({
      songs: [track(40, 'حبيبي')],
    });
    reader.chart.mockImplementation(async () => {
      refused.add('chart');
      throw new SongSiteRefused('chart');
    });
    const done = await finder.refill({
      scopeKey: 'saudi-music',
      songs: 1,
      jobId: 'job-1',
    });
    expect(library).toHaveLength(1);
    expect(done.notes).toEqual(['chart ما رد']);
    expect(jobs).toEqual([
      [{ _id: 'job-1' }, { $addToSet: { notes: { $each: ['chart ما رد'] } } }],
    ]);
  });

  it('gives an old song no year, for both sources date its reissue', async () => {
    const { finder, reader, library } = setup({ songs: [], deezerYear: 2020 });
    only(finder, 'classics');
    reader.catalogue.mockImplementation(async (_, id) => [
      track(50, 'حبيبي', { artistId: id }),
    ]);
    reader.videos.mockImplementation((async (_: unknown, query: string) => [
      { id: 'abcdefghijk', title: query, channel: 'x', views: 2_000_000 },
    ]) as never);
    await finder.refill({ scopeKey: 'saudi-music', songs: 1 });
    expect(library[0]).toMatchObject({
      fame: { source: 'youtube-views', views: 2_000_000 },
      year: null,
      yearSource: null,
    });
  });

  it('goes on with the singers it has when the store refuses one', async () => {
    const { finder, reader, library } = setup({ songs: [track(41, 'حبيبي')] });
    only(finder, 'known-songs');
    const read = reader.catalogue.getMockImplementation()!;
    reader.catalogue.mockImplementation(async (session, id) => {
      if (id !== AYED) throw new SongSiteRefused('store');
      return read(session, id);
    });
    await finder.refill({ scopeKey: 'saudi-music', songs: 1 });
    expect(library).toHaveLength(1);
  });

  it('proposes a singer often in the chart, and only suggests the Scope', async () => {
    const row = (title: string) => ({
      artist: 'New Name',
      title,
      days: 100,
      peak: 3,
    });
    const { finder, singers, library } = setup({
      songs: [],
      chart: [row('Wahid'), row('Thani'), row('Khams')],
    });
    only(finder, 'new-singers');
    await finder.refill({ scopeKey: 'saudi-music', songs: 1 });
    expect(library).toEqual([]);
    expect(singers).toEqual([
      expect.objectContaining({
        nameLatin: 'New Name',
        artistIds: [90],
        suggestedScopeKey: 'egyptian-music',
        status: 'proposed',
        evidence: {
          songs: 3,
          days: 300,
          examples: ['Wahid', 'Thani', 'Khams'],
        },
      }),
    ]);
  });

  it('never suggests the foreign Scope for a singer with an Arabic title', async () => {
    const { finder, reader, singers } = setup({
      songs: [],
      chart: ['اضم حبك', 'Nsany', 'Tamr'].map((title) => ({
        artist: 'New Name',
        title,
        days: 100,
        peak: 3,
      })),
    });
    reader.artistNamed.mockImplementation(async (_, name) => [
      track(900, 'X', { artistId: 90, artistName: name, genre: 'Pop' }),
    ]);
    only(finder, 'new-singers');
    await finder.refill({ scopeKey: 'saudi-music', songs: 1 });
    expect(singers[0]).toMatchObject({ suggestedScopeKey: null });
  });

  it('asks nothing for a Scope with no checked singer', async () => {
    const { finder, reader } = setup({ songs: [] });
    expect(await finder.covers('spacetoon-anime')).toBe(false);
    await finder.refill({ scopeKey: 'spacetoon-anime', songs: 4 });
    expect(reader.chart).not.toHaveBeenCalled();
  });
});
