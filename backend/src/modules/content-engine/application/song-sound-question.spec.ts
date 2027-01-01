import type { CoverSinger } from '../domain/song-covers';
import { audioIntentOf } from '../domain/candidate-media-intent';
import { COVER_SINGERS } from '../domain/song-covers.data';
import type { ConfigService } from '@nestjs/config';
import { toSafeQuestionMedia } from '../../live-game-sessions/domain/safe-question-media';
import { drawTagsOf } from '../../world-content/domain/draw-tags';
import { AuthoringContextService } from './authoring-context.service';
import { familyDrawState } from '../domain/creative-slot-allocator';
import {
  compareContentIdentities,
  extractContentIdentity,
} from '../domain/content-identity.policy';
import { applyDuplicateRule } from '../domain/duplicate-rule';
import {
  canAuthorFamilyEvidence,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import {
  SONG_SOUND_FAMILIES,
  SONG_SOUND_FAMILY_KEYS,
  type SongPhraseCount,
  type SongSoundFamilyKey,
} from '../domain/song-sound';
import type { SongLibraryRecord } from '../domain/song-library';
import { CandidateGeneratorService } from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import {
  computeGenerationPlanDigest,
  GenerationPlannerService,
} from './generation-planner.service';
import { SongSoundClipService } from './song-sound-clip.service';
import { SongSoundQuestionService } from './song-sound-question.service';

/** Made-up songs: no model, no store, no YouTube and no database is real. */
const record = (n: number, over: Partial<SongLibraryRecord> = {}) =>
  ({
    scopeKey: 'iraqi-music',
    trackId: n,
    artistId: n <= 3 ? 7 : 100 + n,
    titleAr: `لحن ${'ابتثجحخدذرزسشصض'[n]}`,
    titleStore: `Lahn ${n}`,
    alternates: [],
    singerAr: n <= 3 ? 'مطرب واحد' : `مطرب ${n}`,
    singerLatin: n <= 3 ? 'One' : `Singer ${n}`,
    year: 1990 + n,
    yearSource: 'ويكيبيديا (https://ar.wikipedia.org/wiki/x)',
    fame: { source: 'owner-list' },
    status: 'approved',
    flags: [],
    lyric: null,
    previewUrl: `https://audio-ssl.itunes.apple.com/itunes-assets/${n}.m4a`,
    ...over,
  }) as unknown as SongLibraryRecord;
const LIBRARY = Array.from({ length: 10 }, (_, at) => record(at + 1));
const phrase: SongPhraseCount = {
  scopeKey: 'iraqi-music',
  trackId: 5,
  phrase: 'يا ليل',
  count: 14,
  source: { name: 'صفحة', url: 'https://example.com/a' },
  checkedBy: 'المالك',
  checkedOn: '2026-12-29',
};

const PRICES = JSON.stringify({
  'anthropic/claude-haiku-5-5': {
    inputMicrosPerMillion: 375_000,
    outputMicrosPerMillion: 1_875_000,
  },
});

const found = (rows: unknown[]) => {
  const query = {
    limit: () => query,
    lean: () => query,
    exec: async () => rows,
  };
  return query;
};
interface World {
  library?: SongLibraryRecord[];
  live?: unknown[];
  candidates?: unknown[];
  storeDown?: boolean;
  model?: string | null;
  answer?: (prompt: string) => unknown;
  reserve?: () => Promise<unknown>;
  finder?: { covers: unknown; refill: unknown };
}
const setUp = (over: World = {}) => {
  const generateText = jest.fn(async ({ prompt }: { prompt: string }) => ({
    text: JSON.stringify(over.answer?.(prompt) ?? {}),
    usage: { promptTokens: 1, completionTokens: 1 },
  }));
  const reserve = jest.fn(over.reserve ?? (async () => ({})));
  const settle = jest.fn(async () => undefined);
  const lookupTracks = jest.fn(async (ids: number[]) => {
    if (over.storeDown) throw new Error('store down');
    return ids.map((trackId) => ({
      trackId,
      artistId: trackId <= 3 ? 7 : 100 + trackId,
      trackName: `Lahn ${trackId}`,
      artistName: trackId <= 3 ? 'One' : `Singer ${trackId}`,
      previewUrl: `https://audio-ssl.itunes.apple.com/itunes-assets/${trackId}.m4a`,
    }));
  });
  const search = jest.fn(async (query: string) => {
    const singer = query.replace(/ لحن .*$/, '');
    return [
      {
        id: 'abcdefghijk',
        title: query,
        channel: singer,
        seconds: 200,
        views: 73_400_000,
      },
    ];
  });
  const service = new SongSoundQuestionService(
    { find: () => found(over.live ?? []) } as never,
    {
      find: () => found([{ _id: 'w', slug: 'music', name: 'الموسيقى' }]),
    } as never,
    {
      find: () => found([{ _id: 's', slug: 'iraqi-music', name: 'العراقية' }]),
    } as never,
    { find: () => found(over.candidates ?? []) } as never,
    {
      songsOf: () => over.library ?? LIBRARY,
      firstNotePins: () => ({}),
      isRefused: ({ trackId }: { trackId: number }) =>
        (over.library ?? []).some(
          (song) => song.trackId === trackId && song.status === 'rejected',
        ),
    } as never,
    { reserve, settle } as never,
    {
      get: (key: string) =>
        key === 'ENGINE_PROVIDER_NAME'
          ? 'anthropic'
          : key === 'ENGINE_MODEL_PRICING'
            ? PRICES
            : key === 'ENGINE_BANK_GENERATION_MODEL'
              ? (over.model ?? undefined)
              : undefined,
    } as unknown as ConfigService,
    { lookupTracks } as never,
    { search } as never,
    { generateText } as never,
    over.finder as never,
  );
  service.phrases = [phrase];
  service.coverSingers = [COVERS];
  service.now = () => new Date('2026-12-29T20:00:00Z');
  return { service, generateText, reserve, settle, lookupTracks, search };
};
/** Four songs of «عبده» and one of «طلال», all in one other voice. */
const COVERS: CoverSinger = {
  nameAr: 'صوت',
  artistId: 900,
  scopeKeys: ['iraqi-music'],
  checkedOn: '2026-12-31',
  songs: [901, 902, 903, 904, 905].map((trackId) => ({
    trackId,
    titleAr: `كوفر ${trackId}`,
    original: trackId === 905 ? 'طلال' : 'عبده',
    source: { name: 'صفحة', url: `https://example.org/${trackId}` },
  })),
};
const planOf = (
  service: SongSoundQuestionService,
  familyKeys: SongSoundFamilyKey[],
  usedEntityIds: string[] = [],
) =>
  service.planBatch({
    seed: 'seed',
    jobId: 'job',
    callKey: '1',
    worldKey: 'music',
    scopeKey: 'iraqi-music',
    slots: familyKeys.map((familyKey, ordinal) => ({ ordinal, familyKey })),
    usedEntityIds,
  });

describe('when the songs run low', () => {
  const finderOf = (
    library: SongLibraryRecord[],
    adds: SongLibraryRecord[],
  ) => ({
    covers: jest.fn(async () => true),
    refill: jest.fn(async () => {
      library.push(...adds);
      return { added: adds.length, dated: 0, byRecipe: {}, notes: [] };
    }),
  });
  const sourced = (n: number) => record(n, { status: 'sourced' });

  it('finds more first, and asks about them', async () => {
    const library = [record(1), record(4)];
    const finder = finderOf(library, [sourced(5), sourced(6), sourced(7)]);
    const { service } = setUp({ library, finder });
    const { plans, unplanned } = await planOf(service, ['song-in-reverse']);
    expect(finder.refill).toHaveBeenCalledWith({
      scopeKey: 'iraqi-music',
      jobId: 'job',
      songs: 2,
      dated: 0,
    });
    expect(unplanned).toEqual([]);
    expect(plans.size).toBe(1);
  });

  it('counts a played song as spent, and one without a year for a year', async () => {
    const library = Array.from({ length: 4 }, (_, at) =>
      record(at + 4, { year: null, yearSource: null }),
    );
    const finder = finderOf(library, []);
    const { service } = setUp({
      library,
      finder,
      candidates: [
        { draft: { mechanicPayload: { drawTags: ['song:4', 'song:5'] } } },
      ],
    });
    await planOf(service, ['oldest-by-ear']);
    expect(finder.refill).toHaveBeenCalledWith(
      expect.objectContaining({ songs: 2, dated: 4 }),
    );
  });

  it('asks no site while there are enough', async () => {
    const finder = finderOf([], []);
    const { service } = setUp({ finder });
    await planOf(service, ['song-in-reverse']);
    expect(finder.refill).not.toHaveBeenCalled();
  });

  it('has room without searching, but not for phrases a person counts', async () => {
    const finder = finderOf([], []);
    const { service } = setUp({ library: [record(1)], finder });
    const room = (mechanicKey: string) =>
      service.room({
        worldKey: 'music',
        scopeKey: 'iraqi-music',
        mechanicKey,
        used: new Set(),
      });
    expect((await room('read-your-opponent'))['mixed-songs']).toBeGreaterThan(
      1_000,
    );
    expect((await room('closest'))['phrase-count']).toBe(0);
    expect(finder.refill).not.toHaveBeenCalled();
  });
});

describe('the songs of a Scope', () => {
  const live = (trackId: number, over: Record<string, unknown> = {}) => ({
    _id: `item-${trackId}`,
    prompt: { ar: 'وش اسم الأغنية؟' },
    media: { assets: [{ url: `/uploads/live-${trackId}.mp3` }] },
    answerPayload: { acceptedAnswers: [`منشورة ${trackId}`] },
    mechanicPayload: { variant: 'first-note' },
    metadata: { entityId: `itunes:track:${trackId}` },
    ...over,
  });

  it('are the library first, then the live ones, with their approved clips', async () => {
    const { service } = setUp({
      library: [record(1), record(2, { status: 'rejected' })],
      live: [live(1), live(2), live(9)],
      candidates: [
        {
          publishedContentItemId: 'item-1',
          mediaPlan: [
            { provenance: { provider: 'youtube', clip: { startSeconds: 0 } } },
          ],
        },
      ],
    });
    const pool = await service.pool('music', 'iraqi-music');
    expect(pool.map(({ id, source }) => [id, source])).toEqual([
      ['1', 'library'],
      ['9', 'live'],
    ]);
    expect(pool[0]).toMatchObject({
      storedClip: { url: '/uploads/live-1.mp3', contentItemId: 'item-1' },
      startsAtTheStart: true,
      year: 1991,
    });
    expect(pool[1].startsAtTheStart).toBe(false);
  });

  it('keep to stored clips when the store does not answer', async () => {
    const { service } = setUp({ storeDown: true, live: [live(1)] });
    expect(
      await service.room({
        worldKey: 'music',
        scopeKey: 'iraqi-music',
        mechanicKey: 'read-your-opponent',
        used: new Set(),
      }),
    ).toMatchObject({ 'mixed-songs': 0, 'odd-singer-out': 0 });
  });

  it('are not read as run out when the store leaves tracks out', async () => {
    const { service, lookupTracks } = setUp({
      library: [record(1), record(4)],
    });
    lookupTracks.mockResolvedValueOnce([]);
    const { plans, unplanned, withoutSound } = await planOf(service, [
      'song-in-reverse',
    ]);
    expect(plans.size).toBe(0);
    expect(unplanned).toEqual([0]);
    expect(withoutSound).toBe(2);
  });

  it('say how many questions are left', async () => {
    const { service } = setUp();
    const room = (mechanicKey: string, used: string[] = []) =>
      service.room({
        worldKey: 'music',
        scopeKey: 'iraqi-music',
        mechanicKey,
        used: new Set(used),
      });
    expect(await room('read-your-opponent')).toEqual({
      'where-is-the-song': 10,
      'mixed-songs': 10,
      'song-in-reverse': 10,
      'oldest-by-ear': 7,
      'odd-singer-out': 1,
    });
    expect(
      await room('closest', ['family-bank:release-year:song-4']),
    ).toMatchObject({ 'release-year': 9, 'phrase-count': 1 });
  });
});

describe('planning a batch', () => {
  const TASTE: SongSoundFamilyKey[] = [
    'where-is-the-song',
    'mixed-songs',
    'song-in-reverse',
    'odd-singer-out',
  ];

  it('asks the model once for a whole batch, and settles what it paid', async () => {
    const { service, generateText, reserve, settle } = setUp();
    const { plans } = await planOf(service, [...TASTE, ...TASTE.slice(0, 3)]);
    expect(plans.size).toBe(7);
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'job:song_pick:1',
        stage: 'song_pick',
        model: 'claude-haiku-5-5',
      }),
    );
    expect(settle).toHaveBeenCalledTimes(1);
  });

  it('asks nobody for a year, the oldest, the views or a count', async () => {
    const { service, generateText, reserve } = setUp();
    await planOf(service, [
      'oldest-by-ear',
      'release-year',
      'view-count',
      'phrase-count',
    ]);
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  });

  it('uses a good choice and replaces a bad one', async () => {
    const { service } = setUp({
      answer: (prompt) => {
        const numbers = [...prompt.matchAll(/^(\d+)\. لحن/gm)].map((one) =>
          Number(one[1]),
        );
        const asked = Number(/0\. Song (\d+)/.exec(prompt)![1]);
        return {
          questions: [
            {
              question: 0,
              songs: numbers.filter((n) => n !== asked).slice(0, 3),
            },
            { question: 1, songs: [77, 78, 79] },
          ],
        };
      },
    });
    const { plans } = await planOf(service, ['mixed-songs', 'song-in-reverse']);
    expect(plans.get(0)!.chosenBy).toBe('model');
    expect(plans.get(1)!.chosenBy).toBe('engine');
    const real = new Set(LIBRARY.map(({ trackId }) => String(trackId)));
    for (const { subject, others } of plans.values())
      expect([...subject, ...others].every(({ id }) => real.has(id))).toBe(
        true,
      );
  });

  it('refuses a choice of songs already asked while others are not', async () => {
    const { service } = setUp({
      candidates: [
        { draft: { mechanicPayload: { drawTags: ['song:8', 'song:9'] } } },
      ],
      answer: (prompt) => ({
        questions: [
          {
            question: 0,
            songs: [...prompt.matchAll(/^(\d+)\. لحن (.)/gm)]
              .filter(([, , name]) => '-ابتثجحخدذر'.indexOf(name) >= 7)
              .map(([, number]) => Number(number))
              .filter((n) => n !== Number(/0\. Song (\d+)/.exec(prompt)![1]))
              .slice(0, 3),
          },
        ],
      }),
    });
    const { plans } = await planOf(service, ['mixed-songs']);
    const { chosenBy, subject, others } = plans.get(0)!;
    expect(chosenBy).toBe('engine');
    for (const { id } of [...subject, ...others])
      expect(['8', '9']).not.toContain(id);
  });

  it.each([
    ['the model is off', { model: 'off' }],
    [
      'the money is not there',
      { reserve: async () => Promise.reject(new Error('cap')) },
    ],
  ])('still gives every question when %s', async (_, over) => {
    const { service, generateText } = setUp(over);
    const { plans, unplanned } = await planOf(service, TASTE);
    expect(unplanned).toEqual([]);
    expect(plans.size).toBe(4);
    expect(generateText).not.toHaveBeenCalled();
  });

  it('builds «الدخيل» from the checked covers, and asks nobody', async () => {
    const { service, generateText, lookupTracks } = setUp();
    const { plans } = await planOf(service, ['odd-singer-out']);
    const { subject, others } = plans.get(0)!;
    expect(new Set(subject.map(({ singer }) => singer))).toEqual(
      new Set(['عبده']),
    );
    expect(others.map(({ id }) => id)).toEqual(['905']);
    expect(generateText).not.toHaveBeenCalled();
    // The Scope's own songs are not looked up for it.
    expect(lookupTracks.mock.calls.flatMap(([ids]) => ids).sort()).toEqual([
      901, 902, 903, 904, 905,
    ]);
    // Four songs make one three: another would repeat a pair.
    const spent = [plans.get(0)!.entityId];
    expect(
      (await planOf(service, ['odd-singer-out'], spent)).unplanned,
    ).toEqual([0]);
  });

  it('has no «الدخيل» where no cover singer was checked', async () => {
    const { service } = setUp();
    service.coverSingers = [];
    expect((await planOf(service, ['odd-singer-out'])).unplanned).toEqual([0]);
  });

  it('buys nothing where the Scope can make no question', async () => {
    const { service, generateText } = setUp({ library: LIBRARY.slice(0, 3) });
    const { unplanned } = await planOf(service, ['mixed-songs']);
    expect(unplanned).toEqual([0]);
    expect(generateText).not.toHaveBeenCalled();
  });

  it('never asks a used song again, nor one song twice in a batch', async () => {
    const { service } = setUp();
    const first = await planOf(service, Array(10).fill('mixed-songs'));
    const ids = [...first.plans.values()].map(({ entityId }) => entityId);
    expect(new Set(ids).size).toBe(10);
    expect((await planOf(service, ['mixed-songs'], ids)).unplanned).toEqual([
      0,
    ]);
  });

  it('spreads the answer over the four places', async () => {
    const { service } = setUp();
    const { plans } = await planOf(service, Array(8).fill('mixed-songs'));
    const places = [...plans.values()].map(({ answerPlace }) => answerPlace!);
    expect(places.sort()).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
});

