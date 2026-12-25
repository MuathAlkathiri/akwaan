import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { clearYoutubeLead } from '../infrastructure/youtube-song-search.provider';

const authoring = {
  assignedSlot: { familyKey: 'first-note', evidenceType: 'audio' },
  audioIntent: {
    slotKey: 'song-audio',
    subject: 'Al Qannas - Spacetoon',
    subjectAr: 'شارة القناص - سبيستون',
    cue: 'the opening of the song',
    sourceContext: 'cartoon theme',
    songPreview: true,
    openingClipSeconds: 15,
  },
};

const slot = (over: Partial<CandidateMediaSlot> = {}): CandidateMediaSlot => ({
  slotKey: 'song-audio',
  purpose: 'gameplay',
  required: true,
  status: 'planned',
  ...over,
});

const build = (videos: unknown[] | Error, storeSongs: unknown[] = []) => {
  const youtube = {
    search: jest.fn(async () => {
      if (videos instanceof Error) throw videos;
      return videos;
    }),
  };
  const songPreviews = {
    searchSongs: jest.fn(async () => storeSongs),
    fetchPreviewBytes: jest.fn(),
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
    { isAvailable: () => false } as never,
    { ingestBytes: jest.fn() } as never,
    songPreviews as never,
    { isAvailable: () => true, toMp3: jest.fn(), cutMp3: jest.fn() } as never,
    youtube as never,
  );
  return { service, youtube, songPreviews };
};

const enrich = (
  service: CandidateMediaEnrichmentService,
  mediaPlan: CandidateMediaSlot[] = [slot()],
) =>
  service.enrich({
    mechanicKey: 'first-note',
    scopeKey: 'zaman-al-tayyibin',
    authoring,
    mediaPlan,
    check: {
      jobId: 'job-1',
      candidateId: 'cand-1',
      question: 'q',
      acceptedAnswers: [],
    },
  });

describe('CandidateMediaEnrichmentService — YouTube suggestions', () => {
  it('offers YouTube results when the store has no recording', async () => {
    const { service, youtube } = build([
      { id: 'fanfanfanfa', title: 'القناص', channel: 'fan', seconds: 100 },
      {
        id: 'officialoff',
        title: 'شارة القناص',
        channel: 'Spacetoon',
        seconds: 95,
      },
      {
        id: 'officialtwo',
        title: 'شارة القناص كاملة',
        channel: 'Spacetoon',
        seconds: 110,
      },
    ]);
    const outcome = await enrich(service);

    expect(youtube.search).toHaveBeenCalledWith('شارة القناص سبيستون', 8);
    expect(outcome.resolved).toEqual([]);
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.status).toBe('planned');
    expect(waiting.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(waiting.suggestions).toEqual([
      expect.objectContaining({
        provider: 'youtube',
        mediaType: 'audio',
        title: 'شارة القناص · Spacetoon',
        downloadUrl: 'https://www.youtube.com/watch?v=officialoff',
        durationSeconds: 95,
      }),
      expect.objectContaining({
        downloadUrl: 'https://www.youtube.com/watch?v=officialtwo',
      }),
      expect.objectContaining({
        downloadUrl: 'https://www.youtube.com/watch?v=fanfanfanfa',
      }),
    ]);
    expect(waiting.pendingFetch).toBeUndefined();
  });

  it('picks the clip that clearly leads, as the owner would, and keeps the list', async () => {
    const { service } = build([
      { id: 'fanfanfanfa', title: 'القناص', channel: 'fan', seconds: 100 },
      {
        id: 'officialoff',
        title: 'شارة القناص',
        channel: 'Spacetoon',
        seconds: 95,
      },
    ]);
    const outcome = await enrich(service);
    const [picked] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(picked.failureReason).toBe('AWAITING_LOCAL_FETCH');
    expect(picked.pendingFetch).toMatchObject({
      provider: 'youtube',
      downloadUrl: 'https://www.youtube.com/watch?v=officialoff',
      chosenBy: 'engine:clear-lead',
    });
    expect(picked.pendingFetch).not.toHaveProperty('startSeconds');
    expect(picked.suggestions).toHaveLength(2);
  });

  it('still asks when the clip is a sung part, which needs a start second', async () => {
    const { service } = build([
      {
        id: 'officialoff',
        title: 'شارة القناص',
        channel: 'Spacetoon',
        seconds: 95,
      },
    ]);
    const { openingClipSeconds: _opening, ...sung } = authoring.audioIntent;
    void _opening;
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'zaman-al-tayyibin',
      authoring: { ...authoring, audioIntent: sung },
      mediaPlan: [slot()],
    });
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(waiting.pendingFetch).toBeUndefined();
  });

  it("keeps the store's own failure when YouTube finds nothing or fails", async () => {
    for (const videos of [[], new Error('offline')]) {
      const { service } = build(videos);
      const outcome = await enrich(service);
      const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(waiting.failureReason).toBe('AUDIO_NOT_FOUND');
      expect(waiting.suggestions).toEqual([]);
    }
  });

  it('leaves a slot whose clip the reviewer already chose', async () => {
    const { service, youtube, songPreviews } = build([]);
    const outcome = await enrich(service, [
      slot({
        failureReason: 'AWAITING_LOCAL_FETCH',
        pendingFetch: {
          provider: 'youtube',
          downloadUrl: 'https://www.youtube.com/watch?v=officialoff',
          title: 't',
          chosenBy: 'admin-1',
          chosenAt: '2026-12-11T10:00:00.000Z',
        },
      }),
    ]);
    expect(songPreviews.searchSongs).not.toHaveBeenCalled();
    expect(youtube.search).not.toHaveBeenCalled();
    expect(outcome.set.mediaPlan).toBeUndefined();
  });
});

