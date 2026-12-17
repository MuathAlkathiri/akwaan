import 'reflect-metadata';
import {
  CandidatePreparedClip,
  MAX_PREPARED_CLIPS,
  withPreparedClip,
} from '../domain/candidate-media-plan';
import { CandidateMediaReviewService } from './candidate-media-review.service';

const actor = { id: 'admin-1', email: 'admin@example.test' } as never;
const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;
const V = [
  'aaaaaaaaaa1',
  'bbbbbbbbbb2',
  'cccccccccc3',
  'dddddddddd4',
  'eeeeeeeeee5',
];
const URL_MP3 = `/uploads/world-content/content-items/engine-${'c'.repeat(64)}.mp3`;
const SLOT = 'song-audio';

const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    select: () => query,
    sort: () => query,
    limit: () => query,
    exec: async () => value,
  };
  return query;
};

const suggestion = (id: string, durationSeconds?: number) => ({
  provider: 'youtube',
  title: `title ${id}`,
  downloadUrl: yt(id),
  pageUrl: yt(id),
  width: 0,
  height: 0,
  licenceNote: 'YouTube video',
  mediaType: 'audio',
  ...(durationSeconds !== undefined ? { durationSeconds } : {}),
});

const voiceIntent = {
  slotKey: SLOT,
  subject: 'Kratos voice line',
  subjectAr: 'صوت كريتوس',
  cue: 'voice line',
  sourceContext: 'God of War',
  youtubeSearch: true,
};

const clip = (
  videoId: string,
  rank: number,
  extra: Partial<CandidatePreparedClip> = {},
): CandidatePreparedClip => ({
  videoId,
  downloadUrl: yt(videoId),
  rank,
  startSeconds: 12.4,
  seconds: 8,
  audioUrl: `/uploads/clip-${videoId}.mp3`,
  asset: { url: `/uploads/clip-${videoId}.mp3`, mimetype: 'audio/mpeg' },
  provenance: { acquisition: 'retrieve', provider: 'youtube' },
  rights: { status: 'UNKNOWN', source: 'unrecorded' },
  preparedAt: '2026-12-18T10:00:00.000Z',
  ...extra,
});

const candidate = (
  slot: Record<string, unknown> = {},
  top: Record<string, unknown> = {},
) => ({
  candidateId: 'cand-1',
  jobId: 'job-1',
  status: 'awaiting_review',
  reviewStatus: 'pending',
  reviewRevision: 3,
  publishedContentItemId: null,
  draft: { prompt: { ar: 'من صاحب هذا الصوت؟' } },
  authoring: { audioIntent: voiceIntent },
  mediaPlan: [
    {
      slotKey: SLOT,
      purpose: 'gameplay',
      required: true,
      status: 'planned',
      failureReason: 'AUDIO_PICK_REQUIRED',
      suggestions: V.map((id, index) => suggestion(id, 100 + index)),
      ...slot,
    },
  ],
  mediaReviewRevision: 4,
  ...top,
});

const build = (
  current: unknown = candidate(),
  options: {
    durationSeconds?: number;
    list?: unknown[];
    matchedCount?: number;
    audioCheck?: unknown;
  } = {},
) => {
  const candidates = {
    findOne: jest.fn(() => chain(current)),
    find: jest.fn(() => chain(options.list ?? [current])),
    updateOne: jest.fn(() => chain({ matchedCount: options.matchedCount ?? 1 })),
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
    isAvailable: () => true,
    durationSeconds: jest.fn(async () => options.durationSeconds ?? 8),
    cutMp3: jest.fn(),
  };
  const detail = jest.fn(async () => ({ id: 'presented' }));
  const service = new CandidateMediaReviewService(
    candidates as never,
    jobs as never,
    { ingestBytes: jest.fn(), ingestRemote: jest.fn() } as never,
    { detail, modalityLookup: jest.fn(() => () => undefined) } as never,
    undefined,
    audio as never,
    undefined,
    trimmer as never,
    options.audioCheck as never,
  );
  return { service, candidates, audio, trimmer, detail };
};

const writeOf = (candidates: { updateOne: jest.Mock }) =>
  candidates.updateOne.mock.calls[0] as unknown as [
    Record<string, unknown>,
    { $set: Record<string, any>; $push: Record<string, any> },
  ];

const mp3 = {
  originalname: 'clip.mp3',
  mimetype: 'audio/mpeg',
  size: 9,
  buffer: Buffer.from('ID3-bytes'),
};

const upload = (extra: Record<string, unknown> = {}) => ({
  expectedMediaReviewRevision: 4,
  derivedFromUrl: yt(V[1]),
  startSeconds: 12.4,
  seconds: 8,
  rank: 1,
  transcript: 'Boy!',
  ...extra,
});

