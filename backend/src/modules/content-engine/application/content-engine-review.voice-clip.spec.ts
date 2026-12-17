import { ContentEngineReviewService } from './content-engine-review.service';

const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    session: () => query,
    limit: () => query,
    sort: () => query,
    select: () => query,
    exec: async () => value,
  };
  return query;
};

const youtube = (id: string) => ({
  provider: 'youtube',
  title: `video ${id}`,
  downloadUrl: `https://www.youtube.com/watch?v=${id.padEnd(11, 'x')}`,
  pageUrl: `https://www.youtube.com/watch?v=${id.padEnd(11, 'x')}`,
  width: 0,
  height: 0,
  licenceNote: '',
  mediaType: 'audio',
});

const audioSlot = {
  slotKey: 'item-audio',
  purpose: 'gameplay',
  required: true,
  status: 'planned',
  suggestions: [youtube('a')],
};

const VOICE_INTENT = {
  slotKey: 'item-audio',
  subject: 'Tracer',
  cue: "Tracer's voice line",
  sourceContext: 'Overwatch hero',
  youtubeSearch: true,
};

/**
 * Admin's voice review takes only the slots the fetch tool prepares clips for
 * (isVoiceClipIntent). The list and the detail both say which those are.
 */
describe('ContentEngineReviewService — voiceClip slot mark', () => {
  const buildService = (authoring: Record<string, unknown> | null) => {
    const row = {
      _id: 'cand-voice-1',
      candidateId: 'cand-voice-1',
      jobId: 'job-voice-1',
      ordinal: 0,
      status: 'awaiting_review',
      reviewStatus: 'pending',
      reviewRevision: 0,
      draft: {
        prompt: { ar: 'صوت مين هذا؟' },
        answerPayload: {
          mode: 'multiple_choice',
          options: [{ id: 'a', label: { ar: 'Tracer' } }],
          correctOptionId: 'a',
        },
      },
      authoring,
      findings: [],
      factualClaims: [],
      compatibilityEvaluation: { preDraft: { blockers: [] } },
      mediaPlan: [{ ...audioSlot }],
      mediaReviewRevision: 1,
      publishedContentItemId: null,
      reviewEvents: [],
    };
    const job = {
      _id: 'job-voice-1',
      mechanicKey: 'sound-hero',
      worldKey: 'video-games',
      scopeKey: 'overwatch',
      status: 'awaiting_review',
    };
    const candidates = {
      findOne: jest.fn(() => chain(row)),
      find: jest.fn(() => chain([row])),
    };
    const jobs = {
      findById: jest.fn(() => chain(job)),
      find: jest.fn(() => chain([job])),
    };
    const compatibility = {
      evaluate: jest.fn(() => ({
        status: 'COMPATIBLE',
        preDraft: { readiness: 'ready', blockers: [], warnings: [] },
      })),
    };
    const worlds = {
      findBySlug: jest.fn(async () => ({ _id: 'w1', status: 'active' })),
    };
    const scopes = {
      findBySlugInWorld: jest.fn(async () => ({
        _id: 's1',
        worldId: 'w1',
        name: 'Overwatch',
        slug: 'overwatch',
        status: 'active',
        excludedChallengeTypeIds: [],
      })),
    };
    const challengeTypes = {
      findBySlug: jest.fn(async () => ({
        _id: 'ct1',
        name: 'صوت مين',
        slug: 'sound-hero',
        answerMode: 'multiple_choice',
        status: 'active',
      })),
    };
    const service = new ContentEngineReviewService(
      candidates as never,
      jobs as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      compatibility as never,
      {} as never,
      worlds as never,
      scopes as never,
      challengeTypes as never,
    );
    return { service, row };
  };

  const slotOf = (presented: { mediaPlan?: unknown }) =>
    (presented.mediaPlan as Array<Record<string, unknown>>)[0];

  it('marks a voice-line YouTube slot in the detail and the list', async () => {
    const { service, row } = buildService({ audioIntent: VOICE_INTENT });

    expect(slotOf(await service.detail('cand-voice-1')).voiceClip).toBe(true);
    const [listed] = await service.list({} as never);
    expect(slotOf(listed).voiceClip).toBe(true);
    // Read-time only: the stored row is untouched.
    expect(row.mediaPlan[0]).not.toHaveProperty('voiceClip');
  });

  it.each([
    [
      'a game sound effect',
      {
        ...VOICE_INTENT,
        subject: 'Pulse bomb',
        cue: 'pulse bomb explosion',
      },
    ],
    ['a song preview', { ...VOICE_INTENT, songPreview: true }],
    [
      'a voice line not searched on YouTube',
      { ...VOICE_INTENT, youtubeSearch: undefined },
    ],
  ])('does not mark %s', async (_label, audioIntent) => {
    const { service } = buildService({ audioIntent });

    expect(slotOf(await service.detail('cand-voice-1'))).not.toHaveProperty(
      'voiceClip',
    );
    const [listed] = await service.list({} as never);
    expect(slotOf(listed)).not.toHaveProperty('voiceClip');
  });

  it('does not mark a slot when the candidate has no audio intent', async () => {
    const { service } = buildService(null);
    expect(slotOf(await service.detail('cand-voice-1'))).not.toHaveProperty(
      'voiceClip',
    );
  });
});
