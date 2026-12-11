import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';

const PREVIEW_URL =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/al-amaken.m4a';

const songAuthoring = (songPreview = true) => ({
  assignedSlot: {
    familyKey: 'voice-mimic',
    evidenceType: 'audio',
    closestSliderMode: 'voice-mimic',
  },
  audioIntent: {
    slotKey: 'item-audio',
    subject: 'Al Amaken - Mohammed Abdu',
    subjectAr: 'الأماكن — محمد عبده',
    cue: 'the chorus line Al amaken kollaha',
    sourceContext: 'Al Amaken by Mohammed Abdu, original studio version',
    ...(songPreview ? { songPreview: true } : {}),
  },
});

const slot = (): CandidateMediaSlot => ({
  slotKey: 'item-audio',
  purpose: 'gameplay',
  required: true,
  status: 'planned',
});

const resolvedIngest = () =>
  jest.fn(async () => ({
    status: 'resolved',
    asset: {
      url: '/uploads/world-content/content-items/engine-al-amaken.mp3',
      mimetype: 'audio/mpeg',
      sha256: 'c'.repeat(64),
    },
    provenance: { acquisition: 'upload', provider: 'admin-upload' },
    rights: { status: 'UNKNOWN', source: 'unrecorded' },
    storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
  }));

const song = (over: Record<string, unknown> = {}) => ({
  trackName: 'Al Amaken',
  artistName: 'Mohammad Abdu',
  previewUrl: PREVIEW_URL,
  trackViewUrl: 'https://music.apple.com/sa/album/al-amaken/1?i=2',
  ...over,
});

const build = (deps: {
  searchSongs?: jest.Mock;
  locate?: jest.Mock;
  ingestBytes?: jest.Mock;
  trimmerAvailable?: boolean;
  myInstantsSearch?: jest.Mock;
}) => {
  // 30 s of 160 kbps MP3 is 600,000 bytes: the length the service infers.
  const previewMp3 = Buffer.alloc(600_000, 1);
  const trimmer = {
    isAvailable: () => deps.trimmerAvailable ?? true,
    toMp3: jest.fn(async () => previewMp3),
    cutMp3: jest.fn(async () => Buffer.from('cut-clip')),
  };
  const songPreviews = {
    searchSongs: deps.searchSongs ?? jest.fn(async () => [song()]),
    fetchPreviewBytes: jest.fn(async () => Buffer.from('aac-preview')),
  };
  const audioCheck = {
    isAvailable: () => true,
    check: jest.fn(),
    locateSongPart:
      deps.locate ??
      jest.fn(async () => ({
        status: 'located',
        startSeconds: 12.5,
        durationSeconds: 6,
      })),
  };
  const ingestBytes = deps.ingestBytes ?? resolvedIngest();
  const myInstants = deps.myInstantsSearch
    ? { searchAudio: deps.myInstantsSearch, fetchAudioBytes: jest.fn() }
    : undefined;
  const service = new CandidateMediaEnrichmentService(
    { discover: jest.fn(), isAvailable: () => false, hasFallback: () => false } as never,
    { ingestRemote: jest.fn() } as never,
    undefined,
    undefined,
    undefined,
    myInstants as never,
    audioCheck as never,
    { ingestBytes } as never,
    songPreviews as never,
    trimmer as never,
  );
  return { service, trimmer, songPreviews, audioCheck, ingestBytes, previewMp3 };
};

const enrich = (
  service: CandidateMediaEnrichmentService,
  authoring: unknown = songAuthoring(),
) =>
  service.enrich({
    mechanicKey: 'closest',
    scopeKey: 'saudi-music',
    authoring,
    mediaPlan: [slot()],
    check: {
      jobId: 'job-1',
      candidateId: 'cand-1',
      question: 'غنّ البارت المشهور!',
      acceptedAnswers: [],
      voiceMimic: {
        clipKind: 'speech',
        characterOrSource: 'محمد عبده',
        referenceTranscript: 'الأماكن كلها',
      },
    },
  });