describe('CandidateMediaEnrichmentService — YouTube game sounds', () => {
  const gameAuthoring = (fandomWiki?: string) => ({
    assignedSlot: { familyKey: 'recognize-sound', evidenceType: 'audio' },
    audioIntent: {
      slotKey: 'item-audio',
      subject: 'Pave Low',
      subjectAr: 'بيف لو',
      cue: 'Pave Low inbound announcer',
      sourceContext: 'Call of Duty: Modern Warfare 2 (2009) multiplayer',
      youtubeSearch: true,
      gameTitle: 'Call of Duty',
      ...(fandomWiki ? { fandomWiki } : {}),
    },
  });
  const videos = [
    { id: 'shortlineid', title: 'Pave Low inbound', channel: 'fan', seconds: 6 },
    { id: 'teasertooo1', title: 'blip', channel: 'fan', seconds: 1 },
  ];
  const buildGame = (
    found: unknown[] | Error,
    fandomFiles: unknown[] = [],
  ) => {
    const youtube = {
      search: jest.fn(async () => {
        if (found instanceof Error) throw found;
        return found;
      }),
    };
    const fandom = {
      searchAudioOnWiki: jest.fn(async () => fandomFiles),
      fetchAudioBytes: jest.fn(),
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
      fandom as never,
      undefined,
      { isAvailable: () => false } as never,
      { ingestBytes: jest.fn() } as never,
      undefined,
      undefined,
      youtube as never,
    );
    return { service, youtube, fandom };
  };
  const enrichGame = (
    service: CandidateMediaEnrichmentService,
    fandomWiki?: string,
  ) =>
    service.enrich({
      mechanicKey: 'marhala',
      scopeKey: 'call-of-duty',
      authoring: gameAuthoring(fandomWiki),
      mediaPlan: [slot({ slotKey: 'item-audio' })],
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'q',
        acceptedAnswers: [],
      },
    });

  it('searches YouTube with the cue and the game, keeping short uploads', async () => {
    const { service, youtube } = buildGame(videos);
    const outcome = await enrichGame(service);
    expect(youtube.search).toHaveBeenCalledWith(
      'Pave Low inbound announcer Call of Duty Modern Warfare 2 2009 multiplayer',
      8,
    );
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(waiting.suggestions).toEqual([
      expect.objectContaining({
        provider: 'youtube',
        downloadUrl: 'https://www.youtube.com/watch?v=shortlineid',
        durationSeconds: 6,
      }),
    ]);
  });

  it('offers the wiki first and YouTube after it', async () => {
    const { service, fandom } = buildGame(videos, [
      {
        title: 'File:Pave Low inbound.ogg',
        url: 'https://static.wikia.nocookie.net/cod/pave.ogg',
        pageUrl: 'https://callofduty.fandom.com/wiki/File:Pave_Low_inbound.ogg',
        mimetype: 'audio/ogg',
      },
    ]);
    const outcome = await enrichGame(service, 'callofduty');
    expect(fandom.searchAudioOnWiki).toHaveBeenCalled();
    const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(waiting.suggestions?.map((entry) => entry.provider)).toEqual([
      'fandom-wiki',
      'youtube',
    ]);
  });

  it('keeps the wiki outcome when YouTube finds nothing or fails', async () => {
    for (const found of [[], new Error('offline')]) {
      const { service } = buildGame(found);
      const outcome = await enrichGame(service, 'callofduty');
      const [waiting] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(waiting.suggestions ?? []).toEqual([]);
      expect(waiting.failureReason).toBe('AUDIO_NOT_FOUND');
    }
  });

  it('never searches YouTube for a Scope that did not ask for it', async () => {
    const { service, youtube } = buildGame(videos);
    const plain = gameAuthoring('callofduty');
    delete (plain.audioIntent as { youtubeSearch?: boolean }).youtubeSearch;
    await service.enrich({
      mechanicKey: 'marhala',
      scopeKey: 'call-of-duty',
      authoring: plain,
      mediaPlan: [slot({ slotKey: 'item-audio' })],
    });
    expect(youtube.search).not.toHaveBeenCalled();
  });
});

