import { Connection, Model, Schema, Types } from 'mongoose';
import type { Db } from 'mongodb';
import { MediaLibraryService } from '../../src/modules/content-engine/application/media-library.service';
import {
  approvedPicturesOf,
  ApprovedPicture,
} from '../../src/modules/content-engine/domain/library-growth';
import type { CandidateMediaSlot } from '../../src/modules/content-engine/domain/candidate-media-plan';
import {
  EngineCandidateDocument,
  EngineCandidateSchema,
} from '../../src/modules/content-engine/schemas/engine-candidate.schema';
import {
  EngineJobDocument,
  EngineJobSchema,
} from '../../src/modules/content-engine/schemas/engine-job.schema';
import {
  EngineMediaLibraryDocument,
  EngineMediaLibrarySchema,
} from '../../src/modules/content-engine/schemas/engine-media-library.schema';
import { backfillMediaLibrary } from '../../src/scripts/media-library-backfill';
import {
  connectTestDatabase,
  resetTestDatabase,
} from '../helpers/test-database';

/**
 * The media library against a real MongoDB: the queries, the unique index and
 * the stored shapes, which the unit specs only imitate.
 */
describe('media library growth (real MongoDB)', () => {
  let database: Connection;
  let service: MediaLibraryService;
  const jobId = new Types.ObjectId();
  const actor = { id: 'owner-1', email: 'owner@example.test' };
  const TARGET = { worldKey: 'anime', scopeKey: 'naruto', mechanicKey: 'bomb' };

  beforeAll(async () => {
    database = await connectTestDatabase('media-library-growth');
    await resetTestDatabase(database);
    const model = (name: string, schema: unknown) =>
      database.model(name, schema as Schema) as Model<never>;
    const entries = model(
      EngineMediaLibraryDocument.name,
      EngineMediaLibrarySchema,
    );
    await entries.init();
    service = new MediaLibraryService(
      entries as never,
      {} as never,
      undefined,
      undefined,
      model(EngineCandidateDocument.name, EngineCandidateSchema),
      model(EngineJobDocument.name, EngineJobSchema),
    );
    await database
      .collection('engine_jobs')
      .insertOne({ _id: jobId, requestHash: 'growth', ...TARGET });
  });

  afterAll(async () => {
    await resetTestDatabase(database);
    await database.close();
  });

  /** A published question on disk, as the review service leaves it. */
  const publish = async (n: number) => {
    const itemId = new Types.ObjectId();
    const sha256 = String(n).padEnd(64, '0');
    const row = {
      candidateId: `growth-${n}`,
      jobId: String(jobId),
      ordinal: n,
      status: 'awaiting_review',
      reviewStatus: 'approved',
      publishedContentItemId: String(itemId),
      draft: { answerPayload: { acceptedAnswers: ['ناروتو'] } },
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
          purpose: 'gameplay' as const,
          required: true,
          status: 'resolved' as const,
          asset: {
            url: `https://cdn.example/engine-${sha256}.jpg`,
            mimetype: 'image/jpeg',
            width: 900,
            height: 900,
            sha256,
          },
          provenance: {
            acquisition: 'retrieve' as const,
            provider: 'serper-search',
          },
          visualCheck: { status: 'clear' as const },
        },
      ] satisfies CandidateMediaSlot[],
      reviewEvents: [
        {
          action: 'approved',
          actorId: actor.id,
          actorEmail: actor.email,
          occurredAt: new Date(2026, 11, n),
        },
      ],
    };
    await database
      .collection('content_items')
      .insertOne({ _id: itemId, status: 'ready' });
    await database.collection('engine_candidates').insertOne(row);
    const [decision] = approvedPicturesOf({ ...TARGET, ...row });
    return (decision as { picture: ApprovedPicture }).picture;
  };

  it('backfills, saves, rotates and counts on the stored rows', async () => {
    const first = await publish(1);
    await publish(2);
    const db = database.db as unknown as Db;

    expect(await backfillMediaLibrary(db, false)).toMatchObject({ added: 2 });
    expect(
      await database.collection('engine_media_library').countDocuments(),
    ).toBe(0);
    expect(await backfillMediaLibrary(db, true)).toMatchObject({ added: 2 });
    expect(await backfillMediaLibrary(db, true)).toMatchObject({
      added: 0,
      skippedByReason: { ALREADY_IN_LIBRARY: 2 },
    });

    expect(await service.saveApproved(first, actor)).toMatchObject({
      reason: 'ALREADY_IN_LIBRARY',
    });
    const [third, fourth] = [await publish(3), await publish(4)];
    const saved = await Promise.all([
      service.saveApproved(third, actor),
      service.saveApproved(fourth, actor),
    ]);
    expect(saved).toEqual([
      { saved: true },
      { saved: false, reason: 'SUBJECT_FULL' },
    ]);

    const ask = (scopeKey: string) =>
      service.findAll(['ناروتو'], 'person', {
        scopeKey,
        mechanicKey: 'bomb',
        context: first.approval.context,
      });
    // Every picture is already shown in this Scope's Bomb; another Scope's
    // Bomb may use all three.
    expect(await ask('naruto')).toEqual([]);
    expect(await ask('anime-general')).toHaveLength(3);
    expect((await service.heldFaceUrls()).size).toBe(0);

    const listed = await service.list();
    expect(listed.map((entry) => [entry.name, entry.uses])).toEqual([
      ['Naruto Uzumaki', 1],
      ['Naruto Uzumaki', 1],
      ['Naruto Uzumaki', 1],
    ]);
    const [entry] = listed;
    expect(await service.remove(entry.id)).toEqual({ id: entry.id });
  });
});