describe('CandidateMediaEnrichmentService — song parts (Music World)', () => {
  it('finds the store preview, hears where the part is, cuts it and attaches it', async () => {
    const { service, trimmer, songPreviews, audioCheck, ingestBytes, previewMp3 } =
      build({});
    const outcome = await enrich(service);

    expect(songPreviews.searchSongs).toHaveBeenCalledWith(
      { term: 'Al Amaken Mohammed Abdu', termAr: 'الأماكن محمد عبده' },
      { limit: 3 },
    );
    expect(audioCheck.locateSongPart).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        mimetype: 'audio/mpeg',
        artist: 'محمد عبده',
        partCue: 'the chorus line Al amaken kollaha',
        referenceTranscript: 'الأماكن كلها',
        previewSeconds: 30,
      }),
    );
    expect(audioCheck.check).not.toHaveBeenCalled();
    expect(trimmer.cutMp3).toHaveBeenCalledWith(previewMp3, {
      startSeconds: 12.5,
      durationSeconds: 6,
    });
    expect(ingestBytes).toHaveBeenCalledWith(Buffer.from('cut-clip'));
    expect(outcome.resolved).toEqual(['item-audio']);
    const [attached] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(attached.asset?.url).toBe(
      '/uploads/world-content/content-items/engine-al-amaken.mp3',
    );
    expect(attached.provenance).toEqual(
      expect.objectContaining({
        acquisition: 'retrieve',
        provider: 'itunes-preview',
        sourceUrl: 'https://music.apple.com/sa/album/al-amaken/1?i=2',
      }),
    );
    expect(attached.provenance?.licenceNote).toMatch(/rights advisory/);
  });

  it('tries the next preview when Gemini hears the wrong song or no part', async () => {
    const locate = jest
      .fn()
      .mockResolvedValueOnce({ status: 'rejected', reason: 'a cover' })
      .mockResolvedValueOnce({
        status: 'located',
        startSeconds: 3,
        durationSeconds: 5,
      });
    const searchSongs = jest.fn(async () => [
      song({ trackName: 'Al Amaken (Cover)' }),
      song(),
    ]);
    const { service, songPreviews } = build({ locate, searchSongs });
    const outcome = await enrich(service);
    expect(locate).toHaveBeenCalledTimes(2);
    expect(songPreviews.fetchPreviewBytes).toHaveBeenCalledTimes(2);
    expect(outcome.resolved).toEqual(['item-audio']);
  });

  it('leaves the slot for a reviewer when no preview holds the part', async () => {
    const locate = jest.fn(async () => ({ status: 'rejected' }));
    const { service, ingestBytes } = build({ locate });
    const outcome = await enrich(service);
    expect(ingestBytes).not.toHaveBeenCalled();
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.status).toBe('planned');
    expect(waiting.failureReason).toBe('SONG_PART_NOT_FOUND');
    expect(outcome.unresolved).toEqual(['item-audio']);
  });

  it('says the song was not found', async () => {
    const { service } = build({ searchSongs: jest.fn(async () => []) });
    const outcome = await enrich(service);
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.failureReason).toBe('AUDIO_NOT_FOUND');
  });

  it('records a failed search instead of failing the job', async () => {
    const { service } = build({
      searchSongs: jest.fn(async () => {
        throw new Error('iTunes search HTTP 503');
      }),
    });
    const outcome = await enrich(service);
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.failureReason).toBe('AUDIO_SEARCH_FAILED');
  });

  it('says song clips are unavailable when ffmpeg is missing, and searches nothing', async () => {
    const { service, songPreviews } = build({ trimmerAvailable: false });
    const outcome = await enrich(service);
    expect(songPreviews.searchSongs).not.toHaveBeenCalled();
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.failureReason).toBe('SONG_AUDIO_UNAVAILABLE');
  });

  it('never sends a song slot to the soundboard', async () => {
    const myInstantsSearch = jest.fn(async () => []);
    const { service } = build({ myInstantsSearch });
    await enrich(service);
    expect(myInstantsSearch).not.toHaveBeenCalled();
  });

  it('keeps a non-song audio slot on the old path', async () => {
    const myInstantsSearch = jest.fn(async () => []);
    const { service, songPreviews } = build({ myInstantsSearch });
    await enrich(service, songAuthoring(false));
    expect(songPreviews.searchSongs).not.toHaveBeenCalled();
    expect(myInstantsSearch).toHaveBeenCalled();
  });
});
