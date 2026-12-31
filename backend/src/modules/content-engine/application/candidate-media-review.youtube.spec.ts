import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CandidateMediaAttachDto,
  CandidateMediaFetchFailureDto,
  CandidateMediaSuggestionDto,
} from '../presentation/content-engine-review.dto';
import { MEDIA_FETCH_ACTOR } from '../domain/media-fetch-actor';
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
    locateTitleFreeWindow: jest.fn(async () => ({
      status: 'located',
      startSeconds: 0,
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
        durationSeconds: null,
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

  it('cuts a pinned clip at its exact window, fractions kept, without listening', async () => {
    const { service, candidates, trimmer, audioCheck } = build(
      candidate({
        failureReason: 'AWAITING_LOCAL_FETCH',
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          startSeconds: 42.5,
          durationSeconds: 3,
          chosenBy: 'pinned-voice-mimic:test-aah',
          chosenAt: '2026-12-14T10:00:00.000Z',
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
    // Not the song-opening default length, and the start not floored.
    expect(trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 42.5,
      durationSeconds: 3,
    });
    const [, update] = writeOf(candidates);
    expect(update.$set.mediaPlan[0].provenance.licenceNote).toContain(
      'from 42.5s, 3s',
    );
  });

  describe('a sound whose whole is kept for the reveal', () => {
    const scream = () => {
      const row = candidate({
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          startSeconds: 60.3,
          durationSeconds: 10.8,
          chosenBy: 'pinned-reveal-sound:k',
          chosenAt: '2026-12-31T10:00:00.000Z',
        },
      });
      Object.assign(row.authoring.audioIntent, {
        songPreview: false,
        pinnedClip: {
          key: 'k',
          youtubeVideoId: 'officialoff',
          startSeconds: 60.3,
          durationSeconds: 3,
          revealSeconds: 10.8,
        },
      });
      return row;
    };
    const upload = (
      service: CandidateMediaReviewService,
      derivedFromUrl?: string,
    ) =>
      service.attachUpload(
        'cand-1',
        'song-audio',
        { expectedMediaReviewRevision: 1, derivedFromUrl },
        mp3,
        actor,
      );

    it('plays its beginning, keeps the whole apart, and waits for a listen', async () => {
      const { service, candidates, audio, trimmer } = build(scream());
      const whole = Buffer.from('whole');
      const opening = Buffer.from('opening');
      trimmer.cutMp3
        .mockResolvedValueOnce(whole)
        .mockResolvedValueOnce(opening);
      trimmer.durationSeconds
        .mockResolvedValueOnce(120)
        .mockResolvedValueOnce(10.83);
      const stored = await audio.ingestBytes();
      audio.ingestBytes.mockClear();
      audio.ingestBytes.mockResolvedValueOnce({
        ...stored,
        asset: { ...stored.asset, url: '/uploads/whole.mp3' },
      });
      await upload(service, WATCH);
      expect(trimmer.cutMp3.mock.calls).toEqual([
        [mp3.buffer, { startSeconds: 60.3, durationSeconds: 10.8 }],
        [whole, { startSeconds: 0, durationSeconds: 3 }],
      ]);
      expect(audio.ingestBytes.mock.calls).toEqual([[whole], [opening]]);
      const [, update] = writeOf(candidates);
      expect(update.$set['draft.media'].assets).toEqual([{ url: URL_MP3 }]);
      expect(update.$set['draft.revealMedia']).toEqual({
        type: 'audio',
        assets: [{ url: '/uploads/whole.mp3', durationMs: 10830 }],
      });
      expect(update.$set.mediaPlan[0].review?.status).not.toBe('approved');
    });

    it('refuses a recording of another length, and any other sound', async () => {
      const short = build(scream());
      short.trimmer.durationSeconds
        .mockResolvedValueOnce(120)
        .mockResolvedValueOnce(6);
      await expect(upload(short.service, WATCH)).rejects.toMatchObject({
        response: expect.objectContaining({
          code: 'REVEAL_SOUND_LENGTH_MISMATCH',
        }),
      });
      const { service, candidates } = build(scream());
      const fixed = {
        response: expect.objectContaining({ code: 'REVEAL_SOUND_IS_FIXED' }),
      };
      await expect(upload(service)).rejects.toMatchObject(fixed);
      await expect(
        service.attachSuggestion(
          'cand-1',
          'song-audio',
          {
            expectedMediaReviewRevision: 1,
            downloadUrl: OTHER,
            startSeconds: 5,
          },
          actor,
        ),
      ).rejects.toMatchObject(fixed);
      expect(candidates.updateOne).not.toHaveBeenCalled();
    });
  });

  it('refuses a pinned window that runs past the end of the recording', async () => {
    const { service, trimmer } = build(
      candidate({
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          startSeconds: 118,
          durationSeconds: 3,
          chosenBy: 'pinned-voice-mimic:test-aah',
          chosenAt: '2026-12-14T10:00:00.000Z',
        },
      }),
    );
    await expect(
      service.attachUpload(
        'cand-1',
        'song-audio',
        { expectedMediaReviewRevision: 1, derivedFromUrl: WATCH },
        mp3,
        actor,
      ),
    ).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'START_BEYOND_RECORDING' }),
    });
    expect(trimmer.cutMp3).not.toHaveBeenCalled();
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

  const waiting = (startSeconds?: number) =>
    candidate({
      failureReason: 'AWAITING_LOCAL_FETCH',
      pendingFetch: {
        provider: 'youtube',
        downloadUrl: WATCH,
        title: 't',
        ...(startSeconds === undefined ? {} : { startSeconds }),
        chosenBy: 'admin-1',
        chosenAt: '2026-12-11T10:00:00.000Z',
      },
    });

  const sendWindow = (
    service: CandidateMediaReviewService,
    sectionStartSeconds: number,
  ) =>
    service.attachUpload(
      'cand-1',
      'song-audio',
      {
        expectedMediaReviewRevision: 1,
        derivedFromUrl: WATCH,
        sectionStartSeconds,
      },
      mp3,
      actor,
    );

  it('cuts a window of a late start at its place inside the window', async () => {
    const { service, candidates, trimmer } = build(waiting(2010));
    trimmer.durationSeconds.mockResolvedValueOnce(75);
    await sendWindow(service, 1995);
    expect(trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 15,
      durationSeconds: 15,
    });
    // What the reviewer reads is the second on YouTube.
    const [, update] = writeOf(candidates);
    const [slot] = update.$set.mediaPlan;
    expect(slot.provenance.licenceNote).toContain('from 2010s, 15s');
    expect(slot.review).toMatchObject({
      status: 'approved',
      explanation: 'Chosen on YouTube with a start of 2010s',
    });
  });

  it('says the start is past the end when the window stops short of it', async () => {
    const { service, candidates, audio, trimmer } = build(waiting(609));
    trimmer.durationSeconds.mockResolvedValueOnce(12);
    await expect(sendWindow(service, 594)).rejects.toMatchObject({
      response: { code: 'START_BEYOND_RECORDING' },
    });
    expect(audio.ingestBytes).not.toHaveBeenCalled();
    const [, update] = writeOf(candidates);
    const [slot] = update.$set.mediaPlan;
    expect(slot.pendingFetch).toBeNull();
    expect(slot.failureReason).toBe('START_BEYOND_RECORDING');
  });

  it('refuses a window that begins after the chosen start', async () => {
    for (const current of [waiting(100), waiting()]) {
      const { service, audio } = build(current);
      await expect(sendWindow(service, 594)).rejects.toMatchObject({
        response: { code: 'MEDIA_SECTION_MISMATCH' },
      });
      expect(audio.ingestBytes).not.toHaveBeenCalled();
    }
  });

  const report = (
    service: CandidateMediaReviewService,
    extra: Record<string, unknown> = {},
  ) =>
    service.reportFetchFailure(
      'cand-1',
      'song-audio',
      {
        expectedMediaReviewRevision: 1,
        downloadUrl: WATCH,
        reason: 'LOCAL_FETCH_FAILED',
        detail: 'yt-dlp: Video unavailable',
        ...extra,
      },
      actor,
    );

  it('stops waiting when the fetch tool says it could not bring the clip', async () => {
    const { service, candidates } = build(waiting(609));
    await report(service);
    const [filter, update] = writeOf(candidates);
    expect(filter.mediaReviewRevision).toBe(1);
    const [slot] = update.$set.mediaPlan;
    expect(slot.pendingFetch).toBeNull();
    expect(slot.failureReason).toBe('LOCAL_FETCH_FAILED');
    expect(slot.failureDetail).toBe('yt-dlp: Video unavailable');
    expect(slot.suggestions).toHaveLength(2);
    expect(update.$set.mediaReviewRevision).toBe(2);
    expect(update.$push.mediaEvents.action).toBe('media_fetch_failed');
  });

  it('ignores a report about a choice that is no longer waiting', async () => {
    for (const [current, extra] of [
      [candidate(), {}],
      [waiting(609), { downloadUrl: OTHER }],
    ] as const) {
      const { service, candidates } = build(current);
      await expect(report(service, extra)).rejects.toMatchObject({
        response: { code: 'MEDIA_FETCH_NOT_PENDING' },
      });
      expect(candidates.updateOne).not.toHaveBeenCalled();
    }
  });

  it('ignores a report made before the reviewer chose again', async () => {
    const { service, candidates } = build(waiting(609));
    await expect(
      report(service, { expectedMediaReviewRevision: 0 }),
    ).rejects.toMatchObject({
      response: { code: 'MEDIA_REVISION_CONFLICT' },
    });
    expect(candidates.updateOne).not.toHaveBeenCalled();
  });

  it('validates the fields the fetch tool sends', async () => {
    const errorsOf = async (dto: object) =>
      (await validate(dto)).map((error) => error.property);
    const attach = (sectionStartSeconds: unknown) =>
      plainToInstance(CandidateMediaAttachDto, {
        expectedMediaReviewRevision: '1',
        sectionStartSeconds,
      });
    expect(await errorsOf(attach('1995'))).toEqual([]);
    expect(attach('1995').sectionStartSeconds).toBe(1995);
    for (const bad of ['-1', '1.5', '3601', 'x']) {
      expect(await errorsOf(attach(bad))).toEqual(['sectionStartSeconds']);
    }
    const failure = plainToInstance(CandidateMediaFetchFailureDto, {
      expectedMediaReviewRevision: 1,
      downloadUrl: WATCH,
      reason: 'SOMETHING_ELSE',
      detail: 'x'.repeat(301),
    });
    expect((await errorsOf(failure)).sort()).toEqual(['detail', 'reason']);
  });
});

