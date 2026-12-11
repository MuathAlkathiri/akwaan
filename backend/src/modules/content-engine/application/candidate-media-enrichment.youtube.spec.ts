import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';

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
        downloadUrl: 'https://www.youtube.com/watch?v=fanfanfanfa',
      }),
    ]);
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
