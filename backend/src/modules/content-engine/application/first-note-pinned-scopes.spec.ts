import { FirstNoteSongCatalogService } from './first-note-song-catalog.service';
import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';
import {
  firstNoteSongsOf,
  validateFirstNoteSongRegistry,
} from '../domain/first-note-songs';
import {
  openSongSlotFames,
  pinnedSlotsCovered,
  pinsCoverBatch,
} from '../domain/first-note-open-songs';

/**
 * من أول نغمة in the seven country Music Scopes pinned on 2026-12-14: each
 * batch's catalog comes from the Scope's own verified recordings, and a batch
 * the unused pins cannot cover goes to open songs (the model names the song,
 * the reviewer picks the recording), as زمن الطيبين already did.
 */
const SCOPES = [
  'saudi-music',
  'gulf-music',
  'iraqi-music',
  'egyptian-music',
  'levantine-music',
  'sheilat',
  'international-music',
];
/** The Music Scopes' own من أول نغمة templates: none of them sets a fame. */
const MUSIC_TEMPLATES = ['trend', 'big-hit', 'mid-fame', 'classic'];
const entityId = (trackId: number) => `itunes:track:${trackId}`;

const storeFor = () => {
  const byId = new Map(
    Object.values(FIRST_NOTE_SONG_REGISTRY)
      .flatMap((scope) => scope.songs)
      .map((song) => [song.trackId, song] as const),
  );
  return {
    listArtistSongs: jest.fn(async () => {
      throw new Error('a pinned Scope never lists an artist');
    }),
    lookupTracks: jest.fn(async (ids: readonly number[]) =>
      ids.map((trackId) => {
        const song = byId.get(trackId)!;
        return {
          trackId,
          artistId: song.artist.artistId,
          trackName: song.titleStore,
          artistName: song.artist.itunesName,
          previewUrl: `https://audio-ssl.itunes.apple.com/${trackId}.m4a`,
          trackViewUrl: `https://music.apple.com/sa/song/${trackId}`,
          releaseYear: 2020,
        };
      }),
    ),
  };
};

describe('the pinned من أول نغمة registry', () => {
  it('holds the eight pinned Scopes, valid, with no era cut on the seven new ones', () => {
    expect(validateFirstNoteSongRegistry(FIRST_NOTE_SONG_REGISTRY)).toEqual([]);
    expect(Object.keys(FIRST_NOTE_SONG_REGISTRY).sort()).toEqual(
      ['zaman-al-tayyibin', ...SCOPES].sort(),
    );
    for (const scope of SCOPES)
      expect([scope, FIRST_NOTE_SONG_REGISTRY[scope].maxOriginalYear]).toEqual([
        scope,
        undefined,
      ]);
    expect(
      SCOPES.reduce(
        (sum, scope) => sum + FIRST_NOTE_SONG_REGISTRY[scope].songs.length,
        0,
      ),
    ).toBe(204);
  });

  it('keeps an English title English in international-music, and Arabic elsewhere', () => {
    const titles = FIRST_NOTE_SONG_REGISTRY['international-music'].songs.map(
      (song) => song.titleAr,
    );
    expect(titles.some((title) => /^[\x20-\x7e]+$/.test(title))).toBe(true);
    expect(
      validateFirstNoteSongRegistry({
        'saudi-music': {
          songs: [
            {
              ...FIRST_NOTE_SONG_REGISTRY['saudi-music'].songs[0],
              titleAr: 'Lammah',
            },
          ],
        },
      }).join('\n'),
    ).toContain('titleAr must be Arabic');
    expect(
      validateFirstNoteSongRegistry({
        'international-music': {
          songs: [
            {
              ...FIRST_NOTE_SONG_REGISTRY['international-music'].songs[0],
              titleAr: '  ',
            },
          ],
        },
      }).join('\n'),
    ).toContain('titleAr is empty');
  });
});

describe.each(SCOPES)('من أول نغمة in %s', (scope) => {
  const pinned = firstNoteSongsOf(scope)!;
  const singers = new Set(pinned.songs.map((song) => song.artist.artistId))
    .size;

  it('builds the batch catalog from its own pins only, both fames, one store call', async () => {
    const store = storeFor();
    const service = new FirstNoteSongCatalogService(store, {
      sleep: async () => undefined,
      random: () => 0,
    });
    expect(service.covers(scope)).toBe(true);
    const count = Math.min(5, singers);
    const catalog = await service.build({
      scopeKey: scope,
      count,
      variantKeys: Array.from(
        { length: count },
        (_, i) => MUSIC_TEMPLATES[i % 4],
      ),
    });
    expect(store.listArtistSongs).not.toHaveBeenCalled();
    expect(store.lookupTracks).toHaveBeenCalledTimes(1);
    const own = new Set(pinned.songs.map((song) => song.key));
    expect(catalog!.songs.length).toBeGreaterThanOrEqual(count);
    for (const song of catalog!.songs)
      expect(own.has(song.pinned!.key)).toBe(true);
    expect(new Set(catalog!.songs.map((song) => song.pinned!.fame))).toEqual(
      new Set(['icon', 'known']),
    );
  });

  it('leaves out a pin the library already holds', async () => {
    const service = new FirstNoteSongCatalogService(storeFor(), {
      sleep: async () => undefined,
      random: () => 0,
    });
    const held = pinned.songs.slice(0, 3).map((song) => entityId(song.trackId));
    const catalog = await service.build({
      scopeKey: scope,
      count: 2,
      variantKeys: ['trend', 'big-hit'],
      usedEntityIds: held,
    });
    for (const song of catalog!.songs)
      expect(held).not.toContain(entityId(song.track.trackId));
  });

  it('covers a batch from pins while unused pins are enough, then fills the rest with open songs', () => {
    const keys = (n: number) =>
      Array.from({ length: n }, (_, i) => MUSIC_TEMPLATES[i % 4]);
    const pins = pinned.songs.length;
    // A singer may fill two slots (owner, 2026-12-15): the pins, not the
    // singers, bound what a batch takes from them.
    expect(
      pinsCoverBatch(pinned, { count: pins, variantKeys: keys(pins) }),
    ).toBe(true);
    expect(
      pinsCoverBatch(pinned, { count: pins + 1, variantKeys: keys(pins + 1) }),
    ).toBe(false);
    // One more slot than pins: every pin is spent, and one slot is open.
    expect(
      pinnedSlotsCovered(pinned.songs, openSongSlotFames(keys(pins + 1))),
    ).toBe(pins);
    // Every pin in the library: the batch is the model's (open songs).
    expect(
      pinsCoverBatch(pinned, {
        count: 1,
        variantKeys: keys(1),
        usedEntityIds: pinned.songs.map((song) => entityId(song.trackId)),
      }),
    ).toBe(false);
  });

  it('lists one song of each singer before any singer twice', async () => {
    const service = new FirstNoteSongCatalogService(storeFor(), {
      sleep: async () => undefined,
    });
    const catalog = await service.build({
      scopeKey: scope,
      count: singers + 2,
      variantKeys: [],
    });
    const fame = (song: { pinned?: { fame: string } }) => song.pinned!.fame;
    for (const famed of ['icon', 'known']) {
      const artists = catalog!.songs
        .filter((song) => fame(song) === famed)
        .map((song) => song.artist.artistId);
      const distinct = new Set(artists).size;
      // The first `distinct` songs of a fame are each a different singer.
      expect(new Set(artists.slice(0, distinct)).size).toBe(distinct);
    }
  });
});
