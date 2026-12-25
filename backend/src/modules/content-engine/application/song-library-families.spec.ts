import { existsSync } from 'fs';
import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { familyBankEntityId } from '../domain/family-bank';
import { firstNoteSongsOf } from '../domain/first-note-songs';
import type { SongLibraryRecord } from '../domain/song-library';
import { AuthoringContextService } from './authoring-context.service';
import { CandidateGeneratorService } from './candidate-generator.service';
import { FirstNoteSongCatalogService } from './first-note-song-catalog.service';
import { GenerationPlannerService } from './generation-planner.service';
import { SongLibraryFeed } from './song-library-feed.service';

/**
 * One song approved in Admin becomes a question of «من أول نغمة», «اقرأ خصمك»
 * and «مين أقرب», through the real catalog of العراق, the real feed and the
 * real generator. The model is a stub that lies, so a fact of its own shows.
 */
const ROOT = resolve(__dirname, '../../../../..');
const describeIf = existsSync(resolve(ROOT, 'ai/.opencode/skills'))
  ? describe
  : describe.skip;
const SCOPE = 'iraqi-music';
const TRACK = 990_001;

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
const APPROVED = song(TRACK, 'قمر المدينة البعيدة', 'مغني التجربة');
const LIBRARY = [
  APPROVED,
  song(990_002, 'نجمة الصباح', 'مغني ثاني'),
  song(990_003, 'طريق السفر', 'مغني ثالث'),
  song(990_004, 'وردة الحديقة', 'مغني رابع'),
];

const config = {
  get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
} as unknown as ConfigService;

async function engineWith(songs: SongLibraryRecord[]) {
  const feed = new SongLibraryFeed({
    find: () => ({
      sort: () => ({ lean: () => ({ exec: async () => songs }) }),
    }),
  } as never);
  await feed.onModuleInit();
  const contexts = new AuthoringContextService(config, feed);
  const byId = new Map(songs.map((one) => [one.trackId, one]));
  const store = {
    listArtistSongs: jest.fn(async () => []),
    lookupTracks: jest.fn(async (ids: readonly number[]) =>
      ids.map((trackId) => ({
        trackId,
        artistId: byId.get(trackId)!.artistId,
        trackName: byId.get(trackId)!.titleStore,
        artistName: byId.get(trackId)!.singerLatin,
        previewUrl: `https://audio-ssl.itunes.apple.com/${trackId}.m4a`,
        trackViewUrl: `https://music.apple.com/sa/song/${trackId}`,
        releaseYear: 1999,
      })),
    ),
  };
  const songCatalog = new FirstNoteSongCatalogService(store, {
    sleep: async () => undefined,
    random: () => 0,
    pinnedSongs: () => feed.firstNotePins(),
  });
  const reserve = jest.fn(async () => ({ reservedMicros: 1 }));
  const generateText = jest.fn(async () => ({
    text: JSON.stringify({
      candidates: [
        {
          slotIndex: 0,
          songId: 'S1',
          songTitleAr: 'كذبة',
          clueKind: 'other',
          contextualClue: 'كذبة من النموذج',
          acceptedAnswers: ['كذبة'],
          factualClaims: ['كذبة'],
        },
      ],
    }),
    usage: { promptTokens: 1, completionTokens: 1 },
  }));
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
    songCatalog as never,
  );
  const generate = (
    mechanicKey: string,
    familyKey: string,
    variantKey: string,
    used: string[],
  ) => {
    const context = contexts.resolve({
      worldKey: 'music',
      scopeKey: SCOPE,
      mechanicKey,
    } as never);
    const family = context.canonicalFamilies.families.find(
      (one) => one.familyKey === familyKey,
    )!;
    return generator.generate({
      jobId: '6b1ee54083296ae0accb549',
      leaseEpoch: 1,
      attempt: 1,
      count: 1,
      context,
      existingEntityIds: used,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: SCOPE,
          mechanicKey,
          count: 1,
        }),
        slots: [
          {
            slotIndex: 0,
            familyKey,
            familyNameAr: family.name,
            familyModality: family.modality,
            evidenceType: family.evidenceType,
            closestSliderMode:
              family.variants?.find(({ key }) => key === variantKey)
                ?.closestSliderMode ?? family.closestSliderMode,
            variantKey,
            mode: 'exploitation',
            difficulty: 'medium',
            cognitiveTask: 't',
            creativeAngle: 'a',
            mechanicFit: 'EXCELLENT',
            selectionReason: 'r',
          },
        ],
      } as never,
    } as never);
  };
  /** Every question of the family asked, but `left`. */
  const usedBut = (familyKey: string, left: string[]) =>
    contexts
      .resolveCanonicalFamiliesForScope({ worldKey: 'music', scopeKey: SCOPE })
      .families.find((one) => one.familyKey === familyKey)!
      .bank!.filter(({ key }) => !left.includes(key))
      .map(({ key }) => familyBankEntityId(familyKey, key));
  return { generate, usedBut, generateText, reserve };
}

