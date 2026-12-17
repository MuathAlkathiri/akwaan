import { MongoClient, ObjectId, type Db } from 'mongodb';
import type { CandidateMediaSlot } from '../modules/content-engine/domain/candidate-media-plan';
import {
  approvedPicturesOf,
  approvedRowOf,
  LibraryRowIdentity,
  LibrarySkipReason,
  refusalOf,
} from '../modules/content-engine/domain/library-growth';
import { ContentItemStatus } from '../modules/world-content/domain/world-content.constants';

/**
 * Adds the pictures of already published questions to the media library, by
 * the rules the publish path now applies by itself (`library-growth.ts`).
 *
 * Reads with the plain driver, so opening the database builds no index and
 * writes nothing. Oldest approval first: the first picture of a subject stays.
 * Idempotent. Run through `ai/scripts/backfill_media_library.ts`.
 */
export interface MediaLibraryBackfillReport {
  mode: 'DRY RUN' | 'APPLIED';
  database: string;
  /** Published questions that carry a media plan. */
  candidates: number;
  /** What was added, or would be on a dry run. */
  added: number;
  addedWithCleanLook: number;
  byKind: Record<string, number>;
  byProvider: Record<string, number>;
  byWorld: Record<string, number>;
  /** Where the added files came from, for the owner's licence decision. */
  bySource: Record<string, number>;
  skippedByReason: Record<string, number>;
  /** Every skipped picture but the engine's own drawings, which are counted. */
  skipped: Array<{
    candidateId: string;
    slotKey: string;
    provider: string;
    reason: LibrarySkipReason;
  }>;
}

interface CandidateRow {
  candidateId: string;
  jobId: string;
  authoring?: unknown;
  draft?: unknown;
  mediaPlan?: CandidateMediaSlot[];
  publishedContentItemId: string;
  updatedAt?: Date;
  reviewEvents?: Array<{
    action: string;
    actorId: string;
    actorEmail: string;
    occurredAt: Date;
  }>;
}

const DRAWN_BY_ENGINE = 'akwaan-composer';

const idsOf = (values: readonly string[]) =>
  [...new Set(values)]
    .filter((value) => ObjectId.isValid(value))
    .map((value) => new ObjectId(value));

const approvalOf = (row: CandidateRow) =>
  [...(row.reviewEvents ?? [])]
    .reverse()
    .find((event) => event.action === 'approved');

const approvedAt = (row: CandidateRow): number =>
  new Date(approvalOf(row)?.occurredAt ?? row.updatedAt ?? 0).getTime();

function sourceGroup(provider: string, sourceUrl?: string): string {
  if (provider === 'admin-upload') return 'admin-upload';
  let host = '';
  try {
    host = new URL(sourceUrl ?? '').hostname;
  } catch {
    // Nothing recorded to read.
  }
  if (provider.startsWith('wiki') || /(^|\.)wikimedia\.org$/.test(host))
    return 'wikimedia';
  if (/(^|\.)(unsplash|pexels)\.com$/.test(host)) return 'unsplash-or-pexels';
  return 'open-web';
}