const contexts = new AuthoringContextService({
  get: () => undefined,
} as unknown as ConfigService);
const loadCanonicalFamilies = (worldKey: string, scopeKey: string) =>
  contexts.resolveCanonicalFamiliesForScope({ worldKey, scopeKey });
const ALL = SONG_SOUND_FAMILY_KEYS;
const catalog = loadCanonicalFamilies('music', 'saudi-music');
const slotOf = (familyKey: string, slotIndex: number) => {
  const family = catalog.families.find((one) => one.familyKey === familyKey)!;
  const variant =
    family.variants!.find(({ evidenceType }) => evidenceType === 'audio') ??
    family.variants![0];
  return {
    slotIndex,
    familyKey,
    evidenceType: 'audio',
    familyModality: 'audio',
    variantKey: variant.key,
    ...(variant.prompt ? { variantPrompt: variant.prompt } : {}),
    ...(variant.closestSliderMode
      ? { closestSliderMode: variant.closestSliderMode }
      : {}),
    mode: 'exploitation',
    difficulty: 'medium',
  };
};

describe('from the catalog to the screen', () => {
  const generate = async (
    mechanicKey: string,
    over: World = {},
    asked?: SongSoundFamilyKey[],
    replacement?: { firstOrdinal: number; slotIndexes: number[] },
  ) => {
    const sounds = setUp(over);
    const updateOne = jest.fn<unknown, [unknown, unknown]>(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const writer = jest.fn();
    const none = undefined;
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve: writer, settle: jest.fn() } as never,
      { get: () => undefined } as unknown as ConfigService,
      { generateText: writer } as never,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      sounds.service,
    );
    const keys =
      asked ??
      ALL.filter((key) => SONG_SOUND_FAMILIES[key].mechanicKey === mechanicKey);
    const answerMode =
      mechanicKey === 'closest' ? 'closest' : 'multiple_choice';
    const saved = await generator.generate({
      jobId: '6b1ee54083296ae0accb549',
      leaseEpoch: 1,
      attempt: 1,
      count: keys.length,
      ...(replacement ? { replacement: { round: 1, ...replacement } } : {}),
      answerMode,
      context: {
        worldKey: 'music',
        scopeKey: 'iraqi-music',
        mechanicKey,
        contextHash: 'c'.repeat(64),
        sources: [],
        canonicalFamilies: catalog,
      } as never,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: 'iraqi-music',
          mechanicKey,
          count: keys.length,
        }),
        slots: keys.map(slotOf),
      } as never,
    } as never);
    const written = updateOne.mock.calls.map(
      ([, update]) =>
        (update as { $set: { authoring: Record<string, unknown> } }).$set
          .authoring,
    );
    return { saved, writer, keys, written };
  };

  it.each(['read-your-opponent', 'closest'])(
    'every %s family passes the screen and no writer is asked',
    async (mechanicKey) => {
      const { saved, writer, keys, written } = await generate(mechanicKey);
      expect(writer).not.toHaveBeenCalled();
      expect(saved).toHaveLength(keys.length);
      const screen = new DeterministicScreenService({
        get: () => undefined,
      } as unknown as ConfigService);
      for (const [at, candidate] of saved.entries()) {
        const blocked = (authoring: unknown) =>
          screen
            .screen(candidate.draft, authoring as never, {
              mechanicKey,
              scopeKey: 'iraqi-music',
            })
            .findings.filter(({ severity }) => severity === 'blocking')
            .map(({ code }) => code);
        expect(blocked(written[at])).toEqual([]);
        const { audioIntent: _songs, ...unnamed } = written[at];
        void _songs;
        expect(blocked(unnamed)).toContain('SONG_SOUND_SOURCE_REQUIRED');
      }
    },
  );

  it('keeps every song of the question for the match to tell apart', async () => {
    const { saved, keys } = await generate('read-your-opponent');
    saved.forEach((candidate, at) => {
      const tags = drawTagsOf(candidate.draft.mechanicPayload);
      expect(tags).toHaveLength(4);
      expect(tags.every((tag) => /^song:\d+$/.test(tag))).toBe(true);
      expect(keys[at]).toBeDefined();
    });
  });

  it('writes the questions there are songs for, each under its own slot', async () => {
    // One song has a counted phrase, so the second of them has none.
    const asked: SongSoundFamilyKey[] = [
      'phrase-count',
      'phrase-count',
      'release-year',
      'view-count',
    ];
    const familiesOf = (written: Array<Record<string, unknown>>) =>
      written.map(
        ({ assignedSlot }) =>
          assignedSlot as { familyKey: string; slotIndex: number },
      );
    const { saved, written, writer } = await generate('closest', {}, asked);
    expect(saved.map(({ ordinal }) => ordinal)).toEqual([0, 1, 2]);
    expect(
      familiesOf(written).map((slot) => [slot.slotIndex, slot.familyKey]),
    ).toEqual([
      [0, 'phrase-count'],
      [2, 'release-year'],
      [3, 'view-count'],
    ]);
    expect(writer).not.toHaveBeenCalled();
    // The same in a replacement round, which stands in for other slots.
    const round = await generate('closest', {}, asked, {
      firstOrdinal: 6,
      slotIndexes: [1, 4, 5, 9],
    });
    expect(round.saved.map(({ ordinal }) => ordinal)).toEqual([6, 7, 8]);
    expect(familiesOf(round.written).map(({ slotIndex }) => slotIndex)).toEqual(
      [1, 5, 9],
    );
  });

  it('is refused by name when the songs run out', async () => {
    await expect(
      generate('read-your-opponent', { library: LIBRARY.slice(0, 2) }, [
        'mixed-songs',
        'mixed-songs',
      ]),
    ).rejects.toThrow(/approve more songs/);
  });
});

