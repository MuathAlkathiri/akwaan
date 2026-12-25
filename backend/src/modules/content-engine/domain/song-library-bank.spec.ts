import type { CanonicalFamilyCatalog } from './canonical-family.types';
import {
  familyBankEntityId,
  isClosestBankDirectEntry,
  isRyoBankDirectEntry,
  type FamilyBankEntry,
} from './family-bank';
import { familyRoomLeft } from './family-room-left';
import { unusedPins } from './first-note-asked-songs';
import { FIRST_NOTE_SONG_REGISTRY } from './first-note-songs.data';
import {
  songLibraryIssues,
  songRecordOfPin,
  type SongLibraryRecord,
} from './song-library';
import { withLibraryBanks, withLibraryPins } from './song-library-bank';

const SCOPE = 'iraqi-music';
const song = (
  trackId: number,
  titleAr: string,
  singerAr: string,
  over: Partial<SongLibraryRecord> = {},
): SongLibraryRecord => ({
  scopeKey: SCOPE,
  trackId,
  artistId: trackId * 10,
  titleAr,
  titleSource: 'store',
  titleStore: `Track ${trackId}`,
  alternates: [],
  singerAr,
  singerLatin: `Singer ${trackId}`,
  year: 2018,
  yearSource: 'store and deezer',
  fame: { source: 'saudi-chart', days: 400, peak: 3 },
  status: 'approved',
  flags: [],
  lyric: null,
  previewUrl: null,
  ...over,
});
const LIBRARY = [
  song(1, 'خلك بحر', 'أصيل هميم'),
  song(2, 'صح النومة', 'حسام الرسام'),
  song(3, 'اعوف الدنيا', 'محمد السالم'),
  song(4, 'عشت لحظات', 'علي صابر'),
];

const FED: Record<string, [string, string[]]> = {
  'song-artist': ['multiple_choice', ['song-to-artist', 'artist-to-song']],
  'title-completion': ['multiple_choice', ['complete-last-word']],
  'release-year': ['closest', ['song-year', 'album-year']],
  'era-timeline': ['closest', ['between-songs']],
  'lyric-missing-word': ['match', ['missing-word']],
  'lyric-to-song': ['match', ['name-the-song']],
};
const REFERENCES = {
  key: 'et-hand',
  variant: 'between-songs',
  brief: 'مرجع',
  subject: ['تعال'],
  readings: [
    { source: 'a', quote: 'صدرت «زيديني عشقاً» عام 1997.' },
    { source: 'b', quote: 'صدرت «عاشق مجنون» عام 2023.' },
    { source: 'c', quote: 'صدرت «تعال» عام 2018.' },
  ],
  prompt: 'وين تقع «تعال»؟',
  correctValue: 2018,
  slider: {
    mode: 'between-anchors',
    min: 1997,
    max: 2023,
    step: 1,
    leftAnchor: 'زيديني عشقاً — كاظم الساهر',
    rightAnchor: 'عاشق مجنون — محمود التركي',
  },
} as FamilyBankEntry;
const catalogOf = (
  banks: Record<string, FamilyBankEntry[]> = { 'era-timeline': [REFERENCES] },
) =>
  ({
    families: [
      ...Object.entries(FED).map(([familyKey, [mode, variants]]) => ({
        familyKey,
        answerModes: [mode],
        variants: variants.map((key) => ({ key, name: key, brief: key })),
        ...(banks[familyKey] ? { bank: banks[familyKey] } : {}),
      })),
      { familyKey: 'other', variants: [{ key: 'x' }] },
    ],
  }) as unknown as CanonicalFamilyCatalog;
const familyOf = (
  songs: SongLibraryRecord[],
  familyKey: string,
  catalog = catalogOf(),
) =>
  withLibraryBanks(catalog, SCOPE, songs).families.find(
    (family) => family.familyKey === familyKey,
  )!;
const entryOf = (songs: SongLibraryRecord[], familyKey: string, id = 1) =>
  familyOf(songs, familyKey).bank?.find(({ key }) => key === `song-${id}`);
const alone = (over: Partial<SongLibraryRecord>) => [
  { ...LIBRARY[0], ...over },
  ...LIBRARY.slice(1),
];

