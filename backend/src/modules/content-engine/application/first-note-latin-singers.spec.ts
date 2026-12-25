import { ConfigService } from '@nestjs/config';
import { firstNoteSongsOf } from '../domain/first-note-songs';
import { openSongGuidance } from '../domain/first-note-open-songs';
import { CandidateGeneratorService } from './candidate-generator.service';
import {
  FirstNoteSongCatalogService,
  type FirstNoteSongCatalog,
} from './first-note-song-catalog.service';

/**
 * من أول نغمة, «الأغاني الأجنبية» (owner, 2026-12-25): the singer's hint is
 * the Latin name, never Arabic letters, whichever way the song was chosen.
 * Every other Scope keeps the Arabic name.
 */

const LATIN = 'international-music';

const generator = () =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  );

type Parsed = ReturnType<CandidateGeneratorService['parse']>[number];
const hint = (candidate: Parsed) => {
  const payload = candidate.draft.mechanicPayload as {
    contextualClue: { ar: string };
    clueLabel: { ar: string };
  };
  return [payload.clueLabel.ar, payload.contextualClue.ar];
};

const item = (over: Record<string, unknown> = {}) => ({
  concept: 'c',
  songTitle: 'Some Song',
  songTitleAr: 'Some Song',
  artist: 'Dua Lipa',
  artistAr: 'دوا ليبا',
  releaseYear: 2020,
  clueKind: 'artist',
  contextualClue: 'دوا ليبا',
  acceptedAnswers: ['Some Song'],
  factualClaims: ['claim'],
  ...over,
});

const storeTrack = (
  trackId: number,
  artistId: number,
  artistName: string,
  trackName = `Song ${trackId}`,
) => ({
  trackId,
  artistId,
  trackName,
  artistName,
  collectionName: 'A Real Album',
  previewUrl: `https://audio.example/${trackId}.m4a`,
  trackViewUrl: `https://music.apple.com/sa/song/${trackId}`,
  releaseYear: 2025,
});

/** The Scope's catalog as the service builds it, from pins or from artists. */
const catalogOf = async (
  scopeKey: string,
  pinned: boolean,
): Promise<FirstNoteSongCatalog> => {
  const pins = firstNoteSongsOf(scopeKey)!.songs;
  const service = new FirstNoteSongCatalogService(
    {
      lookupTracks: async (ids: readonly number[]) =>
        ids.map((id) => {
          const pin = pins.find((song) => song.trackId === id)!;
          return storeTrack(
            id,
            pin.artist.artistId,
            pin.artist.itunesName,
            pin.titleStore,
          );
        }),
      listArtistSongs: async (artist: { artistId: number; name: string }) => [
        storeTrack(artist.artistId + 1, artist.artistId, artist.name),
      ],
    } as never,
    {
      sleep: async () => undefined,
      random: () => 0,
      ...(pinned ? {} : { pinnedSongs: {} }),
    },
  );
  return (await service.build({ scopeKey, count: 1, variantKeys: ['trend'] }))!;
};

const pick = (catalog: FirstNoteSongCatalog, over = {}) =>
  generator().parse(
    JSON.stringify({ candidates: [item({ songId: 'S01', ...over })] }),
    1,
    'match',
    { mechanicKey: 'first-note', songCatalog: catalog },
  )[0];

const open = (
  scopeKey: string,
  items: unknown[],
  spares: unknown[] = [],
  pins?: FirstNoteSongCatalog['songs'],
) =>
  generator().parse(
    JSON.stringify({ candidates: items, spares }),
    items.length,
    'match',
    {
      mechanicKey: 'first-note',
      openSongs: {
        scopeKey,
        scope: firstNoteSongsOf(scopeKey)!,
        usedEntityIds: [],
        ...(pins ? { pins } : {}),
      },
    },
  );

describe.each([
  ['pinned', true],
  ['catalog', false],
])('the singer hint of a %s song', (_name, pinned) => {
  it('is the Latin name in international-music', async () => {
    const catalog = await catalogOf(LATIN, pinned);
    const { artist } = catalog.songs[0];
    expect(artist.name).toMatch(/^[^\u0600-\u06FF]+$/);
    expect(hint(pick(catalog))).toEqual(['الفنان', artist.name]);
  });

  it('replaces a free hint that spells the singer in Arabic', async () => {
    const catalog = await catalogOf(LATIN, pinned);
    const { artist } = catalog.songs[0];
    expect(
      hint(
        pick(catalog, {
          clueKind: 'other',
          contextualClue: `أغنية ${artist.nameAr}`,
        }),
      ),
    ).toEqual(['الفنان', artist.name]);
    expect(
      hint(pick(catalog, { clueKind: 'other', contextualClue: 'بوب أمريكي' })),
    ).toEqual(['التلميح', 'بوب أمريكي']);
  });

  it('stays the Arabic name in another Scope', async () => {
    const catalog = await catalogOf('saudi-music', pinned);
    expect(hint(pick(catalog))).toEqual([
      'الفنان',
      catalog.songs[0].artist.nameAr,
    ]);
  });
});