it('the same words over other songs are another question', async () => {
  const { service } = setUp();
  const { plans } = await planOf(service, [
    ...(Array(7).fill('oldest-by-ear') as SongSoundFamilyKey[]),
    ...(Array(3).fill('release-year') as SongSoundFamilyKey[]),
  ]);
  const identity = (at: number) => {
    const { draft } = service.build(plans.get(at)!);
    return extractContentIdentity({
      ...draft,
      scopeKey: 'iraqi-music',
      worldKey: 'music',
      metadata: {
        ...(draft.metadata as object),
        familyKey: plans.get(at)!.familyKey,
      },
    } as never);
  };
  const compare = (mechanicKey: string, a: number, b: number) =>
    applyDuplicateRule(
      mechanicKey,
      identity(a),
      identity(b),
      compareContentIdentities(identity(a), identity(b)),
    ).result;
  for (let a = 0; a < 7; a += 1)
    for (let b = a + 1; b < 7; b += 1)
      expect(compare('read-your-opponent', a, b)).toBe('DISTINCT');
  expect(compare('closest', 7, 8)).toBe('DISTINCT');
  expect(compare('closest', 8, 9)).toBe('DISTINCT');
  expect(compare('closest', 7, 7)).toBe('DUPLICATE');
});

describe('«مين أقرب» over songs: the song is the question', () => {
  /** 1–3 are of one year: the same words and the same answer. */
  const SAME_YEAR = LIBRARY.map((song, at) =>
    at < 3 ? { ...song, year: 1995 } : song,
  );
  const asked = async (familyKey: SongSoundFamilyKey, count = 10) => {
    const { service } = setUp({ library: SAME_YEAR });
    const { plans } = await planOf(service, Array(count).fill(familyKey));
    return [...plans.values()].map((plan) => {
      const { draft, authoring } = service.build(plan);
      return {
        trackId: plan.subject[0].trackId,
        draft: draft as Record<string, any>,
        authoring: { ...authoring, assignedSlot: { familyKey } },
      };
    });
  };
  const screenOf = () => {
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    const blockers = (
      { draft, authoring }: { draft: object; authoring: object },
      options: object = {},
    ) =>
      screen
        .screen(draft as never, authoring as never, {
          mechanicKey: 'closest',
          scopeKey: 'iraqi-music',
          worldKey: 'music',
          ...options,
        })
        .findings.filter(({ severity }) => severity === 'blocking')
        .map(({ code }) => code);
    return { screen, blockers };
  };

  it.each<SongSoundFamilyKey>(['release-year', 'view-count'])(
    '%s: other songs pass in one batch, the same song does not',
    async (familyKey) => {
      const { blockers } = screenOf();
      const [first, ...others] = await asked(familyKey);
      expect(others.length).toBeGreaterThan(4);
      expect(
        new Set([first, ...others].map(({ draft }) => draft.prompt.ar)).size,
      ).toBe(1);
      expect(blockers(first)).toEqual([]);
      for (const other of others) expect(blockers(other)).toEqual([]);
      expect(blockers(first)).toEqual(['DUPLICATE_PROMPT_IN_BATCH']);
      // Worded another way, it is still that song.
      expect(
        blockers({
          ...first,
          draft: { ...first.draft, prompt: { ar: 'وش الرقم هنا؟' } },
        }),
      ).toEqual(['DUPLICATE_PROMPT_IN_BATCH']);
    },
  );

  it.each<SongSoundFamilyKey>(['release-year', 'view-count'])(
    '%s: a later round reads the songs that already stand',
    async (familyKey) => {
      const { screen, blockers } = screenOf();
      const [first, second] = await asked(familyKey);
      screen.seedBatch([first], { mechanicKey: 'closest' });
      expect(blockers(second)).toEqual([]);
      expect(blockers(first)).toEqual(['DUPLICATE_PROMPT_IN_BATCH']);
    },
  );

  it.each<SongSoundFamilyKey>(['release-year', 'view-count'])(
    '%s: against history only the same song is a repeat, whatever the number',
    async (familyKey) => {
      const { blockers } = screenOf();
      const questions = await asked(familyKey);
      const same = questions.filter(
        ({ draft }) =>
          draft.answerPayload.correctValue ===
          questions.find(({ trackId }) => trackId === 1)!.draft.answerPayload
            .correctValue,
      );
      expect(same.length).toBeGreaterThan(1);
      const [published, other] = same;
      const historicalRecords = [
        {
          id: 'old',
          sourceType: 'CANONICAL_READY',
          scopeKey: 'iraqi-music',
          worldKey: 'music',
          mechanicKeys: ['closest'],
          draft: {
            ...published.draft,
            metadata: { ...published.draft.metadata, familyKey },
          },
        },
      ];
      expect(blockers(other, { historicalRecords })).toEqual([]);
      expect(blockers(published, { historicalRecords })).toEqual([
        'DUPLICATE_HISTORICAL_CONTENT',
      ]);
    },
  );

  it('without the songs the engine set, the words decide', async () => {
    const { blockers } = screenOf();
    const [first, second] = await asked('view-count');
    const written = ({ draft, authoring }: typeof first) => ({
      draft,
      authoring: { ...authoring, songSound: undefined },
    });
    expect(blockers(written(first))).toEqual([]);
    expect(blockers(written(second))).toContain('DUPLICATE_PROMPT_IN_BATCH');
  });

  it('a batch of six keeps six, through the orchestrator', async () => {
    const families: SongSoundFamilyKey[] = [
      'release-year',
      'view-count',
      'release-year',
      'view-count',
      'release-year',
      'view-count',
    ];
    const base = {
      ...new GenerationPlannerService().plan({
        worldKey: 'music',
        scopeKey: 'iraqi-music',
        mechanicKey: 'closest',
        count: families.length,
      }),
      slots: families.map((familyKey, slotIndex) => ({
        slotIndex,
        familyKey,
        familyNameAr: familyKey,
        familyModality: 'audio',
        evidenceType: 'audio',
        closestSliderMode: 'numeric-range',
        mode: 'exploitation',
        difficulty: 'medium',
      })),
    };
    const pinnedPlan = {
      ...base,
      digest: computeGenerationPlanDigest(base as never),
    };
    const rows: Array<Record<string, any>> = [];
    const candidates = {
      find: () => ({
        sort: () => ({
          lean: () => ({ exec: async () => structuredClone(rows) }),
        }),
      }),
      updateOne: (
        filter: { _id?: string; ordinal?: number },
        update: { $set: Record<string, unknown> },
      ) => ({
        exec: async () => {
          let row = rows.find((one) =>
            filter._id
              ? one._id === filter._id
              : one.ordinal === filter.ordinal,
          );
          if (!row) {
            row = {
              _id: `c${filter.ordinal}`,
              candidateId: `c${filter.ordinal}`,
              ordinal: filter.ordinal,
              status: 'generated',
            };
            rows.push(row);
          }
          Object.assign(row, update.$set);
          return { matchedCount: 1 };
        },
      }),
    };
    const jobs = {
      findById: async () => ({
        stageCheckpoints: { context_resolved: { pinnedPlan } },
      }),
      checkpoint: async () => undefined,
      recordReplacementRounds: async () => undefined,
      recordSearchUsage: async () => undefined,
      awaitReview: jest.fn<Promise<void>, [unknown]>(async () => undefined),
      releaseForRetry: jest.fn(async () => undefined),
      fail: jest.fn<Promise<void>, [unknown]>(async () => undefined),
      renew: async () => true,
      isCancellationRequested: async () => false,
      holdsLease: async () => true,
    };
    const config = {
      get: (key: string) =>
        key === 'CONTENT_ENGINE_ENABLED' ? 'true' : undefined,
    } as unknown as ConfigService;
    const writer = jest.fn();
    const budget = {
      reserve: writer,
      settle: async () => undefined,
      hasLedgerEntry: async () => false,
      reservationIds: async () => [],
    };
    const none = undefined;
    const generator = new CandidateGeneratorService(
      candidates as never,
      jobs as never,
      budget as never,
      config,
      { generateText: writer } as never,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      none,
      setUp({ library: SAME_YEAR }).service,
    );
    const { canonicalFamilies, ...context } = new AuthoringContextService(
      config,
    ).resolve({
      worldKey: 'music',
      scopeKey: 'iraqi-music',
      mechanicKey: 'closest',
    });
    // The real screen, over a library that was read and is empty.
    const screen = new DeterministicScreenService(config);
    jest
      .spyOn(screen, 'loadHistoricalScope')
      .mockImplementation(async (scope, session) => {
        const status = { ...scope, status: 'COMPLETE', recordCount: 0 };
        if (session) session.historicalScopeStatus = status as never;
        return status as never;
      });
    await new ContentEngineOrchestratorService(
      candidates as never,
      jobs as never,
      budget as never,
      { resolve: () => ({ ...context, canonicalFamilies }) } as never,
      generator,
      screen,
      { verify: async () => ({ state: 'SUPPORTED', claims: [] }) } as never,
      { evaluate: () => ({ preDraft: { blockers: [] } }) } as never,
      { judge: async () => ({ recommendation: 'PASS' }) } as never,
      none,
      config,
    ).run({
      jobId: '6b1ee54083296ae0accb549',
      leaseEpoch: 1,
      attempts: 1,
      mechanicKey: 'closest',
      worldKey: 'music',
      scopeKey: 'iraqi-music',
      targetCount: families.length,
    } as never);
    expect(jobs.fail.mock.calls).toEqual([]);
    expect(jobs.releaseForRetry.mock.calls).toEqual([]);
    expect(
      rows.map(({ status, findings }) => [
        status,
        (findings ?? [])
          .filter(({ severity }: any) => severity === 'blocking')
          .map(({ code }: any) => code),
      ]),
    ).toEqual(families.map(() => ['awaiting_review', []]));
    expect(jobs.awaitReview.mock.calls[0][0]).not.toHaveProperty('shortfall');
    expect(writer).not.toHaveBeenCalled();
  });
});

