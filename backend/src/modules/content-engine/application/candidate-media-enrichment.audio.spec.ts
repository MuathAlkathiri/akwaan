import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import {
  CandidateMediaEnrichmentService,
  auditionMimeOf,
} from './candidate-media-enrichment.service';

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

let wikiBytes: jest.Mock = jest.fn();
const build = (
  search: jest.Mock,
  myInstants?: { searchAudio: jest.Mock; fetchAudioBytes?: jest.Mock },
  audioCheck?: { isAvailable: () => boolean; check: jest.Mock },
  audioIngestion?: { ingestBytes: jest.Mock },
) => {
  const discover = jest.fn();
  const ingestRemote = jest.fn();
  const service = new CandidateMediaEnrichmentService(
    { discover, isAvailable: () => false, hasFallback: () => false } as never,
    { ingestRemote } as never,
    undefined,
    undefined,
    { searchAudioOnWiki: search, fetchAudioBytes: wikiBytes } as never,
    myInstants as never,
    audioCheck as never,
    audioIngestion as never,
  );
  return { service, discover, ingestRemote };
};

/** Builds a minimal valid MPEG-1 Layer III (128 kbps, 44.1 kHz) buffer > 4 KB. */
function validMp3Buffer(): Buffer {
  const frameSize = 417;
  const frames = 12;
  const buf = Buffer.alloc(frameSize * frames, 0);
  for (let i = 0; i < frames; i += 1) {
    const at = i * frameSize;
    buf[at] = 0xff;
    buf[at + 1] = 0xfb;
    buf[at + 2] = 0x90;
    buf[at + 3] = 0x00;
  }
  return buf;
}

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
    const { service } = build(fandomSearch, { searchAudio: myInstantsSearch });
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

  it('auto-attaches the first MyInstants clip verified by Gemini Audio and skips rejected clips', async () => {
    const mp3 = validMp3Buffer();
    const myInstants = {
      searchAudio: jest.fn(async () => [
        {
          title: 'Kakashi random',
          url: 'https://www.myinstants.com/media/sounds/kakashi-wrong.mp3',
          pageUrl: 'https://www.myinstants.com/en/instant/kakashi-wrong/',
          mimetype: 'audio/mpeg' as const,
        },
        {
          title: 'Kakashi Raikiri',
          url: 'https://www.myinstants.com/media/sounds/raikiri.mp3',
          pageUrl: 'https://www.myinstants.com/en/instant/raikiri/',
          mimetype: 'audio/mpeg' as const,
        },
      ]),
      fetchAudioBytes: jest.fn(async () => mp3),
    };
    const audioCheck = {
      isAvailable: () => true,
      check: jest
        .fn()
        .mockResolvedValueOnce({ status: 'rejected', reason: 'wrong line' })
        .mockResolvedValueOnce({
          status: 'matched',
          heard: 'Raikiri!',
          language: 'japanese',
        }),
    };
    const audioIngestion = {
      ingestBytes: jest.fn(async () => ({
        status: 'resolved',
        asset: {
          url: '/uploads/world-content/content-items/engine-raikiri.mp3',
          mimetype: 'audio/mpeg',
          sha256: 'a'.repeat(64),
        },
        provenance: { acquisition: 'upload', provider: 'admin-upload' },
        rights: { status: 'UNKNOWN', source: 'unrecorded' },
        storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
      })),
    };
    const { service } = build(
      jest.fn(async () => []),
      myInstants,
      audioCheck,
      audioIngestion,
    );

    const outcome = await enrich(service, {
      mechanicKey: 'closest',
      scopeKey: 'naruto',
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'قلّد صرخة كاكاشي: رايكيري!',
        acceptedAnswers: [],
        voiceMimic: {
          clipKind: 'speech',
          characterOrSource: 'كاكاشي هاتاكي',
          referenceTranscript: 'رايكيري!',
        },
      },
      authoring: {
        assignedSlot: {
          familyKey: 'voice-mimic',
          evidenceType: 'audio',
          closestSliderMode: 'voice-mimic',
        },
        audioIntent: {
          slotKey: 'item-audio',
          subject: 'Kakashi Hatake',
          cue: 'Kakashi shouting Raikiri',
          sourceContext: 'Naruto iconic lightning blade shout',
          fandomWiki: 'naruto',
        },
      },
    });

    expect(audioCheck.check).toHaveBeenCalledTimes(2);
    expect(audioIngestion.ingestBytes).toHaveBeenCalledTimes(1);
    expect(outcome.resolved).toEqual(['item-audio']);
    expect(outcome.set['draft.media']).toEqual({
      type: 'audio',
      assets: [{ url: '/uploads/world-content/content-items/engine-raikiri.mp3' }],
    });
  });

  it('drops all rejected MyInstants clips so zero garbage appears when none match', async () => {
    const mp3 = validMp3Buffer();
    const myInstants = {
      searchAudio: jest.fn(async () => [
        {
          title: 'Shikamaru - sounds like a drag',
          url: 'https://www.myinstants.com/media/sounds/shikamaru-drag.mp3',
          pageUrl: 'https://www.myinstants.com/en/instant/shikamaru-drag/',
          mimetype: 'audio/mpeg' as const,
        },
      ]),
      fetchAudioBytes: jest.fn(async () => mp3),
    };
    const audioCheck = {
      isAvailable: () => true,
      check: jest.fn(async () => ({
        status: 'rejected',
        reason: 'Wrong quote: says what a drag instead of Shadow Possession.',
      })),
    };
    const { service } = build(
      jest.fn(async () => []),
      myInstants,
      audioCheck,
      { ingestBytes: jest.fn() },
    );

    const outcome = await enrich(service, {
      mechanicKey: 'closest',
      scopeKey: 'naruto',
      authoring: {
        assignedSlot: {
          familyKey: 'voice-mimic',
          evidenceType: 'audio',
          closestSliderMode: 'voice-mimic',
        },
        audioIntent: {
          slotKey: 'item-audio',
          subject: 'Shikamaru Nara',
          cue: 'Shikamaru shouting Shadow Possession',
          sourceContext: 'Naruto',
          fandomWiki: 'naruto',
        },
      },
    });

    expect(outcome.resolved).toEqual([]);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.suggestions).toEqual([]);
    expect(slot.failureReason).toBe('AUDIO_NOT_FOUND');
  });

  describe('wiki clips go through the same Gemini check (one path for all audio)', () => {
    const wikiFile = (name: string) => ({
      title: name,
      url: `https://static.wikia.nocookie.net/marvel-rivals/images/${name}`,
      pageUrl: `https://marvelrivals.fandom.com/wiki/File:${name}`,
      mimetype: 'application/ogg',
      byteSize: 26000,
      matchedPhrase: 'Hela',
    });
    const ogg = Buffer.concat([Buffer.from('OggS'), Buffer.alloc(8000, 1)]);
    const ingestion = () => ({
      ingestBytes: jest.fn(async () => ({
        status: 'resolved',
        asset: {
          url: '/uploads/world-content/content-items/engine-hela.mp3',
          mimetype: 'audio/mpeg',
          sha256: 'b'.repeat(64),
        },
        provenance: { acquisition: 'upload', provider: 'admin-upload' },
        rights: { status: 'UNKNOWN', source: 'unrecorded' },
        storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
      })),
    });
    afterEach(() => {
      wikiBytes = jest.fn();
    });

    it('stores and attaches a wiki clip Gemini confirms, crediting the wiki', async () => {
      wikiBytes = jest.fn(async () => validMp3Buffer());
      const audioCheck = {
        isAvailable: () => true,
        check: jest.fn(async () => ({ status: 'matched' })),
      };
      const audioIngestion = ingestion();
      const { service } = build(
        jest.fn(async () => [wikiFile('Hela_-_Ultimate.mp3')]),
        undefined,
        audioCheck,
        audioIngestion,
      );
      const outcome = await enrich(service);
      expect(wikiBytes).toHaveBeenCalledWith(
        'https://static.wikia.nocookie.net/marvel-rivals/images/Hela_-_Ultimate.mp3',
        { maxBytes: 2 * 1024 * 1024 },
      );
      expect(audioCheck.check).toHaveBeenCalledWith(
        expect.objectContaining({ mimetype: 'audio/mpeg' }),
      );
      expect(outcome.resolved).toEqual(['item-audio']);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.provenance).toEqual(
        expect.objectContaining({
          provider: 'fandom-wiki',
          licenceNote: 'overwatch.fandom.com',
        }),
      );
    });

    it('offers a confirmed Ogg first (the browser makes its WAV), drops rejected, keeps unheard', async () => {
      const files = [
        wikiFile('Wrong_hero.ogg'),
        wikiFile('Refused.ogg'),
        wikiFile('Hela_-_Ultimate.ogg'),
      ];
      wikiBytes = jest.fn(async (url: string) => {
        if (url.includes('Refused')) throw new Error('HTTP 403');
        return ogg;
      });
      const audioCheck = {
        isAvailable: () => true,
        check: jest
          .fn()
          .mockResolvedValueOnce({ status: 'rejected' })
          .mockResolvedValueOnce({ status: 'matched' }),
      };
      const audioIngestion = ingestion();
      const { service } = build(
        jest.fn(async () => files),
        undefined,
        audioCheck,
        audioIngestion,
      );
      const outcome = await enrich(service);
      expect(audioCheck.check).toHaveBeenCalledTimes(2);
      expect(audioCheck.check).toHaveBeenCalledWith(
        expect.objectContaining({ mimetype: 'audio/ogg' }),
      );
      expect(audioIngestion.ingestBytes).not.toHaveBeenCalled();
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toBe('AUDIO_PICK_REQUIRED');
      expect(slot.suggestions?.map((s) => s.title)).toEqual([
        'Hela_-_Ultimate.ogg',
        'Refused.ogg',
      ]);
    });

    it('does not let a placeholder image pass as audio', async () => {
      wikiBytes = jest.fn(async () =>
        Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2000)]),
      );
      const audioCheck = { isAvailable: () => true, check: jest.fn() };
      const { service } = build(
        jest.fn(async () => [wikiFile('Hela.ogg')]),
        undefined,
        audioCheck,
        ingestion(),
      );
      const outcome = await enrich(service);
      expect(audioCheck.check).not.toHaveBeenCalled();
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.suggestions?.map((s) => s.title)).toEqual(['Hela.ogg']);
    });

    it('tells the formats apart by their bytes', () => {
      expect(auditionMimeOf(validMp3Buffer())).toBe('audio/mpeg');
      expect(auditionMimeOf(ogg)).toBe('audio/ogg');
      expect(auditionMimeOf(Buffer.from('<html>nope</html>'))).toBeNull();
    });
  });
});

