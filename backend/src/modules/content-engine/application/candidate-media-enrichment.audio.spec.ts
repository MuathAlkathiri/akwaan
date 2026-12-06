import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';

const audioSlot = (
  over: Partial<CandidateMediaSlot> = {},
): CandidateMediaSlot => ({
  slotKey: 'item-audio',
  purpose: 'gameplay',
  required: true,
  status: 'planned',
  ...over,
});

const authoring = (fandomWiki?: string) => ({
  assignedSlot: { familyKey: 'recognize-sound', evidenceType: 'audio' },
  audioIntent: {
    slotKey: 'item-audio',
    subject: 'D.Va - Nerf this',
    cue: 'D.Va shouts as her mech self-destructs',
    sourceContext: 'Overwatch 2, Self-Destruct ultimate',
    ...(fandomWiki ? { fandomWiki } : {}),
  },
});

const build = (search: jest.Mock, myInstantsSearch?: jest.Mock) => {
  const discover = jest.fn();
  const ingestRemote = jest.fn();
  const service = new CandidateMediaEnrichmentService(
    { discover, isAvailable: () => false, hasFallback: () => false } as never,
    { ingestRemote } as never,
    undefined,
    undefined,
    { searchAudioOnWiki: search } as never,
    myInstantsSearch ? ({ searchAudio: myInstantsSearch } as never) : undefined,
  );
  return { service, discover, ingestRemote };
};

const enrich = (
  service: CandidateMediaEnrichmentService,
  over: Record<string, unknown> = {},
) =>
  service.enrich({
    mechanicKey: 'marhala',
    scopeKey: 'overwatch',
    authoring: authoring('overwatch'),
    mediaPlan: [audioSlot()],
    ...over,
  });

describe('CandidateMediaEnrichmentService — audio slots (D-130)', () => {
  it('offers the wiki clips for the sound the candidate named, and downloads none', async () => {
    const search = jest.fn(async () => [
      {
        title: 'D.Va - Nerf this.ogg',
        url: 'https://static.wikia.nocookie.net/ow/D.Va_-_Nerf_this.ogg',
        pageUrl: 'https://overwatch.fandom.com/wiki/File:D.Va_-_Nerf_this.ogg',
        mimetype: 'application/ogg',
        byteSize: 26584,
        matchedPhrase: 'D.Va - Nerf this',
      },
    ]);
    const { service, discover, ingestRemote } = build(search);
    const outcome = await enrich(service);

    expect(search).toHaveBeenCalledWith('overwatch', 'D.Va - Nerf this', {
      limit: 6,
    });
    expect(discover).not.toHaveBeenCalled();
    expect(ingestRemote).not.toHaveBeenCalled();
    expect(outcome.resolved).toEqual([]);
    expect(outcome.unresolved).toEqual(['item-audio']);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.status).toBe('planned');
    expect(slot.asset).toBeUndefined();
    expect(slot.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(slot.suggestions).toEqual([
      expect.objectContaining({
        mediaType: 'audio',
        mimetype: 'application/ogg',
        title: 'D.Va - Nerf this.ogg',
        downloadUrl:
          'https://static.wikia.nocookie.net/ow/D.Va_-_Nerf_this.ogg',
        width: 0,
        height: 0,
      }),
    ]);
  });

  it('says so on the slot when the wiki has no such clip', async () => {
    const { service } = build(jest.fn(async () => []));
    const outcome = await enrich(service);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('AUDIO_NOT_FOUND');
    expect(slot.suggestions).toEqual([]);
  });

  it('records a failed search instead of failing the job', async () => {
    const { service } = build(
      jest.fn(async () => {
        throw new Error('HTTP 503');
      }),
    );
    const outcome = await enrich(service);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('AUDIO_SEARCH_FAILED');
  });

  it('leaves the slot alone when the Scope names no wiki', async () => {
    const search = jest.fn();
    const { service } = build(search);
    const outcome = await enrich(service, { authoring: authoring() });
    expect(search).not.toHaveBeenCalled();
    expect(outcome.set).toEqual({});
  });

  it('never touches a slot that already holds a clip', async () => {
    const search = jest.fn();
    const { service } = build(search);
    await enrich(service, {
      mediaPlan: [
        audioSlot({
          asset: { url: '/uploads/x.wav', mimetype: 'audio/wav' } as never,
        }),
      ],
    });
    expect(search).not.toHaveBeenCalled();
  });

  it('falls back to MyInstants clips when the Fandom wiki has no audio files', async () => {
    const fandomSearch = jest.fn(async () => []);
    const myInstantsSearch = jest.fn(async () => [
      {
        title: 'Zoro Oni Giri',
        url: 'https://www.myinstants.com/media/sounds/zoro-onigiri.mp3',
        pageUrl: 'https://www.myinstants.com/en/instant/zoro-onigiri/',
        mimetype: 'audio/mpeg' as const,
      },
    ]);
    const { service } = build(fandomSearch, myInstantsSearch);
    const outcome = await enrich(service, {
      mechanicKey: 'closest',
      scopeKey: 'one-piece',
      authoring: {
        assignedSlot: {
          familyKey: 'voice-mimic',
          evidenceType: 'audio',
          closestSliderMode: 'voice-mimic',
        },
        audioIntent: {
          slotKey: 'item-audio',
          subject: 'Roronoa Zoro',
          cue: 'Zoro shouting Santoryu Oni Giri',
          sourceContext: 'One Piece iconic sword attack',
          fandomWiki: 'onepiece',
        },
      },
    });
    expect(fandomSearch).toHaveBeenCalledTimes(1);
    expect(myInstantsSearch).toHaveBeenCalledWith(
      { subject: 'Roronoa Zoro', cue: 'Zoro shouting Santoryu Oni Giri' },
      { limit: 6 },
    );
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('AUDIO_PICK_REQUIRED');
    expect(slot.suggestions).toEqual([
      expect.objectContaining({
        provider: 'myinstants',
        mediaType: 'audio',
        mimetype: 'audio/mpeg',
        title: 'Zoro Oni Giri',
        downloadUrl:
          'https://www.myinstants.com/media/sounds/zoro-onigiri.mp3',
      }),
    ]);
  });
});