describe('CandidateMediaReviewService — YouTube game sounds', () => {
  const gameSound = (slot: Record<string, unknown>) => {
    const current = candidate(slot);
    current.authoring.audioIntent = {
      slotKey: 'song-audio',
      subject: 'Pave Low',
      cue: 'Pave Low inbound announcer Modern Warfare 2',
      sourceContext: 'Modern Warfare 2 multiplayer',
      youtubeSearch: true,
      gameTitle: 'Call of Duty',
    } as never;
    return current;
  };
  const pending = (startSeconds?: number) => ({
    pendingFetch: {
      provider: 'youtube',
      downloadUrl: WATCH,
      title: 't',
      ...(startSeconds === undefined ? {} : { startSeconds }),
      chosenBy: 'admin-1',
      chosenAt: '2026-12-12T10:00:00.000Z',
    },
  });
  const attach = (service: CandidateMediaReviewService) =>
    service.attachUpload(
      'cand-1',
      'song-audio',
      { expectedMediaReviewRevision: 1, derivedFromUrl: WATCH },
      mp3,
      actor,
    );

  it('cuts a short clip at the reviewer\'s second and approves it', async () => {
    const { service, candidates, trimmer, audioCheck } = build(
      gameSound(pending(73)),
    );
    await attach(service);
    expect(audioCheck.locateVocalStart).not.toHaveBeenCalled();
    expect(trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 73,
      durationSeconds: 8,
    });
    const [, update] = writeOf(candidates);
    expect(update.$set.mediaPlan[0].review).toMatchObject({
      status: 'approved',
    });
  });

  it('starts at the beginning without a second, and waits for a listen', async () => {
    const { service, candidates, trimmer, audioCheck } = build(
      gameSound(pending()),
    );
    await attach(service);
    // No singer to find in a game sound.
    expect(audioCheck.locateVocalStart).not.toHaveBeenCalled();
    expect(trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 0,
      durationSeconds: 8,
    });
    const [, update] = writeOf(candidates);
    expect(update.$set.mediaPlan[0].review?.status).not.toBe('approved');
  });
});