describe('the clip', () => {
  const make = async (over: { silent?: boolean } = {}) => {
    const { service } = setUp({
      live: [
        {
          _id: 'item-1',
          prompt: { ar: 'وش اسم الأغنية؟' },
          media: { assets: [{ url: '/uploads/live-1.mp3' }] },
          answerPayload: { acceptedAnswers: ['منشورة'] },
          mechanicPayload: { variant: 'first-note' },
          metadata: { entityId: 'itunes:track:1' },
        },
      ],
      library: LIBRARY.slice(0, 4),
    });
    const { plans } = await planOf(service, ['oldest-by-ear']);
    const built = service.build(plans.get(0)!);
    const kept = new Map<number, unknown>();
    const cuts = {
      findOne: ({ trackId }: { trackId: number }) =>
        found(kept.get(trackId) as never),
      updateOne: (
        { trackId }: { trackId: number },
        set: { $set: unknown },
      ) => ({
        exec: async () => kept.set(trackId, set.$set),
      }),
    };
    const fetchPreviewBytes = jest.fn(async (url: string) => Buffer.from(url));
    const files = {
      ingestRemote: jest.fn(),
      readStoredBytes: jest.fn(async (url: string) => ({
        bytes: Buffer.from(url),
        mimetype: 'audio/mpeg',
      })),
    };
    let file = 0;
    const ingestBytes = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: `/uploads/world-content/content-items/engine-${(file += 1)}.mp3`,
        mimetype: 'audio/mpeg',
        sha256: 'c'.repeat(64),
      },
      provenance: { acquisition: 'upload', provider: 'admin-upload' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
    }));
    const joinMp3 = jest.fn<Promise<Buffer>, [Buffer[], unknown]>(async () => {
      if (over.silent) throw new Error('nothing to hear');
      return Buffer.from('joined');
    });
    const clips = new SongSoundClipService(
      cuts as never,
      files as never,
      { ingestBytes } as never,
      {
        isAvailable: () => true,
        toMp3: async (bytes: Buffer) => bytes,
        durationSeconds: async () => 15,
        joinMp3,
      } as never,
      {
        lookupTracks: async ([trackId]: number[]) => [
          { trackId, previewUrl: `store-${trackId}` },
        ],
        fetchPreviewBytes,
      } as never,
    );
    const none = undefined as never;
    const enrichment = new CandidateMediaEnrichmentService(
      {
        discover: jest.fn(),
        isAvailable: () => false,
        hasFallback: () => false,
      } as never,
      files as never,
      none,
      none,
      none,
      none,
      none,
      { ingestBytes } as never,
      none,
      none,
      none,
      none,
      none,
      none,
      clips,
    );
    const enrich = () =>
      enrichment.enrich({
        mechanicKey: 'read-your-opponent',
        scopeKey: 'iraqi-music',
        draft: built.draft,
        authoring: {
          ...built.authoring,
          assignedSlot: slotOf('oldest-by-ear', 0),
        },
        mediaPlan: [
          {
            slotKey: 'item-audio',
            purpose: 'gameplay',
            required: true,
            status: 'planned',
          },
        ],
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'أي وحدة الأقدم؟',
          acceptedAnswers: [],
        },
      } as never);
    return { built, clips, enrich, fetchPreviewBytes, joinMp3, files };
  };

  it('of a cover starts where its singing starts', async () => {
    const { service } = setUp();
    service.coverSingers = [
      {
        ...COVERS,
        songs: COVERS.songs.map((song) =>
          song.original === 'طلال' ? { ...song, startSeconds: 6 } : song,
        ),
      },
    ];
    const { plans } = await planOf(service, ['odd-singer-out']);
    const { draft, authoring } = service.build(plans.get(0)!);
    expect(draft.mechanicPayload).toMatchObject({
      revealNotes: expect.arrayContaining([
        expect.stringContaining('كوفر 905 — طلال'),
      ]),
    });
    expect(JSON.stringify([draft.prompt, draft.answerPayload])).not.toContain(
      'طلال',
    );
    const cutMp3 = jest.fn(async () => Buffer.from('from the sixth'));
    const joinMp3 = jest.fn<Promise<Buffer>, [Buffer[]]>(async () =>
      Buffer.from('joined'),
    );
    const clips = new SongSoundClipService(
      {
        findOne: () => found(null as never),
        updateOne: () => ({ exec: async () => undefined }),
      } as never,
      { readStoredBytes: async () => null } as never,
      { ingestBytes: async () => ({ status: 'failed' }) } as never,
      {
        isAvailable: () => true,
        toMp3: async (bytes: Buffer) => bytes,
        cutMp3,
        joinMp3,
      } as never,
      {
        lookupTracks: async ([trackId]: number[]) => [
          { trackId, previewUrl: `store-${trackId}` },
        ],
        fetchPreviewBytes: async (url: string) => Buffer.from(url),
      } as never,
    );
    const { songSound } = audioIntentOf(authoring, 'item-audio')!;
    const made = await clips.make(songSound!);
    expect(made.status).toBe('made');
    expect(cutMp3).toHaveBeenCalledTimes(1);
    expect(cutMp3).toHaveBeenCalledWith(
      Buffer.from('store-905'),
      expect.objectContaining({ startSeconds: 6 }),
    );
  });

  it('is asked for as one sound, never a picture', () => {
    expect(
      resolveMediaRequirements({
        mechanicKey: 'read-your-opponent',
        scopeKey: 'iraqi-music',
        familyModality: 'audio',
      }).map(({ slotKey, mediaType, required }) => [
        slotKey,
        mediaType,
        required,
      ]),
    ).toEqual([['item-audio', 'audio', true]]);
  });

  it('is joined in option order and names its songs and their rights to the reviewer only', async () => {
    const { built, enrich, joinMp3 } = await make();
    const { set } = await enrich();
    const [slot] = set.mediaPlan as Array<{
      asset: { url: string };
      provenance: { provider: string; licenceNote: string };
    }>;
    expect(slot.provenance.provider).toBe('song-sound');
    for (const song of LIBRARY.slice(0, 4))
      expect(slot.provenance.licenceNote).toContain(song.titleAr);
    expect(slot.provenance.licenceNote).toContain('approved clip of question');
    expect(slot.provenance.licenceNote).toContain('not cleared (D-012)');
    const order = joinMp3.mock.calls[0][0].map(String);
    const { songs } = built.authoring.songSound as {
      songs: Array<{ url: string }>;
    };
    expect(order.map((source) => /(\d+)(?:\.mp3)?$/.exec(source)![1])).toEqual(
      songs.map(({ url }) => /(\d+)$/.exec(url)![1]),
    );

    // What a player's device gets: words, and a file named by its contents.
    const seen = JSON.stringify({
      prompt: built.draft.prompt,
      options: (built.draft.answerPayload as { options: unknown }).options,
      media: toSafeQuestionMedia({
        type: 'audio',
        assets: [{ url: slot.asset.url, altText: 'لحن ب — مطرب واحد' }],
      } as never),
    });
    for (const { titleAr, singerAr, trackId } of LIBRARY.slice(0, 4)) {
      expect(seen).not.toContain(titleAr);
      expect(seen).not.toContain(singerAr);
      expect(seen).not.toContain(`song/${trackId}`);
    }
  });

  it('fetches each song once, and an approved clip never', async () => {
    const { enrich, fetchPreviewBytes } = await make();
    await enrich();
    expect(fetchPreviewBytes).toHaveBeenCalledTimes(3);
    await enrich();
    expect(fetchPreviewBytes).toHaveBeenCalledTimes(3);
  });

  it('is left out, with a reason, when it cannot be made', async () => {
    const { clips, built } = await make({ silent: true });
    const { songSound } = built.authoring.audioIntent as {
      songSound: Parameters<SongSoundClipService['make']>[0];
    };
    expect(await clips.make(songSound)).toEqual({
      status: 'failed',
      failureReason: 'SONG_SOUND_NOT_MADE',
    });
    expect(await clips.make({ ...songSound, partSeconds: 5 })).toEqual({
      status: 'failed',
      failureReason: 'SONG_SOUND_TOO_LONG',
    });
  });
});

