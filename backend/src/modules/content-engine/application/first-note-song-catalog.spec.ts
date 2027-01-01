import { ConfigService } from '@nestjs/config';
import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import {
  FIRST_NOTE_MIN_RECENT_ARTISTS,
  firstNoteArtistsOf,
  recentArtistCount,
  type FirstNoteArtistTiers,
} from '../domain/first-note-artists';
import { FIRST_NOTE_ARTIST_REGISTRY } from '../domain/first-note-artists.data';
import type { ArtistSong } from '../infrastructure/itunes-song-preview.discovery';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import {
  CandidateGeneratorService,
  FIRST_NOTE_PROMPT_AR,
  withoutClueLabel,
} from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { interpretVocalStart } from './media-audio-check.service';
import { ItunesSongPreviewDiscoveryProvider } from '../infrastructure/itunes-song-preview.discovery';
import {
  FirstNoteSongCatalogService,
  formatFirstNoteSongCatalog,
  type FirstNoteSongCatalog,
} from './first-note-song-catalog.service';
import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';

/**
 * من أول نغمة from the song catalog (owner, 2026-12-08): the engine lists the
 * store's songs of the owner's chosen artists, the model picks one by id, and
 * the clip is cut from that exact track.
 */

const PREVIEW = (id: number) =>
  `https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/${id}.m4a`;

const track = (
  trackId: number,
  releaseYear: number,
  over: Partial<ArtistSong> = {},
): ArtistSong => ({
  trackId,
  artistId: 1,
  trackName: `Song ${trackId}`,
  artistName: 'Ayed',
  collectionName: `Album ${trackId}`,
  previewUrl: PREVIEW(trackId),
  trackViewUrl: `https://music.apple.com/sa/song/${trackId}`,
  releaseYear,
  ...over,
});

const store = (songs: (artistId: number) => ArtistSong[]) => ({
  listArtistSongs: jest.fn(async (artist: { artistId: number }) =>
    songs(artist.artistId),
  ),
});

const catalogService = (
  songs: (artistId: number) => ArtistSong[],
  options: { random?: () => number } = {},
) => {
  const fake = store(songs);
  const service = new FirstNoteSongCatalogService(fake, {
    pinnedSongs: ARTIST_PATH_PINS,
    sleep: async () => undefined,
    random: options.random ?? (() => 0),
  });
  return { service, fake };
};

/**
 * The pinned registry as it stood before 2026-12-14, when only زمن الطيبين
 * pinned its songs. Every Scope with chosen artists now pins as well, so the
 * artist catalog (tiers, years, second store ids) is reached through a Scope
 * with no pins of its own — stated here, not inherited from the real data.
 */
const ARTIST_PATH_PINS = {
  'zaman-al-tayyibin': FIRST_NOTE_SONG_REGISTRY['zaman-al-tayyibin'],
};