describe('withPreparedClip', () => {
  it('keeps the best three by rank and replaces a clip of the same video', () => {
    expect(MAX_PREPARED_CLIPS).toBe(3);
    let clips = withPreparedClip(null, clip(V[3], 3));
    clips = withPreparedClip(clips, clip(V[0], 0));
    clips = withPreparedClip(clips, clip(V[2], 2));
    clips = withPreparedClip(clips, clip(V[1], 1));
    expect(clips.map((entry) => entry.videoId)).toEqual([V[0], V[1], V[2]]);
    const replaced = withPreparedClip(
      clips,
      clip(V[1], 1, { startSeconds: 40 }),
    );
    expect(replaced).toHaveLength(3);
    expect(replaced[1].startSeconds).toBe(40);
  });
});

describe('CandidateMediaReviewService — pending voice preparations', () => {
  it('lists a voice slot with its first three YouTube results', async () => {
    const { service } = build();
    await expect(service.pendingVoicePreparations()).resolves.toEqual([
      {
        candidateId: 'cand-1',
        jobId: 'job-1',
        slotKey: SLOT,
        title: 'صوت كريتوس',
        expectedMediaReviewRevision: 4,
        videos: V.slice(0, 3).map((id, index) => ({
          videoId: id,
          downloadUrl: yt(id),
          title: `title ${id}`,
          seconds: 100 + index,
        })),
      },
    ]);
  });

  it.each([
    [
      'a slot the owner chose a result for',
      candidate({
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: yt(V[0]),
          title: 't',
          chosenBy: 'admin-1',
          chosenAt: '2026-12-18T10:00:00.000Z',
        },
      }),
    ],
    ['a slot with an asset', candidate({ asset: { url: URL_MP3 } })],
    [
      'a finished slot',
      candidate({
        preparation: { finishedAt: '2026-12-18T10:00:00.000Z', notes: [] },
      }),
    ],
    [
      'a non-voice slot',
      candidate(
        {},
        {
          authoring: {
            audioIntent: {
              ...voiceIntent,
              subject: 'Boss theme',
              subjectAr: 'موسيقى',
              cue: 'boss theme music',
            },
          },
        },
      ),
    ],
    ['an approved candidate', candidate({}, { reviewStatus: 'approved' })],
    ['a slot with no YouTube results', candidate({ suggestions: [] })],
    [
      'a candidate in a non-reviewable status',
      candidate({}, { status: 'generated' }),
    ],
  ])('leaves out %s', async (_label, current) => {
    const { service } = build(current);
    await expect(service.pendingVoicePreparations()).resolves.toEqual([]);
  });

  it('asks the store for open candidates only, at most 200', async () => {
    const { service, candidates } = build();
    await service.pendingVoicePreparations();
    const [filter] = candidates.find.mock.calls[0] as unknown as [
      Record<string, unknown>,
    ];
    expect(filter).toMatchObject({
      mediaPlan: {
        $elemMatch: {
          'suggestions.provider': 'youtube',
          'asset.url': { $exists: false },
          'pendingFetch.downloadUrl': { $exists: false },
          'preparation.finishedAt': { $exists: false },
        },
      },
      'authoring.audioIntent.youtubeSearch': true,
      status: { $in: ['awaiting_review', 'fact_blocked', 'screened_pass'] },
      publishedContentItemId: null,
      reviewStatus: { $nin: ['approved', 'rejected'] },
    });
  });

  it('reads past a full window of non-voice slots, newest first', async () => {
    const music = {
      authoring: {
        audioIntent: {
          ...voiceIntent,
          subject: 'Boss theme',
          subjectAr: 'موسيقى',
          cue: 'boss theme music',
        },
      },
    };
    // Newest first: 250 music candidates, then the one voice candidate.
    const store = [
      ...Array.from({ length: 250 }, (_unused, index) => ({
        ...candidate({}, music),
        _id: 1000 - index,
        candidateId: `m-${index}`,
      })),
      { ...candidate(), _id: 1, candidateId: 'voice-1' },
    ];
    const sorts: unknown[] = [];
    const candidates = {
      find: jest.fn((filter: { _id?: { $lt: number } }) => {
        let limit = Infinity;
        const query = {
          lean: () => query,
          select: () => query,
          sort: (order: unknown) => {
            sorts.push(order);
            return query;
          },
          limit: (count: number) => {
            limit = count;
            return query;
          },
          exec: async () =>
            store
              .filter((entry) =>
                filter._id ? entry._id < filter._id.$lt : true,
              )
              .slice(0, limit),
        };
        return query;
      }),
    };
    const service = new CandidateMediaReviewService(
      candidates as never,
      {} as never,
      {} as never,
      {} as never,
    );
    const pending = await service.pendingVoicePreparations();
    expect(pending.map((entry) => entry.candidateId)).toEqual(['voice-1']);
    expect(sorts.every((order) => JSON.stringify(order) === '{"_id":-1}')).toBe(
      true,
    );
  });
});