describe('the Music catalogs', () => {
  const SCOPES = [
    'egyptian-music',
    'gulf-music',
    'international-music',
    'iraqi-music',
    'levantine-music',
    'maghreb-music',
    'saudi-music',
    'zaman-al-tayyibin',
  ];
  const open = (scopeKey: string) =>
    loadCanonicalFamilies('music', scopeKey)
      .families.filter(
        (family) =>
          SONG_SOUND_FAMILY_KEYS.some((key) => key === family.familyKey) &&
          (family.evidenceType === 'audio' ||
            family.variants?.some(
              ({ evidenceType }) => evidenceType === 'audio',
            )) &&
          familyDrawState(
            family,
            SONG_SOUND_FAMILIES[family.familyKey as SongSoundFamilyKey]
              .mechanicKey,
          ) === 'open',
      )
      .map(({ familyKey }) => familyKey)
      .sort();

  // «الدخيل» waits for a checked cover singer in the other Scopes.
  const here = (scopeKey: string) =>
    ALL.filter(
      (key) =>
        key !== 'odd-singer-out' ||
        COVER_SINGERS.some(({ scopeKeys }) => scopeKeys.includes(scopeKey)),
    );

  it.each(SCOPES)('%s holds all it has songs for', (scopeKey) => {
    expect(open(scopeKey)).toEqual(here(scopeKey).sort());
  });

  it('sheilas have no view count, and themes only what needs no singer', () => {
    expect(open('sheilat')).toEqual(
      here('sheilat')
        .filter((key) => key !== 'view-count')
        .sort(),
    );
    expect(open('spacetoon')).toEqual([
      'mixed-songs',
      'song-in-reverse',
      'where-is-the-song',
    ]);
  });

  it('no other family gets a sound in these challenges', () => {
    expect(canAuthorFamilyEvidence('audio', 'read-your-opponent')).toBe(false);
    expect(
      canAuthorFamilyEvidence(
        'audio',
        'read-your-opponent',
        undefined,
        'recognize-sound',
      ),
    ).toBe(false);
  });
});

