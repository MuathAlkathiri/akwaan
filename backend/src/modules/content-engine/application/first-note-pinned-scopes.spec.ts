import { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { FirstNoteSongCatalogService } from './first-note-song-catalog.service';
import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';
import {
  firstNoteSongsOf,
  validateFirstNoteSongRegistry,
} from '../domain/first-note-songs';
import {
  openSongEntityId,
  openSongSlotFames,
  pinnedSlotsCovered,
  pinsCoverBatch,
} from '../domain/first-note-open-songs';

/**
 * من أول نغمة in the Music Scopes pinned on 2026-12-14, and maghreb-music
 * (2026-12-25): each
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
  'maghreb-music',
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
  it('holds the nine pinned Scopes, valid, with no era cut but on زمن الطيبين', () => {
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
    ).toBe(232);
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

describe('«أغاني مغربية»: سعد لمجرد holds the most pins, never the batch', () => {
  const scope = 'maghreb-music';
  const pins = firstNoteSongsOf(scope)!.songs;
  const SAAD = 544406111;
  const isSaad = (id: string) =>
    pins.some(
      (song) => entityId(song.trackId) === id && song.artist.artistId === SAAD,
    );

  /** One batch of ten whose model picks سعد لمجرد wherever it can. */
  const batch = async (usedEntityIds: string[]) => {
    const catalog = (await new FirstNoteSongCatalogService(storeFor(), {
      sleep: async () => undefined,
    }).build({ scopeKey: scope, count: 10, variantKeys: [], usedEntityIds }))!;
    const greedy = [...catalog.songs]
      .sort(
        (a, b) =>
          Number(b.artist.artistId === SAAD) -
          Number(a.artist.artistId === SAAD),
      )
      .slice(0, 10);
    return new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as unknown as ConfigService,
    )
      .parse(
        JSON.stringify({
          candidates: greedy.map((song) => ({
            songId: song.id,
            clueKind: 'artist',
            acceptedAnswers: [song.pinned!.titleAr],
            factualClaims: ['claim'],
          })),
        }),
        10,
        'match',
        { mechanicKey: 'first-note', songCatalog: catalog },
      )
      .map(
        (candidate) =>
          (candidate.draft.metadata as { entityId: string }).entityId,
      );
  };

  it('gives him one song of the first ten, and at most half of the next ten', async () => {
    const first = await batch([]);
    expect(new Set(first).size).toBe(10);
    expect(first.filter(isSaad)).toHaveLength(1);
    const second = await batch(first);
    expect(new Set([...first, ...second]).size).toBe(20);
    expect(second.filter(isSaad).length).toBeLessThanOrEqual(5);
  });

  it('counts his duets as his, whoever the store files them under', () => {
    const duet = pins.find((song) => song.trackId === 1622348360)!;
    expect(duet.artist.artistId).toBe(SAAD);
    expect(duet.artist.nameAr).toBe('سعد لمجرد وإليسا');
  });

  it('accepts a foreign title in Arabic and in Latin letters', () => {
    const accepted = (key: string) => {
      const song = pins.find((entry) => entry.key === key)!;
      return [song.titleAr, song.titleStore, ...(song.alternates ?? [])];
    };
    expect(accepted('zouhair-bahaoui/decapotable')).toEqual(
      expect.arrayContaining(['ديكابوطابل', 'ديكابوتابل', 'Décapotable']),
    );
    expect(accepted('cheba-maria/celibataire')).toEqual(
      expect.arrayContaining(['سيليباتير', 'سليباتير', 'Célibataire']),
    );
    expect(accepted('cheb-khaled/cest-la-vie')).toContain("C'est la vie");
  });
});

describe('«غزالي»: two songs of one title by two singers', () => {
  const scope = firstNoteSongsOf('maghreb-music')!;
  const pin = (key: string) => scope.songs.find((song) => song.key === key)!;
  const saad = pin('saad-lamjarred/ghazali');
  const dystinct = pin('dystinct/ghazali');
  const draft = (song: typeof saad, trackId = song.trackId) => ({
    prompt: { ar: 'وش اسم الأغنية؟' },
    answerPayload: { mode: 'match', acceptedAnswers: [song.titleAr] },
    mechanicPayload: {
      variant: 'first-note',
      contextualClue: { ar: song.artist.nameAr },
      clueLabel: { ar: 'الفنان' },
    },
    metadata: { entityId: entityId(trackId) },
  });
  const repeats = (next: unknown, published: unknown) =>
    new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService)
      .screen(next as never, null, {
        candidateId: 'new',
        scopeKey: 'maghreb-music',
        worldKey: 'music',
        mechanicKey: 'first-note',
        historicalRecords: [
          {
            id: 'published-1',
            sourceType: 'CANONICAL_READY',
            scopeKey: 'maghreb-music',
            worldKey: 'music',
            draft: published as never,
            mechanicKeys: ['first-note'],
          },
        ],
      })
      .findings.filter((finding) =>
        /DUPLICATE|OVERLAP|REPEAT/.test(finding.code),
      );

  it('asks the second one after the first is in the library', () => {
    expect(repeats(draft(dystinct), draft(saad))).toEqual([]);
  });

  it('still stops one of them asked twice, or from another recording', () => {
    expect(repeats(draft(saad), draft(saad))).not.toEqual([]);
    expect(repeats(draft(saad), draft(saad, 999))).not.toEqual([]);
  });

  it('ties a song the model names to the pin of its singer', () => {
    const id = (singers: string[]) =>
      openSongEntityId('maghreb-music', scope, { titles: ['غزالي'], singers });
    expect(id(['ديستينكت', 'DYSTINCT'])).toBe(entityId(dystinct.trackId));
    expect(id(['سعد لمجرد'])).toBe(entityId(saad.trackId));
  });
});