describe('clearYoutubeLead', () => {
  const video = (id: string, title: string, channel: string) => ({
    id,
    title,
    channel,
    seconds: 240,
  });
  const lead = (...videos: ReturnType<typeof video>[]) =>
    clearYoutubeLead(videos, ['الأماكن'], ['محمد عبده'])?.id ?? null;

  it('is the only official upload that names the song', () => {
    expect(
      lead(
        video('a', 'الأماكن', 'someone'),
        video('b', 'محمد عبده - الأماكن', 'Rotana'),
      ),
    ).toBe('b');
    expect(lead(video('c', 'الاماكن', 'محمد عبده'))).toBe('c');
  });

  it('is not shared: two such uploads are a choice', () => {
    expect(
      lead(
        video('a', 'الأماكن', 'Rotana'),
        video('b', 'الأماكن', 'محمد عبده'),
      ),
    ).toBeNull();
  });

  it('is never a fan upload, another song, or another performance', () => {
    expect(lead(video('a', 'الأماكن', 'someone'))).toBeNull();
    expect(lead(video('a', 'ليلة خميس', 'Rotana'))).toBeNull();
    expect(lead(video('a', 'الأماكن - حفلة الرياض', 'Rotana'))).toBeNull();
    expect(lead(video('a', 'الأماكن (Live)', 'Rotana'))).toBeNull();
    expect(lead()).toBeNull();
  });

  it('ignores the other performances when the recording itself is there', () => {
    expect(
      lead(
        video('a', 'الأماكن Live', 'Rotana'),
        video('b', 'الأماكن', 'Rotana'),
      ),
    ).toBe('b');
  });
});