const pinIds = firstNoteSongsOf(SCOPE)!.songs.map(
  ({ trackId }) => `itunes:track:${trackId}`,
);
const otherIds = LIBRARY.slice(1).map(
  ({ trackId }) => `itunes:track:${trackId}`,
);

describeIf('an approved song feeds the Music families', () => {
  it('asks who sang it, and its year, with no model call', async () => {
    const engine = await engineWith(LIBRARY);
    const key = `song-${TRACK}`;
    const [singer] = await engine.generate(
      'read-your-opponent',
      'song-artist',
      'song-to-artist',
      engine.usedBut('song-artist', [key]),
    );
    const { options, correctOptionId } = singer.draft.answerPayload as {
      options: { id: string; label: { ar: string } }[];
      correctOptionId: string;
    };
    expect(options.find(({ id }) => id === correctOptionId)!.label.ar).toBe(
      'مغني التجربة',
    );
    const [year] = await engine.generate(
      'closest',
      'release-year',
      'song-year',
      engine.usedBut('release-year', [key]),
    );
    expect(year.draft.answerPayload).toMatchObject({ correctValue: 2018 });
    for (const { draft } of [singer, year])
      expect(draft.mechanicPayload).toMatchObject({
        drawTags: [`song:${TRACK}`],
      });
    expect(engine.generateText).not.toHaveBeenCalled();
    expect(engine.reserve).not.toHaveBeenCalled();
  });

  it('plays its opening, and takes no fact the model wrote', async () => {
    const engine = await engineWith(LIBRARY);
    const [item] = await engine.generate(
      'first-note',
      'song-opening',
      'big-hit',
      [...pinIds, ...otherIds],
    );
    expect(item.draft.metadata).toEqual({ entityId: `itunes:track:${TRACK}` });
    expect(item.draft.answerPayload).toMatchObject({
      acceptedAnswers: ['قمر المدينة البعيدة', `Track ${TRACK}`],
    });
    expect(item.draft.mechanicPayload).toMatchObject({
      contextualClue: { ar: 'مغني التجربة' },
    });
    expect(JSON.stringify(item)).not.toContain('كذبة');
  });

  it('says a family is used up, and pays nothing, once each song was asked', async () => {
    const engine = await engineWith(LIBRARY);
    await expect(
      engine.generate(
        'closest',
        'release-year',
        'song-year',
        engine.usedBut('release-year', []),
      ),
    ).rejects.toMatchObject({ code: 'FAMILY_BANK_EXHAUSTED' });
    for (const songs of [LIBRARY, []]) {
      const { generate, generateText, reserve } = await engineWith(songs);
      await expect(
        generate('first-note', 'song-opening', 'big-hit', [
          ...pinIds,
          ...otherIds,
          `itunes:track:${TRACK}`,
        ]),
      ).rejects.toMatchObject({ code: 'FIRST_NOTE_SONGS_EXHAUSTED' });
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
    }
  });

  it('gives a rejected song to no family', async () => {
    const context = await engineWith([
      { ...APPROVED, status: 'rejected' },
      ...LIBRARY.slice(1),
    ]);
    for (const familyKey of ['song-artist', 'release-year', 'title-completion'])
      expect(context.usedBut(familyKey, [])).not.toContain(
        familyBankEntityId(familyKey, `song-${TRACK}`),
      );
  });
});