/**
 * «تقليد الصوت» from the pinned registry (voice-mimic-clips.data.ts): the
 * recording and the window were chosen by a person who listened. Nothing is
 * searched and nothing is located, by ear or by model.
 */
describe('CandidateMediaEnrichmentService — a pinned voice-mimic clip', () => {
  const pinnedAuthoring = (pinnedClip: Record<string, unknown>) => ({
    assignedSlot: { familyKey: 'voice-mimic', evidenceType: 'audio' },
    audioIntent: {
      slotKey: 'item-audio',
      subject: 'فنان تجريبي',
      subjectAr: 'فنان تجريبي',
      cue: 'the pinned sound-effect moment «آآآه» (12.5s +3s)',
      sourceContext: 'pinned voice-mimic clip test-aah',
      // A Music Scope's intent also says song-preview; the pin comes first.
      songPreview: true,
      pinnedClip,
    },
  });

  const buildPinned = () => {
    const songPreviews = {
      searchSongs: jest.fn(),
      lookupTracks: jest.fn(async () => [
        {
          trackId: 841088461,
          artistId: 1,
          trackName: 'Test Song',
          artistName: 'Test Artist',
          previewUrl: 'https://audio-ssl.itunes.apple.com/preview.m4a',
          trackViewUrl: 'https://music.apple.com/song/841088461',
        },
      ]),
      fetchPreviewBytes: jest.fn(async () => Buffer.from('preview')),
    };
    const trimmer = {
      isAvailable: () => true,
      toMp3: jest.fn(async () => Buffer.from('preview-mp3')),
      cutMp3: jest.fn(async () => validMp3Buffer()),
    };
    const audioCheck = {
      isAvailable: () => true,
      check: jest.fn(),
      locateSongPart: jest.fn(),
    };
    const audioIngestion = {
      ingestBytes: jest.fn(async () => ({
        status: 'resolved',
        asset: {
          url: '/uploads/pinned.mp3',
          mimetype: 'audio/mpeg',
          sha256: 'a',
          byteSize: 5004,
        },
        provenance: { acquisition: 'retrieve' },
        rights: { status: 'advisory' },
      })),
    };
    const youtube = { search: jest.fn() };
    const fandom = { searchAudioOnWiki: jest.fn(), fetchAudioBytes: jest.fn() };
    const discover = jest.fn();
    const service = new CandidateMediaEnrichmentService(
      { discover, isAvailable: () => false, hasFallback: () => false } as never,
      { ingestRemote: jest.fn() } as never,
      undefined,
      undefined,
      fandom as never,
      undefined,
      audioCheck as never,
      audioIngestion as never,
      songPreviews as never,
      trimmer as never,
      youtube as never,
    );
    return {
      service,
      songPreviews,
      trimmer,
      audioCheck,
      audioIngestion,
      youtube,
      fandom,
      discover,
    };
  };

  const enrichPinned = (
    service: CandidateMediaEnrichmentService,
    pinnedClip: Record<string, unknown>,
  ) =>
    service.enrich({
      mechanicKey: 'closest',
      scopeKey: 'saudi-music',
      authoring: pinnedAuthoring(pinnedClip),
      mediaPlan: [audioSlot()],
    });

  const nothingSearched = (deps: ReturnType<typeof buildPinned>) => {
    expect(deps.songPreviews.searchSongs).not.toHaveBeenCalled();
    expect(deps.youtube.search).not.toHaveBeenCalled();
    expect(deps.fandom.searchAudioOnWiki).not.toHaveBeenCalled();
    expect(deps.discover).not.toHaveBeenCalled();
    expect(deps.audioCheck.locateSongPart).not.toHaveBeenCalled();
  };

  it('cuts a store clip at its exact window from the pinned track, and attaches it', async () => {
    const deps = buildPinned();
    const outcome = await enrichPinned(deps.service, {
      key: 'test-aah',
      itunesTrackId: 841088461,
      startSeconds: 12.5,
      durationSeconds: 3,
    });
    nothingSearched(deps);
    expect(deps.songPreviews.lookupTracks).toHaveBeenCalledWith([841088461]);
    expect(deps.songPreviews.fetchPreviewBytes).toHaveBeenCalledWith(
      'https://audio-ssl.itunes.apple.com/preview.m4a',
    );
    expect(deps.trimmer.cutMp3).toHaveBeenCalledWith(
      Buffer.from('preview-mp3'),
      { startSeconds: 12.5, durationSeconds: 3 },
    );
    expect(outcome.resolved).toEqual(['item-audio']);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.asset?.url).toBe('/uploads/pinned.mp3');
    expect(slot.provenance?.licenceNote).toContain('pinned test-aah');
    expect(slot.provenance?.licenceNote).toContain('12.5s +3s');
    expect(outcome.set['draft.media']).toEqual({
      type: 'audio',
      assets: [{ url: '/uploads/pinned.mp3' }],
    });
  });

  it('hands a YouTube clip straight to the fetch tool with its window, as a reviewer’s pick would', async () => {
    const deps = buildPinned();
    const outcome = await enrichPinned(deps.service, {
      key: 'test-aah',
      youtubeVideoId: 'AAAAAAAAAAA',
      itunesTrackId: 841088461,
      startSeconds: 12.5,
      durationSeconds: 3,
    });
    nothingSearched(deps);
    // YouTube wins when both are pinned: the window was timed on it.
    expect(deps.songPreviews.lookupTracks).not.toHaveBeenCalled();
    expect(deps.trimmer.cutMp3).not.toHaveBeenCalled();
    expect(outcome.resolved).toEqual([]);
    expect(outcome.unresolved).toEqual(['item-audio']);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.asset).toBeUndefined();
    expect(slot.failureReason).toBe('AWAITING_LOCAL_FETCH');
    expect(slot.pendingFetch).toEqual({
      provider: expect.any(String),
      downloadUrl: 'https://www.youtube.com/watch?v=AAAAAAAAAAA',
      title: 'فنان تجريبي',
      startSeconds: 12.5,
      durationSeconds: 3,
      chosenBy: 'pinned-voice-mimic:test-aah',
      chosenAt: expect.any(String),
    });
    // The upload route takes only a recording the slot proposed.
    expect(slot.suggestions?.map((s) => s.downloadUrl)).toEqual([
      'https://www.youtube.com/watch?v=AAAAAAAAAAA',
    ]);
  });

  it('leaves a store clip it cannot cut for the reviewer, never a search', async () => {
    const deps = buildPinned();
    deps.trimmer.cutMp3.mockRejectedValueOnce(new Error('silent'));
    const outcome = await enrichPinned(deps.service, {
      key: 'test-aah',
      itunesTrackId: 841088461,
      startSeconds: 40,
      durationSeconds: 3,
    });
    nothingSearched(deps);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.asset).toBeUndefined();
    expect(slot.failureReason).toBe('PINNED_CLIP_CUT_FAILED');
  });

  it('asks the fetch tool for the whole of a sound whose length is the answer', async () => {
    const outcome = await enrichPinned(buildPinned().service, {
      key: 'k',
      youtubeVideoId: 'AAAAAAAAAAA',
      startSeconds: 60.3,
      durationSeconds: 10.8,
      exactLength: true,
    });
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.pendingFetch).toMatchObject({
      startSeconds: 60.3,
      durationSeconds: 10.8,
      chosenBy: 'pinned-exact-sound:k',
    });
  });

  it('ignores a pinned window longer than 4 seconds, and the slot takes the usual path', async () => {
    const deps = buildPinned();
    deps.songPreviews.searchSongs.mockResolvedValue([] as never);
    deps.youtube.search.mockResolvedValue([] as never);
    await enrichPinned(deps.service, {
      key: 'test-aah',
      itunesTrackId: 841088461,
      startSeconds: 0,
      durationSeconds: 9,
    });
    expect(deps.songPreviews.lookupTracks).not.toHaveBeenCalled();
    expect(deps.songPreviews.searchSongs).toHaveBeenCalled();
  });
});
