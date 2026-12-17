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
