import { readFileSync } from 'fs';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import type { CanonicalFamilyCatalog } from '../domain/canonical-family.types';
import type { FirstNoteArtist } from '../domain/first-note-artists';
import {
  FIRST_NOTE_SONG_FAME_OF_VARIANT,
  firstNoteSongsOf,
  reservedSongOwner,
  songTitleKey,
  validateFirstNoteSongRegistry,
  type FirstNotePinnedSong,
  type FirstNoteSongRegistry,
} from '../domain/first-note-songs';
import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';
import { scopeQuestionBansOf } from '../domain/scope-question-bans';
import {
  isCanonicalLengthTrack,
  songLengthSlider,
} from '../domain/song-length';
import type { ArtistSong } from '../infrastructure/itunes-song-preview.discovery';
import type { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { CandidateGeneratorService } from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import {
  FirstNoteSongCatalogService,
  formatFirstNoteSongCatalog,
} from './first-note-song-catalog.service';
import { GenerationPlannerService } from './generation-planner.service';
import {
  chooseTitleFreeWindow,
  interpretSungSpans,
} from './media-audio-check.service';
import {
  SongLengthQuestionService,
  isSongLengthSlot,
} from './song-length-question.service';

/**
 * «زمن الطيبين» (Gate 1, 2026-12-10) and the Music-wide rules that came with
 * it: classics live in this Scope only, a song lives in one Scope, «كم مدة
 * الأغنية؟» is in every Music Scope, and the cancelled question kinds cannot
 * be generated.
 */

const SCOPES_DIR = join(
  __dirname,
  '../../../../../ai/.opencode/skills/worlds/music/scopes',
);
const MUSIC_SCOPES = [
  'saudi-music',
  'gulf-music',
  'egyptian-music',
  'international-music',
  'iraqi-music',
  'levantine-music',
  'maghreb-music',
  'sheilat',
  'zaman-al-tayyibin',
];
const catalogOf = (scope: string): CanonicalFamilyCatalog => {
  const path = join(SCOPES_DIR, scope, 'KNOWLEDGE.md');
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source: path, text: readFileSync(path, 'utf8') }],
    { worldKey: 'music', scopeKey: scope },
  );
};

const PREVIEW = (id: number) =>
  `https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/${id}.m4a`;
const storeTrack = (
  trackId: number,
  artistId: number,
  over: Partial<ArtistSong> = {},
): ArtistSong => ({
  trackId,
  artistId,
  trackName: `Song ${trackId}`,
  artistName: `Artist ${artistId}`,
  collectionName: `Album ${trackId}`,
  previewUrl: PREVIEW(trackId),
  trackViewUrl: `https://music.apple.com/sa/song/${trackId}`,
  releaseYear: 2020,
  trackSeconds: 225,
  ...over,
});

const TALAL: FirstNoteArtist = {
  name: 'Talal Maddah',
  nameAr: 'طلال مداح',
  itunesName: 'Talal Maddah',
  artistId: 514550666,
};
const pin = (over: Partial<FirstNotePinnedSong> = {}): FirstNotePinnedSong => ({
  key: 'talal-maddah/makader',
  artist: TALAL,
  trackId: 841088461,
  titleAr: 'مقادير',
  titleStore: 'Makader',
  fame: 'icon',
  countryAr: 'السعودية',
  singleSinger: true,
  ...over,
});

/**
 * The pinned registry as it stood before 2026-12-14, when only زمن الطيبين
 * pinned its songs. Every Scope with chosen artists now pins as well, so the
 * artist catalog (tiers, years, second store ids) is reached through a Scope
 * with no pins of its own — stated here, not inherited from the real data.
 */
const ARTIST_PATH_PINS = {
  'zaman-al-tayyibin': FIRST_NOTE_SONG_REGISTRY['zaman-al-tayyibin'],
};

