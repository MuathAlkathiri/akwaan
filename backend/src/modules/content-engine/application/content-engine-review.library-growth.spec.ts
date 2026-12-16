import { candidateIdentityMetadata } from '../domain/candidate-identity-metadata';
import { contentVersionHash } from '../domain/overlap-acknowledgment';
import { ContentEngineReviewService } from './content-engine-review.service';

/**
 * Publishing keeps the question's found picture in the media library, and a
 * library that cannot be written never costs the owner the publish.
 */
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

const actor = { id: 'owner-1', email: 'owner@example.test' };
const SHA = 'a'.repeat(64);
const URL = `https://cdn.example/engine-${SHA}.jpg`;

const build = (
  saveApproved: jest.Mock,
  liveRights: 'UNKNOWN' | 'BLOCKED' = 'UNKNOWN',
) => {
  const draft = {
    prompt: { ar: 'مين هذا؟' },
    media: { type: 'image', assets: [{ url: URL }] },
    answerPayload: { mode: 'match', acceptedAnswers: ['ناروتو'] },
  };
  const item = {
    ...draft,
    id: 'item-1',
    status: 'ready',
    scopeId: 'scope-id',
    worldId: 'world-id',
    compatibleChallengeTypeIds: ['challenge-id'],
    readiness: { blockers: [] },
  };
  const plain = JSON.parse(JSON.stringify(item));
  const candidate = {
    _id: 'db-1',
    candidateId: 'cand-1',
    jobId: 'job-1',
    status: 'awaiting_review',
    draft,
    authoring: {
      mediaIntent: {
        slotKey: 'item-image',
        subject: 'Naruto Uzumaki',
        kind: 'person',
        mustNotShow: [],
      },
    },
    mediaPlan: [
      {
        slotKey: 'item-image',
        purpose: 'gameplay',
        required: true,
        status: 'resolved',
        asset: {
          url: URL,
          mimetype: 'image/jpeg',
          width: 900,
          height: 900,
          sha256: SHA,
        },
        provenance: { acquisition: 'retrieve', provider: 'serper-search' },
        rights: { status: 'UNKNOWN', source: 'unrecorded' },
        review: { status: 'approved', assetUrl: URL, mediaReviewRevision: 1 },
      },
    ],
    mediaReviewRevision: 1,
    findings: [],
    factualClaims: [],
    reviewStatus: 'approved',
    reviewRevision: 2,
    publishedContentItemId: 'item-1',
    reviewDecision: {
      decision: 'approved',
      assessmentBasis: 'HUMAN_DIRECT_REVIEW',
      readyPublicationAuthorized: true,
      reviewerId: actor.id,
      reviewerEmail: actor.email,
      revision: 1,
      approvedEvidence: {
        contentHash: contentVersionHash(
          plain,
          candidateIdentityMetadata(plain),
        ),
      },
    },
    reviewEvents: [
      {
        action: 'approved',
        actorId: actor.id,
        actorEmail: actor.email,
        revision: 1,
        details: { readyPublicationAuthorized: true },
      },
    ],
  };
  const job = {
    _id: 'job-1',
    worldKey: 'anime',
    scopeKey: 'naruto',
    mechanicKey: 'bomb',
    status: 'awaiting_review',
  };
  const service = new ContentEngineReviewService(
    {
      findOne: () => chain(candidate),
      updateOne: async () => ({ modifiedCount: 1 }),
    } as never,
    { findById: () => chain(job) } as never,
    {} as never,
    {
      findOne: () => chain({ contentItemId: 'item-1', reviewRevision: 1 }),
    } as never,
    {
      startSession: async () => ({
        withTransaction: async (work: () => Promise<void>) => work(),
        endSession: async () => undefined,
      }),
      model: (name: string) =>
        name === 'World'
          ? { find: () => chain([{ _id: 'world-id', slug: 'anime' }]) }
          : name === 'Scope'
            ? { find: () => chain([{ _id: 'scope-id', slug: 'naruto' }]) }
            : { updateOne: () => chain({ matchedCount: 1 }) },
    } as never,
    {
      createSession: () => ({}),
      loadHistoricalScope: async (_: unknown, session: object) => {
        Object.assign(session, { historicalRecords: [] });
        return { status: 'COMPLETE' };
      },
      screen: () => ({ passed: true, findings: [] }),
    } as never,
    {} as never,
    { findOne: async () => item, update: async () => item } as never,
    {
      findBySlug: async () => ({ _id: 'world-id', status: 'active' }),
    } as never,
    {
      findBySlugInWorld: async () => ({
        _id: 'scope-id',
        worldId: 'world-id',
        slug: 'naruto',
      }),
    } as never,
    {
      findBySlug: async () => ({ _id: 'challenge-id', slug: 'bomb' }),
    } as never,
    undefined,
    {
      statusForMany: async (urls: string[]) =>
        urls.map((assetUrl) => ({
          assetUrl,
          recordExists: liveRights !== 'UNKNOWN',
          assetRights: liveRights,
        })),
    } as never,
    { saveApproved } as never,
  );
  return service;
};

describe('publishing grows the media library', () => {
  it('keeps the found picture with its names, kind and rights', async () => {
    const save = jest.fn(async () => ({ saved: true }));
    await build(save).publishReady('cand-1', 2, actor as never);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'person',
        nameAr: 'ناروتو',
        rights: { status: 'UNKNOWN', source: 'unrecorded' },
        provenance: { provider: 'serper-search' },
        approval: expect.objectContaining({
          subject: 'Naruto Uzumaki',
          worldKey: 'anime',
          scopeKey: 'naruto',
        }),
      }),
      actor,
    );
  });

  it('publishes all the same when the library cannot be written', async () => {
    const save = jest.fn(async () => {
      throw new Error('library down');
    });
    await expect(
      build(save).publishReady('cand-1', 2, actor as never),
    ).resolves.toMatchObject({ id: 'item-1', status: 'ready' });
    expect(save).toHaveBeenCalled();
  });

  it('keeps nothing of a question that did not publish', async () => {
    const save = jest.fn();
    await expect(
      build(save, 'BLOCKED').publishReady('cand-1', 2, actor as never),
    ).rejects.toMatchObject({ response: { code: 'MEDIA_NOT_READY' } });
    expect(save).not.toHaveBeenCalled();
  });
});