describe('CandidateMediaEnrichmentService — listening to the results', () => {
  const official = [
    {
      id: 'officialoff',
      title: 'شارة القناص',
      channel: 'Spacetoon',
      seconds: 95,
    },
  ];
  const two = [
    { id: 'fanfanfanf1', title: 'القناص', channel: 'fan', seconds: 100 },
    { id: 'fanfanfanf2', title: 'القناص', channel: 'fan two', seconds: 90 },
  ];
  const chosen = {
    status: 'chosen',
    downloadUrl: 'https://www.youtube.com/watch?v=fanfanfanf2',
    startSeconds: 12.5,
    durationSeconds: 16.2,
    words: 'قناص',
  };
  const run = async (
    videos: unknown[],
    result: unknown,
    options: {
      available?: boolean;
      intent?: Record<string, unknown>;
      retryAfter?: string[];
    } = {},
  ) => {
    const listen = {
      isAvailable: () => options.available ?? true,
      listen: jest.fn(async () => {
        if (result instanceof Error) throw result;
        return result;
      }),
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
      { isAvailable: () => false } as never,
      { ingestBytes: jest.fn() } as never,
      { searchSongs: jest.fn(async () => []) } as never,
      { isAvailable: () => true } as never,
      { search: jest.fn(async () => videos) } as never,
      undefined,
      undefined,
      listen as never,
    );
    const outcome = await service.enrich({
      mechanicKey: 'first-note',
      scopeKey: 'zaman-al-tayyibin',
      authoring: {
        ...authoring,
        audioIntent: { ...authoring.audioIntent, ...options.intent },
      },
      mediaPlan: [slot()],
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'q',
        acceptedAnswers: [],
      },
      ...(options.retryAfter ? { retryAfter: options.retryAfter } : {}),
    });
    const [filled] = (outcome.set.mediaPlan ?? []) as CandidateMediaSlot[];
    return { filled, listen };
  };

  it('asks for the recording, the start and the length the model heard', async () => {
    const { filled, listen } = await run(two, chosen, {
      intent: { avoidSungTitles: ['القناص'] },
    });
    expect(listen.listen).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        reservationKey: 'cand-1:song-audio',
        avoidTitles: ['القناص'],
        brief: expect.objectContaining({ kind: 'opening' }),
      }),
    );
    expect(filled.failureReason).toBe('AWAITING_LOCAL_FETCH');
    expect(filled.pendingFetch).toMatchObject({
      downloadUrl: chosen.downloadUrl,
      startSeconds: 12.5,
      durationSeconds: 16.2,
      chosenBy: 'engine:listen',
    });
    // The reviewer can still choose another.
    expect(filled.suggestions).toHaveLength(2);
  });

  it('hears only the clear lead when there is one', async () => {
    const { listen } = await run([...two, ...official], {
      status: 'unheard',
    });
    const [[heard]] = listen.listen.mock.calls as unknown as [
      [{ recordings: { downloadUrl: string }[] }],
    ];
    expect(heard.recordings.map((one) => one.downloadUrl)).toEqual([
      'https://www.youtube.com/watch?v=officialoff',
    ]);
  });

  it.each([
    ['unheard', { status: 'unheard' }],
    ['unsure', { status: 'unsure' }],
    ['a crash', new Error('boom')],
    [
      'a recording it was not given',
      { ...chosen, downloadUrl: 'https://www.youtube.com/watch?v=otherotherr' },
    ],
  ])('keeps today’s behaviour on %s', async (_name, result) => {
    const manual = await run(two, result);
    expect(manual.filled.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(manual.filled.pendingFetch).toBeUndefined();
    expect(manual.filled.suggestions).toHaveLength(2);
    const lead = await run(official, result);
    expect(lead.filled.pendingFetch).toMatchObject({
      chosenBy: 'engine:clear-lead',
    });
  });

  it('leaves the choice to the owner when the lead is not the original', async () => {
    const { filled } = await run(official, { status: 'not-original' });
    expect(filled.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(filled.pendingFetch).toBeUndefined();
  });

  it('listens for a game sound too, among the YouTube results only', async () => {
    const { filled, listen } = await run(two, chosen, {
      intent: {
        songPreview: false,
        openingClipSeconds: undefined,
        youtubeSearch: true,
        gameTitle: 'Call of Duty',
      },
    });
    expect(listen.listen).toHaveBeenCalledWith(
      expect.objectContaining({
        brief: expect.objectContaining({ kind: 'sound' }),
      }),
    );
    expect(filled.pendingFetch).toMatchObject({ chosenBy: 'engine:listen' });
  });

  it('pays for no listen when it is off, on a second look, or on a pinned clip', async () => {
    const off = await run(two, chosen, { available: false });
    const again = await run(two, chosen, { retryAfter: ['x'] });
    const pinned = await run(two, chosen, {
      intent: {
        pinnedClip: {
          key: 'k',
          youtubeVideoId: 'pinnedpinne',
          startSeconds: 3,
          durationSeconds: 3,
        },
      },
    });
    for (const { listen } of [off, again, pinned]) {
      expect(listen.listen).not.toHaveBeenCalled();
    }
    expect(pinned.filled.pendingFetch?.chosenBy).toBe('pinned-voice-mimic:k');
  });
});
