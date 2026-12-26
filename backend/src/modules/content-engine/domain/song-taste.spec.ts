import type { SongLibraryRecord, SongLibraryStatus } from './song-library';
import { songTaste, weaveByTaste } from './song-taste';

const song = (
  status: SongLibraryStatus,
  over: Partial<SongLibraryRecord> = {},
): SongLibraryRecord =>
  ({
    scopeKey: 'iraqi-music',
    trackId: 1,
    artistId: 1,
    year: 2015,
    fame: { source: 'saudi-chart', days: 200, peak: 1 },
    status,
    flags: [],
    ...over,
  }) as SongLibraryRecord;
const times = (count: number, make: (n: number) => SongLibraryRecord) =>
  Array.from({ length: count }, (_, n) => make(n));

describe('the taste of songs', () => {
  it('puts a singer the owner likes first, and one he turns down last', () => {
    const score = songTaste([
      ...times(4, () => song('approved', { artistId: 1 })),
      ...times(4, () => song('rejected', { artistId: 2 })),
    ]);
    const of = (artistId: number) => score(song('proposed', { artistId }));
    expect(of(1)).toBeGreaterThan(of(3));
    expect(of(3)).toBeGreaterThan(of(2));
  });

  it('does not bury a singer for one rejection', () => {
    const decided = [
      ...times(6, () => song('approved', { artistId: 9 })),
      ...times(4, () => song('rejected', { artistId: 2 })),
      song('rejected', { artistId: 1 }),
    ];
    const score = songTaste(decided);
    const once = score(song('proposed', { artistId: 1 }));
    expect(once).toBeGreaterThan(score(song('proposed', { artistId: 2 })));
    expect(once).toBeGreaterThan(0.3);
  });

  it('breaks a tie by the days and years the owner approves in that Scope', () => {
    const score = songTaste(
      times(6, (n) => song('approved', { artistId: 10 + n, year: 2014 + n })),
    );
    const near = score(song('proposed', { artistId: 1 }));
    const old = score(song('proposed', { artistId: 1, year: 1980 }));
    const both = score(
      song('proposed', {
        artistId: 1,
        year: 1980,
        fame: { source: 'saudi-chart', days: 3, peak: 90 },
      }),
    );
    expect(near).toBeGreaterThan(old);
    expect(old).toBeGreaterThan(both);
    // Another Scope's range says nothing about this one.
    expect(
      score(song('proposed', { artistId: 1, scopeKey: 'x', year: 1980 })),
    ).toBe(score(song('proposed', { artistId: 1, scopeKey: 'x' })));
  });

  it('lets a singer count for more than any range', () => {
    const score = songTaste([
      ...times(3, () => song('approved', { artistId: 1 })),
      ...times(3, () => song('rejected', { artistId: 2 })),
      ...times(6, (n) => song('approved', { artistId: 10 + n })),
    ]);
    expect(
      score(song('proposed', { artistId: 1, year: 1980 })),
    ).toBeGreaterThan(score(song('proposed', { artistId: 2 })));
  });
});

describe('one song in four stays random', () => {
  it('takes the last one left at every fourth place, and the best elsewhere', () => {
    const last = () => 0.999;
    expect(weaveByTaste([[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]], last)).toEqual([
      1, 2, 3, 10, 4, 5, 6, 9, 7, 8,
    ]);
  });

  it('counts on from one round to the next, and never mixes them', () => {
    const last = () => 0.999;
    expect(
      weaveByTaste(
        [
          [1, 2],
          [3, 4, 5, 6],
        ],
        last,
      ),
    ).toEqual([1, 2, 3, 6, 4, 5]);
  });

  it('asks for one random number in four', () => {
    const random = jest.fn(() => 0);
    const songs = Array.from({ length: 40 }, (_, n) => n);
    expect(weaveByTaste([songs], random)).toEqual(songs);
    expect(random).toHaveBeenCalledTimes(10);
  });
});