describe('CandidateMediaReviewService — a clip the engine chose by listening', () => {
  const heard = (over: Record<string, unknown> = {}) => ({
    failureReason: 'AWAITING_LOCAL_FETCH',
    pendingFetch: {
      provider: 'youtube',
      downloadUrl: WATCH,
      title: 't',
      startSeconds: 41.5,
      durationSeconds: 16.2,
      chosenBy: 'engine:listen',
      chosenAt: '2026-12-25T10:00:00.000Z',
      ...over,
    },
  });
  const titled = () => {
    const current = candidate(heard());
    (
      current.authoring.audioIntent as { avoidSungTitles?: string[] }
    ).avoidSungTitles = ['القناص'];
    return current;
  };
  const send = (service: CandidateMediaReviewService, section = 40) =>
    service.attachUpload(
      'cand-1',
      'song-audio',
      {
        expectedMediaReviewRevision: 1,
        derivedFromUrl: WATCH,
        sectionStartSeconds: section,
      },
      mp3,
      actor,
    );

  it('cuts exactly what was heard and leaves the approval to the owner', async () => {
    const { service, candidates, trimmer } = build(candidate(heard()));
    await send(service);
    expect(trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 1.5,
      durationSeconds: 16.2,
    });
    const [, update] = writeOf(candidates);
    const [slot] = update.$set.mediaPlan;
    expect(slot.review).toBeNull();
    expect(slot.provenance.clip).toEqual({
      startSeconds: 41.5,
      durationSeconds: 16.2,
    });
    expect(slot.suggestions).toHaveLength(2);
  });

  it('forgives the last moments of a recording, and no more', async () => {
    const near = build(candidate(heard()));
    near.trimmer.durationSeconds.mockResolvedValueOnce(17.2);
    await send(near.service);
    expect(near.trimmer.cutMp3).toHaveBeenCalledWith(mp3.buffer, {
      startSeconds: 1.5,
      durationSeconds: 15.7,
    });
    const far = build(candidate(heard()));
    far.trimmer.durationSeconds.mockResolvedValueOnce(12);
    await expect(send(far.service)).rejects.toMatchObject({
      response: { code: 'START_BEYOND_RECORDING' },
    });
  });

  it('hears the cut clip again when the title must not be sung', async () => {
    const { service, audioCheck, candidates } = build(titled());
    await send(service);
    expect(audioCheck.locateTitleFreeWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        audioBytes: Buffer.from('cut-clip'),
        titles: ['القناص'],
        previewSeconds: 16.2,
        windowSeconds: 16.2,
      }),
    );
    expect(writeOf(candidates)[1].$set.mediaPlan[0].asset.url).toBe(URL_MP3);
  });

  it.each([
    ['title-in-clip', 'SONG_TITLE_IN_CLIP'],
    ['unchecked', 'VOCALS_NOT_LOCATED'],
  ])('gives the slot back when that clip is %s', async (status, reason) => {
    const { service, audio, audioCheck, candidates } = build(titled());
    audioCheck.locateTitleFreeWindow.mockResolvedValueOnce({
      status,
    } as never);
    await expect(send(service)).rejects.toMatchObject({
      response: { code: reason },
    });
    expect(audio.ingestBytes).not.toHaveBeenCalled();
    const [slot] = writeOf(candidates)[1].$set.mediaPlan;
    expect(slot.pendingFetch).toBeNull();
    expect(slot.failureReason).toBe(reason);
  });

  it('does not question a window a person timed', async () => {
    const current = titled();
    (
      current.mediaPlan[0] as unknown as { pendingFetch: { chosenBy: string } }
    ).pendingFetch.chosenBy = 'admin-1';
    const { service, audioCheck, candidates } = build(current);
    await send(service);
    expect(audioCheck.locateTitleFreeWindow).not.toHaveBeenCalled();
    expect(writeOf(candidates)[1].$set.mediaPlan[0].review).toMatchObject({
      status: 'approved',
    });
  });
});