describe('withLibraryBanks', () => {
  it('asks who sang it, among singers of the same Scope', () => {
    const entry = entryOf(LIBRARY, 'song-artist')!;
    expect(entry.prompt).toBe('مين غنّى أغنية «خلك بحر»؟');
    expect(entry.options![0]).toBe('أصيل هميم');
    expect([...entry.options!].sort()).toEqual(
      LIBRARY.map((one) => one.singerAr).sort(),
    );
    expect(isRyoBankDirectEntry(entry)).toBe(true);
    expect(entry).toMatchObject({ tags: ['song:1'], once: true });
  });

  it('asks no singer of a cover, a duet, a shared title or a thin Scope', () => {
    for (const flag of ['cover-or-remake', 'more-than-one-singer'] as const)
      expect(entryOf(alone({ flags: [flag] }), 'song-artist')).toBeUndefined();
    expect(
      entryOf([...LIBRARY, song(5, 'خلك بحر', 'سيف نبيل')], 'song-artist'),
    ).toBeUndefined();
    expect(entryOf(LIBRARY.slice(0, 3), 'song-artist')).toBeUndefined();
  });

  it('completes a title of two words or more, and no title that says itself', () => {
    const entry = entryOf(LIBRARY, 'title-completion')!;
    expect(entry.prompt).toBe('كمّل عنوان أغنية أصيل هميم: «خلك ...»');
    expect(entry.options![0]).toBe('بحر');
    expect(isRyoBankDirectEntry(entry)).toBe(true);
    for (const titleAr of ['مهموم', 'ضمني ضمني'])
      expect(entryOf(alone({ titleAr }), 'title-completion')).toBeUndefined();
  });

  it('asks a confirmed year between the references of the catalog', () => {
    const year = entryOf(LIBRARY, 'release-year')!;
    expect(year.correctValue).toBe(2018);
    expect(year.slider).toMatchObject({ min: 1997, max: 2023 });
    const place = entryOf(LIBRARY, 'era-timeline')!;
    expect(place.prompt).not.toMatch(/\d/);
    expect(place.slider!.mode).toBe('between-anchors');
    for (const entry of [year, place])
      expect(isClosestBankDirectEntry(entry)).toBe(true);
  });

  it('asks no year that is unconfirmed, outside the pair, or in the middle of a bare line', () => {
    for (const over of [{ year: null, yearSource: null }, { year: 2025 }])
      for (const familyKey of ['release-year', 'era-timeline'])
        expect(entryOf(alone(over), familyKey)).toBeUndefined();
    expect(entryOf(alone({ year: 2010 }), 'release-year')).toBeDefined();
    expect(entryOf(alone({ year: 2010 }), 'era-timeline')).toBeUndefined();
  });

  it('takes its references from famous songs when the catalog has none', () => {
    const songs = [
      LIBRARY[0],
      song(2, 'صح النومة', 'حسام الرسام', { year: 2005 }),
      song(3, 'اعوف الدنيا', 'محمد السالم', { year: 2022 }),
    ];
    const bankOf = (list: SongLibraryRecord[]) =>
      familyOf(list, 'release-year', catalogOf({})).bank;
    expect(bankOf(songs)).toMatchObject([
      { key: 'song-1', slider: { min: 2005, max: 2022 } },
    ]);
    songs[1].fame = { source: 'saudi-chart', days: 40, peak: 90 };
    expect(bankOf(songs)).toBeUndefined();
  });

  it('makes lyric cards only from a line with two pages', () => {
    const sources = ['https://a.example/1', 'https://b.example/2'];
    const lyric = { line: 'واحد اثنين ثلاثة', hiddenWord: 'ثلاثة', sources };
    expect(entryOf(alone({ lyric }), 'lyric-missing-word')).toMatchObject({
      cardText: 'واحد اثنين ____',
      accepted: ['ثلاثة'],
    });
    expect(entryOf(alone({ lyric }), 'lyric-to-song')).toMatchObject({
      cardText: 'واحد اثنين ثلاثة',
      accepted: ['خلك بحر'],
    });
    for (const bad of [
      { ...lyric, sources: [sources[0], sources[0]] },
      { line: 'واحد بحر خلك بحر', hiddenWord: 'بحر', sources },
    ])
      for (const familyKey of ['lyric-missing-word', 'lyric-to-song'])
        expect(entryOf(alone({ lyric: bad }), familyKey)).toBeUndefined();
    expect(entryOf(LIBRARY, 'lyric-to-song')).toBeUndefined();
  });

  it('leaves out a song a hand-written entry of the family asks about', () => {
    const written = {
      key: 'hand',
      variant: 'song-to-artist',
      brief: 'مكتوبة',
      subject: ['خلك بحر', 'أصيل هميم'],
    };
    const { bank } = familyOf(
      LIBRARY,
      'song-artist',
      catalogOf({ 'song-artist': [written] }),
    );
    expect(bank!.map(({ key }) => key)).toEqual([
      'hand',
      'song-2',
      'song-3',
      'song-4',
    ]);
  });

  it('closes the templates the library does not feed where no bank was written', () => {
    const [songYear, albumYear] = familyOf(LIBRARY, 'release-year').variants!;
    expect([songYear.status, albumYear.status]).toEqual([undefined, 'paused']);
  });

  it('uses approved songs with a confirmed title, and nothing else', () => {
    const catalog = catalogOf();
    const unusable = LIBRARY.map((one, i) =>
      i % 2
        ? { ...one, status: 'rejected' as const }
        : { ...one, titleAr: null, titleSource: null },
    );
    for (const songs of [[], unusable])
      expect(withLibraryBanks(catalog, SCOPE, songs)).toBe(catalog);
  });

  it('leaves the room of real songs, and none once each was asked', () => {
    const family = familyOf(LIBRARY, 'release-year');
    const room = (used: string[]) =>
      familyRoomLeft({
        family,
        mechanicKey: 'closest',
        scopeKey: SCOPE,
        used: new Set(used),
      })?.total;
    const all = family.bank!.map(({ key }) =>
      familyBankEntityId('release-year', key),
    );
    expect([room([]), room(all.slice(1)), room(all)]).toEqual([4, 1, 0]);
  });
});