describe('زمن الطيبين: the Scope catalog', () => {
  const catalog = catalogOf('zaman-al-tayyibin');
  const keys = catalog.families.map((family) => family.familyKey);

  it('holds exactly the families approved at Gate 1, plus song length, the text cards and the timeline', () => {
    expect(keys.sort()).toEqual(
      [
        'artist-origin',
        'artist-photo',
        // The owner's new families (2026-12-26).
        'duet-song',
        'song-in-drawings',
        // Asked by ear (owner, 2026-12-29).
        'mixed-songs',
        'odd-singer-out',
        'oldest-by-ear',
        'phrase-count',
        'song-in-reverse',
        'view-count',
        'where-is-the-song',
        // «وين تقع على الخط؟» (owner, 2026-12-14).
        'era-timeline',
        // القنبلة text cards (D-140 / D-141).
        'lyric-missing-word',
        'lyric-to-song',
        'odd-song-out',
        'release-year',
        'song-artist',
        'song-length',
        'song-opening',
        'title-completion',
        'voice-mimic',
      ].sort(),
    );
    expect(catalog.audioSource).toBe('song-preview');
  });

  it('carries none of the cancelled kinds: no age or death family, no country Bomb', () => {
    expect(keys).not.toContain('artist-age-career');
    expect(keys).not.toContain('artist-country-photo');
    for (const family of catalog.families) {
      for (const variant of family.variants ?? []) {
        expect(variant.key).not.toMatch(/(^|-)age(-|$)|death|career/);
      }
    }
  });

  it('asks a singer photo only «مين هذا الفنان؟», word for word', () => {
    const bomb = catalog.families.filter(
      (family) => family.mechanicFit?.bomb === 'EXCELLENT',
    );
    // The rest of the Bomb is text cards the engine draws (D-140), whose
    // question is fixed on their own templates.
    const pictures = bomb.filter((family) => family.evidenceType !== 'none');
    expect(pictures.map((family) => family.familyKey)).toEqual([
      'artist-photo',
      // One photo of two singers; the drawings are the engine's own.
      'duet-song',
      'song-in-drawings',
    ]);
    expect(
      bomb
        .filter((family) => family.evidenceType === 'none')
        .map((family) => family.familyKey)
        .sort(),
    ).toEqual(['lyric-missing-word', 'lyric-to-song']);
    for (const variant of pictures[0].variants ?? []) {
      expect(['مين هذا الفنان؟', 'مين هذي الفنانة؟']).toContain(variant.prompt);
    }
  });

  it('plans من أول نغمة two icons to one known, with no trend tier', () => {
    const opening = catalog.families.find(
      (family) => family.familyKey === 'song-opening',
    )!;
    const fames = (opening.variants ?? []).map(
      (variant) => FIRST_NOTE_SONG_FAME_OF_VARIANT[variant.key],
    );
    expect(fames.filter((fame) => fame === 'icon')).toHaveLength(2);
    expect(fames.filter((fame) => fame === 'known')).toHaveLength(1);
  });
});

describe('زمن الطيبين: cancelled question kinds are blocked by the screen', () => {
  const screen = new DeterministicScreenService({
    get: () => undefined,
  } as unknown as ConfigService);
  const closest = (prompt: string) => ({
    prompt: { ar: prompt },
    answerPayload: { mode: 'closest', correctValue: 47 },
    mechanicPayload: {
      closestSlider: { mode: 'numeric-range', min: 20, max: 100, step: 1 },
    },
  });
  const codes = (prompt: string, scopeKey: string, mechanicKey = 'closest') =>
    screen
      .screen(closest(prompt), {}, { scopeKey, mechanicKey })
      .findings.map((finding) => finding.code);

  it.each([
    'كم كان عمر عبدالحليم حافظ لما توفى؟',
    'في أي سنة توفيت أم كلثوم؟',
    'كم عمر طلال مداح وقت وفاته؟',
    'كم سنة بين رحيل عبدالحليم وأم كلثوم؟',
  ])('blocks «%s»', (prompt) => {
    expect(codes(prompt, 'zaman-al-tayyibin')).toContain(
      'SCOPE_BANS_DEATH_OR_AGE',
    );
  });

  it('does not mistake a song title for an age question', () => {
    expect(
      codes('في أي سنة نزلت «أنت عمري» لأم كلثوم؟', 'zaman-al-tayyibin'),
    ).not.toContain('SCOPE_BANS_DEATH_OR_AGE');
  });

  it('applies to this Scope only', () => {
    expect(
      codes('كم كان عمر عبدالحليم حافظ لما توفى؟', 'egyptian-music'),
    ).not.toContain('SCOPE_BANS_DEATH_OR_AGE');
  });

  it('blocks any Bomb question but the name', () => {
    const [nameOnly] = scopeQuestionBansOf('zaman-al-tayyibin').filter(
      (ban) => ban.code === 'SCOPE_BOMB_NAME_ONLY',
    );
    expect(
      nameOnly.asks({
        prompt: 'من أي دولة هذا الفنان؟',
        mechanicKey: 'bomb',
        texts: [],
      }),
    ).toBe(true);
    expect(
      nameOnly.asks({
        prompt: 'مين هذا الفنان؟',
        mechanicKey: 'bomb',
        texts: [],
      }),
    ).toBe(false);
    expect(
      nameOnly.asks({
        prompt: 'مين هذي الفنانة؟',
        mechanicKey: 'bomb',
        texts: [],
      }),
    ).toBe(false);
    expect(
      nameOnly.asks({
        prompt: 'ميادة الحناوي من وين؟',
        mechanicKey: 'read-your-opponent',
        texts: [],
      }),
    ).toBe(false);
  });
});