describe('CandidateMediaReviewService — moving a clip', () => {
  const filled = (over: Record<string, unknown> = {}) =>
    candidate({
      status: 'resolved',
      failureReason: null,
      asset: { url: URL_MP3 },
      review: { status: 'approved', assetUrl: URL_MP3 },
      ...over,
    });
  const move = (
    service: CandidateMediaReviewService,
    dto: Record<string, unknown>,
  ) =>
    service.attachSuggestion(
      'cand-1',
      'song-audio',
      { expectedMediaReviewRevision: 1, downloadUrl: WATCH, ...dto },
      actor,
    );

  it('asks for the new window and withdraws the old approval', async () => {
    const { service, candidates } = build(filled());
    await move(service, { startSeconds: 40.5, durationSeconds: 17 });
    const [slot] = writeOf(candidates)[1].$set.mediaPlan;
    expect(slot.pendingFetch).toMatchObject({
      startSeconds: 40.5,
      durationSeconds: 17,
      chosenBy: 'admin-1',
    });
    // The clip there stays playable until the new one lands.
    expect(slot.asset.url).toBe(URL_MP3);
    expect(slot.review).toBeNull();
  });

  it('lists a filled slot that waits for another cut', async () => {
    const { service } = build(
      filled({
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: WATCH,
          title: 't',
          startSeconds: 40.5,
          durationSeconds: 17,
          chosenBy: 'admin-1',
          chosenAt: '2026-12-25T10:00:00.000Z',
        },
      }),
    );
    await expect(service.pendingFetches()).resolves.toEqual([
      expect.objectContaining({ startSeconds: 40.5, durationSeconds: 17 }),
    ]);
  });

  it('refuses an end without a start, and a clip shorter than the game plays', async () => {
    const { service, candidates } = build(filled());
    await expect(move(service, { durationSeconds: 17 })).rejects.toMatchObject({
      response: { code: 'CLIP_START_REQUIRED' },
    });
    await expect(
      move(service, { startSeconds: 3, durationSeconds: 9 }),
    ).rejects.toMatchObject({ response: { code: 'CLIP_TOO_SHORT' } });
    expect(candidates.updateOne).not.toHaveBeenCalled();
  });

  it('takes times to a tenth of a second, within reason', async () => {
    const errorsOf = async (over: object) =>
      (
        await validate(
          plainToInstance(CandidateMediaSuggestionDto, {
            expectedMediaReviewRevision: 1,
            downloadUrl: WATCH,
            ...over,
          }),
        )
      ).map((error) => error.property);
    await expect(
      errorsOf({ startSeconds: 40.5, durationSeconds: 16.2 }),
    ).resolves.toEqual([]);
    await expect(errorsOf({ startSeconds: 40.55 })).resolves.toEqual([
      'startSeconds',
    ]);
    for (const durationSeconds of [0.5, 31, 4.25]) {
      await expect(
        errorsOf({ startSeconds: 1, durationSeconds }),
      ).resolves.toEqual(['durationSeconds']);
    }
  });
});

