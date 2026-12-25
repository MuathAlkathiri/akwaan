import { ConfigService } from '@nestjs/config';
import { FIRST_NOTE_ARTIST_REGISTRY } from '../domain/first-note-artists.data';
import { firstNoteSongsOf } from '../domain/first-note-songs';
import type { ArtistSong } from '../infrastructure/itunes-song-preview.discovery';
import { CandidateGeneratorService } from './candidate-generator.service';
import {
  FirstNoteSongCatalogService,
  formatFirstNoteSongCatalog,
} from './first-note-song-catalog.service';

/**
 * Every من أول نغمة song comes from a real source (owner, 2026-12-25): the
 * Scope's pins, then the store's own tracks of its listed singers. The model
 * never names one. A Scope with too few real songs gives fewer questions, and
 * one with none says so before any spend.
 */

const IRAQI = 'iraqi-music';
const ZAMAN = 'zaman-al-tayyibin';
const pinsOf = (scopeKey: string) => firstNoteSongsOf(scopeKey)!.songs;
const pinId = (song: { trackId: number }) => `itunes:track:${song.trackId}`;
const allPins = (scopeKey: string) => pinsOf(scopeKey).map(pinId);

const storeSong = (
  trackId: number,
  artistId: number,
  trackName = `Store Song ${trackId}`,
): ArtistSong => ({
  trackId,
  artistId,
  trackName,
  artistName: 'Singer',
  previewUrl: `https://audio-ssl.itunes.apple.com/${trackId}.m4a`,
  trackViewUrl: `https://music.apple.com/sa/song/${trackId}`,
  releaseYear: 2025,
});

/** A store holding every pin, and what `listed` says each singer has. */
const catalogs = (
  listed: (artistId: number) => ArtistSong[] = () => [],
  scopeKey = IRAQI,
) => {
  const store = {
    listArtistSongs: jest.fn(async (artist: { artistId: number }) =>
      listed(artist.artistId),
    ),
    lookupTracks: jest.fn(async (ids: readonly number[]) =>
      ids.map((id) => {
        const pin = pinsOf(scopeKey).find((song) => song.trackId === id)!;
        return storeSong(id, pin.artist.artistId, pin.titleStore);
      }),
    ),
  };
  const service = new FirstNoteSongCatalogService(store, {
    sleep: async () => undefined,
    random: () => 0,
  });
  return { store, service };
};

/** Runs one batch; the model picks catalog ids in the order it reads them. */
const run = async (
  service: Pick<FirstNoteSongCatalogService, 'covers' | 'build'> | undefined,
  input: {
    scopeKey?: string;
    count: number;
    used?: string[];
    slots?: string[];
  },
) => {
  const reserve = jest.fn(async () => ({ reservedMicros: 1 }));
  const generateText = jest.fn(async ({ prompt }: { prompt: string }) => {
    const ids = [...prompt.matchAll(/^(S\d+) \|/gm)].map(([, id]) => id);
    return {
      text: JSON.stringify({
        candidates: ids.slice(0, wanted()).map((songId, slotIndex) => ({
          ...(input.slots ? { slotIndex } : {}),
          songId,
          songTitleAr: `عنوان ${songId}`,
          clueKind: 'artist',
          contextualClue: '-',
          acceptedAnswers: [`عنوان ${songId}`],
          factualClaims: ['claim'],
        })),
      }),
      usage: { promptTokens: 1, completionTokens: 1 },
    };
  });
  let supply = 0;
  const wanted = () => Math.min(input.count, supply);
  const generator = new CandidateGeneratorService(
    {
      updateOne: () => ({ exec: async () => ({ matchedCount: 1 }) }),
    } as never,
    { holdsLease: async () => true } as never,
    { reserve, settle: async () => ({ actualMicros: 1 }) } as never,
    { get: () => undefined } as unknown as ConfigService,
    { generateText } as never,
    undefined,
    undefined,
    undefined,
    undefined,
    (service && {
      covers: (key: string) => service.covers(key),
      arabicNames: async () => ({}),
      build: async (
        ...args: Parameters<FirstNoteSongCatalogService['build']>
      ) => {
        const catalog = await service.build(...args);
        supply = catalog?.songs.length ?? 0;
        return catalog;
      },
    }) as never,
  );
  const candidates = generator.generate({
    jobId: 'job-real-songs',
    leaseEpoch: 1,
    attempt: 1,
    context: {
      mechanicKey: 'first-note',
      worldKey: 'music',
      scopeKey: input.scopeKey ?? IRAQI,
      global: 'G',
      mechanic: 'M',
      world: 'W',
      scope: 'S',
      knowledge: 'K',
      exemplars: '',
      historicalExemplars: '',
      exemplarDiagnostics: [],
      contextHash: 'hash',
    } as never,
    count: input.count,
    existingEntityIds: input.used ?? [],
    ...(input.slots
      ? {
          generationPlan: {
            count: input.count,
            difficultyQuotas: {},
            archetypes: [],
            decisionLoopGuidelines: [],
            antiPatterns: [],
            correctnessRequirements: [],
            mediaIntent: { allowedAspectRatios: [] },
            slots: input.slots.map((variantKey, slotIndex) => ({
              mode: 'creative',
              difficulty: 'medium',
              slotIndex,
              familyKey: 'song-opening',
              variantKey,
              creativeAngle: `slot ${slotIndex}`,
            })),
          } as never,
        }
      : {}),
  });
  return { candidates, generateText, reserve };
};