describe('من أول نغمة song registry', () => {
  it('ships a registry with no rule broken', () => {
    expect(validateFirstNoteSongRegistry(FIRST_NOTE_SONG_REGISTRY)).toEqual([]);
    expect(firstNoteSongsOf('zaman-al-tayyibin')?.maxOriginalYear).toBe(1999);
  });

  it('names every broken rule', () => {
    const registry: FirstNoteSongRegistry = {
      'zaman-al-tayyibin': {
        maxOriginalYear: 1999,
        songs: [
          pin(),
          pin({
            key: 'talal-maddah/makader-2',
            titleStore: 'Makader (Remastered)',
          }),
          pin({
            key: 'Bad Key',
            trackId: 2,
            titleAr: 'Zaman',
            titleStore: 'Zaman El Samt',
            originalYear: { year: 2004, source: 'iTunes release date' },
          }),
        ],
      },
    };
    const issues = validateFirstNoteSongRegistry(registry).join('\n');
    expect(issues).toMatch(/track 841088461 already pinned/);
    expect(issues).toMatch(
      /same song as zaman-al-tayyibin\/talal-maddah\/makader/,
    );
    expect(issues).toMatch(/key must be/);
    expect(issues).toMatch(/titleAr must be Arabic/);
    expect(issues).toMatch(/may not come from the music store/);
    expect(issues).toMatch(/after the era cut 1999/);
  });

  it('refuses one song pinned in two Scopes', () => {
    const issues = validateFirstNoteSongRegistry({
      'zaman-al-tayyibin': { songs: [pin()] },
      'saudi-music': {
        songs: [
          pin({
            key: 'talal-maddah/maqadeer',
            trackId: 9,
            titleStore: 'Maqadeer',
            alternates: ['مقادير'],
          }),
        ],
      },
    });
    expect(issues.join('\n')).toMatch(/same song as/);
  });
});

describe('a song lives in one Scope', () => {
  const registry: FirstNoteSongRegistry = {
    'zaman-al-tayyibin': {
      songs: [pin({ alternates: ['Maqadeer'] })],
    },
  };

  it('folds a title down to what tells songs apart', () => {
    expect(songTitleKey('El Toba - Studio')).toBe(songTitleKey('Toba'));
    expect(songTitleKey('Makader (Remastered)')).toBe('makader');
    expect(songTitleKey('التوبة')).toBe(songTitleKey('توبة'));
  });

  it('reserves the song by track, by title, and by any other name, for its artist', () => {
    const other = 'saudi-music';
    expect(
      reservedSongOwner(
        { trackId: 841088461, artistId: 1, trackName: 'x' },
        other,
        registry,
      ),
    ).toBe('zaman-al-tayyibin');
    expect(
      reservedSongOwner(
        { trackId: 5, artistId: TALAL.artistId, trackName: 'Makader (Live)' },
        other,
        registry,
      ),
    ).toBe('zaman-al-tayyibin');
    expect(
      reservedSongOwner(
        { trackId: 6, artistId: TALAL.artistId, trackName: 'Maqadeer' },
        other,
        registry,
      ),
    ).toBe('zaman-al-tayyibin');
    expect(
      reservedSongOwner(
        { trackId: 7, artistId: TALAL.artistId, trackName: 'مقادير' },
        other,
        registry,
      ),
    ).toBe('zaman-al-tayyibin');
    // Another singer's song of the same name is not reserved.
    expect(
      reservedSongOwner(
        { trackId: 8, artistId: 42, trackName: 'Makader' },
        other,
        registry,
      ),
    ).toBeNull();
    // The owning Scope asks its own song.
    expect(
      reservedSongOwner(
        { trackId: 841088461, artistId: TALAL.artistId, trackName: 'Makader' },
        'zaman-al-tayyibin',
        registry,
      ),
    ).toBeNull();
  });

  it("keeps a reserved song out of a country Scope's من أول نغمة catalog", async () => {
    const store = {
      listArtistSongs: jest.fn(async (artist: { artistId: number }) => [
        storeTrack(9001, artist.artistId, {
          trackName: 'Makader',
          releaseYear: 1987,
        }),
        storeTrack(9002, artist.artistId, {
          trackName: 'Ya Saki',
          releaseYear: 1987,
        }),
      ]),
    };
    const service = new FirstNoteSongCatalogService(store, {
      sleep: async () => undefined,
      random: () => 0,
      pinnedSongs: ARTIST_PATH_PINS,
    });
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 5,
      variantKeys: ['classic', 'classic', 'classic', 'classic', 'classic'],
    });
    const talal = catalog!.songs.filter(
      (song) => song.artist.artistId === TALAL.artistId,
    );
    expect(talal.map((song) => song.track.trackName)).toEqual(['Ya Saki']);
  });
});

