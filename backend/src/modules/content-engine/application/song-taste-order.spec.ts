import type { SongLibraryRecord } from '../domain/song-library';
import { FirstNoteSongCatalogService } from './first-note-song-catalog.service';
import { SongLibraryService } from './song-library.service';

const SCOPE = 'iraqi-music';
const decided = (
  artistId: number,
  status: 'approved' | 'rejected',
  trackId = 900 + artistId,
) =>
  ({
    scopeKey: SCOPE,
    artistId,
    trackId,
    status,
    year: null,
    fame: { source: 'saudi-chart', days: 10, peak: 1 },
  }) as SongLibraryRecord;

describe('the order a batch takes unused songs in', () => {
  const pin = (trackId: number, artistId: number, fame = 'known') => ({
    key: `${artistId}/${trackId}`,
    artist: {
      artistId,
      name: `Singer ${artistId}`,
      nameAr: `مغني ${artistId}`,
    },
    trackId,
    titleAr: `أغنية ${trackId}`,
    titleStore: `Song ${trackId}`,
    fame,
    countryAr: 'العراق',
    singleSinger: true,
  });
  const order = async (
    songs: readonly SongLibraryRecord[] | undefined,
    pins: object[],
    count: number,
  ) => {
    const random = jest.fn(() => 0.999);
    const service = new FirstNoteSongCatalogService(
      {
        listArtistSongs: async () => [],
        lookupTracks: async (ids: readonly number[]) =>
          ids.map((trackId) => ({
            trackId,
            artistId: (pins as { trackId: number; artist: any }[]).find(
              (one) => one.trackId === trackId,
            )!.artist.artistId,
            trackName: `Song ${trackId}`,
            artistName: 'Singer',
            previewUrl: `https://audio-ssl.itunes.apple.com/${trackId}.m4a`,
            trackViewUrl: `https://music.apple.com/sa/song/${trackId}`,
            releaseYear: 2020,
          })),
      } as never,
      {
        sleep: async () => undefined,
        random,
        pinnedSongs: { [SCOPE]: { songs: pins } } as never,
        ...(songs ? { decidedSongs: () => songs } : {}),
      },
    );
    const catalog = await service.build({
      scopeKey: SCOPE,
      count,
      variantKeys: Array.from({ length: count }, () => undefined),
      usedEntityIds: [],
    });
    return {
      ids: catalog!.songs.map(({ track }) => track.trackId),
      random,
    };
  };
  const onePerSinger = [1, 2, 3, 4, 5, 6].map((n) => pin(n, n));

  it('takes the singers the owner approves first, and every fourth at random', async () => {
    const { ids } = await order(
      [
        ...[1, 2, 3].map((n) => decided(6, 'approved', 60 + n)),
        ...[1, 2].map((n) => decided(5, 'approved', 50 + n)),
        ...[1, 2, 3].map((n) => decided(1, 'rejected', 10 + n)),
      ],
      onePerSinger,
      6,
    );
    expect(ids.slice(0, 2)).toEqual([6, 5]);
    // 0.999 takes the last one left: the singer turned down three times.
    expect(ids[3]).toBe(1);
    expect(ids).toHaveLength(6);
  });

  it('still gives every singer a song before any has two', async () => {
    const { ids } = await order(
      [decided(1, 'approved')],
      [pin(1, 1), pin(11, 1), pin(2, 2), pin(3, 3)],
      4,
    );
    expect(ids[0]).toBeLessThan(12);
    expect(new Set(ids.slice(0, 3).map((id) => id % 10)).size).toBe(3);
  });

  it('is the plain shuffle while nothing was decided', async () => {
    const plain = await order(undefined, onePerSinger, 6);
    const undecided = await order([], onePerSinger, 6);
    expect(undecided.ids).toEqual(plain.ids);
    expect(undecided.random.mock.calls).toEqual(plain.random.mock.calls);
  });
});

describe('the waiting songs in Admin', () => {
  const row = (trackId: number, artistId: number, scopeKey = SCOPE) => ({
    ...decided(artistId, 'approved', trackId),
    _id: `s${trackId}`,
    scopeKey,
    status: 'proposed',
  });
  const list = async (
    songs: readonly SongLibraryRecord[],
    status: 'proposed' | 'approved' = 'proposed',
  ) => {
    const rows = [row(1, 1), row(2, 2), row(3, 3), row(4, 2, 'zz')];
    const query: Record<string, unknown> = {};
    for (const step of ['sort', 'limit', 'lean']) query[step] = () => query;
    query.exec = async () => rows;
    const service = new SongLibraryService(
      {
        find: () => query,
        aggregate: () => ({ exec: async () => [] }),
      } as never,
      { decided: () => songs } as never,
    );
    return (await service.list({ status })).songs.map(({ trackId }) => trackId);
  };

  it('start with what the owner is likely to approve, Scope by Scope', async () => {
    const taste = [
      decided(1, 'rejected'),
      decided(3, 'approved'),
      decided(3, 'approved', 31),
    ];
    expect(await list(taste)).toEqual([3, 2, 1, 4]);
    expect(await list([])).toEqual([1, 2, 3, 4]);
    expect(await list(taste, 'approved')).toEqual([1, 2, 3, 4]);
  });
});