describe('singers spread over a Scope (owner, 2027-01-01)', () => {
  /** Six singers; the first has most of the songs, as a library often has. */
  const singerOf = (n: number) => (n < 100 ? 1 : Math.floor(n / 100));
  const track = (n: number) =>
    record(1, {
      trackId: n,
      artistId: 5000 + singerOf(n),
      titleAr: `اغنية ${n}`,
      titleStore: `Track ${n}`,
      singerAr: `صوت ${singerOf(n)}`,
      singerLatin: `Voice ${singerOf(n)}`,
    });
  const library = [
    ...Array.from({ length: 20 }, (_, at) => track(at + 10)),
    ...[2, 3, 4, 5, 6].flatMap((singer) =>
      [1, 2, 3, 4].map((at) => track(singer * 100 + at)),
    ),
  ];
  const world = (over: World = {}) => {
    const made = setUp({ library, ...over });
    made.lookupTracks.mockImplementation(async (ids: number[]) =>
      ids.map((trackId) => ({
        trackId,
        artistId: 5000 + singerOf(trackId),
        trackName: `Track ${trackId}`,
        artistName: `Voice ${singerOf(trackId)}`,
        previewUrl: `https://audio-ssl.itunes.apple.com/itunes-assets/${trackId}.m4a`,
      })),
    );
    return made;
  };
  const question = (ids: number[], over: Record<string, unknown> = {}) => ({
    reviewStatus: 'pending',
    draft: { mechanicPayload: { drawTags: ids.map((id) => `song:${id}`) } },
    ...over,
  });
  const songsOf = (plan: { subject: unknown[]; others: unknown[] }) =>
    [...plan.subject, ...plan.others] as Array<{ id: string; trackId: number }>;
  const SIX = Array<SongSoundFamilyKey>(6).fill('mixed-songs');

  it('uses every singer as much as the next, four to a question', async () => {
    const { plans, unplanned } = await planOf(world().service, SIX);
    expect(unplanned).toEqual([]);
    const uses = new Map<number, number>();
    for (const plan of plans.values()) {
      const singers = songsOf(plan).map(({ trackId }) => singerOf(trackId));
      expect(new Set(singers).size).toBe(4);
      singers.forEach((one) => uses.set(one, (uses.get(one) ?? 0) + 1));
    }
    // The answers are fixed first, so it can be one off the average of four.
    expect(uses.size).toBe(6);
    expect(Math.min(...uses.values())).toBeGreaterThanOrEqual(3);
    expect(Math.max(...uses.values())).toBeLessThanOrEqual(5);
  });

  it('starts with the singers the live and waiting questions have least', async () => {
    const { service } = world({
      candidates: [question([10, 201, 301]), question([11, 202, 302])],
    });
    const { plans } = await planOf(service, ['mixed-songs', 'song-in-reverse']);
    const [first] = [...plans.values()];
    const singers = songsOf(first).map(({ trackId }) => singerOf(trackId));
    expect(singers).toEqual(expect.arrayContaining([4, 5, 6]));
  });

  it('never brings a rejected set straight back', async () => {
    const before = await planOf(world().service, ['mixed-songs']);
    const ids = songsOf(before.plans.get(0)!).map(({ trackId }) => trackId);
    const { service } = world({
      candidates: [question(ids, { reviewStatus: 'rejected' })],
    });
    const { plans } = await planOf(service, [
      'mixed-songs',
      'where-is-the-song',
    ]);
    expect(plans.size).toBe(2);
    for (const plan of plans.values())
      expect(
        songsOf(plan)
          .map(({ trackId }) => trackId)
          .sort(),
      ).not.toEqual([...ids].sort());
  });

  it('writes who is heard on the question, and nobody else', async () => {
    const { service } = world();
    const { plans } = await planOf(service, ['song-in-reverse', 'mixed-songs']);
    const artistsOf = (at: number) =>
      (
        service.build(plans.get(at)!).draft.mechanicPayload as {
          drawArtists: number[];
        }
      ).drawArtists;
    const [subject] = plans.get(0)!.subject;
    expect(artistsOf(0)).toEqual([subject.artistId]);
    // Three are mixed, and the answer is the one that did not play.
    expect(artistsOf(1).sort()).toEqual(
      plans
        .get(1)!
        .others.map(({ artistId }) => artistId)
        .sort(),
    );
  });
});