describe('classics in a country Music Scope: about one in a hundred', () => {
  it.each([
    'saudi-music',
    'gulf-music',
    'egyptian-music',
    'international-music',
  ])('caps the classic template in %s', (scope) => {
    const catalog = catalogOf(scope);
    const opening = catalog.families.find(
      (family) => family.familyKey === 'song-opening',
    )!;
    expect(
      opening.variants?.find((variant) => variant.key === 'classic')?.share,
    ).toBe(0.01);
    const planner = new GenerationPlannerService();
    let classic = 0;
    let total = 0;
    for (let batch = 0; batch < 300; batch += 1) {
      const plan = planner.plan({
        worldKey: 'music',
        scopeKey: scope,
        mechanicKey: 'first-note',
        count: 6,
        catalog,
        seed: `classic-share-${batch}`,
      });
      for (const slot of plan.slots ?? []) {
        total += 1;
        if (slot.variantKey === 'classic') classic += 1;
      }
    }
    expect(total).toBe(1800);
    // 1% expected (18); a uniform rotation would give 25% (450).
    expect(classic).toBeLessThanOrEqual(45);
  });

  it('never spends a slot with no tier on a classic', async () => {
    const store = {
      listArtistSongs: jest.fn(async (artist: { artistId: number }) => [
        storeTrack(artist.artistId * 10, artist.artistId, {
          releaseYear: 2025,
        }),
      ]),
    };
    const service = new FirstNoteSongCatalogService(store, {
      sleep: async () => undefined,
      random: () => 0,
      pinnedSongs: ARTIST_PATH_PINS,
    });
    const catalog = await service.build({
      scopeKey: 'saudi-music',
      count: 3,
      variantKeys: [],
    });
    expect(catalog!.songs.some((song) => song.tier === 'classic')).toBe(false);
  });
});