describe('an album hint that falls back to the singer', () => {
  const generated = async (scopeKey: string) => {
    const catalog = await catalogOf(scopeKey, false);
    const text = JSON.stringify({
      candidates: [
        item({ songId: 'S01', clueKind: 'album', contextualClue: 'X' }),
      ],
    });
    const gen = new CandidateGeneratorService(
      {
        updateOne: () => ({ exec: async () => ({ matchedCount: 1 }) }),
      } as never,
      { holdsLease: async () => true } as never,
      {
        reserve: async () => ({ reservedMicros: 1 }),
        settle: async () => ({ actualMicros: 1 }),
      } as never,
      { get: () => undefined } as unknown as ConfigService,
      {
        generateText: async () => ({
          text,
          usage: { promptTokens: 1, completionTokens: 1 },
        }),
      } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        covers: () => true,
        build: async () => ({
          songs: catalog.songs.map((song) => ({ ...song, pinned: undefined })),
        }),
        // Apple Music shows no album name: the hint becomes the singer.
        arabicNames: async () => ({}),
      } as never,
    );
    const [candidate] = await gen.generate({
      jobId: 'job-album',
      leaseEpoch: 1,
      attempt: 1,
      context: {
        mechanicKey: 'first-note',
        worldKey: 'music',
        scopeKey: 'no-pins-here',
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
      count: 1,
    });
    return { candidate, artist: catalog.songs[0].artist };
  };

  it('is Latin in international-music and Arabic elsewhere', async () => {
    const foreign = await generated(LATIN);
    expect(hint(foreign.candidate as never)).toEqual([
      'الفنان',
      foreign.artist.name,
    ]);
    const saudi = await generated('saudi-music');
    expect(hint(saudi.candidate as never)).toEqual([
      'الفنان',
      saudi.artist.nameAr,
    ]);
  });
});

describe('the singer hint of a song the model names', () => {
  it('is the Latin name, whatever the model wrote as the hint', () => {
    expect(hint(open(LATIN, [item()])[0])).toEqual(['الفنان', 'Dua Lipa']);
  });

  it("is spelt as the engine's lists spell a singer they hold", () => {
    const [fromArabic, fromLowerCase] = open(LATIN, [
      item({ artist: 'أديل', artistAr: 'أديل', contextualClue: 'أديل' }),
      item({
        songTitle: 'Other',
        songTitleAr: 'Other',
        acceptedAnswers: ['Other'],
        artist: 'billie eilish',
        artistAr: 'بيلي ايليش',
      }),
    ]);
    expect(hint(fromArabic)[1]).toBe('Adele');
    expect(hint(fromLowerCase)[1]).toBe('Billie Eilish');
  });

  it('is the Latin name for a pin the model named', async () => {
    const pin = firstNoteSongsOf(LATIN)!.songs[0];
    const named = item({
      songTitle: pin.titleStore,
      songTitleAr: pin.titleAr,
      acceptedAnswers: [pin.titleAr],
      artist: pin.artist.name,
      artistAr: pin.artist.nameAr,
    });
    // With the store's recording, and with a pin the store could not read.
    const songs = (await catalogOf(LATIN, true)).songs.map((song) => ({
      ...song,
      pinned: pin,
      artist: pin.artist,
      track: { ...song.track, trackId: pin.trackId },
    }));
    expect(hint(open(LATIN, [named], [], songs.slice(0, 1))[0])[1]).toBe(
      pin.artist.name,
    );
    expect(hint(open(LATIN, [named])[0])[1]).toBe(pin.artist.name);
  });

  it('replaces a free hint that spells the singer in Arabic', () => {
    const [candidate] = open(LATIN, [
      item({ clueKind: 'other', contextualClue: 'نجمة البوب دوا ليبا' }),
    ]);
    expect(hint(candidate)).toEqual(['الفنان', 'Dua Lipa']);
  });

  it('holds back a singer with no Latin name, and a spare takes the slot', () => {
    const unknown = item({ artist: 'مغنّ مجهول', artistAr: 'مغنّ مجهول' });
    expect(open(LATIN, [unknown])[0].authoring?.songCatalogMiss).toContain(
      'no Latin singer name',
    );
    const [filled] = open(
      LATIN,
      [unknown],
      [{ fame: 'icon', ...item({ songTitleAr: 'Spare', songTitle: 'Spare' }) }],
    );
    expect(hint(filled)).toEqual(['الفنان', 'Dua Lipa']);
  });

  it('stays the Arabic name in another Scope', () => {
    const [candidate] = open('saudi-music', [
      item({ artist: 'New Singer', artistAr: 'مطرب جديد' }),
    ]);
    expect(hint(candidate)).toEqual(['الفنان', 'مطرب جديد']);
  });

  it('is asked of the model in Latin letters, in that Scope only', () => {
    const ask = (latinSingers?: boolean) =>
      openSongGuidance({
        maxBidSeconds: 15,
        singers: [],
        used: [],
        ...(latinSingers ? { latinSingers } : {}),
      });
    expect(ask(true)).toContain("the singer's name in English letters");
    expect(ask(true)).not.toContain("the singer's Arabic name");
    expect(ask()).toContain("the singer's Arabic name");
  });
});
