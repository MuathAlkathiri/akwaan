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
  FIRST_NOTE_CATALOG_CANDIDATE_SCHEMA,
  FIRST_NOTE_PROMPT_AR,
} from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';

/**
 * من أول نغمة from the engine: the model picks a listed song and writes its
 * pre-auction clue; the media stage keeps the opening 15 seconds of the song's store
 * preview (the auction ceiling). The match screen plays only the bid seconds.
 */

const generator = () =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  );

describe('من أول نغمة generation', () => {
  it('is generatable in the match answer mode on its own prompt revision', () => {
    expect(generatorAnswerModeFor('first-note')).toBe('match');
    expect(promptVersionFor('first-note')).toBe('first-note-v3');
    expect(
      (
        FIRST_NOTE_CATALOG_CANDIDATE_SCHEMA as {
          properties: { candidates: { items: { required: string[] } } };
        }
      ).properties.candidates.items.required,
    ).toContain('songId');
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

  it('refuses an answer that names no listed song', () => {
    const [candidate] = generator().parse(
      JSON.stringify({
        candidates: [
          {
            songTitle: 'Al Amaken',
            songTitleAr: 'الأماكن',
            artist: 'Mohammed Abdu',
            clueKind: 'artist',
            contextualClue: 'محمد عبده',
            acceptedAnswers: ['الأماكن'],
            factualClaims: ['الأماكن أغنية لمحمد عبده'],
          },
        ],
      }),
      1,
      'match',
      { mechanicKey: 'first-note' },
    );
    expect(candidate.authoring?.songCatalogMiss).toBeTruthy();
    expect(candidate.authoring?.audioIntent).toBeUndefined();
  });
});

describe('من أول نغمة screen', () => {
  const screen = (clue: string, releaseYear: unknown = 2020) => {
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
        { releaseYear },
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

  it('holds back a song older than 2015, or one with no year', () => {
    expect(screen('محمد عبده', 2015)).not.toContain('FIRST_NOTE_SONG_TOO_OLD');
    expect(screen('محمد عبده', 2009)).toContain('FIRST_NOTE_SONG_TOO_OLD');
    expect(screen('محمد عبده', null)).toContain(
      'FIRST_NOTE_RELEASE_YEAR_MISSING',
    );
  });
});

/**
 * A question written before every song had its own store track: its clip is
 * found by the song's name. Such questions are still in the library.
 */
const STORED_AUTHORING = {
  audioIntent: {
    slotKey: 'song-audio',
    subject: 'Al Amaken - Mohammed Abdu',
    subjectAr: 'الأماكن - محمد عبده',
    cue: 'the opening of the official studio recording',
    sourceContext: 'official studio recording by Mohammed Abdu',
    songPreview: true,
    openingClipSeconds: 15,
    minReleaseYear: 2015,
  },
  releaseYear: 2016,
};

describe('من أول نغمة clip', () => {
  const PREVIEW_URL =
    'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/x.m4a';
  const song = (
    trackName: string,
    previewUrl = PREVIEW_URL,
    releaseYear?: number,
  ) => ({
    trackName,
    artistName: 'Mohammad Abdu',
    previewUrl,
    ...(releaseYear ? { releaseYear } : {}),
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
      authoring: STORED_AUTHORING as never,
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

  it('skips store results older than 2015, and says so when nothing newer is left', async () => {
    const newer = 'https://audio-ssl.itunes.apple.com/newer.m4a';
    const mixed = build([
      song('Al Amaken', PREVIEW_URL, 1991),
      song('Al Amaken', newer, 2019),
    ]);
    await enrich(mixed.service);
    expect(mixed.songPreviews.fetchPreviewBytes).toHaveBeenCalledWith(newer);

    const onlyOld = build([song('Al Amaken', PREVIEW_URL, 1991)]);
    const outcome = await enrich(onlyOld.service);
    expect(onlyOld.songPreviews.fetchPreviewBytes).not.toHaveBeenCalled();
    expect(
      (outcome.set.mediaPlan as CandidateMediaSlot[])[0].failureReason,
    ).toBe('SONG_TOO_OLD');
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
