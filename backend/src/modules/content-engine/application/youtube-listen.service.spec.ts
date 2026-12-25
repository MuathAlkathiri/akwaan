import {
  listenBriefOf,
  parseRecordingTime,
  YoutubeListenService,
  type YoutubeListenInput,
} from './youtube-listen.service';

const watch = (id: string) => `https://www.youtube.com/watch?v=${id}`;
const FIRST = watch('officialoff');
const SECOND = watch('fanfanfanfa');

const build = (
  over: Record<string, string> = {},
  budget: Record<string, unknown> | null = {
    reserve: jest.fn(async () => undefined),
    settle: jest.fn(async () => undefined),
  },
  priced = true,
) => {
  const config = {
    get: (key: string) =>
      ({
        CONTENT_ENGINE_ENABLED: 'true',
        ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
        ENGINE_YOUTUBE_LISTEN_API_KEY: 'test-key',
        ...over,
      })[key],
  };
  const service = new YoutubeListenService(
    config as never,
    (budget ?? undefined) as never,
    { has: () => priced } as never,
  );
  service.pause = async () => undefined;
  return {
    service,
    budget: budget as { reserve: jest.Mock; settle: jest.Mock },
  };
};

const answer = (over: Record<string, unknown> = {}) => ({
  video: 1,
  start: '00:42.0',
  end: '00:58.0',
  words: 'يا طير',
  is_original: true,
  confidence: 0.9,
  ...over,
});

const replyWith = (body: unknown, usage: unknown = undefined) =>
  jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }],
      usageMetadata: usage,
    }),
  }));

const input = (over: Partial<YoutubeListenInput> = {}): YoutubeListenInput => ({
  jobId: 'job-1',
  reservationKey: 'cand-1:song-audio',
  recordings: [
    { downloadUrl: FIRST, title: 'one', durationSeconds: 240 },
    { downloadUrl: SECOND, title: 'two', durationSeconds: 200 },
  ],
  brief: { want: 'the song', minSeconds: 15, maxSeconds: 19, kind: 'opening' },
  ...over,
});

const listen = async (
  body: unknown,
  over: Partial<YoutubeListenInput> = {},
) => {
  const { service } = build();
  service.fetchOverride = replyWith(body) as never;
  return service.listen(input(over));
};

