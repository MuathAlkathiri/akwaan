import { ConfigService } from '@nestjs/config';
import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { audioIntentOf } from '../domain/candidate-media-intent';
import { firstNoteSongsOf } from '../domain/first-note-songs';
import {
  CandidateGeneratorService,
  FIRST_NOTE_OPEN_CANDIDATE_SCHEMA,
} from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { DeterministicScreenService } from './deterministic-screen.service';

/**
 * من أول نغمة once a pinned Scope's songs run out: the model names the song,
 * the store is never searched, and the reviewer picks the recording.
 */

const scope = firstNoteSongsOf('zaman-al-tayyibin')!;

const authored = (over: Record<string, unknown> = {}) => ({
  concept: 'من أشهر ما غنّت',
  songTitle: 'Ughniya Tajribiya',
  songTitleAr: 'أغنية تجريبية',
  artist: 'Fannana Tajribiya',
  artistAr: 'فنانة تجريبية',
  releaseYear: 1974,
  clueKind: 'artist',
  contextualClue: 'فنانة تجريبية',
  acceptedAnswers: ['أغنية تجريبية'],
  factualClaims: ['أغنية تجريبية لفنانة تجريبية'],
  ...over,
});

const parse = (items: unknown[], usedEntityIds: string[] = []) =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  ).parse(JSON.stringify({ candidates: items }), items.length, 'match', {
    mechanicKey: 'first-note',
    openSongs: { scopeKey: 'zaman-al-tayyibin', scope, usedEntityIds },
  });

const parseWithSpares = (
  items: unknown[],
  spares: unknown[],
  options: {
    usedEntityIds?: string[];
    slotFames?: ('icon' | 'known' | null)[];
  } = {},
) =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  ).parse(
    JSON.stringify({ candidates: items, spares }),
    items.length,
    'match',
    {
      mechanicKey: 'first-note',
      openSongs: {
        scopeKey: 'zaman-al-tayyibin',
        scope,
        usedEntityIds: options.usedEntityIds ?? [],
        ...(options.slotFames ? { slotFames: options.slotFames } : {}),
      },
    },
  );

const song = (
  title: string,
  singer: string,
  over: Record<string, unknown> = {},
) =>
  authored({
    songTitle: title,
    songTitleAr: title,
    artist: singer,
    artistAr: singer,
    contextualClue: singer,
    acceptedAnswers: [title],
    ...over,
  });

const blockers = (candidate: ReturnType<typeof parse>[number]) => {
  const service = new DeterministicScreenService({
    get: () => undefined,
  } as unknown as ConfigService);
  service.beginBatch();
  return service
    .screen(candidate.draft, candidate.authoring as never, {
      mechanicKey: 'first-note',
    })
    .findings.filter((finding) => finding.severity === 'blocking')
    .map((finding) => finding.code);
};