describe('من أول نغمة artist registry', () => {
  it('holds the owner-chosen artists in four tiers for the four Scopes', () => {
    for (const scope of [
      'saudi-music',
      'gulf-music',
      'egyptian-music',
      'international-music',
    ]) {
      const tiers = firstNoteArtistsOf(scope);
      expect(tiers).not.toBeNull();
      for (const tier of ['trend', 'famous', 'mid', 'classic'] as const) {
        expect(tiers![tier]?.length).toBeGreaterThan(0);
        for (const artist of tiers![tier]!) {
          expect(Number.isInteger(artist.artistId)).toBe(true);
          expect(artist.nameAr).toMatch(/\S/);
        }
      }
    }
    expect(firstNoteArtistsOf('spacetoon')).toBeNull();
  });

  it("holds Data's verified artists for iraqi, levantine and sheilat", () => {
    for (const scope of ['iraqi-music', 'levantine-music', 'sheilat']) {
      const tiers = firstNoteArtistsOf(scope);
      expect(tiers).not.toBeNull();
      expect(recentArtistCount(tiers!)).toBeGreaterThanOrEqual(
        FIRST_NOTE_MIN_RECENT_ARTISTS,
      );
    }
  });

  it('treats a Scope with too few recent artists as having none (maghreb)', () => {
    expect(FIRST_NOTE_ARTIST_REGISTRY['maghreb-music']).toBeDefined();
    expect(firstNoteArtistsOf('maghreb-music')).toBeNull();
    const thin: FirstNoteArtistTiers = {
      famous: [
        { name: 'A', nameAr: 'أ', itunesName: 'A', artistId: 1 },
        { name: 'B', nameAr: 'ب', itunesName: 'B', artistId: 2 },
        { name: 'C', nameAr: 'ج', itunesName: 'C', artistId: 3 },
      ],
      classic: [{ name: 'D', nameAr: 'د', itunesName: 'D', artistId: 4 }],
    };
    expect(firstNoteArtistsOf('x', { x: thin })).toBeNull();
    expect(
      firstNoteArtistsOf('x', {
        x: {
          ...thin,
          trend: [{ name: 'E', nameAr: 'هـ', itunesName: 'E', artistId: 5 }],
        },
      }),
    ).not.toBeNull();
  });

  it('never lists one store id twice in a Scope, and every id is a whole number', () => {
    for (const [scope, tiers] of Object.entries(FIRST_NOTE_ARTIST_REGISTRY)) {
      const ids = Object.values(tiers).flatMap((artists) =>
        artists!.flatMap((artist) => [
          artist.artistId,
          ...(artist.alsoCreditedAs ?? []).map((alias) => alias.artistId),
        ]),
      );
      expect({
        scope,
        dupes: ids.filter((id, i) => ids.indexOf(id) !== i),
      }).toEqual({
        scope,
        dupes: [],
      });
      for (const id of ids) expect(Number.isInteger(id)).toBe(true);
    }
  });
});

describe('من أول نغمة song catalog', () => {
  it('lists songs only from the tiers the plan asks for, within each tier’s years', async () => {
    const { service } = catalogService((artistId) => [
      track(artistId * 10 + 1, 2025),
      track(artistId * 10 + 2, 2018),
      track(artistId * 10 + 3, 1995),
    ]);
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 2,
      variantKeys: ['trend', 'classic'],
    });
    const tiers = new Set(catalog!.songs.map((song) => song.tier));
    expect([...tiers].sort()).toEqual(['classic', 'trend']);
    for (const song of catalog!.songs.filter((s) => s.tier === 'trend')) {
      expect(song.track.releaseYear).toBeGreaterThanOrEqual(2024);
    }
    // Classic has no floor: the 1995 song is offered.
    expect(
      catalog!.songs.some(
        (song) => song.tier === 'classic' && song.track.releaseYear === 1995,
      ),
    ).toBe(true);
    expect(catalog!.songs[0].id).toBe('S01');
  });

  it('leaves out songs the library already asked', async () => {
    const { service } = catalogService(() => [
      track(501, 2025),
      track(502, 2025),
    ]);
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 1,
      variantKeys: ['trend'],
      usedEntityIds: ['itunes:track:501'],
    });
    expect(catalog!.songs.map((song) => song.track.trackId)).not.toContain(501);
  });

  it('reads each artist from the store once, then from its cache', async () => {
    const { service, fake } = catalogService(() => [track(7, 2025)]);
    const input = {
      scopeKey: 'saudi-music',
      count: 1,
      variantKeys: ['trend'],
    };
    await service.build(input);
    const calls = fake.listArtistSongs.mock.calls.length;
    await service.build(input);
    expect(fake.listArtistSongs.mock.calls.length).toBe(calls);
  });

  it('stops calling the store for the batch once it refuses (429)', async () => {
    const fake = {
      listArtistSongs: jest.fn(async () => {
        throw new Error('iTunes artist search HTTP 429');
      }),
    };
    const service = new FirstNoteSongCatalogService(fake, {
      pinnedSongs: ARTIST_PATH_PINS,
      sleep: async () => undefined,
    });
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 4,
      variantKeys: ['trend', 'big-hit', 'mid-fame', 'classic'],
    });
    // Not "no songs left": the store never said so.
    expect(catalog).toEqual({ songs: [], storeRefused: true });
    expect(fake.listArtistSongs).toHaveBeenCalledTimes(1);
  });

  it('has nothing to offer a Scope with no chosen artists', async () => {
    const { service, fake } = catalogService(() => [track(1, 2025)]);
    expect(service.covers('maghreb-music')).toBe(false);
    expect(
      await service.build({
        scopeKey: 'maghreb-music',
        count: 2,
        variantKeys: [],
      }),
    ).toBeNull();
    expect(fake.listArtistSongs).not.toHaveBeenCalled();
  });

  it('shows the model ids, artists and titles grouped by tier', async () => {
    const { service } = catalogService(() => [track(11, 2025)]);
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 1,
      variantKeys: ['trend'],
    });
    const text = formatFirstNoteSongCatalog(catalog);
    expect(text).toContain('## SONG CATALOG');
    expect(text).toContain('### TREND');
    expect(text).toMatch(/S01 \| .+ \| Song 11 \| Album 11 \| 2025/);
  });
});

