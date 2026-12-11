import { CandidateMediaReviewService } from './candidate-media-review.service';

const actor = { id: 'admin-1', email: 'admin@example.test' } as never;
const WATCH = 'https://www.youtube.com/watch?v=officialoff';
const OTHER = 'https://www.youtube.com/watch?v=fanfanfanfa';
const URL_MP3 = `/uploads/world-content/content-items/engine-${'c'.repeat(64)}.mp3`;

const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    select: () => query,
    limit: () => query,
    exec: async () => value,
  };
  return query;
};

const suggestion = (downloadUrl: string, title: string) => ({
  provider: 'youtube',
  title,
  downloadUrl,
  pageUrl: downloadUrl,
  width: 0,
  height: 0,
  licenceNote: 'YouTube video',
  mediaType: 'audio',
});

const candidate = (slot: Record<string, unknown> = {}) => ({
  candidateId: 'cand-1',
  jobId: 'job-1',
  reviewStatus: 'pending',
  reviewRevision: 3,
  publishedContentItemId: null,
  draft: { prompt: { ar: 'وش الأغنية؟' } },
  authoring: {
    audioIntent: {
      slotKey: 'song-audio',
      subject: 'Al Qannas - Spacetoon',
      subjectAr: 'شارة القناص - سبيستون',
      cue: 'opening',
      sourceContext: 'theme',
      songPreview: true,
      openingClipSeconds: 15,
    },
  },
  mediaPlan: [
    {
      slotKey: 'song-audio',
      purpose: 'gameplay',
      required: true,
      status: 'planned',
      failureReason: 'AUDIO_PICK_REQUIRED',
      suggestions: [
        suggestion(WATCH, 'شارة القناص · Spacetoon'),
        suggestion(OTHER, 'القناص · fan'),
      ],
      ...slot,
    },
  ],
  mediaReviewRevision: 1,
});