describe('من أول نغمة — songs the model names', () => {
  it('ties the song to the Scope and keeps the store out of it', () => {
    const [candidate] = parse([authored()]);
    expect(candidate.draft.metadata).toEqual({
      entityId: 'first-note:song:zaman-al-tayyibin:اغنيه-تجريبيه',
    });
    const intent = audioIntentOf(candidate.authoring, 'song-audio')!;
    expect(intent).toMatchObject({
      songPreview: true,
      skipStore: true,
      openingClipSeconds: 15,
      subjectAr: 'أغنية تجريبية - فنانة تجريبية',
    });
    expect(intent.minReleaseYear).toBeUndefined();
    expect(intent.avoidSungTitles).toEqual(
      expect.arrayContaining(['أغنية تجريبية', 'Ughniya Tajribiya']),
    );
    // A classic is not held to the recent-songs floor.
    expect(blockers(candidate)).toEqual([]);
  });

  it('holds back a song already asked, without failing the batch', () => {
    const used = ['first-note:song:zaman-al-tayyibin:اغنيه-تجريبيه'];
    const [candidate] = parse([authored()], used);
    expect(blockers(candidate)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
  });

  it('holds back a pinned song that was already asked under its pin', () => {
    const pin = scope.songs[0];
    const [candidate] = parse(
      [authored({ songTitleAr: pin.titleAr, acceptedAnswers: [pin.titleAr] })],
      [`itunes:track:${pin.trackId}`],
    );
    expect(blockers(candidate)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
  });

  it('holds back the second song of one singer, and a song after the era', () => {
    const [first, second, late] = parse([
      authored(),
      authored({
        songTitle: 'Thaniya',
        songTitleAr: 'ثانية',
        acceptedAnswers: ['ثانية'],
      }),
      authored({
        songTitle: 'Haditha',
        songTitleAr: 'حديثة',
        artistAr: 'فنان آخر',
        artist: 'Other',
        releaseYear: 2012,
        acceptedAnswers: ['حديثة'],
      }),
    ]);
    expect(blockers(first)).toEqual([]);
    expect(blockers(second)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
    expect(blockers(late)).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
  });

  it('asks for the original year, with no recent floor', () => {
    const description = (
      FIRST_NOTE_OPEN_CANDIDATE_SCHEMA as {
        properties: {
          candidates: {
            items: { properties: { releaseYear: { description: string } } };
          };
        };
      }
    ).properties.candidates.items.properties.releaseYear.description;
    expect(description).toContain('FIRST released');
    expect(description).not.toContain('or later');
  });

  it('offers YouTube results and never searches the store', async () => {
    const [candidate] = parse([authored()]);
    const songPreviews = {
      searchSongs: jest.fn(),
      fetchPreviewBytes: jest.fn(),
    };
    const youtube = {
      search: jest.fn(async () => [
        {
          id: 'officialoff',
          title: 'أغنية تجريبية',
          channel: 'Rotana',
          seconds: 300,
        },
      ]),
    };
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
      { isAvailable: () => true } as never,
      { ingestBytes: jest.fn() } as never,
      songPreviews as never,
      { isAvailable: () => true, toMp3: jest.fn(), cutMp3: jest.fn() } as never,
      youtube as never,
    );
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'zaman-al-tayyibin',
      authoring: candidate.authoring,
      mediaPlan: [
        {
          slotKey: 'song-audio',
          purpose: 'gameplay',
          required: true,
          status: 'planned',
        },
      ],
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'q',
        acceptedAnswers: [],
      },
    });
    expect(songPreviews.searchSongs).not.toHaveBeenCalled();
    expect(youtube.search).toHaveBeenCalledWith(
      'أغنية تجريبية فنانة تجريبية',
      8,
    );
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(slot.suggestions).toHaveLength(1);
  });

  describe('spares (2026-12-11: two of four came back usable)', () => {
    const pin = scope.songs.find((entry) => entry.titleAr === 'يا مسافر وحدك')!;

    it('fills an already-asked slot and a singer-twice slot from the spares', () => {
      const parsed = parseWithSpares(
        [
          song('قارئة الفنجان', 'عبدالحليم حافظ'),
          song(pin.titleAr, 'محمد عبدالوهاب'),
          song('أهواك', 'عبدالحليم حافظ'),
          song('أغنية رابعة', 'مطرب رابع'),
        ],
        [
          { fame: 'icon', ...song('احتياط أول', 'مطرب خامس') },
          { fame: 'icon', ...song('احتياط ثان', 'مطرب سادس') },
        ],
        { usedEntityIds: [`itunes:track:${pin.trackId}`] },
      );
      expect(parsed).toHaveLength(4);
      expect(parsed.map(blockers)).toEqual([[], [], [], []]);
      expect(parsed[1].authoring).toMatchObject({
        spareFor: expect.stringContaining('already asked'),
      });
      expect(
        (parsed[1].draft.answerPayload as { acceptedAnswers: string[] })
          .acceptedAnswers,
      ).toEqual(['احتياط أول']);
      expect(parsed[2].authoring).toMatchObject({
        spareFor: expect.stringContaining('singer twice'),
      });
      expect(
        (parsed[2].draft.answerPayload as { acceptedAnswers: string[] })
          .acceptedAnswers,
      ).toEqual(['احتياط ثان']);
      expect(parsed[0].authoring?.spareFor).toBeUndefined();
    });

    it("takes a spare of the slot's fame only", () => {
      const parsed = parseWithSpares(
        [song('أغنية', 'مطرب'), song('أغنية', 'مطرب ثان')],
        [
          { fame: 'icon', ...song('أيقونة', 'مطرب ثالث') },
          { fame: 'known', ...song('سمّيعة', 'مطرب رابع') },
        ],
        { slotFames: ['icon', 'known'] },
      );
      expect(
        (parsed[1].draft.answerPayload as { acceptedAnswers: string[] })
          .acceptedAnswers,
      ).toEqual(['سمّيعة']);
    });

    it('skips a spare that breaks the same rules', () => {
      const parsed = parseWithSpares(
        [song('أولى', 'مطرب'), song('ثانية', 'مطرب')],
        [
          { fame: 'icon', ...song('لنفس المطرب', 'مطرب') },
          { fame: 'icon', ...song('حديثة', 'آخر', { releaseYear: 2010 }) },
          { fame: 'known', ...song('سليمة', 'ثالث') },
        ],
      );
      expect(
        (parsed[1].draft.answerPayload as { acceptedAnswers: string[] })
          .acceptedAnswers,
      ).toEqual(['سليمة']);
      expect(blockers(parsed[1])).toEqual([]);
    });

    it('keeps the slot held back when no spare is left', () => {
      const parsed = parseWithSpares(
        [song('أولى', 'مطرب'), song('ثانية', 'مطرب')],
        [],
      );
      expect(blockers(parsed[1])).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
    });

    it('replaces a slot that cannot be read, and fails as before without a spare', () => {
      const broken = song('بلا ادعاء', 'مطرب', { factualClaims: [] });
      const parsed = parseWithSpares(
        [song('أولى', 'مطرب أول'), broken],
        [{ fame: 'known', ...song('بديلة', 'مطرب ثان') }],
      );
      expect(parsed[1].authoring?.spareFor).toContain(
        'CANDIDATE_FACTUAL_CLAIMS_REQUIRED',
      );
      expect(() =>
        parseWithSpares([song('أولى', 'مطرب أول'), broken], []),
      ).toThrow('CANDIDATE_FACTUAL_CLAIMS_REQUIRED');
    });

    it('uses at most the spares it asked for', () => {
      const parsed = parseWithSpares(
        [song('أولى', 'مطرب'), song('ثانية', 'مطرب')],
        [
          { fame: 'icon', ...song('أ', 'مطرب') },
          { fame: 'icon', ...song('ب', 'مطرب') },
          { fame: 'icon', ...song('ج', 'مطرب') },
          { fame: 'icon', ...song('رابعة زائدة', 'مطرب رابع') },
        ],
      );
      expect(blockers(parsed[1])).toContain('FIRST_NOTE_SONG_NOT_IN_CATALOG');
    });

    it('asks for spares in the schema, each with its fame', () => {
      const schema = FIRST_NOTE_OPEN_CANDIDATE_SCHEMA as {
        required: string[];
        properties: {
          spares: { items: { required: string[] } };
          candidates: { items: { required: string[] } };
        };
      };
      expect(schema.required).toEqual(['candidates', 'spares']);
      expect(schema.properties.spares.items.required).toContain('fame');
      expect(schema.properties.candidates.items.required).not.toContain('fame');
    });
  });

  describe('the clue on screen', () => {
    const clueOf = (candidate: ReturnType<typeof parse>[number]) => ({
      label: (candidate.draft.mechanicPayload as { clueLabel: { ar: string } })
        .clueLabel.ar,
      clue: (
        candidate.draft.mechanicPayload as { contextualClue: { ar: string } }
      ).contextualClue.ar,
    });

    it("drops the model's era and year for a song only it named", () => {
      // «أهواك» came back «الستينات», 1966: the song is from 1957.
      const [candidate] = parse([
        song('أهواك', 'عبدالحليم حافظ', {
          clueKind: 'era',
          contextualClue: 'الستينات',
          releaseYear: 1966,
        }),
      ]);
      expect(clueOf(candidate)).toEqual({
        label: 'الفنان',
        clue: 'عبدالحليم حافظ',
      });
      expect(candidate.authoring?.originalYear).toBeUndefined();
    });

    it('shows a sourced era for a pinned song the model named', () => {
      const pin = scope.songs.find(
        (entry) => entry.originalYear?.year === 1966,
      )!;
      const [candidate] = parse([
        song(pin.titleAr, pin.artist.nameAr, {
          clueKind: 'era',
          contextualClue: 'السبعينات',
          releaseYear: 1975,
        }),
      ]);
      expect(clueOf(candidate)).toEqual({ label: 'الحقبة', clue: 'الستينات' });
      expect(candidate.authoring).toMatchObject({
        originalYear: 1966,
        originalYearSource: pin.originalYear!.source,
      });
    });

    it('keeps a colour clue, unless it dates the song', () => {
      const [plain] = parse([
        song('أغنية', 'مطرب', {
          clueKind: 'other',
          contextualClue: 'طرب مصري',
        }),
      ]);
      expect(clueOf(plain)).toEqual({ label: 'التلميح', clue: 'طرب مصري' });
      const [dated] = parse([
        song('أغنية', 'مطرب', {
          clueKind: 'other',
          contextualClue: 'طرب مصري من الخمسينات',
        }),
      ]);
      expect(clueOf(dated)).toEqual({ label: 'الفنان', clue: 'مطرب' });
    });
  });

  it("reserves and sends the spares' tokens, in the one call", async () => {
    const reserve = jest.fn(async () => ({ reservedMicros: 1 }));
    const settle = jest.fn(async () => ({ actualMicros: 1 }));
    const generateText = jest.fn(async () => ({
      text: JSON.stringify({
        candidates: [song('أولى', 'مطرب أول'), song('ثانية', 'مطرب أول')],
        spares: [{ fame: 'icon', ...song('بديلة', 'مطرب ثان') }],
      }),
      usage: { promptTokens: 10, completionTokens: 10 },
    }));
    const gen = new CandidateGeneratorService(
      {
        updateOne: jest.fn(() => ({
          exec: async () => ({ matchedCount: 1 }),
        })),
      } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle } as never,
      {
        get: (key: string) =>
          ({ ENGINE_OUTPUT_TOKENS_PER_CANDIDATE: '400' })[key],
      } as unknown as ConfigService,
      { generateText } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        covers: () => true,
        build: async () => null,
      } as never,
    );
    const candidates = await gen.generate({
      jobId: 'job-open-1',
      leaseEpoch: 1,
      attempt: 1,
      context: {
        mechanicKey: 'first-note',
        worldKey: 'music',
        scopeKey: 'zaman-al-tayyibin',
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
      count: 2,
      existingEntityIds: scope.songs.map(
        (pin) => `itunes:track:${pin.trackId}`,
      ),
    });
    const sent = (
      generateText.mock.calls[0] as unknown as [
        { maxOutputTokens: number; prompt: string },
      ]
    )[0];
    const reserved = (
      reserve.mock.calls[0] as unknown as [
        { expected: { maxOutputTokens: number } },
      ]
    )[0].expected.maxOutputTokens;
    // Two slots and three spares at 400 tokens each, reserved as sent.
    expect(sent.maxOutputTokens).toBeGreaterThanOrEqual(5 * 400);
    expect(reserved).toBe(sent.maxOutputTokens);
    expect(sent.prompt).toContain('also return 3 spare songs');
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(candidates).toHaveLength(2);
  });
});