describe('زمن الطيبين: من أول نغمة from pinned songs', () => {
  const ZAMAN = FIRST_NOTE_SONG_REGISTRY['zaman-al-tayyibin'].songs;
  /** Store ids the registry pins under a singer's second id. */
  const SECOND_ID: Record<number, number> = {
    1604612871: 1589045407,
    1604791776: 1589045407,
  };
  const lookup = jest.fn(async (ids: readonly number[]) =>
    ids.map((id) => {
      const pin = ZAMAN.find((song) => song.trackId === id)!;
      return storeTrack(id, SECOND_ID[id] ?? pin.artist.artistId, {
        trackName: pin.titleStore,
        artistName: pin.artist.itunesName,
        releaseYear: pin.key === 'abdel-halim-hafez/sawah' ? 1970 : 1987,
      });
    }),
  );
  const service = () =>
    new FirstNoteSongCatalogService(
      { listArtistSongs: jest.fn(), lookupTracks: lookup },
      { sleep: async () => undefined, random: () => 0 },
    );
  /** Every pin but these, as already in the library. */
  const allBut = (...keys: string[]) =>
    ZAMAN.filter((song) => !keys.includes(song.key)).map(
      (song) => `itunes:track:${song.trackId}`,
    );

  it('builds the catalog from the pins only, in one store call', async () => {
    const svc = service();
    expect(svc.covers('zaman-al-tayyibin')).toBe(true);
    lookup.mockClear();
    const catalog = await svc.build({
      scopeKey: 'zaman-al-tayyibin',
      count: 3,
      variantKeys: ['icon-artist', 'icon-era', 'known-artist'],
      usedEntityIds: allBut('talal-maddah/makader', 'abdel-halim-hafez/sawah'),
    });
    expect(lookup).toHaveBeenCalledTimes(1);
    expect(catalog!.songs.map((song) => song.pinned?.key).sort()).toEqual([
      'abdel-halim-hafez/sawah',
      'talal-maddah/makader',
    ]);
    const text = formatFirstNoteSongCatalog(catalog);
    expect(text).toContain('مقادير');
    expect(text).toContain('الستينات');
    // Never the store's reissue year.
    expect(text).not.toContain('1970');
    expect(text).not.toContain('1987');
  });

  it('offers each fame its slots plus spares, every song a pin', async () => {
    const catalog = await service().build({
      scopeKey: 'zaman-al-tayyibin',
      count: 3,
      variantKeys: ['icon-artist', 'icon-era', 'known-artist'],
    });
    const fames = catalog!.songs.map((song) => song.pinned!.fame);
    expect(fames.filter((fame) => fame === 'icon')).toHaveLength(6);
    expect(fames.filter((fame) => fame === 'known')).toHaveLength(5);
  });

  it("takes a pin under the singer's second store id", async () => {
    const catalog = await service().build({
      scopeKey: 'zaman-al-tayyibin',
      count: 1,
      variantKeys: ['icon-artist'],
      usedEntityIds: allBut('talal-maddah/zaman-al-samt'),
    });
    expect(catalog!.songs.map((song) => song.pinned?.key)).toEqual([
      'talal-maddah/zaman-al-samt',
    ]);
    expect(catalog!.songs[0].artist.artistId).toBe(514550666);
  });

  it('keeps S105 and S106 out of every who-sang-it family', () => {
    const shared = ZAMAN.filter((song) => !song.singleSinger).map(
      (song) => song.key,
    );
    expect(shared.sort()).toEqual([
      'abadi-al-johar/min-baad-mazh-wa-laab',
      'etab/jani-al-asmar',
    ]);
  });

  it('skips a pin the store now credits to someone else', async () => {
    const svc = new FirstNoteSongCatalogService(
      {
        listArtistSongs: jest.fn(),
        lookupTracks: jest.fn(async (ids: readonly number[]) =>
          ids.map((id) => storeTrack(id, 1)),
        ),
      },
      { sleep: async () => undefined, random: () => 0 },
    );
    expect(
      await svc.build({
        scopeKey: 'zaman-al-tayyibin',
        count: 1,
        variantKeys: ['icon-artist'],
      }),
    ).toBeNull();
  });

  it('answers with the registry title, clues without year or album, and guards the clip', async () => {
    const catalog = await service().build({
      scopeKey: 'zaman-al-tayyibin',
      count: 3,
      variantKeys: ['icon-artist', 'icon-era', 'known-artist'],
      usedEntityIds: allBut('talal-maddah/makader', 'abdel-halim-hafez/sawah'),
    });
    const idOf = (key: string) =>
      catalog!.songs.find((song) => song.pinned?.key === key)!.id;
    const generator = new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as unknown as ConfigService,
    );
    const parsed = generator.parse(
      JSON.stringify({
        candidates: [
          {
            songId: idOf('abdel-halim-hafez/sawah'),
            clueKind: 'era',
            contextualClue: '',
            acceptedAnswers: ['Sawah'],
            factualClaims: ['سواح لعبدالحليم'],
          },
          {
            songId: idOf('talal-maddah/makader'),
            clueKind: 'year',
            contextualClue: '1987',
            acceptedAnswers: [],
            factualClaims: ['مقادير لطلال'],
          },
        ],
      }),
      2,
      'match',
      { mechanicKey: 'first-note', songCatalog: catalog },
    );
    const [sawah, makader] = parsed;
    expect(
      (sawah.draft.answerPayload as { acceptedAnswers: string[] })
        .acceptedAnswers[0],
    ).toBe('سواح');
    expect(sawah.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: 'الستينات' },
        clueLabel: { ar: 'الحقبة' },
      }),
    );
    expect(makader.draft.mechanicPayload).toEqual(
      expect.objectContaining({
        contextualClue: { ar: 'طلال مداح' },
        clueLabel: { ar: 'الفنان' },
      }),
    );
    expect(makader.authoring?.releaseYear).toBeUndefined();
    // Every fact is the registry's, so nothing the model claimed is kept.
    expect(makader.authoring?.factsFromBank).toBe(true);
    expect(makader.factualClaims).toEqual([
      expect.stringContaining('مقادير — طلال مداح'),
    ]);
    expect(sawah.factualClaims).toHaveLength(2);
    expect(makader.authoring?.audioIntent?.avoidSungTitles).toEqual(
      expect.arrayContaining(['مقادير', 'Makader']),
    );
  });

  it('asks a singer twice only once no other singer is left (owner, 2026-12-15)', () => {
    const catalog = {
      songs: [
        {
          id: 'S01',
          tier: 'classic' as const,
          artist: TALAL,
          track: storeTrack(1, TALAL.artistId),
          pinned: pin({ trackId: 1 }),
        },
        {
          id: 'S02',
          tier: 'classic' as const,
          artist: TALAL,
          track: storeTrack(2, TALAL.artistId),
          pinned: pin({
            key: 'talal-maddah/zaman-al-samt',
            trackId: 2,
            titleAr: 'زمان الصمت',
            titleStore: 'Zaman El Samt',
          }),
        },
      ],
    };
    const generator = new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as unknown as ConfigService,
    );
    const [, second] = generator.parse(
      JSON.stringify({
        candidates: [
          {
            songId: 'S01',
            clueKind: 'artist',
            acceptedAnswers: [],
            factualClaims: ['a'],
          },
          {
            songId: 'S02',
            clueKind: 'artist',
            acceptedAnswers: [],
            factualClaims: ['b'],
          },
        ],
      }),
      2,
      'match',
      { mechanicKey: 'first-note', songCatalog: catalog },
    );
    // Only طلال مداح in the catalog: his second song stands.
    expect(second.authoring?.songCatalogMiss).toBeUndefined();
    expect(second.authoring?.pinnedSong).toBe('talal-maddah/zaman-al-samt');
    // With another singer unused, the second song gives way to theirs.
    const OTHER: FirstNoteArtist = {
      name: 'Other Singer',
      nameAr: 'مطرب آخر',
      itunesName: 'Other Singer',
      artistId: 777,
    };
    const [, swapped] = generator.parse(
      JSON.stringify({
        candidates: [
          {
            songId: 'S01',
            clueKind: 'artist',
            acceptedAnswers: [],
            factualClaims: ['a'],
          },
          {
            songId: 'S02',
            clueKind: 'artist',
            acceptedAnswers: [],
            factualClaims: ['b'],
          },
        ],
      }),
      2,
      'match',
      {
        mechanicKey: 'first-note',
        songCatalog: {
          songs: [
            ...catalog.songs,
            {
              id: 'S03',
              tier: 'classic' as const,
              artist: OTHER,
              track: storeTrack(3, OTHER.artistId),
              pinned: pin({
                key: 'other/song',
                artist: OTHER,
                trackId: 3,
                titleAr: 'أغنية أخرى',
                titleStore: 'Ughniya Ukhra',
              }),
            },
          ],
        },
      },
    );
    expect(swapped.authoring).toMatchObject({
      pinnedSong: 'other/song',
      pinFor: 'talal-maddah/zaman-al-samt (singer twice)',
    });
  });
});