const CATALOG: FirstNoteSongCatalog = {
  songs: [
    {
      id: 'S01',
      tier: 'trend',
      artist: {
        name: 'Ayed',
        nameAr: 'عايض',
        itunesName: 'Ayed',
        artistId: 1,
      },
      track: track(101, 2025, {
        trackName: 'Tabeeb (feat. X)',
        collectionName: 'Tabeeb - Single',
      }),
    },
    {
      id: 'S02',
      tier: 'classic',
      artist: {
        name: 'Talal Maddah',
        nameAr: 'طلال مداح',
        itunesName: 'Talal Maddah',
        artistId: 2,
      },
      track: track(202, 2009, {
        trackName: 'Maqadir',
        artistName: 'Talal Maddah',
        collectionName: 'Greatest',
      }),
    },
  ],
};

const generator = () =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  );

const picked = (over: Record<string, unknown> = {}) => ({
  concept: 'ترند هالموسم',
  songId: 'S01',
  songTitleAr: 'طبيب',
  clueKind: 'artist',
  contextualClue: 'عايض',
  acceptedAnswers: ['طبيب'],
  factualClaims: ['طبيب أغنية لعايض'],
  ...over,
});

const parse = (items: unknown[]) =>
  generator().parse(
    JSON.stringify({ candidates: items }),
    items.length,
    'match',
    { mechanicKey: 'first-note', songCatalog: CATALOG },
  );

