import { firstNoteSongsOf } from './first-note-songs';
import {
  OPEN_SONG_SPARES,
  clueDatesTheSong,
  openSongClue,
  openSongEntityId,
  openSongGuidance,
  openSongPin,
  openSongSlotFames,
  pinnedSlotsCovered,
  pinsCoverBatch,
  usedSongLabels,
} from './first-note-open-songs';

const scope = firstNoteSongsOf('zaman-al-tayyibin')!;
const pinId = (index: number) => `itunes:track:${scope.songs[index].trackId}`;

describe('من أول نغمة open songs', () => {
  it('says the pins cover a batch while enough pins are unused', () => {
    expect(
      pinsCoverBatch(scope, {
        count: 5,
        variantKeys: [
          'icon-artist',
          'icon-era',
          'known-artist',
          'icon-artist',
          'icon-era',
        ],
      }),
    ).toBe(true);
  });

  it('says they do not once the unused pins run short', () => {
    // The staging batch of 2026-12-11: fifteen of nineteen used, five asked.
    const usedEntityIds = scope.songs.slice(0, 15).map((_, i) => pinId(i));
    expect(
      pinsCoverBatch(scope, {
        count: 5,
        variantKeys: [
          'icon-artist',
          'icon-era',
          'known-artist',
          'icon-artist',
          'icon-era',
        ],
        usedEntityIds,
      }),
    ).toBe(false);
  });

  it('counts pins, not singers: a singer may fill two slots', () => {
    expect(
      pinsCoverBatch(scope, { count: scope.songs.length, variantKeys: [] }),
    ).toBe(true);
    expect(
      pinsCoverBatch(scope, { count: scope.songs.length + 1, variantKeys: [] }),
    ).toBe(false);
  });

  it('counts the slots pins can fill, fame by fame', () => {
    const pins = [
      { fame: 'icon' as const },
      { fame: 'icon' as const },
      { fame: 'known' as const },
    ];
    expect(pinnedSlotsCovered(pins, ['icon', 'icon', 'icon'])).toBe(2);
    expect(pinnedSlotsCovered(pins, ['known', 'known', null])).toBe(2);
    expect(pinnedSlotsCovered(pins, [null, null, null, null])).toBe(3);
    expect(pinnedSlotsCovered([], ['icon', null])).toBe(0);
  });

  it('gives a pinned song its pin id, however the title is spelt', () => {
    const pin = scope.songs[0];
    expect(
      openSongEntityId('zaman-al-tayyibin', scope, {
        titles: [pin.titleAr],
      }),
    ).toBe(pinId(0));
  });

  it('gives an unpinned song an id that survives spelling', () => {
    const a = openSongEntityId('zaman-al-tayyibin', scope, {
      titles: ['أغنية لا وجود لها'],
    });
    const b = openSongEntityId('zaman-al-tayyibin', scope, {
      titles: ['اغنيه لا وجود لها'],
    });
    expect(a).toBe(b);
    expect(a.startsWith('first-note:song:zaman-al-tayyibin:')).toBe(true);
  });

  it('lists what was already asked, pinned or not', () => {
    const open = openSongEntityId('zaman-al-tayyibin', scope, {
      titles: ['أغنية لا وجود لها'],
    });
    const labels = usedSongLabels(scope, [pinId(0), open, 'bomb-picture:x']);
    expect(labels).toHaveLength(2);
    expect(labels[0]).toBe(
      `${scope.songs[0].titleAr} — ${scope.songs[0].artist.nameAr}`,
    );
  });

  it('tells the model the era and what not to repeat', () => {
    const text = openSongGuidance({
      maxBidSeconds: 15,
      maxOriginalYear: 1999,
      singers: ['طلال مداح'],
      used: ['مقادير — طلال مداح'],
    });
    expect(text).toContain('1999 or earlier');
    expect(text).toContain('- مقادير — طلال مداح');
    expect(text).not.toContain('RECENT SONGS ONLY');
  });

  it('puts what was already asked before everything it could steer', () => {
    const text = openSongGuidance({
      maxBidSeconds: 15,
      maxOriginalYear: 1999,
      singers: ['محمد عبدالوهاب'],
      used: ['يا مسافر وحدك — محمد عبدالوهاب'],
      spares: OPEN_SONG_SPARES,
    });
    const used = text.indexOf('ALREADY ASKED');
    expect(used).toBeGreaterThan(-1);
    expect(used).toBeLessThan(text.indexOf('Singers this Scope'));
    expect(used).toBeLessThan(text.indexOf('CLASSICS ONLY'));
    expect(text).toContain('ALREADY ASKED (1)');
    expect(text).toContain('its slot is lost');
  });

  it('asks for spares of both fames, with no era clue', () => {
    const text = openSongGuidance({
      maxBidSeconds: 15,
      singers: [],
      used: [],
      spares: 3,
    });
    expect(text).toContain('also return 3 spare songs in spares');
    expect(text).toContain('One song per singer in the batch, spares included');
    expect(text).toContain('give an other clue');
    expect(text).not.toMatch(/era \(the decade/);
    expect(
      openSongGuidance({ maxBidSeconds: 15, singers: [], used: [] }),
    ).not.toContain('SPARES');
  });

  it("reads each slot's fame from its template", () => {
    expect(
      openSongSlotFames(['icon-artist', 'known-artist', 'icon-era', undefined]),
    ).toEqual(['icon', 'known', 'icon', null]);
  });

  it('finds the pin behind a pinned id, and none behind an open one', () => {
    expect(openSongPin(scope, pinId(0))).toBe(scope.songs[0]);
    expect(
      openSongPin(scope, 'first-note:song:zaman-al-tayyibin:اغنيه'),
    ).toBeUndefined();
  });

  it('tells a clue that dates the song from one that does not', () => {
    for (const clue of [
      'الستينات',
      'طرب مصري من الستينيات',
      'أغنية 1966',
      'من ١٩٧٦',
      'من زمن عبدالحليم',
      'أغنية عقد السبعين',
    ])
      expect(clueDatesTheSong(clue)).toBe(true);
    for (const clue of ['طرب مصري', 'طرب كويتي', 'أغنية فيلم مصري'])
      expect(clueDatesTheSong(clue)).toBe(false);
  });

  describe('the clue of a model-named song', () => {
    const sourced = scope.songs.find((song) => song.originalYear)!;
    const unsourced = scope.songs.find((song) => !song.originalYear)!;

    it("never shows the model's era for a song it named", () => {
      // «أهواك», 2026-12-11: «الستينات» from the model, a 1957 song.
      expect(
        openSongClue({
          asked: 'era',
          modelClue: 'الستينات',
          artistAr: 'عبدالحليم حافظ',
        }),
      ).toEqual({ kind: 'artist', clue: 'عبدالحليم حافظ' });
    });

    it('shows an era from a pin with a sourced year', () => {
      expect(
        openSongClue({
          pin: sourced,
          asked: 'era',
          modelClue: 'التسعينات',
          artistAr: 'x',
        }),
      ).toEqual({
        kind: 'era',
        clue: expect.stringMatching(/^ال.+ات$/),
        originalYear: sourced.originalYear,
      });
    });

    it("falls back to the pin's singer for a pin with no source", () => {
      expect(
        openSongClue({ pin: unsourced, asked: 'era', artistAr: 'x' }),
      ).toEqual({ kind: 'artist', clue: unsourced.artist.nameAr });
    });

    it('keeps a colour clue only when it dates nothing', () => {
      expect(
        openSongClue({ asked: 'other', modelClue: 'طرب مصري', artistAr: 'x' }),
      ).toEqual({ kind: 'other', clue: 'طرب مصري' });
      expect(
        openSongClue({
          asked: 'other',
          modelClue: 'طرب مصري من الستينات',
          artistAr: 'نجاة',
        }),
      ).toEqual({ kind: 'artist', clue: 'نجاة' });
    });
  });
});
