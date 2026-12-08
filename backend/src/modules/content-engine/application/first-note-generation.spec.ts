import { ConfigService } from '@nestjs/config';
import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import {
  generatorAnswerModeFor,
  promptVersionFor,
} from '../domain/generation-specification';
import { resolveMediaRequirements } from '../domain/media-requirements';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import {
  CandidateGeneratorService,
  FIRST_NOTE_CANDIDATE_SCHEMA,
  FIRST_NOTE_PROMPT_AR,
} from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';

/**
 * من أول نغمة from the engine: the model names a song and its pre-auction
 * clue; the media stage keeps the opening 15 seconds of the song's store
 * preview (the auction ceiling). The match screen plays only the bid seconds.
 */

const generator = () =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  );

const authored = (over: Record<string, unknown> = {}) => ({
  concept: 'من أشهر أغاني فنان العرب',
  songTitle: 'Al Amaken',
  songTitleAr: 'الأماكن',
  artist: 'Mohammed Abdu',
  artistAr: 'محمد عبده',
  clueKind: 'artist',
  contextualClue: 'محمد عبده',
  acceptedAnswers: ['الأماكن', 'الاماكن', 'Al Amaken'],
  factualClaims: ['الأماكن أغنية لمحمد عبده'],
  ...over,
});

const parse = (items: unknown[]) =>
  generator().parse(
    JSON.stringify({ candidates: items }),
    items.length,
    'match',
    {
      mechanicKey: 'first-note',
    },
  );

describe('من أول نغمة generation', () => {
  it('is generatable in the match answer mode on its own prompt revision', () => {
    expect(generatorAnswerModeFor('first-note')).toBe('match');
    expect(promptVersionFor('first-note')).toBe('first-note-v1');
    expect(
      (
        FIRST_NOTE_CANDIDATE_SCHEMA as {
          properties: { candidates: { items: { required: string[] } } };
        }
      ).properties.candidates.items.required,
    ).toEqual(
      expect.arrayContaining(['songTitle', 'artist', 'contextualClue']),
    );
  });

  it('lets the engine retrieve the song clip', () => {
    const [slot] = resolveMediaRequirements({
      mechanicKey: 'first-note',
      scopeKey: 'saudi-music',
    });
    expect(slot).toEqual(
      expect.objectContaining({
        slotKey: 'song-audio',
        mediaType: 'audio',
        targetPath: 'media',
        acquisition: ['retrieve', 'upload'],
      }),
    );
  });

  it('builds the runtime payload and an opening-clip intent for the song', () => {
    const [candidate] = parse([authored()]);
    expect(candidate.draft).toEqual({
      prompt: { ar: FIRST_NOTE_PROMPT_AR },
      // Grading folds أ/ا, so the duplicate spelling is dropped.
      answerPayload: {
        mode: 'match',
        acceptedAnswers: ['الأماكن', 'Al Amaken'],
      },
      mechanicPayload: {
        variant: 'first-note',
        contextualClue: { ar: 'محمد عبده' },
        clueLabel: { ar: 'الفنان' },
      },
    });
    expect(candidate.authoring?.audioIntent).toEqual({
      slotKey: 'song-audio',
      subject: 'Al Amaken - Mohammed Abdu',
      subjectAr: 'الأماكن - محمد عبده',
      cue: 'the opening of the official studio recording',
      sourceContext: 'official studio recording by Mohammed Abdu',
      songPreview: true,
      openingClipSeconds: 15,
    });
  });

  it('labels the clue by its kind', () => {
    const [candidate] = parse([
      authored({ clueKind: 'year', contextualClue: '2004' }),
    ]);
    expect(candidate.draft.mechanicPayload).toEqual(
      expect.objectContaining({ clueLabel: { ar: 'سنة الإصدار' } }),
    );
  });

  it('refuses a clue that carries the title, and an item with no song', () => {
    expect(() =>
      parse([authored({ contextualClue: 'الأماكن لمحمد عبده' })]),
    ).toThrow(/clue must not contain the song title/);
    expect(() => parse([authored({ songTitle: '' })])).toThrow(
      /must name its song and artist/,
    );
  });
});