describe('من أول نغمة picked from the catalog', () => {
  it('takes the title, year and exact preview from the chosen track', () => {
    const [candidate] = parse([picked()]);
    expect(candidate.draft).toEqual({
      prompt: { ar: FIRST_NOTE_PROMPT_AR },
      answerPayload: { mode: 'match', acceptedAnswers: ['طبيب', 'Tabeeb'] },
      mechanicPayload: {
        variant: 'first-note',
        contextualClue: { ar: 'عايض' },
        clueLabel: { ar: 'الفنان' },
      },
      metadata: { entityId: 'itunes:track:101' },
    });
    expect(candidate.authoring).toEqual(
      expect.objectContaining({
        releaseYear: 2025,
        releaseYearFloor: 2024,
        fameTier: 'TREND',
      }),
    );
    expect(candidate.authoring?.audioIntent?.songTrack).toEqual(
      expect.objectContaining({ trackId: 101, previewUrl: PREVIEW(101) }),
    );
  });

  it('writes the year clue itself and keeps era for classics', () => {
    const [year, eraClassic, again] = parse([
      picked({ clueKind: 'year', contextualClue: 'سنة 2019' }),
      picked({ songId: 'S02', clueKind: 'era', contextualClue: 'السبعينات' }),
      picked({ songId: 'S02', clueKind: 'album', contextualClue: 'Greatest' }),
    ]);
    expect(year.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: '2025' },
        clueLabel: { ar: 'سنة الإصدار' },
      }),
    );
    expect(eraClassic.authoring?.releaseYearFloor).toBeNull();
    expect(eraClassic.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: 'السبعينات' },
        clueLabel: { ar: 'الحقبة' },
      }),
    );
    // S02 a second time is held back, whatever its clue.
    expect(again.authoring?.songCatalogMiss).toBe('S02 (twice)');
  });

  it('turns an era clue on a recent song into the artist', () => {
    const [candidate] = parse([
      picked({ clueKind: 'era', contextualClue: 'حقبة الترند الحالية' }),
    ]);
    expect(candidate.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: 'عايض' },
        clueLabel: { ar: 'الفنان' },
      }),
    );
  });

  it('never names the album of a single, and never a year for a classic', () => {
    const [single, classicYear] = parse([
      picked({ clueKind: 'album', contextualClue: 'Tabeeb' }),
      picked({ songId: 'S02', clueKind: 'year', contextualClue: '2009' }),
    ]);
    expect(single.draft.mechanicPayload).toEqual(
      expect.objectContaining({ clueLabel: { ar: 'الفنان' } }),
    );
    expect(classicYear.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: 'طلال مداح' },
        clueLabel: { ar: 'الفنان' },
      }),
    );
  });

  it('drops a label the model wrote in front of its clue', () => {
    expect(withoutClueLabel('الفنانة: بلقيس')).toBe('بلقيس');
    expect(withoutClueLabel('الحقبة - الثمانينات')).toBe('الثمانينات');
    expect(withoutClueLabel('الثمانينات')).toBe('الثمانينات');
  });

  it('holds back an id the catalog does not hold, not the batch', () => {
    const [bad, good] = parse([picked({ songId: 'S99' }), picked()]);
    expect(bad.authoring?.songCatalogMiss).toBe('S99');
    expect(good.authoring?.songCatalogMiss).toBeUndefined();

    const service = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    service.beginBatch();
    const codes = service
      .screen(bad.draft, bad.authoring as never, { mechanicKey: 'first-note' })
      .findings.filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code);
    expect(codes).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
  });

  it('lets a classic through the screen whatever its store year', () => {
    const [candidate] = parse([picked({ songId: 'S02', clueKind: 'artist' })]);
    const service = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    service.beginBatch();
    const codes = service
      .screen(candidate.draft, candidate.authoring as never, {
        mechanicKey: 'first-note',
      })
      .findings.filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code);
    expect(codes).not.toContain('FIRST_NOTE_SONG_TOO_OLD');
  });
});