describe('the clip window: the singer, never the sung title', () => {
  it('starts a second before the singing when the title is sung later', () => {
    expect(
      chooseTitleFreeWindow({
        previewSeconds: 30,
        windowSeconds: 15,
        sung: [[4, 28]],
        titleSung: [[22, 24]],
      }),
    ).toBe(3);
  });

  it('moves past a title sung at the start', () => {
    const start = chooseTitleFreeWindow({
      previewSeconds: 30,
      windowSeconds: 15,
      sung: [[2, 29]],
      titleSung: [[2, 4]],
    });
    expect(start).not.toBeNull();
    expect(start!).toBeGreaterThanOrEqual(4.5);
    expect(start! + 15).toBeLessThanOrEqual(30);
  });

  it('finds no window when the title is sung all through', () => {
    expect(
      chooseTitleFreeWindow({
        previewSeconds: 30,
        windowSeconds: 15,
        sung: [[1, 29]],
        titleSung: [
          [3, 5],
          [12, 14],
          [21, 23],
        ],
      }),
    ).toBeNull();
  });

  it('wants singing in the window, not an instrumental stretch', () => {
    expect(
      chooseTitleFreeWindow({
        previewSeconds: 30,
        windowSeconds: 15,
        sung: [[0, 1]],
        titleSung: [],
      }),
    ).toBeNull();
  });

  it('reads the listener, and refuses a reply that does not say where the title is', () => {
    expect(
      interpretSungSpans(
        JSON.stringify({
          vocals: true,
          sungSpans: [[3, 20]],
          titleSpans: [[5, 6]],
        }),
        30,
      ),
    ).toEqual(
      expect.objectContaining({
        status: 'heard',
        sung: [[3, 20]],
        titleSung: [[5, 6]],
      }),
    );
    expect(
      interpretSungSpans(
        JSON.stringify({ vocals: true, sungSpans: [[3, 20]] }),
        30,
      ).status,
    ).toBe('unchecked');
    expect(
      interpretSungSpans(JSON.stringify({ vocals: false }), 30).status,
    ).toBe('silent');
  });
});

describe('«كم مدة الأغنية؟» in every Music Scope', () => {
  it.each(MUSIC_SCOPES)(
    'is a numeric مين أقرب family in %s, paused',
    (scope) => {
      const family = catalogOf(scope).families.find(
        (entry) => entry.familyKey === 'song-length',
      );
      expect(family).toBeDefined();
      expect(family!.mechanicFit?.closest).toBe('EXCELLENT');
      expect(family!.closestSliderMode).toBe('numeric-range');
      expect(isSongLengthSlot('closest', family!.familyKey)).toBe(true);
      // Owner, 2026-12-14: everyday songs all last 3–5 minutes, so guessing a
      // length is dull. 2026-12-26: زمن الطيبين dropped it too. A Scope
      // without a song catalog keeps its own reason.
      const svc = new FirstNoteSongCatalogService({
        listArtistSongs: jest.fn(),
      });
      expect(svc.covers('zaman-al-tayyibin')).toBe(true);
      expect(family!.status).toBe('paused');
      expect(family!.pausedReason).toMatch(
        scope === 'zaman-al-tayyibin'
          ? /2026-12-26/
          : svc.covers(scope)
            ? /2026-12-14/
            : /Data/,
      );
    },
  );

  it('keeps the canonical recording only', () => {
    expect(
      isCanonicalLengthTrack({ trackName: 'Song', trackSeconds: 225 }),
    ).toBe(true);
    expect(
      isCanonicalLengthTrack({
        trackName: 'Song (Extended Version)',
        trackSeconds: 400,
      }),
    ).toBe(false);
    expect(
      isCanonicalLengthTrack({ trackName: 'Intro', trackSeconds: 60 }),
    ).toBe(false);
    expect(isCanonicalLengthTrack({ trackName: 'Song' })).toBe(false);
  });

  it('asks in seconds for a song and in minutes for a long طرب recording', () => {
    expect(songLengthSlider(225)).toEqual({
      unit: 'ثانية',
      min: 60,
      max: 480,
      step: 1,
      value: 225,
    });
    expect(songLengthSlider(3464)).toEqual({
      unit: 'دقيقة',
      min: 0,
      max: 90,
      step: 1,
      value: 58,
    });
  });

  const lengthService = (songs: ArtistSong[]) => {
    const catalogs = {
      covers: () => true,
      build: jest.fn(async () => ({
        songs: songs.map((track, index) => ({
          id: `S${index + 1}`,
          tier: 'famous' as const,
          artist: {
            name: 'A',
            nameAr: `فنان ${track.artistId}`,
            itunesName: 'A',
            artistId: track.artistId,
          },
          track,
        })),
      })),
      arabicNames: jest.fn(async () => ({ title: 'الأماكن' })),
    };
    const store = { lookupTracks: jest.fn(async () => songs) };
    return {
      service: new SongLengthQuestionService(
        catalogs,
        store,
        () => new Date('2026-12-10T00:00:00Z'),
      ),
      catalogs,
      store,
    };
  };

  it('fixes the answer and the question from the store track', async () => {
    const { service } = lengthService([
      storeTrack(1, 10, { trackSeconds: 254 }),
      storeTrack(2, 10, { trackSeconds: 200, trackName: 'X (Radio Edit)' }),
      storeTrack(3, 11, { trackSeconds: 199 }),
    ]);
    const { plans, unplanned } = await service.planBatch({
      jobId: 'job-1',
      scopeKey: 'saudi-music',
      ordinals: [0, 2],
      usedEntityIds: ['song-length:itunes:track:3'],
    });
    // Track 2 is a radio edit and track 3 is already in the library.
    expect(plans.get(0)?.song.track.trackId).toBe(1);
    expect(unplanned).toEqual([2]);
    const built = await service.build(plans.get(0)!);
    expect(built.draft.prompt).toEqual({
      ar: 'كم ثانية مدة أغنية «الأماكن» لـفنان 10؟',
    });
    expect(built.draft.answerPayload).toEqual({
      mode: 'closest',
      correctValue: 254,
    });
    expect(built.draft.mechanicPayload).toEqual({
      closestSlider: {
        mode: 'numeric-range',
        min: 60,
        max: 480,
        step: 1,
        unit: 'ثانية',
      },
    });
    expect((built.draft.metadata as { entityId: string }).entityId).toBe(
      'song-length:itunes:track:1',
    );
  });

  it('reports a slot it cannot fill, before anything is spent', async () => {
    const { service } = lengthService([
      storeTrack(1, 10, { trackSeconds: 254 }),
    ]);
    const { plans, unplanned } = await service.planBatch({
      jobId: 'job-2',
      scopeKey: 'saudi-music',
      ordinals: [0, 1],
    });
    expect(plans.size).toBe(1);
    expect(unplanned).toEqual([1]);
  });

  it('verifies against the same store track, read again', async () => {
    const { service, store } = lengthService([
      storeTrack(1, 10, { trackSeconds: 254 }),
    ]);
    const { plans } = await service.planBatch({
      jobId: 'j',
      scopeKey: 's',
      ordinals: [0],
    });
    const built = await service.build(plans.get(0)!);
    const ok = await service.verify(built);
    expect(ok?.state).toBe('SUPPORTED');
    store.lookupTracks.mockResolvedValueOnce([
      storeTrack(1, 10, { trackSeconds: 300 }),
    ]);
    expect((await service.verify(built))?.state).toBe('CONTRADICTED');
    expect(await service.verify({ authoring: {} })).toBeNull();
  });
});