const idsOf = (candidates: { draft: Record<string, unknown> }[]) =>
  candidates.map(
    ({ draft }) => (draft.metadata as { entityId: string }).entityId,
  );

const artistIds = (scopeKey: string) =>
  Object.values(FIRST_NOTE_ARTIST_REGISTRY[scopeKey])
    .flat()
    .map((artist) => artist.artistId);

describe('من أول نغمة: every song is a real one', () => {
  it('stops, before any spend, once the pins and the store are used up', async () => {
    const { service } = catalogs();
    const batch = await run(service, { count: 3, used: allPins(IRAQI) });
    await expect(batch.candidates).rejects.toMatchObject({
      code: 'FIRST_NOTE_SONGS_EXHAUSTED',
    });
    expect(batch.generateText).not.toHaveBeenCalled();
    expect(batch.reserve).not.toHaveBeenCalled();
  });

  it('stops for a Scope with pins only, and for one with no songs at all', async () => {
    const zaman = catalogs(() => [storeSong(1, 1)], ZAMAN);
    const spent = await run(zaman.service, {
      scopeKey: ZAMAN,
      count: 2,
      used: allPins(ZAMAN),
    });
    await expect(spent.candidates).rejects.toMatchObject({
      code: 'FIRST_NOTE_SONGS_EXHAUSTED',
    });
    // The store dates a classic by its reissue: it never tops زمن الطيبين up.
    expect(zaman.store.listArtistSongs).not.toHaveBeenCalled();

    const none = await run(zaman.service, { scopeKey: 'no-list', count: 2 });
    await expect(none.candidates).rejects.toMatchObject({
      code: 'FIRST_NOTE_SONGS_EXHAUSTED',
    });
    expect(none.generateText).not.toHaveBeenCalled();
  });

  it('gives fewer questions when fewer songs are left, and pays for those only', async () => {
    const { service } = catalogs();
    const left = pinsOf(IRAQI).slice(0, 2);
    const used = allPins(IRAQI).filter((id) => !left.map(pinId).includes(id));
    const batch = await run(service, {
      count: 5,
      used,
      slots: ['trend', 'big-hit', 'mid-fame', 'trend', 'big-hit'],
    });
    expect(idsOf(await batch.candidates).sort()).toEqual(
      left.map(pinId).sort(),
    );
    const { prompt } = batch.generateText.mock.calls[0][0];
    expect(prompt).toContain('slot 1');
    expect(prompt).not.toContain('slot 2');
    expect(prompt).not.toMatch(/name yourself|you name|spare/i);
  });

  it('spends a pin of the other fame rather than leave it behind', async () => {
    const { service } = catalogs(undefined, ZAMAN);
    const icons = pinsOf(ZAMAN).filter((song) => song.fame === 'icon');
    const left = icons.slice(0, 2).map(pinId);
    const batch = await run(service, {
      scopeKey: ZAMAN,
      count: 3,
      used: allPins(ZAMAN).filter((id) => !left.includes(id)),
      slots: ['known-artist', 'known-artist', 'icon-artist'],
    });
    expect(idsOf(await batch.candidates).sort()).toEqual([...left].sort());
  });

  it("tops the pins up with the listed singers' own store songs", async () => {
    const singers = artistIds(IRAQI);
    const { service } = catalogs((artistId) =>
      singers.includes(artistId) ? [storeSong(artistId * 10, artistId)] : [],
    );
    const [pin] = pinsOf(IRAQI);
    const batch = await run(service, {
      count: 4,
      used: allPins(IRAQI).filter((id) => id !== pinId(pin)),
    });
    const candidates = await batch.candidates;
    expect(candidates).toHaveLength(4);
    const ids = idsOf(candidates);
    expect(ids).toContain(pinId(pin));
    for (const id of ids.filter((entry) => entry !== pinId(pin)))
      expect(singers).toContain(Number(id.split(':')[2]) / 10);
    const { prompt } = batch.generateText.mock.calls[0][0];
    expect(prompt).toContain(pin.titleAr);
    expect(prompt).toContain('Store Song');
  });
});

