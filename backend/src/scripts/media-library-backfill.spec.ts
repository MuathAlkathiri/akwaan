import { memoryCollection } from '../modules/content-engine/testing/memory-collection';
import {
  backfillMediaLibrary,
  backfillMediaLibraryCli,
} from './media-library-backfill';

const id = (n: number) => n.toString(16).padStart(24, '0');
const JOB = id(1);

const fixture = () => {
  const library = memoryCollection();
  const items = memoryCollection();
  const candidates = memoryCollection();
  const rights = memoryCollection();
  const jobs = memoryCollection([
    { _id: JOB, worldKey: 'football', scopeKey: 'clubs', mechanicKey: 'bomb' },
  ]);
  let n = 100;
  const publish = (
    subject: string,
    options: {
      provider?: string;
      file?: string;
      approvedAt?: string;
      itemStatus?: string;
      sourceUrl?: string;
    } = {},
  ) => {
    n += 1;
    const file = (options.file ?? n.toString(16)).padEnd(64, '0');
    const url = `https://cdn.example/engine-${file}.png`;
    items.rows.push({ _id: id(n), status: options.itemStatus ?? 'ready' });
    candidates.rows.push({
      candidateId: `cand-${n}`,
      jobId: JOB,
      reviewStatus: 'approved',
      publishedContentItemId: id(n),
      draft: { answerPayload: { acceptedAnswers: [subject] } },
      authoring: {
        mediaIntent: {
          slotKey: 'item-image',
          subject,
          kind: 'club-or-brand-mark',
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
            url,
            mimetype: 'image/png',
            width: 600,
            height: 600,
            sha256: file,
          },
          provenance: {
            acquisition: 'retrieve',
            provider: options.provider ?? 'brave-search',
            ...(options.sourceUrl ? { sourceUrl: options.sourceUrl } : {}),
          },
          visualCheck: { status: 'clear' },
        },
      ],
      reviewEvents: [
        {
          action: 'approved',
          actorId: 'owner-1',
          actorEmail: 'owner@example.test',
          occurredAt: new Date(options.approvedAt ?? '2026-12-01'),
        },
      ],
    });
    return { url, candidateId: `cand-${n}` };
  };
  const collections: Record<string, unknown> = {
    engine_media_library: library,
    engine_candidates: candidates,
    engine_jobs: jobs,
    content_items: items,
    media_rights: rights,
  };
  const db = {
    databaseName: 'fixture_test',
    collection: (name: string) => collections[name],
  } as never;
  return { db, library, rights, publish };
};

describe('media library backfill', () => {
  it('counts what it would add and why it skips the rest, and writes nothing', async () => {
    const { db, library, rights, publish } = fixture();
    publish('Arsenal');
    publish('Chelsea', {
      provider: 'wikimedia-commons',
      sourceUrl: 'https://upload.wikimedia.org/c.png',
    });
    publish('Everton', { sourceUrl: 'https://images.pexels.com/e.png' });
    publish('Drawn', { provider: 'akwaan-composer' });
    publish('Retired', { itemStatus: 'archived' });
    const pulled = publish('Fulham');
    rights.rows.push({
      assetUrl: pulled.url,
      assetRights: { status: 'BLOCKED' },
    });

    const report = await backfillMediaLibrary(db, false);
    expect(report).toMatchObject({
      mode: 'DRY RUN',
      candidates: 5,
      added: 3,
      addedWithCleanLook: 3,
      byKind: { 'club-or-brand-mark': 3 },
      byProvider: { 'brave-search': 2, 'wikimedia-commons': 1 },
      byWorld: { football: 3 },
      bySource: { 'open-web': 1, wikimedia: 1, 'unsplash-or-pexels': 1 },
      skippedByReason: { PROVIDER_NOT_KEPT: 1, RIGHTS_BLOCKED: 1 },
      skipped: [{ candidateId: pulled.candidateId, reason: 'RIGHTS_BLOCKED' }],
    });
    expect(library.insertOne).not.toHaveBeenCalled();
    expect(library.rows).toHaveLength(0);
  });

  it('writes with --apply what the dry run promised, and nothing on a second run', async () => {
    const { db, library, publish } = fixture();
    publish('Arsenal', { file: 'd', approvedAt: '2026-12-04' });
    publish('Arsenal', { file: 'a', approvedAt: '2026-12-01' });
    publish('Arsenal', { file: 'b', approvedAt: '2026-12-02' });
    publish('Arsenal', { file: 'c', approvedAt: '2026-12-03' });
    publish('Arsenal FC', { file: 'a', approvedAt: '2026-12-05' });

    const promised = await backfillMediaLibrary(db, false);
    const written = await backfillMediaLibrary(db, true);
    expect({ ...written, mode: 'DRY RUN' }).toEqual(promised);
    // The first three approved stay; the fourth and the repeated file do not.
    expect(library.rows.map((row) => row.asset.sha256[0])).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(written.skippedByReason).toEqual({
      SUBJECT_FULL: 1,
      ALREADY_IN_LIBRARY: 1,
    });
    expect(library.rows[0]).toMatchObject({
      createdByEmail: 'owner@example.test',
      approval: { subject: 'Arsenal', worldKey: 'football' },
      createdAt: expect.any(Date),
    });

    expect((await backfillMediaLibrary(db, true)).added).toBe(0);
    expect(library.rows).toHaveLength(3);
  });

  it('refuses to start without an address or with an unknown option', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation();
    const before = process.exitCode;
    await backfillMediaLibraryCli([], {});
    await backfillMediaLibraryCli(['--aply'], {
      MEDIA_LIBRARY_MONGODB_URI: 'mongodb://user:secret@host/db',
    });
    process.exitCode = before;
    const printed = error.mock.calls.flat().join('\n');
    error.mockRestore();
    expect(printed).toContain('Set MEDIA_LIBRARY_MONGODB_URI first');
    expect(printed).toContain('Unknown option: --aply');
    expect(printed).not.toContain('secret');
  });
});