describe('زمن الطيبين: the clip is cut where the title is not sung', () => {
  const build = (window?: { status: string; startSeconds?: number }) => {
    const previewMp3 = Buffer.alloc(600_000, 1);
    const trimmer = {
      isAvailable: () => true,
      toMp3: jest.fn(async () => previewMp3),
      cutMp3: jest.fn(async () => Buffer.from('clip')),
    };
    const songPreviews = {
      searchSongs: jest.fn(async () => []),
      fetchPreviewBytes: jest.fn(async () => Buffer.from('aac')),
    };
    const audioCheck = {
      isAvailable: () => Boolean(window),
      locateVocalStart: jest.fn(),
      locateTitleFreeWindow: jest.fn(async () => window),
    };
    const ingestBytes = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/world-content/content-items/engine-clip.mp3',
        mimetype: 'audio/mpeg',
        sha256: 'e'.repeat(64),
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
      audioCheck as never,
      { ingestBytes } as never,
      songPreviews as never,
      trimmer as never,
    );
    return { service, trimmer, audioCheck, previewMp3 };
  };
  const authoring = {
    audioIntent: {
      slotKey: 'song-audio',
      subject: 'Makader - Talal Maddah',
      cue: "the singer's voice, with no word of the title sung",
      sourceContext: 'pinned store track 841088461',
      songPreview: true,
      openingClipSeconds: 15,
      songTrack: {
        trackId: 841088461,
        trackName: 'Makader',
        artistName: 'Talal Maddah',
        previewUrl: PREVIEW(841088461),
        trackViewUrl: 'https://music.apple.com/sa/song/841088461',
      },
      avoidSungTitles: ['مقادير', 'Makader'],
    },
  };
  const slot = (): CandidateMediaSlot => ({
    slotKey: 'song-audio',
    purpose: 'gameplay',
    required: true,
    status: 'planned',
  });
  const enrich = (service: CandidateMediaEnrichmentService) =>
    service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'zaman-al-tayyibin',
      authoring,
      mediaPlan: [slot()],
    });

  it('cuts the window the listener cleared of the title', async () => {
    const { service, trimmer, audioCheck, previewMp3 } = build({
      status: 'located',
      startSeconds: 6.5,
    });
    await enrich(service);
    expect(audioCheck.locateVocalStart).not.toHaveBeenCalled();
    expect(audioCheck.locateTitleFreeWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        titles: ['مقادير', 'Makader'],
        windowSeconds: 15,
      }),
    );
    expect(trimmer.cutMp3).toHaveBeenCalledWith(previewMp3, {
      startSeconds: 6.5,
      durationSeconds: 15,
    });
  });

  it('attaches no clip, with SONG_TITLE_IN_CLIP, when every window sings the title', async () => {
    const { service, trimmer } = build({ status: 'title-in-clip' });
    const outcome = await enrich(service);
    expect(trimmer.cutMp3).not.toHaveBeenCalled();
    expect(
      (outcome.set.mediaPlan as CandidateMediaSlot[])[0].failureReason,
    ).toBe('SONG_TITLE_IN_CLIP');
  });

  it('never falls back to an unchecked opening when no listener is configured', async () => {
    const { service, trimmer } = build(undefined);
    const outcome = await enrich(service);
    expect(trimmer.cutMp3).not.toHaveBeenCalled();
    expect(
      (outcome.set.mediaPlan as CandidateMediaSlot[])[0].failureReason,
    ).toBe('VOCALS_NOT_LOCATED');
  });
});