describe('من أول نغمة: a song already asked is not asked again', () => {
  const singers = artistIds(IRAQI);
  const build = async (
    listed: (artistId: number) => ArtistSong[],
    used: string[],
  ) =>
    (
      await catalogs(listed).service.build({
        scopeKey: IRAQI,
        count: 2,
        variantKeys: [],
        usedEntityIds: [...allPins(IRAQI), ...used],
      })
    )?.songs.map((song) => song.track.trackId) ?? [];

  it('leaves out a store song by its track, and another recording of a pin', async () => {
    const pin = pinsOf(IRAQI).find((song) =>
      singers.includes(song.artist.artistId),
    )!;
    const { artistId } = pin.artist;
    const songs = (id: number) =>
      id === artistId
        ? [
            storeSong(1, artistId),
            storeSong(2, artistId, pin.titleStore),
            storeSong(3, artistId),
          ]
        : [];
    expect(await build(songs, ['itunes:track:1'])).toEqual([3]);
  });

  it('leaves out a song an older batch wrote down by its title', async () => {
    const [artistId] = singers;
    const songs = (id: number) =>
      id === artistId
        ? [storeSong(1, artistId, 'حب مجنون'), storeSong(2, artistId, 'غيرها')]
        : [];
    expect(
      await build(songs, ['first-note:song:iraqi-music:حب-مجنون']),
    ).toEqual([2]);
  });
});

describe('من أول نغمة: a store that does not answer is not an empty Scope', () => {
  it.each(['403', '429'])(
    'says the store refused (%s), and stops asking',
    async (status) => {
      const { store, service } = catalogs();
      store.listArtistSongs.mockRejectedValue(
        new Error(`iTunes artist search HTTP ${status}`),
      );
      const batch = await run(service, { count: 3, used: allPins(IRAQI) });
      await expect(batch.candidates).rejects.toMatchObject({
        code: 'FIRST_NOTE_CATALOG_UNAVAILABLE',
      });
      expect(store.listArtistSongs).toHaveBeenCalledTimes(1);
      expect(batch.generateText).not.toHaveBeenCalled();
    },
  );

  it('says so when the pins themselves could not be read', async () => {
    const { store, service } = catalogs(undefined, ZAMAN);
    store.lookupTracks.mockRejectedValue(new Error('iTunes lookup HTTP 403'));
    const batch = await run(service, { scopeKey: ZAMAN, count: 1 });
    await expect(batch.candidates).rejects.toMatchObject({
      code: 'FIRST_NOTE_CATALOG_UNAVAILABLE',
    });
  });
});

describe('the catalog of a batch with pins and store songs', () => {
  it('lists the pins first, then the store songs, each under its own rules', async () => {
    const singers = artistIds(IRAQI);
    const { service } = catalogs((artistId) =>
      singers.includes(artistId) ? [storeSong(artistId * 10, artistId)] : [],
    );
    const [pin] = pinsOf(IRAQI);
    const catalog = await service.build({
      scopeKey: IRAQI,
      count: 3,
      variantKeys: [],
      usedEntityIds: allPins(IRAQI).filter((id) => id !== pinId(pin)),
    });
    const text = formatFirstNoteSongCatalog(catalog);
    expect(text.indexOf(pin.titleAr)).toBeLessThan(text.indexOf('Store Song'));
    expect(text).toContain('### STORE SONGS');
    expect(new Set(catalog!.songs.map((song) => song.id)).size).toBe(
      catalog!.songs.length,
    );
  });
});