describe('YoutubeListenService', () => {
  it('is off without its own key, and never borrows the shared one', () => {
    expect(build().service.isAvailable()).toBe(true);
    expect(
      build({
        ENGINE_YOUTUBE_LISTEN_API_KEY: '',
        GEMINI_API_KEY: 'shared',
      }).service.isAvailable(),
    ).toBe(false);
    expect(
      build({ ENGINE_MEDIA_ENRICHMENT_ENABLED: 'false' }).service.isAvailable(),
    ).toBe(false);
  });

  it('sends the recordings by link, bounded and small', async () => {
    const { service } = build();
    const fetchMock = replyWith(answer());
    service.fetchOverride = fetchMock as never;
    await service.listen(
      input({
        recordings: [
          { downloadUrl: FIRST, title: 'one', durationSeconds: 240 },
          { downloadUrl: SECOND, title: 'tarab', durationSeconds: 2400 },
        ],
      }),
    );
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      { body: string; headers: Record<string, string> },
    ];
    expect(url).toContain('/models/gemini-3.8-flash:generateContent');
    expect(url).not.toContain('test-key');
    expect(init.headers['x-goog-api-key']).toBe('test-key');
    const body = JSON.parse(init.body) as {
      contents: { parts: Record<string, unknown>[] }[];
      generationConfig: Record<string, unknown>;
    };
    const videos = body.contents[0].parts.filter((part) => part.fileData);
    expect(videos).toEqual([
      {
        fileData: { fileUri: FIRST },
        videoMetadata: { startOffset: '0s', endOffset: '240s', fps: 0.1 },
      },
      {
        fileData: { fileUri: SECOND },
        videoMetadata: { startOffset: '0s', endOffset: '900s', fps: 0.1 },
      },
    ]);
    expect(body.generationConfig.mediaResolution).toBe('MEDIA_RESOLUTION_LOW');
  });

  it('starts half a second early and lets the line finish', async () => {
    await expect(listen(answer())).resolves.toMatchObject({
      status: 'chosen',
      downloadUrl: FIRST,
      startSeconds: 41.5,
      // 16 s of singing, half a second before it and 0.7 after it.
      durationSeconds: 17.2,
    });
  });

  it('never starts before the recording does', async () => {
    await expect(
      listen(answer({ start: '00:00.2', end: '00:15.2' })),
    ).resolves.toMatchObject({ status: 'chosen', startSeconds: 0 });
  });

  it('gives an opening its full length, and never more than its ceiling', async () => {
    await expect(listen(answer({ end: '00:50.0' }))).resolves.toMatchObject({
      status: 'chosen',
      durationSeconds: 15,
    });
    await expect(listen(answer({ end: '01:10.0' }))).resolves.toMatchObject({
      status: 'chosen',
      durationSeconds: 19,
    });
  });

  it.each([
    ['another video', { video: 3 }],
    ['no video', { video: 0 }],
    ['a time it was not asked in', { start: '42' }],
    ['an end before the start', { end: '00:10.0' }],
    ['a time past the recording', { start: '05:00.0', end: '05:15.0' }],
    [
      'a clip that runs off the recording',
      { start: '03:50.0', end: '03:59.0' },
    ],
    ['a guess', { confidence: 0.4 }],
    ['no confidence', { confidence: undefined }],
    ['no words for a song', { words: ' ' }],
  ])('does not use %s', async (_name, over) => {
    await expect(listen(answer(over))).resolves.toEqual({ status: 'unsure' });
  });

  it('says when no recording is the original', async () => {
    await expect(listen(answer({ is_original: false }))).resolves.toEqual({
      status: 'not-original',
    });
  });

  it('refuses a clip whose words sing the title', async () => {
    await expect(
      listen(answer({ words: 'وين الأماكن كلها مشتاقة لك' }), {
        avoidTitles: ['الاماكن'],
      }),
    ).resolves.toEqual({ status: 'unsure' });
  });

  it('keeps a line inside its own length, whatever the model says', async () => {
    const line = {
      brief: {
        want: 'a line',
        minSeconds: 1,
        maxSeconds: 8,
        kind: 'line' as const,
      },
    };
    await expect(
      listen(answer({ start: '00:10.0', end: '00:14.0' }), line),
    ).resolves.toMatchObject({
      status: 'chosen',
      startSeconds: 9.5,
      durationSeconds: 5.2,
    });
    for (const end of ['00:30.0', '00:10.4']) {
      await expect(
        listen(answer({ start: '00:10.0', end }), line),
      ).resolves.toEqual({ status: 'unsure' });
    }
  });

  it('pays through the job budget and settles what was used', async () => {
    const { service, budget } = build();
    service.fetchOverride = replyWith(answer(), {
      promptTokenCount: 14_000,
      candidatesTokenCount: 90,
      thoughtsTokenCount: 700,
    }) as never;
    await service.listen(input());
    const [[reserved]] = budget.reserve.mock.calls as [
      [{ expected: { promptTokens: number } }],
    ];
    expect(reserved).toMatchObject({
      jobId: 'job-1',
      stage: 'media_audio',
      provider: 'gemini',
      model: 'gemini-3.8-flash',
    });
    expect(reserved.expected.promptTokens).toBeGreaterThan(440 * 32);
    expect(budget.settle).toHaveBeenCalledWith(
      expect.objectContaining({
        usage: {
          promptTokens: 14_000,
          completionTokens: 90,
          reasoningTokens: 700,
        },
      }),
    );
  });

  it('sends nothing it cannot pay for', async () => {
    const refused = {
      reserve: jest.fn(async () => {
        throw new Error('cap');
      }),
      settle: jest.fn(),
    };
    for (const [{ service }, over] of [
      [build({}, refused), {}],
      [build({}, undefined, false), {}],
      [build({}, null), {}],
      [build(), { jobId: undefined }],
    ] as const) {
      const fetchMock = replyWith(answer());
      service.fetchOverride = fetchMock as never;
      await expect(service.listen(input(over))).resolves.toEqual({
        status: 'unheard',
      });
      expect(fetchMock).not.toHaveBeenCalled();
    }
  });

  it('asks once more when Google is busy, then gives up without a charge', async () => {
    const { service, budget } = build();
    const busy = jest.fn(async () => ({ ok: false, status: 503 }));
    service.fetchOverride = busy as never;
    await expect(service.listen(input())).resolves.toEqual({
      status: 'unheard',
    });
    expect(busy).toHaveBeenCalledTimes(2);
    expect(budget.settle).toHaveBeenCalledWith(
      expect.objectContaining({ providerRejected: true }),
    );
  });

  it('leaves out a recording it cannot bound or did not come from YouTube', async () => {
    const { service } = build();
    const fetchMock = replyWith(answer());
    service.fetchOverride = fetchMock as never;
    await expect(
      service.listen(
        input({
          recordings: [
            { downloadUrl: FIRST, title: 'live' },
            {
              downloadUrl: 'https://example.com/a.mp3',
              title: 'x',
              durationSeconds: 100,
            },
          ],
        }),
      ),
    ).resolves.toEqual({ status: 'unheard' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('parseRecordingTime', () => {
  it.each([
    ['00:42.5', 42.5],
    ['12:05', 725],
    ['1:02:03.4', 3723.4],
  ])('reads %s', (text, seconds) => {
    expect(parseRecordingTime(text)).toBeCloseTo(seconds);
  });
  it.each(['42.5', '1:75', 'x', '', null, 42])('refuses %p', (text) => {
    expect(parseRecordingTime(text)).toBeNull();
  });
});

describe('listenBriefOf', () => {
  const base = {
    slotKey: 'a',
    subject: 'Song - Singer',
    cue: 'the chorus',
    sourceContext: 'context',
  };
  it('gives each challenge its own length', () => {
    expect(
      listenBriefOf({ ...base, songPreview: true, openingClipSeconds: 15 }),
    ).toMatchObject({ kind: 'opening', minSeconds: 15, maxSeconds: 19 });
    expect(listenBriefOf({ ...base, songPreview: true })).toMatchObject({
      kind: 'line',
      minSeconds: 3,
      maxSeconds: 8,
    });
    expect(listenBriefOf({ ...base, youtubeSearch: true })).toMatchObject({
      kind: 'sound',
      minSeconds: 1,
      maxSeconds: 8,
    });
  });
  it('tells the model which titles must not be sung', () => {
    expect(
      listenBriefOf({
        ...base,
        songPreview: true,
        openingClipSeconds: 15,
        avoidSungTitles: ['الأماكن'],
      }).want,
    ).toContain('الأماكن');
  });
});