describe('withLibraryPins', () => {
  const pins = FIRST_NOTE_SONG_REGISTRY;

  it('changes nothing for an empty library, or one that holds the pins', () => {
    expect(withLibraryPins(pins, [])).toBe(pins);
    const held = Object.entries(pins).flatMap(([scopeKey, scope]) =>
      scope.songs.map((pin) => songRecordOfPin(scopeKey, pin)),
    );
    expect(held.flatMap(songLibraryIssues)).toEqual([]);
    expect(withLibraryPins(pins, held)).toEqual(pins);
  });

  it('adds an approved song after the pins, and drops a pin turned down', () => {
    const pin = pins[SCOPE].songs[0];
    const merged = withLibraryPins(pins, [
      LIBRARY[0],
      { ...songRecordOfPin(SCOPE, pin), status: 'rejected' },
    ])[SCOPE].songs;
    expect(merged).toHaveLength(pins[SCOPE].songs.length);
    expect(merged).not.toContain(pin);
    expect(merged.at(-1)).toMatchObject({
      trackId: 1,
      titleAr: 'خلك بحر',
      countryAr: 'العراق',
      fromLibrary: true,
    });
  });

  it('adds no song whose opening says the title, or without its title', () => {
    for (const over of [
      { flags: ['opening-gives-title' as const] },
      { titleAr: null, titleSource: null },
      { status: 'rejected' as const },
    ])
      expect(withLibraryPins(pins, [{ ...LIBRARY[0], ...over }])).toEqual(pins);
  });

  it('holds a classic Scope to its era', () => {
    const zaman = 'zaman-al-tayyibin';
    const count = (year: number | null) =>
      withLibraryPins(pins, [{ ...LIBRARY[0], scopeKey: zaman, year }])[zaman]
        .songs.length - pins[zaman].songs.length;
    expect([count(1975), count(2018), count(null)]).toEqual([1, 0, 0]);
  });

  it('does not offer an approved song again once it was asked', () => {
    const scope = withLibraryPins(pins, [LIBRARY[0]])[SCOPE];
    const left = unusedPins(SCOPE, scope, ['itunes:track:1']);
    expect(left).toHaveLength(pins[SCOPE].songs.length);
  });
});