export async function backfillMediaLibrary(
  db: Db,
  apply: boolean,
): Promise<MediaLibraryBackfillReport> {
  const library = db.collection('engine_media_library');
  const rows = await db
    .collection<CandidateRow>('engine_candidates')
    .find(
      {
        reviewStatus: 'approved',
        publishedContentItemId: { $type: 'string' },
        'mediaPlan.asset.url': { $type: 'string' },
      },
      {
        projection: {
          candidateId: 1,
          jobId: 1,
          authoring: 1,
          draft: 1,
          mediaPlan: 1,
          publishedContentItemId: 1,
          updatedAt: 1,
          reviewEvents: 1,
        },
      },
    )
    .toArray();
  const items = await db
    .collection('content_items')
    .find(
      {
        _id: { $in: idsOf(rows.map((row) => row.publishedContentItemId)) },
        status: ContentItemStatus.READY,
      },
      { projection: { _id: 1 } },
    )
    .toArray();
  const live = new Set(items.map((item) => String(item._id)));
  const published = rows
    .filter((row) => live.has(row.publishedContentItemId))
    .sort((a, b) => approvedAt(a) - approvedAt(b));
  const jobs = new Map(
    (
      await db
        .collection('engine_jobs')
        .find(
          { _id: { $in: idsOf(published.map((row) => row.jobId)) } },
          { projection: { worldKey: 1, scopeKey: 1, mechanicKey: 1 } },
        )
        .toArray()
    ).map((job) => [String(job._id), job]),
  );
  // The rights record decides, not the snapshot on the question.
  const blocked = new Set(
    (
      await db
        .collection('media_rights')
        .find(
          { 'assetRights.status': 'BLOCKED' },
          { projection: { assetUrl: 1 } },
        )
        .toArray()
    ).map((record) => String(record.assetUrl)),
  );
  const held = (await library
    .find({}, { projection: { kind: 1, keys: 1, asset: 1, approval: 1 } })
    .toArray()) as unknown as LibraryRowIdentity[];

  const report: MediaLibraryBackfillReport = {
    mode: apply ? 'APPLIED' : 'DRY RUN',
    database: db.databaseName,
    candidates: published.length,
    added: 0,
    addedWithCleanLook: 0,
    byKind: {},
    byProvider: {},
    byWorld: {},
    bySource: {},
    skippedByReason: {},
    skipped: [],
  };
  const count = (tally: Record<string, number>, key: string) => {
    tally[key] = (tally[key] ?? 0) + 1;
  };

  for (const row of published) {
    const job = jobs.get(row.jobId);
    if (!job) continue;
    const approver = approvalOf(row);
    for (const decision of approvedPicturesOf({
      candidateId: row.candidateId,
      worldKey: String(job.worldKey),
      scopeKey: String(job.scopeKey),
      mechanicKey: String(job.mechanicKey),
      authoring: row.authoring,
      draft: row.draft,
      mediaPlan: (row.mediaPlan ?? []).map((slot) =>
        slot.asset?.url && blocked.has(slot.asset.url)
          ? { ...slot, rights: { status: 'BLOCKED', source: 'media-rights' } }
          : slot,
      ),
    })) {
      const reason =
        decision.status === 'skipped'
          ? decision.reason
          : refusalOf(decision.picture, held);
      if (reason || decision.status === 'skipped') {
        const why = reason as LibrarySkipReason;
        count(report.skippedByReason, why);
        if (decision.provider !== DRAWN_BY_ENGINE)
          report.skipped.push({
            candidateId: row.candidateId,
            slotKey: decision.slotKey,
            provider: decision.provider,
            reason: why,
          });
        continue;
      }
      const { picture } = decision;
      if (apply) {
        const now = new Date();
        await library.insertOne({
          ...approvedRowOf(picture, {
            id: approver?.actorId ?? 'media-library-backfill',
            email: approver?.actorEmail ?? 'media-library-backfill',
          }),
          createdAt: now,
          updatedAt: now,
        });
      }
      held.push(picture);
      report.added += 1;
      if (picture.visualCheck) report.addedWithCleanLook += 1;
      count(report.byKind, picture.kind);
      count(report.byProvider, decision.provider);
      count(report.byWorld, picture.approval.worldKey);
      count(
        report.bySource,
        sourceGroup(decision.provider, picture.provenance.sourceUrl),
      );
    }
  }
  return report;
}

/** Prints the report as JSON. The address is never printed. */
export async function backfillMediaLibraryCli(
  args: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): Promise<void> {
  let client: MongoClient | undefined;
  try {
    const unknown = args.filter((arg) => arg !== '--apply');
    if (unknown.length) throw new Error(`Unknown option: ${unknown.join(' ')}`);
    const uri = env.MEDIA_LIBRARY_MONGODB_URI;
    if (!uri) throw new Error('Set MEDIA_LIBRARY_MONGODB_URI first');
    client = new MongoClient(uri);
    await client.connect();
    const report = await backfillMediaLibrary(
      client.db(),
      args.includes('--apply'),
    );
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // A driver error can quote the address it was given.
    console.error(
      `Media library backfill failed: ${message.replace(/mongodb(\+srv)?:\/\/\S+/g, '<uri>')}`,
    );
    process.exitCode = 1;
  } finally {
    await client?.close();
  }
}