describe('a template share in the family catalog', () => {
  const block = (share: unknown) =>
    '```akwaan-families\n' +
    JSON.stringify({
      version: 1,
      scope: 'music.saudi-music',
      families: [
        {
          familyKey: 'song-opening',
          name: 'n',
          description: 'd',
          modality: 'text',
          mechanicFit: { 'first-note': 'EXCELLENT' },
          answerModes: ['match'],
          variants: [
            { key: 'big-hit', name: 'a', brief: 'b' },
            { key: 'classic', name: 'c', brief: 'd', share },
          ],
        },
      ],
    }) +
    '\n```';
  const resolve = (share: unknown) =>
    resolveCanonicalFamilies(
      [{ slot: 'knowledge', source: 'k', text: block(share) }],
      { worldKey: 'music', scopeKey: 'saudi-music' },
    );

  it('reads a share between 0 and 1', () => {
    expect(resolve(0.01).families[0].variants?.[1].share).toBe(0.01);
  });

  it.each([0, 1, 1.5, -0.1, '0.01'])('refuses share %p', (share) => {
    expect(() => resolve(share)).toThrow(/INVALID_FAMILY_VARIANTS|share/);
  });
});

describe('«كم مدة الأغنية؟» in a batch', () => {
  it('asks no model for a batch of song-length slots and stores the store duration', async () => {
    const updateOne = jest.fn(() => ({ exec: async () => ({}) }));
    const generateText = jest.fn();
    const reserve = jest.fn(async () => ({}));
    const songs = [
      storeTrack(1, 10, { trackSeconds: 254 }),
      storeTrack(2, 11, { trackSeconds: 3464 }),
    ];
    const lengths = new SongLengthQuestionService(
      {
        covers: () => true,
        build: async () => ({
          songs: songs.map((track, index) => ({
            id: `S${index + 1}`,
            tier: 'famous' as const,
            artist: {
              name: 'A',
              nameAr: 'فنان',
              itunesName: 'A',
              artistId: track.artistId,
            },
            track,
          })),
        }),
        arabicNames: async () => ({}),
      },
      { lookupTracks: async () => songs },
    );
    const live = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle: async () => ({}) } as never,
      { get: () => undefined } as unknown as ConfigService,
      { generateText } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      lengths,
    );
    const base = new GenerationPlannerService().plan({
      worldKey: 'music',
      scopeKey: 'saudi-music',
      mechanicKey: 'closest',
      count: 2,
      catalog: catalogOf('saudi-music'),
      seed: 'song-length-only',
    });
    const generationPlan = {
      ...base,
      slots: (base.slots ?? []).map((slot) => ({
        ...slot,
        familyKey: 'song-length',
        variantKey: 'track-length',
      })),
    };
    await live.generate({
      jobId: 'song-length-only',
      leaseEpoch: 1,
      attempt: 1,
      context: {
        mechanicKey: 'closest',
        worldKey: 'music',
        scopeKey: 'saudi-music',
        global: 'G',
        mechanic: 'M',
        world: 'W',
        scope: 'S',
        knowledge: 'K',
        contextHash: 'c'.repeat(64),
        effectiveRules: { digest: 'r'.repeat(64) },
      } as never,
      count: 2,
      generationPlan: generationPlan as never,
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    const stored = (
      updateOne.mock.calls as unknown as Array<
        [
          unknown,
          {
            $set?: { draft?: { answerPayload?: unknown } };
            $setOnInsert?: { draft?: { answerPayload?: unknown } };
          },
        ]
      >
    ).map(
      ([, update]) =>
        (update.$setOnInsert ?? update.$set)?.draft?.answerPayload,
    );
    expect(stored).toEqual(
      expect.arrayContaining([
        { mode: 'closest', correctValue: 254 },
        { mode: 'closest', correctValue: 58 },
      ]),
    );
  });
});