describe('من أول نغمة screen', () => {
  const screen = (clue: string) => {
    const service = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    service.beginBatch();
    return service
      .screen(
        {
          prompt: { ar: FIRST_NOTE_PROMPT_AR },
          answerPayload: { mode: 'match', acceptedAnswers: ['الأماكن'] },
          mechanicPayload: {
            variant: 'first-note',
            contextualClue: { ar: clue },
          },
        },
        null,
        { mechanicKey: 'first-note' },
      )
      .findings.filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code);
  };

  it('passes a fair clue and blocks one that gives the title away', () => {
    expect(screen('محمد عبده')).not.toContain('FIRST_NOTE_CLUE_REVEALS_TITLE');
    expect(screen('أغنية الاماكن')).toContain('FIRST_NOTE_CLUE_REVEALS_TITLE');
    expect(screen('')).toContain('FIRST_NOTE_CLUE_MISSING');
  });
});

describe('من أول نغمة clip', () => {
  const PREVIEW_URL =
    'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/x.m4a';
  const song = (trackName: string, previewUrl = PREVIEW_URL) => ({
    trackName,
    artistName: 'Mohammad Abdu',
    previewUrl,
    trackViewUrl: `https://music.apple.com/sa/song/${encodeURIComponent(trackName)}`,
  });
  const build = (
    songs: ReturnType<typeof song>[],
    listenerAvailable = false,
  ) => {
    // 30 s of 160 kbps MP3: the length the service infers from the bytes.
    const previewMp3 = Buffer.alloc(600_000, 1);
    const trimmer = {
      isAvailable: () => true,
      toMp3: jest.fn(async () => previewMp3),
      cutMp3: jest.fn(async () => Buffer.from('opening')),
    };
    const songPreviews = {
      searchSongs: jest.fn(async () => songs),
      fetchPreviewBytes: jest.fn(async () => Buffer.from('aac')),
    };
    const audioCheck = {
      isAvailable: () => listenerAvailable,
      check: jest.fn(),
      locateSongPart: jest.fn(),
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
      audioCheck as never,
      { ingestBytes } as never,
      songPreviews as never,
      trimmer as never,
    );
    return { service, trimmer, songPreviews, audioCheck, previewMp3 };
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
      scopeKey: 'saudi-music',
      authoring: parse([authored()])[0].authoring,
      mediaPlan: [slot()],
    });

  it('keeps the opening 15 seconds, with no listening model involved', async () => {
    const { service, trimmer, audioCheck, previewMp3 } = build([
      song('Al Amaken'),
    ]);
    const outcome = await enrich(service);

    expect(trimmer.cutMp3).toHaveBeenCalledWith(previewMp3, {
      startSeconds: 0,
      durationSeconds: 15,
    });
    expect(audioCheck.locateSongPart).not.toHaveBeenCalled();
    expect(outcome.resolved).toEqual(['song-audio']);
    expect(outcome.set['draft.media']).toEqual({
      type: 'audio',
      assets: [
        { url: '/uploads/world-content/content-items/engine-opening.mp3' },
      ],
    });
    const [attached] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(attached.provenance).toEqual(
      expect.objectContaining({
        acquisition: 'retrieve',
        provider: 'itunes-preview',
      }),
    );
    expect(attached.provenance?.licenceNote).toMatch(/opening 15s/);
  });

  it('prefers the store result whose title matches the song', async () => {
    const other = 'https://audio-ssl.itunes.apple.com/other.m4a';
    const { service, songPreviews } = build([
      song('Ya Msafer Wahdak', other),
      song('الأماكن'),
    ]);
    await enrich(service);
    expect(songPreviews.fetchPreviewBytes).toHaveBeenCalledTimes(1);
    expect(songPreviews.fetchPreviewBytes).toHaveBeenCalledWith(PREVIEW_URL);
  });

  it('says nothing was found when the store has no preview', async () => {
    const { service } = build([]);
    const outcome = await enrich(service);
    expect(outcome.unresolved).toEqual(['song-audio']);
    expect(
      (outcome.set.mediaPlan as CandidateMediaSlot[])[0].failureReason,
    ).toBe('AUDIO_NOT_FOUND');
  });
});