describe('من أول نغمة clip from the chosen track', () => {
  const build = (
    searchResults: unknown[] = [],
    vocals?: { status: string; startSeconds?: number },
  ) => {
    const previewMp3 = Buffer.alloc(600_000, 1);
    const trimmer = {
      isAvailable: () => true,
      toMp3: jest.fn(async () => previewMp3),
      cutMp3: jest.fn(async () => Buffer.from('opening')),
    };
    const songPreviews = {
      searchSongs: jest.fn(async () => searchResults),
      fetchPreviewBytes: jest.fn(async () => Buffer.from('aac')),
    };
    const ingestBytes = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/world-content/content-items/engine-opening.mp3',
        mimetype: 'audio/mpeg',
        sha256: 'd'.repeat(64),
      },
      provenance: { acquisition: 'upload', provider: 'admin-upload' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
      storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
    }));
    const service = new CandidateMediaEnrichmentService(
      {
        discover: jest.fn(),
        isAvailable: () => false,
        hasFallback: () => false,
      } as never,
      { ingestRemote: jest.fn() } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        isAvailable: () => Boolean(vocals),
        locateVocalStart: jest.fn(async () => vocals),
      } as never,
      { ingestBytes } as never,
      songPreviews as never,
      trimmer as never,
    );
    return { service, songPreviews, trimmer, previewMp3 };
  };
  const slot = (): CandidateMediaSlot => ({
    slotKey: 'song-audio',
    purpose: 'gameplay',
    required: true,
    status: 'planned',
  });

  it('cuts the clip from the catalog track without searching', async () => {
    const { service, songPreviews } = build();
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'saudi-music',
      authoring: parse([picked()])[0].authoring,
      mediaPlan: [slot()],
    });
    expect(songPreviews.searchSongs).not.toHaveBeenCalled();
    expect(songPreviews.fetchPreviewBytes).toHaveBeenCalledWith(PREVIEW(101));
    expect(outcome.resolved).toEqual(['song-audio']);
  });

  it('never takes a search result whose title is another song', async () => {
    const { service, songPreviews } = build([
      {
        trackName: 'Ya Msafer Wahdak',
        artistName: 'Mohammad Abdu',
        previewUrl: PREVIEW(9),
        trackViewUrl: 'https://music.apple.com/sa/song/9',
        releaseYear: 2020,
      },
    ]);
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'iraqi-music',
      authoring: {
        audioIntent: {
          slotKey: 'song-audio',
          subject: 'Al Amaken - Mohammed Abdu',
          cue: 'the opening',
          sourceContext: 'official',
          songPreview: true,
          openingClipSeconds: 15,
          minReleaseYear: 2015,
        },
      },
      mediaPlan: [slot()],
    });
    expect(songPreviews.fetchPreviewBytes).not.toHaveBeenCalled();
    expect(
      (outcome.set.mediaPlan as CandidateMediaSlot[])[0].failureReason,
    ).toBe('AUDIO_NOT_FOUND');
  });

  it('starts the clip a second before the voice comes in', async () => {
    const { service, trimmer, previewMp3 } = build([], {
      status: 'located',
      startSeconds: 9.5,
    });
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'saudi-music',
      authoring: parse([picked()])[0].authoring,
      mediaPlan: [slot()],
    });
    expect(trimmer.cutMp3).toHaveBeenCalledWith(previewMp3, {
      startSeconds: 8,
      durationSeconds: 15,
    });
    expect(
      (outcome.set.mediaPlan as CandidateMediaSlot[])[0].provenance
        ?.licenceNote,
    ).toMatch(/from 8s, 15s/);
  });

  it('keeps the whole window inside the preview when the voice comes late', async () => {
    const { service, trimmer, previewMp3 } = build([], {
      status: 'located',
      startSeconds: 24,
    });
    await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'saudi-music',
      authoring: parse([picked()])[0].authoring,
      mediaPlan: [slot()],
    });
    expect(trimmer.cutMp3).toHaveBeenCalledWith(previewMp3, {
      startSeconds: 15,
      durationSeconds: 15,
    });
  });

  it('attaches no clip when the preview holds no singing', async () => {
    const { service, trimmer } = build([], { status: 'silent' });
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'saudi-music',
      authoring: parse([picked()])[0].authoring,
      mediaPlan: [slot()],
    });
    expect(trimmer.cutMp3).not.toHaveBeenCalled();
    expect(
      (outcome.set.mediaPlan as CandidateMediaSlot[])[0].failureReason,
    ).toBe('SONG_NO_VOCALS');
  });
});

