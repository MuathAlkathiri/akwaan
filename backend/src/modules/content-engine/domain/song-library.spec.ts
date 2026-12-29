import {
  planSongLibrary,
  readSongDecisions,
  songLibraryIssues,
  songRecordOfPin,
  type SongLibraryRecord,
} from './song-library';
import { FIRST_NOTE_SONG_REGISTRY } from './first-note-songs.data';

const song = (patch: Partial<SongLibraryRecord> = {}): SongLibraryRecord => ({
  scopeKey: 'iraqi-music',
  trackId: 1,
  artistId: 7,
  titleAr: 'عفتني',
  titleStore: 'Eftny',
  titleSource: 'chart',
  alternates: [],
  singerAr: 'صباح محمود',
  singerLatin: 'Sabah Mahmod',
  year: 2014,
  yearSource: 'store and deezer',
  fame: { source: 'saudi-chart', days: 783, peak: 1 },
  status: 'proposed',
  flags: [],
  lyric: null,
  previewUrl: 'https://audio-ssl.itunes.apple.com/a.m4a',
  ...patch,
});

const COPIED = `حلوة (2):
- عفتني | صباح محمود | 1
- Rah | بسام مهدي | 2

لا (1):
- زعلان | صباح محمود | 3

ما اخترت (1):
- مهموم | رعد وميثاق | 4`;

describe('song library', () => {
  it('accepts a sound record and names what is wrong with a bad one', () => {
    expect(songLibraryIssues(song())).toEqual([]);
    expect(
      songLibraryIssues(song({ titleAr: null, titleSource: null })),
    ).toEqual([]);
    expect(songLibraryIssues(song({ year: null, yearSource: null }))).toEqual(
      [],
    );
    for (const bad of [
      { scopeKey: 'no-such-scope' },
      { trackId: 0 },
      { titleAr: 'Eftny' },
      { titleSource: null },
      { year: 2014, yearSource: 'store' },
      { year: 2014, yearSource: null },
      { singerAr: '' },
      { flags: ['loud'] as never },
      { previewUrl: 'http://example.test/a.m4a' },
      { titleAr: 'إسرائيل' },
    ])
      expect(songLibraryIssues(song(bad))).toHaveLength(1);
  });

  it('allows a Latin title only where players know songs by it', () => {
    expect(
      songLibraryIssues(
        song({ scopeKey: 'international-music', titleAr: 'Hello' }),
      ),
    ).toEqual([]);
    expect(
      songLibraryIssues(
        song({ scopeKey: 'international-music', singerAr: 'Tate McRae' }),
      ),
    ).toEqual([]);
    expect(songLibraryIssues(song({ singerAr: 'Tate McRae' }))).toHaveLength(1);
  });

  it('reads the choices the review page copies', () => {
    expect([...readSongDecisions(COPIED)]).toEqual([
      [1, 'approved'],
      [2, 'approved'],
      [3, 'rejected'],
    ]);
  });

  it('reads them after a chat app has changed the dashes and marks', () => {
    const pasted = COPIED.replace(/^- /gm, '\u200f• ').replace(/\n/g, '\r\n');
    expect(readSongDecisions(pasted).size).toBe(3);
  });

  it('refuses a song under two choices, and text with no choice', () => {
    expect(() =>
      readSongDecisions('حلوة (1):\n- أ | ب | 1\nلا (1):\n- أ | ب | 1'),
    ).toThrow('1');
    expect(() => readSongDecisions('مرحبا')).toThrow();
    expect(() => readSongDecisions('حلوة (2):\n- أ | ب | 1')).toThrow(
      'missing',
    );
  });

  it('adds only songs never seen, with the choice made on the page', () => {
    const plan = planSongLibrary(
      [song({ trackId: 9, status: 'rejected' })],
      [
        song(),
        song({ trackId: 3 }),
        song({ trackId: 4 }),
        song({ trackId: 9 }),
      ],
      new Map([
        [1, 'approved'],
        [3, 'rejected'],
      ]),
    );
    expect(plan.insert.map((s) => [s.trackId, s.status])).toEqual([
      [1, 'approved'],
      [3, 'rejected'],
      [4, 'proposed'],
    ]);
    expect(plan.known).toEqual([9]);
  });

  it('decides a song already waiting, and never overturns a decision', () => {
    const plan = planSongLibrary(
      [
        song(),
        song({ trackId: 3, status: 'approved' }),
        song({ trackId: 5, status: 'approved' }),
      ],
      [],
      new Map([
        [1, 'approved'],
        [3, 'rejected'],
        [5, 'approved'],
        [8, 'approved'],
      ]),
    );
    expect(plan.decide).toEqual([
      { scopeKey: 'iraqi-music', trackId: 1, status: 'approved' },
    ]);
    expect(plan.conflicts).toEqual([3]);
    expect(plan.unknown).toEqual([8]);
  });

  it('refuses a bad record or two of one song instead of writing them', () => {
    const plan = planSongLibrary(
      [],
      [song({ trackId: 0 }), song(), song()],
      new Map(),
    );
    expect(plan.insert).toHaveLength(1);
    expect(plan.refused).toHaveLength(2);
  });

  it('turns every pinned song into a sound, approved record', () => {
    for (const [scopeKey, scope] of Object.entries(FIRST_NOTE_SONG_REGISTRY))
      for (const pin of scope.songs) {
        const record = songRecordOfPin(scopeKey, pin);
        expect(songLibraryIssues(record)).toEqual([]);
        expect(record).toMatchObject({
          status: 'approved',
          trackId: pin.trackId,
          fame: { source: 'owner-list' },
        });
        expect(record.year).toBe(pin.originalYear?.year ?? null);
      }
  });
});
