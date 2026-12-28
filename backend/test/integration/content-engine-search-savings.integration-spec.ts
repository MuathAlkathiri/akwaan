import { Connection, createConnection, Types } from 'mongoose';
import { GenerationJobService } from '../../src/modules/content-engine/application/generation-job.service';
import { SerperSearchCache } from '../../src/modules/content-engine/infrastructure/serper-search-cache';
import {
  EngineJobDocument,
  EngineJobSchema,
} from '../../src/modules/content-engine/schemas/engine-job.schema';
import {
  EngineSearchCacheDocument,
  EngineSearchCacheSchema,
} from '../../src/modules/content-engine/schemas/engine-search-cache.schema';
import { isolatedTestDatabaseUri } from '../helpers/test-database';

/** What the unit tests take from fakes, against a real database. */
describe('Content Engine search savings (real MongoDB)', () => {
  let connection: Connection;

  beforeAll(async () => {
    connection = await createConnection(
      isolatedTestDatabaseUri('engine-search-savings'),
    ).asPromise();
    await connection.dropDatabase();
  });
  afterAll(async () => {
    await connection.dropDatabase();
    await connection.close();
  });

  it('adds searches and spent balances to a job that holds neither', async () => {
    const jobs = connection.model(EngineJobDocument.name, EngineJobSchema);
    const _id = new Types.ObjectId();
    await jobs.collection.insertOne({ _id, status: 'leased' });
    const service = new GenerationJobService(
      jobs as never,
      { get: () => undefined } as never,
    );
    for (let run = 0; run < 2; run += 1) {
      await service.recordSearchUsage(String(_id), {
        factSearches: 2,
        pictureSearches: 0,
        cacheHits: 1,
      });
      await service.recordCreditNotices(String(_id), [
        { service: 'serper', state: 'spent' },
      ]);
    }
    await expect(jobs.findById(_id).lean().exec()).resolves.toMatchObject({
      searchUsage: { factSearches: 4, pictureSearches: 0, cacheHits: 2 },
      creditNotices: [{ service: 'serper', state: 'spent' }],
    });
  });

  it('keeps an answer, replaces it, and has the database delete it', async () => {
    const model = connection.model(
      EngineSearchCacheDocument.name,
      EngineSearchCacheSchema,
    );
    await model.init();
    const cache = new SerperSearchCache(model as never);
    const answer = (title: string) => ({
      results: { images: [{ title }] },
      fetchedAt: new Date(),
    });
    const search = (endpoint: 'images' | 'search', query: string) => ({
      endpoint,
      query,
      count: 10,
    });
    await cache.keep(search('images', 'Saudi  Kabsa'), answer('old'));
    await cache.keep(search('images', 'saudi kabsa'), answer('new'));
    await expect(model.countDocuments()).resolves.toBe(1);
    await expect(
      cache.find(search('images', 'SAUDI KABSA')),
    ).resolves.toMatchObject({ results: { images: [{ title: 'new' }] } });
    await expect(
      cache.find(search('search', 'saudi kabsa')),
    ).resolves.toBeNull();
    const indexes = await model.collection.indexes();
    expect(indexes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: { key: 1 }, unique: true }),
        expect.objectContaining({
          key: { expiresAt: 1 },
          expireAfterSeconds: 0,
        }),
      ]),
    );
  });
});