it('never lets a singer’s only song run far ahead of the others', async () => {
  // Six singers with five songs each, and one with a single song.
  const singerOf = (n: number) => Math.floor(n / 100);
  const ids = [
    700,
    ...[1, 2, 3, 4, 5, 6].flatMap((singer) =>
      [0, 1, 2, 3, 4].map((at) => singer * 100 + at),
    ),
  ];
  const { service, lookupTracks } = setUp({
    library: ids.map((n) =>
      record(1, {
        trackId: n,
        artistId: 5000 + singerOf(n),
        titleAr: `اغنية ${n}`,
        titleStore: `Track ${n}`,
        singerAr: `صوت ${singerOf(n)}`,
        singerLatin: `Voice ${singerOf(n)}`,
      }),
    ),
  });
  lookupTracks.mockImplementation(async (tracks: number[]) =>
    tracks.map((trackId) => ({
      trackId,
      artistId: 5000 + singerOf(trackId),
      trackName: `Track ${trackId}`,
      artistName: `Voice ${singerOf(trackId)}`,
      previewUrl: `https://audio-ssl.itunes.apple.com/itunes-assets/${trackId}.m4a`,
    })),
  );
  const FAMILIES = ['mixed-songs', 'song-in-reverse', 'where-is-the-song'];
  const { plans } = await planOf(
    service,
    Array.from({ length: 18 }, (_, at) => FAMILIES[at % 3] as never),
  );
  const uses = new Map(ids.map((id) => [String(id), 0]));
  for (const { subject, others } of plans.values())
    for (const { id } of [...subject, ...others])
      uses.set(id, uses.get(id)! + 1);
  // An even share for its singer would be ten of the eighteen questions.
  expect(uses.get('700')).toBeLessThanOrEqual(5);
  expect(Math.max(...uses.values())).toBeLessThanOrEqual(5);
});