describe('من أول نغمة Arabic names from Apple Music', () => {
  const withNames = async (
    item: Record<string, unknown>,
    names: { title?: string; album?: string },
  ) => {
    const [candidate] = parse([item]);
    const catalogs = { arabicNames: jest.fn(async () => names) };
    await (
      generator() as unknown as {
        withArabicSongNames: (
          parsed: unknown[],
          catalogs: unknown,
          songCatalog: FirstNoteSongCatalog,
        ) => Promise<void>;
      }
    ).withArabicSongNames([candidate], catalogs, CATALOG);
    return candidate;
  };

  it('puts the store title first and names the album as Apple writes it', async () => {
    const candidate = await withNames(
      picked({
        songId: 'S02',
        songTitleAr: 'مقادير',
        acceptedAnswers: ['مقادير'],
        clueKind: 'album',
        contextualClue: 'الأعظم',
      }),
      { title: 'مقادير', album: 'أعظم الأغاني' },
    );
    expect(
      (candidate.draft.answerPayload as { acceptedAnswers: string[] })
        .acceptedAnswers[0],
    ).toBe('مقادير');
    expect(candidate.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: 'أعظم الأغاني' },
        clueLabel: { ar: 'الألبوم' },
      }),
    );
  });

  it('names the artist, not the album, for a single', async () => {
    const candidate = await withNames(
      picked({ songId: 'S02', clueKind: 'album', contextualClue: 'مقادير' }),
      { title: 'مقادير', album: 'مقادير - Single' },
    );
    expect(candidate.draft.mechanicPayload).toEqual(
      expect.objectContaining({ clueLabel: { ar: 'الفنان' } }),
    );
  });

  it('falls back to the artist when the album cannot be read', async () => {
    const candidate = await withNames(
      picked({ songId: 'S02', clueKind: 'album', contextualClue: 'عواجة' }),
      {},
    );
    expect(candidate.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: 'طلال مداح' },
        clueLabel: { ar: 'الفنان' },
      }),
    );
  });
});

describe('من أول نغمة vocal start and song page', () => {
  it('reads where the voice comes in, or that there is none', () => {
    expect(
      interpretVocalStart('{"vocals":true,"firstVocalSeconds":7.5}', 30),
    ).toEqual({ status: 'located', startSeconds: 7.5 });
    expect(interpretVocalStart('{"vocals":false}', 30).status).toBe('silent');
    expect(
      interpretVocalStart('{"vocals":true,"firstVocalSeconds":45}', 30).status,
    ).toBe('unchecked');
    expect(interpretVocalStart('not json', 30).status).toBe('unchecked');
  });

  it('reads the Arabic title and album from the Apple Music song page', async () => {
    const html = `<html><script id=schema:song type="application/ld+json">${JSON.stringify(
      {
        '@type': 'MusicComposition',
        name: 'لا حول',
        audio: {
          '@type': 'MusicRecording',
          name: '\u200fلا حول',
          inAlbum: { '@type': 'MusicAlbum', name: 'اوجه المعني' },
        },
      },
    )}</script></html>`;
    const fetchImpl = jest.fn(
      async () => new Response(html, { status: 200 }),
    ) as unknown as typeof fetch;
    const provider = new ItunesSongPreviewDiscoveryProvider({ fetchImpl });
    expect(await provider.arabicNames(1792509922)).toEqual({
      title: 'لا حول',
      album: 'اوجه المعني',
    });
    expect((fetchImpl as jest.Mock).mock.calls[0][0]).toBe(
      'https://music.apple.com/sa/song/1792509922?l=ar',
    );
  });
});