const build = (current = candidate(), trimmerAvailable = true) => {
  const candidates = {
    findOne: jest.fn(() => chain(current)),
    find: jest.fn(() => chain([current])),
    updateOne: jest.fn(() => chain({ matchedCount: 1 })),
  };
  const jobs = {
    findById: jest.fn(() =>
      chain({ _id: 'job-1', mechanicKey: 'first-note', scopeKey: 'any' }),
    ),
  };
  const audio = {
    ingestBytes: jest.fn(async () => ({
      status: 'resolved',
      asset: { url: URL_MP3, mimetype: 'audio/mpeg', sha256: 'c'.repeat(64) },
      provenance: { acquisition: 'upload', provider: 'admin-upload' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
      storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
    })),
  };
  const trimmer = {
    isAvailable: () => trimmerAvailable,
    toMp3: jest.fn(),
    durationSeconds: jest.fn(async () => 120),
    cutMp3: jest.fn(async () => Buffer.from('cut-clip')),
  };
  const audioCheck = {
    isAvailable: () => true,
    locateVocalStart: jest.fn(async () => ({
      status: 'located',
      startSeconds: 31.2,
    })),
  };
  const service = new CandidateMediaReviewService(
    candidates as never,
    jobs as never,
    { ingestBytes: jest.fn(), ingestRemote: jest.fn() } as never,
    {
      detail: jest.fn(async () => ({ id: 'presented' })),
      modalityLookup: jest.fn(() => () => undefined),
    } as never,
    undefined,
    audio as never,
    undefined,
    trimmer as never,
    audioCheck as never,
  );
  return { service, candidates, audio, trimmer, audioCheck };
};

const writeOf = (candidates: { updateOne: jest.Mock }) =>
  candidates.updateOne.mock.calls[0] as unknown as [
    Record<string, unknown>,
    { $set: Record<string, any>; $push: Record<string, any> },
  ];

const mp3 = {
  originalname: 'officialoff.mp3',
  mimetype: 'audio/mpeg',
  size: 9,
  buffer: Buffer.from('ID3-bytes'),
};

describe('CandidateMediaReviewService — YouTube clips', () => {
  it('records the choice and attaches nothing', async () => {
    const { service, candidates, audio } = build();
    await service.attachSuggestion(
      'cand-1',
      'song-audio',
      { expectedMediaReviewRevision: 1, downloadUrl: WATCH, startSeconds: 42 },
      actor,
    );
    expect(audio.ingestBytes).not.toHaveBeenCalled();
    const [, update] = writeOf(candidates);
    const [slot] = update.$set.mediaPlan;
    expect(slot.status).toBe('planned');
    expect(slot.asset).toBeUndefined();
    expect(slot.failureReason).toBe('AWAITING_LOCAL_FETCH');
    expect(slot.pendingFetch).toMatchObject({
      provider: 'youtube',
      downloadUrl: WATCH,
      startSeconds: 42,
      chosenBy: 'admin-1',
    });
    expect(slot.suggestions).toHaveLength(2);
    expect(update.$set.mediaReviewRevision).toBe(2);
    expect(update.$set['draft.media']).toBeUndefined();
    expect(update.$push.mediaEvents.action).toBe('media_fetch_requested');
  });

  it('lists what waits on the fetch tool', async () => {
    const { service } = build(
      candidate({
        failureReason: 'AWAITING_LOCAL_FETCH',
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 'شارة القناص · Spacetoon',
          chosenBy: 'admin-1',
          chosenAt: '2026-12-11T10:00:00.000Z',
        },
      }),
    );
    await expect(service.pendingFetches()).resolves.toEqual([
      {
        candidateId: 'cand-1',
        jobId: 'job-1',
        slotKey: 'song-audio',
        provider: 'youtube',
        downloadUrl: WATCH,
        videoId: 'officialoff',
        title: 'شارة القناص · Spacetoon',
        song: 'شارة القناص - سبيستون',
        startSeconds: null,
        chosenAt: '2026-12-11T10:00:00.000Z',
        expectedMediaReviewRevision: 1,
      },
    ]);
  });

  it('cuts the clip out of the fetched recording and names YouTube as its source', async () => {
    const { service, candidates, audio, trimmer, audioCheck } = build(
      candidate({
        failureReason: 'AWAITING_LOCAL_FETCH',
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          chosenBy: 'admin-1',
          chosenAt: '2026-12-11T10:00:00.000Z',
        },
      }),
    );
    await service.attachUpload(
      'cand-1',
      'song-audio',
      { expectedMediaReviewRevision: 1, derivedFromUrl: WATCH },
      mp3,
      actor,
    );
    // Used as it came: the whole recording is never re-encoded.
    expect(trimmer.toMp3).not.toHaveBeenCalled();
    expect(trimmer.durationSeconds).toHaveBeenCalledWith(mp3.buffer);
    expect(audioCheck.locateVocalStart).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        songTitle: 'شارة القناص',
        artist: 'سبيستون',
        previewSeconds: 120,
      }),
    );
    expect(trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 30,
      durationSeconds: 15,
    });
    expect(audio.ingestBytes).toHaveBeenCalledWith(Buffer.from('cut-clip'));
    const [, update] = writeOf(candidates);
    const [slot] = update.$set.mediaPlan;
    expect(slot.status).toBe('resolved');
    expect(slot.pendingFetch).toBeUndefined();
    expect(slot.failureReason).toBeNull();
    expect(slot.provenance).toMatchObject({
      acquisition: 'retrieve',
      provider: 'youtube',
      sourceUrl: WATCH,
      derivedFromUrl: WATCH,
      actorId: 'admin-1',
    });
    // The other results stay, so the reviewer can choose again.
    expect(slot.suggestions).toHaveLength(2);
    expect(update.$set['draft.media']).toEqual({
      type: 'audio',
      assets: [{ url: URL_MP3 }],
    });
  });

  it('starts where the reviewer said, without listening', async () => {
    const { service, candidates, trimmer, audioCheck } = build(
      candidate({
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          startSeconds: 42,
          chosenBy: 'admin-1',
          chosenAt: '2026-12-11T10:00:00.000Z',
        },
      }),
    );
    await service.attachUpload(
      'cand-1',
      'song-audio',
      { expectedMediaReviewRevision: 1, derivedFromUrl: WATCH },
      mp3,
      actor,
    );
    expect(audioCheck.locateVocalStart).not.toHaveBeenCalled();
    expect(trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 42,
      durationSeconds: 15,
    });
    // Listening on YouTube and naming the start was the decision.
    const [, update] = writeOf(candidates);
    const [slot] = update.$set.mediaPlan;
    expect(slot.review).toMatchObject({
      status: 'approved',
      actorId: 'admin-1',
      assetUrl: URL_MP3,
    });
    expect(update.$set.mediaReviewRevision).toBe(3);
  });

  it('leaves a clip whose start the server found for the reviewer to hear', async () => {
    const { service, candidates } = build(
      candidate({
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          chosenBy: 'admin-1',
          chosenAt: '2026-12-11T10:00:00.000Z',
        },
      }),
    );
    await service.attachUpload(
      'cand-1',
      'song-audio',
      { expectedMediaReviewRevision: 1, derivedFromUrl: WATCH },
      mp3,
      actor,
    );
    const [, update] = writeOf(candidates);
    expect(update.$set.mediaPlan[0].review).toBeNull();
    expect(update.$set.mediaReviewRevision).toBe(2);
  });

  it('stops waiting and says why when no clip can be cut', async () => {
    const { service, candidates, audio, audioCheck } = build(
      candidate({
        failureReason: 'AWAITING_LOCAL_FETCH',
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          chosenBy: 'admin-1',
          chosenAt: '2026-12-11T10:00:00.000Z',
        },
      }),
    );
    audioCheck.locateVocalStart.mockResolvedValueOnce({
      status: 'silent',
    } as never);
    await expect(
      service.attachUpload(
        'cand-1',
        'song-audio',
        { expectedMediaReviewRevision: 1, derivedFromUrl: WATCH },
        mp3,
        actor,
      ),
    ).rejects.toMatchObject({ response: { code: 'SONG_NO_VOCALS' } });
    expect(audio.ingestBytes).not.toHaveBeenCalled();
    const [, update] = writeOf(candidates);
    const [slot] = update.$set.mediaPlan;
    expect(slot.pendingFetch).toBeNull();
    expect(slot.failureReason).toBe('SONG_NO_VOCALS');
    expect(slot.suggestions).toHaveLength(2);
    expect(update.$push.mediaEvents.action).toBe('media_fetch_failed');
  });

  it('refuses a recording nobody proposed for the slot', async () => {
    const { service, audio } = build();
    await expect(
      service.attachUpload(
        'cand-1',
        'song-audio',
        {
          expectedMediaReviewRevision: 1,
          derivedFromUrl: 'https://www.youtube.com/watch?v=notproposed',
        },
        mp3,
        actor,
      ),
    ).rejects.toMatchObject({
      response: { code: 'MEDIA_DERIVED_SOURCE_UNKNOWN' },
    });
    expect(audio.ingestBytes).not.toHaveBeenCalled();
  });

  it('says so when the server cannot cut audio', async () => {
    const { service } = build(candidate(), false);
    await expect(
      service.attachUpload(
        'cand-1',
        'song-audio',
        { expectedMediaReviewRevision: 1, derivedFromUrl: WATCH },
        mp3,
        actor,
      ),
    ).rejects.toMatchObject({
      response: { code: 'AUDIO_TRIMMER_UNAVAILABLE' },
    });
  });
});