describe('CandidateMediaReviewService — prepared clip upload', () => {
  it('stores the clip on the slot without moving the media revision', async () => {
    const { service, candidates, audio, detail } = build();
    await expect(
      service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor),
    ).resolves.toEqual({ id: 'presented' });
    expect(detail).toHaveBeenCalledWith('cand-1');
    expect(audio.ingestBytes).toHaveBeenCalledWith(mp3.buffer);
    const [filter, update] = writeOf(candidates);
    expect(filter.mediaReviewRevision).toBe(4);
    expect(update.$set.mediaReviewRevision ?? 4).toBe(4);
    expect(
      Object.keys(update.$set).some((key) => key.startsWith('draft')),
    ).toBe(false);
    const [slot] = update.$set.mediaPlan;
    expect(slot.asset).toBeUndefined();
    expect(slot.suggestions).toHaveLength(5);
    expect(slot.preparedClips).toEqual([
      expect.objectContaining({
        videoId: V[1],
        downloadUrl: yt(V[1]),
        rank: 1,
        startSeconds: 12.4,
        seconds: 8,
        transcript: 'Boy!',
        audioUrl: URL_MP3,
        asset: expect.objectContaining({ url: URL_MP3 }),
        provenance: expect.objectContaining({
          provider: 'youtube',
          sourceUrl: yt(V[1]),
          actorId: 'admin-1',
        }),
        rights: expect.objectContaining({ status: 'UNKNOWN' }),
      }),
    ]);
    expect(update.$push.mediaEvents).toMatchObject({
      action: 'media_clip_prepared',
      mediaReviewRevision: 4,
    });
  });

  it('refuses a slot that already has an asset', async () => {
    const { service, candidates } = build(
      candidate({ asset: { url: URL_MP3 } }),
    );
    await expect(
      service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor),
    ).rejects.toMatchObject({
      status: 409,
      response: expect.objectContaining({ code: 'MEDIA_SLOT_ALREADY_FILLED' }),
    });
    expect(candidates.updateOne).not.toHaveBeenCalled();
  });

  it('refuses a slot the owner already chose a result for', async () => {
    const { service, candidates } = build(
      candidate({
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: yt(V[0]),
          title: 't',
          chosenBy: 'admin-1',
          chosenAt: '2026-12-18T10:00:00.000Z',
        },
      }),
    );
    await expect(
      service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor),
    ).rejects.toMatchObject({
      status: 409,
      response: expect.objectContaining({ code: 'MEDIA_FETCH_PENDING' }),
    });
    expect(candidates.updateOne).not.toHaveBeenCalled();
  });

  it('refuses when the revision moved between the read and the write', async () => {
    const { service } = build(candidate(), { matchedCount: 0 });
    await expect(
      service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor),
    ).rejects.toMatchObject({
      status: 409,
      response: expect.objectContaining({ code: 'MEDIA_REVISION_CONFLICT' }),
    });
  });

  it('stores the voice verdict when the check is on', async () => {
    const audioCheck = {
      isVoiceClipCheckEnabled: () => true,
      checkVoiceClip: jest.fn(async () => ({
        status: 'checked',
        voiceOk: false,
        note: 'موسيقى فقط',
      })),
    };
    const { service, candidates } = build(candidate(), { audioCheck });
    await service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor);
    expect(audioCheck.checkVoiceClip).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        reservationKey: `cand-1:${SLOT}:prep:${V[1]}`,
        audioBytes: mp3.buffer,
      }),
    );
    const [, update] = writeOf(candidates);
    expect(update.$set.mediaPlan[0].preparedClips[0]).toMatchObject({
      voiceOk: false,
      checkNote: 'موسيقى فقط',
    });
  });

  it('does not ask while the switch is off', async () => {
    const audioCheck = {
      isVoiceClipCheckEnabled: () => false,
      checkVoiceClip: jest.fn(),
    };
    const { service, candidates } = build(candidate(), { audioCheck });
    await service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor);
    expect(audioCheck.checkVoiceClip).not.toHaveBeenCalled();
    const [, update] = writeOf(candidates);
    expect(update.$set.mediaPlan[0].preparedClips[0]).not.toHaveProperty(
      'voiceOk',
    );
  });

  it('stores the clip without a verdict when the check throws', async () => {
    const audioCheck = {
      isVoiceClipCheckEnabled: () => true,
      checkVoiceClip: jest.fn(async () => {
        throw new Error('boom');
      }),
    };
    const { service, candidates } = build(candidate(), { audioCheck });
    await service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor);
    const [, update] = writeOf(candidates);
    expect(update.$set.mediaPlan[0].preparedClips[0]).not.toHaveProperty(
      'voiceOk',
    );
  });

  it('refuses a stale revision', async () => {
    const { service, candidates } = build();
    await expect(
      service.attachPreparedClip(
        'cand-1',
        SLOT,
        upload({ expectedMediaReviewRevision: 3 }),
        mp3,
        actor,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(candidates.updateOne).not.toHaveBeenCalled();
  });

  it('refuses a source the slot never offered', async () => {
    const { service } = build();
    await expect(
      service.attachPreparedClip(
        'cand-1',
        SLOT,
        upload({ derivedFromUrl: yt('zzzzzzzzzz9') }),
        mp3,
        actor,
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('refuses a clip longer than 12 s', async () => {
    const { service } = build(candidate(), { durationSeconds: 30 });
    await expect(
      service.attachPreparedClip('cand-1', SLOT, upload(), mp3, actor),
    ).rejects.toMatchObject({
      status: 422,
      response: expect.objectContaining({ code: 'PREPARED_CLIP_TOO_LONG' }),
    });
  });

  it('accepts MP3 only', async () => {
    const { service } = build();
    await expect(
      service.attachPreparedClip(
        'cand-1',
        SLOT,
        upload(),
        { ...mp3, mimetype: 'audio/wav' },
        actor,
      ),
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe('CandidateMediaReviewService — finishing preparation', () => {
  it('records the notes without moving the media revision', async () => {
    const { service, candidates } = build();
    await service.finishVoicePreparation(
      'cand-1',
      SLOT,
      {
        expectedMediaReviewRevision: 4,
        notes: [{ videoId: V[2], note: 'ما لقيت كلام' }],
      },
      actor,
    );
    const [filter, update] = writeOf(candidates);
    expect(filter.mediaReviewRevision).toBe(4);
    expect(update.$set.mediaReviewRevision ?? 4).toBe(4);
    const [slot] = update.$set.mediaPlan;
    expect(slot.preparation).toEqual({
      finishedAt: expect.any(String),
      notes: [{ videoId: V[2], note: 'ما لقيت كلام' }],
    });
    expect(update.$push.mediaEvents.action).toBe('media_preparation_finished');
  });
});

describe('CandidateMediaReviewService — choosing a prepared clip', () => {
  const prepared = () =>
    candidate({ preparedClips: [clip(V[0], 0), clip(V[1], 1)] });

  it('attaches the clip, approves it and writes the draft field', async () => {
    const { service, candidates, audio } = build(prepared());
    await service.choosePreparedClip(
      'cand-1',
      SLOT,
      { expectedMediaReviewRevision: 4, audioUrl: `/uploads/clip-${V[1]}.mp3` },
      actor,
    );
    expect(audio.ingestBytes).not.toHaveBeenCalled();
    const [filter, update] = writeOf(candidates);
    expect(filter.reviewRevision).toBe(3);
    expect(update.$set['draft.media']).toEqual({
      type: 'audio',
      assets: [{ url: `/uploads/clip-${V[1]}.mp3` }],
    });
    expect(update.$set.mediaReviewRevision).toBe(6);
    const [slot] = update.$set.mediaPlan;
    expect(slot.asset.url).toBe(`/uploads/clip-${V[1]}.mp3`);
    expect(slot.review).toMatchObject({
      status: 'approved',
      explanation: 'Prepared clip from 12.4s, chosen in voice review',
    });
    expect(slot.provenance).toMatchObject({
      actorId: 'admin-1',
      licenceNote:
        'YouTube video; rights not cleared (advisory, D-012) · prepared from 12.4s, 8s',
    });
    expect(slot.suggestions).toHaveLength(5);
    expect(slot.preparedClips).toHaveLength(2);
    expect(update.$push.mediaEvents).toMatchObject({
      action: 'media_attached',
      details: expect.objectContaining({ source: 'prepared-clip' }),
    });
  });

  it('refuses an audio URL that is not a prepared clip of the slot', async () => {
    const { service, candidates } = build(prepared());
    await expect(
      service.choosePreparedClip(
        'cand-1',
        SLOT,
        { expectedMediaReviewRevision: 4, audioUrl: '/uploads/other.mp3' },
        actor,
      ),
    ).rejects.toMatchObject({
      status: 400,
      response: expect.objectContaining({ code: 'PREPARED_CLIP_UNKNOWN' }),
    });
    expect(candidates.updateOne).not.toHaveBeenCalled();
  });
});