describe('من أول نغمة song catalog: thin pools and second store ids', () => {
  const saudi = FIRST_NOTE_ARTIST_REGISTRY['saudi-music'];

  it('hands the slots of a tier that gave nothing to the other recent tiers', async () => {
    const midIds = new Set(saudi.mid!.map((artist) => artist.artistId));
    const { service, fake } = catalogService((artistId) =>
      midIds.has(artistId)
        ? [track(artistId * 10, 2001, { artistId })]
        : [track(artistId * 10, 2025, { artistId })],
    );
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 2,
      variantKeys: ['mid-fame', 'mid-fame'],
    });
    const tiers = new Set(catalog!.songs.map((song) => song.tier));
    expect(tiers.has('mid')).toBe(false);
    expect(tiers.has('classic')).toBe(false);
    expect(catalog!.songs.length).toBeGreaterThan(0);
    // Bounded: never more store calls than one batch may make.
    expect(fake.listArtistSongs.mock.calls.length).toBeLessThanOrEqual(14);
    expect(formatFirstNoteSongCatalog(catalog)).toContain(
      "This Scope's list is thin",
    );
  });

  it('ends with nothing, not a loop, when every artist gives nothing', async () => {
    const { service, fake } = catalogService(() => []);
    expect(
      await service.build({
        scopeKey: 'sheilat',
        count: 6,
        variantKeys: [
          'trend',
          'big-hit',
          'mid-fame',
          'trend',
          'big-hit',
          'mid-fame',
        ],
      }),
    ).toBeNull();
    expect(fake.listArtistSongs.mock.calls.length).toBeLessThanOrEqual(14);
  });

  it("reads a singer's second store id and keeps one song per title", async () => {
    const khalid = saudi.famous!.find(
      (artist) => artist.artistId === 283888648,
    )!;
    expect(khalid.alsoCreditedAs).toEqual([
      { artistId: 1825783412, itunesName: 'Khaled Abdelrahman' },
    ]);
    const { service, fake } = catalogService((artistId) =>
      artistId === 283888648
        ? [track(1, 2020, { artistId, trackName: 'Ya Shoug' })]
        : artistId === 1825783412
          ? [
              track(2, 2025, { artistId, trackName: 'Ya Shoug' }),
              track(3, 2025, { artistId, trackName: 'انتظرته' }),
            ]
          : [],
    );
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 1,
      variantKeys: ['big-hit'],
    });
    expect(fake.listArtistSongs).toHaveBeenCalledWith(
      { artistId: 1825783412, name: 'Khaled Abdelrahman' },
      { limit: 25 },
    );
    expect(catalog!.songs.map((song) => song.track.trackId)).toEqual([1, 3]);
    expect(catalog!.songs.every((song) => song.artist === khalid)).toBe(true);
  });

  it('keeps the main id songs when the second id fails', async () => {
    const fake = {
      listArtistSongs: jest.fn(async (artist: { artistId: number }) => {
        if (artist.artistId === 1825783412) throw new Error('HTTP 500');
        return artist.artistId === 283888648
          ? [track(1, 2020, { artistId: 283888648 })]
          : [];
      }),
    };
    const service = new FirstNoteSongCatalogService(fake, {
      pinnedSongs: ARTIST_PATH_PINS,
      sleep: async () => undefined,
      random: () => 0,
    });
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 1,
      variantKeys: ['big-hit'],
    });
    expect(catalog!.songs.map((song) => song.track.trackId)).toEqual([1]);
  });
});

describe('songs the engine found', () => {
  const pin = (trackId: number, artistId: number, sourced?: number) => ({
    ...FIRST_NOTE_SONG_REGISTRY['saudi-music'].songs[0],
    key: `t/${trackId}`,
    trackId,
    artist: {
      name: `S${artistId}`,
      nameAr: 'فنان',
      itunesName: `S${artistId}`,
      artistId,
    },
    ...(sourced === undefined ? {} : { sourced }),
  });
  const build = (
    count: number,
    songUses?: Map<string, number>,
    singerUses?: (trackId: number) => number,
  ) =>
    new FirstNoteSongCatalogService(
      {
        listArtistSongs: async () => [],
        lookupTracks: async (ids) =>
          ids.map((id) => track(id, 2020, { artistId: id })),
      },
      {
        pinnedSongs: {
          'saudi-music': {
            songs: [pin(1, 1), pin(2, 2, 0.2), pin(3, 3, 0.9), pin(4, 4, 0.5)],
          },
        },
        sleep: async () => undefined,
      },
    ).build({
      scopeKey: 'saudi-music',
      count,
      variantKeys: [],
      ...(songUses ? { songUses } : {}),
      ...(singerUses ? { singerUses } : {}),
    });
  const ids = (catalog: FirstNoteSongCatalog | null) =>
    catalog!.songs.map(({ track: song }) => song.trackId);

  it('come after the pins, the best known first', async () => {
    expect(ids(await build(1))).toEqual([1]);
    expect(ids(await build(3))).toEqual([1, 3, 4]);
  });

  it('come later when another family played them', async () => {
    expect(ids(await build(3, new Map([['3', 1]])))).toEqual([1, 4, 2]);
  });

  it('come later when other questions have their singer', async () => {
    const heard = (trackId: number) => (trackId === 3 ? 2 : 0);
    expect(ids(await build(3, undefined, heard))).toEqual([1, 4, 2]);
  });
});