describe('CandidateMediaReviewService — the fetch service as the uploader', () => {
  const pending = (over: Record<string, unknown> = {}) => ({
    pendingFetch: {
      provider: 'youtube',
      downloadUrl: WATCH,
      title: 't',
      startSeconds: 42,
      chosenBy: 'admin-7',
      chosenAt: '2026-12-25T10:00:00.000Z',
      ...over,
    },
  });
  const send = (
    service: CandidateMediaReviewService,
    derivedFromUrl?: string,
  ) =>
    service.attachUpload(
      'cand-1',
      'song-audio',
      { expectedMediaReviewRevision: 1, derivedFromUrl },
      mp3,
      MEDIA_FETCH_ACTOR,
    );

  it('fills only the slot that asked for that recording', async () => {
    for (const [slot, url] of [
      [{}, WATCH],
      [pending(), OTHER],
      [pending(), undefined],
    ] as const) {
      const { service, audio } = build(candidate(slot));
      await expect(send(service, url)).rejects.toMatchObject({
        response: { code: 'MEDIA_FETCH_NOT_PENDING' },
      });
      expect(audio.ingestBytes).not.toHaveBeenCalled();
    }
  });

  it('records the approval as the person who chose the start', async () => {
    const { service, candidates } = build(candidate(pending()));
    await send(service, WATCH);
    expect(writeOf(candidates)[1].$set.mediaPlan[0].review).toMatchObject({
      status: 'approved',
      actorId: 'admin-7',
    });
  });

  it('approves nothing the engine chose', async () => {
    const { service, candidates } = build(
      candidate(pending({ durationSeconds: 16, chosenBy: 'engine:listen' })),
    );
    await send(service, WATCH);
    expect(writeOf(candidates)[1].$set.mediaPlan[0].review).toBeNull();
  });
});
