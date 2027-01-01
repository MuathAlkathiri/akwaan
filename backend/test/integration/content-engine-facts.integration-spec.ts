import { ConfigModule } from '@nestjs/config';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Types } from 'mongoose';
import { resolve as resolvePath } from 'path';
import { AuthoringContextService } from '../../src/modules/content-engine/application/authoring-context.service';
import { FactFeed } from '../../src/modules/content-engine/application/fact-feed.service';
import { FactHarvestService } from '../../src/modules/content-engine/application/fact-harvest.service';
import { ContentEngineModule } from '../../src/modules/content-engine/content-engine.module';
import {
  ENGINE_AI_PROVIDER,
  MICROS_PER_SAR,
} from '../../src/modules/content-engine/domain/content-engine.constants';
import { familyBankEntityId } from '../../src/modules/content-engine/domain/family-bank';
import { SafePageReader } from '../../src/modules/content-engine/infrastructure/safe-page.reader';
import { FakeAiProvider } from '../../src/modules/content-engine/testing/fake-ai.provider';
import { isolatedTestDatabaseUri } from '../helpers/test-database';

/**
 * The engine's fact store on a real database and the real ledger. The web and
 * the model are recorded: nothing here leaves the machine or costs anything.
 */
describe('engine facts (real MongoDB)', () => {
  const WORLD = 'kashkool';
  const DISTANCE = {
    worldKey: WORLD,
    scopeKey: 'aviation',
    familyKey: 'airport-distance',
  };
  const BRAND = {
    worldKey: WORLD,
    scopeKey: 'brands',
    familyKey: 'brand-country',
  };
  const SEARCH_MICROS = 4_000;
  const PAGES: Record<string, { title: string; text: string }> = {
    'https://en.wikipedia.org/wiki/Testa': {
      title: 'Testa',
      text: 'Testa is a furniture company founded in Sweden.',
    },
    'https://trade-journal.example/testa': {
      title: 'Testa history',
      text: 'The Testa shops began in Sweden long ago.',
    },
    'https://sabq.org/testa': {
      title: 'تيستا تفتح فرعها',
      text: 'افتتحت تيستا فرعها الجديد في الرياض.',
    },
  };
  const realFetch = global.fetch;
  let moduleRef: TestingModule;
  let database: Connection;
  let harvest: FactHarvestService;

  const collect = async (
    address: typeof DISTANCE,
    target = 20,
  ): Promise<void> => {
    const { finished } = await harvest.start({
      ...address,
      target,
      startedBy: 'test',
    });
    await finished;
  };
  const statusOf = ({ worldKey, scopeKey, familyKey }: typeof DISTANCE) =>
    moduleRef
      .get(AuthoringContextService)
      .resolveCanonicalFamiliesForScope({ worldKey, scopeKey })
      .families.find((family) => family.familyKey === familyKey);

  /** The model of this test: it lists one brand, then points at two sentences. */
  const asked = { lists: 0, readings: 0 };
  const reader = ({ prompt }: { prompt: string }) => {
    asked[prompt.startsWith('You list') ? 'lists' : 'readings'] += 1;
    if (prompt.startsWith('You list'))
      return JSON.stringify({
        subjects: [{ arabic: 'تيستا', english: 'Testa' }],
      });
    const addresses = [...prompt.matchAll(/address="([^"]+)"/g)].map(
      ([, address]) => address,
    );
    return JSON.stringify({
      topic: 'fine',
      form: 'unclear',
      formPage: -1,
      formSentence: '',
      arabicName: 'تيستا',
      englishName: 'Testa',
      year: 0,
      month: 0,
      pages: addresses.map((address, page) => ({
        page,
        about: true,
        ...(address.includes('sabq')
          ? { ask: -1, sentence: '', value: '', answer: -1 }
          : {
              ask: 0,
              sentence: PAGES[address].text,
              value: 'Sweden',
              answer: 0,
            }),
      })),
    });
  };

  beforeAll(async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        organic: Object.entries(PAGES).map(([link, { title, text }]) => ({
          link,
          title,
          snippet: `${text} تيستا Testa`,
        })),
      }),
    })) as unknown as typeof fetch;
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              CONTENT_ENGINE_ENABLED: 'true',
              ENGINE_FACT_STORE_ENABLED: 'true',
              ENGINE_HARVEST_JOB_CAP_SAR: '2',
              ENGINE_AUTHORING_ROOT: resolvePath(__dirname, '../../..'),
              AI_PROVIDER: 'fake',
              ENGINE_PROVIDER_NAME: 'fake',
              ENGINE_QUALITY_MODEL: 'fake-model',
              ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY: 'recorded',
              ENGINE_MODEL_PRICING: JSON.stringify({
                'fake/fake-model': {
                  inputMicrosPerMillion: MICROS_PER_SAR,
                  outputMicrosPerMillion: MICROS_PER_SAR,
                },
                'serper/search': { perCallMicros: SEARCH_MICROS },
              }),
              ENGINE_MONTHLY_CAP_SAR: '100',
              ENGINE_BATCH_CAP_SAR: '25',
            }),
          ],
        }),
        MongooseModule.forRoot(isolatedTestDatabaseUri('engine-facts')),
        ContentEngineModule,
      ],
    })
      .overrideProvider(ENGINE_AI_PROVIDER)
      .useValue(
        new FakeAiProvider({
          text: reader,
          usage: { promptTokens: 1_000, completionTokens: 200 },
        } as never),
      )
      .overrideProvider(SafePageReader)
      .useValue({
        tryRead: async (url: string) =>
          PAGES[url]
            ? { page: { url, ...PAGES[url] } }
            : { refused: 'REFUSED_BY_SITE' },
      })
      .compile();
    database = moduleRef.get<Connection>(getConnectionToken());
    harvest = moduleRef.get(FactHarvestService);
    await database.dropDatabase();
    await database.syncIndexes();
    const worldId = new Types.ObjectId();
    await database.collection('worlds').insertOne({
      _id: worldId,
      slug: WORLD,
      name: WORLD,
      status: 'active',
    });
    await database.collection('scopes').insertMany(
      ['aviation', 'brands'].map((slug) => ({
        worldId,
        slug,
        name: slug,
        status: 'active',
      })),
    );
  }, 60_000);

  afterAll(async () => {
    global.fetch = realFetch;
    await database?.dropDatabase();
    await moduleRef?.close();
  });

  it('works distances out for nothing, opens the family, and closes a stopped one for good', async () => {
    expect(statusOf(DISTANCE)?.status).toBe('paused');
    await collect(DISTANCE);

    const { left, facts } = await harvest.list(DISTANCE);
    expect(left).toBe(facts.length);
    expect(facts.length).toBeGreaterThan(50);
    expect(statusOf(DISTANCE)).toMatchObject({ status: 'active' });
    expect(
      await database.collection('engine_cost_ledger').countDocuments(),
    ).toBe(0);

    await harvest.stop({ ...DISTANCE, key: facts[0].key });
    await collect(DISTANCE);
    const after = await harvest.list(DISTANCE);
    expect(after.facts).toHaveLength(facts.length);
    expect(after.left).toBe(facts.length - 1);
    expect(
      statusOf(DISTANCE)?.bank?.some(({ key }) => key === facts[0].key),
    ).toBe(false);
  });

  it('keeps a brand with its proofs, and what it cost in the ledger', async () => {
    await collect(BRAND, 1);
    const { facts } = await harvest.list(BRAND, 'confirmed');
    expect(facts).toHaveLength(1);
    expect(facts[0]).toMatchObject({ value: 'السويد', valueKey: 'se' });
    expect(facts[0].sources).toHaveLength(2);

    const [run] = await harvest.listRuns(BRAND);
    expect(run).toMatchObject({ status: 'done', end: 'target' });
    const searches = (global.fetch as jest.Mock).mock.calls.length;
    // One round lists what six searches found, and the one brand is read once.
    expect(asked).toEqual({ lists: 6, readings: 1 });
    // Each is 1,200 tokens at a riyal a million, beside the searches.
    expect(run.spentSar).toBeCloseTo(
      (searches * SEARCH_MICROS + (asked.lists + asked.readings) * 1_200) /
        MICROS_PER_SAR,
      6,
    );
  });

  it('refuses a second job for a family that is being collected for', async () => {
    const start = () =>
      harvest.start({ ...DISTANCE, target: 1, startedBy: 'test' });
    const both = await Promise.allSettled([start(), start()]);
    await Promise.all(
      both.map((one) =>
        one.status === 'fulfilled' ? one.value.finished : undefined,
      ),
    );
    expect(both.map(({ status }) => status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
  });

  it('closes a family whose first questions the owner turned down', async () => {
    const jobId = new Types.ObjectId();
    await database.collection('engine_jobs').insertOne({
      _id: jobId,
      worldKey: WORLD,
      scopeKey: DISTANCE.scopeKey,
      idempotencyKey: 'early-stop',
    });
    const { facts } = await harvest.list(DISTANCE);
    await database.collection('engine_candidates').insertMany(
      facts.slice(0, 5).map(({ key }, at) => ({
        candidateId: `early-stop-${at}`,
        jobId: String(jobId),
        ordinal: at,
        reviewStatus: 'rejected',
        reviewDecision: {
          decidedAt: new Date(at),
          reasonCode: 'LOW_QUALITY',
          explanation: 'ممل',
        },
        authoring: { assignedSlot: { familyKey: DISTANCE.familyKey } },
        draft: {
          prompt: { ar: `سؤال ${at}` },
          metadata: { entityId: familyBankEntityId(DISTANCE.familyKey, key) },
        },
      })),
    );
    await moduleRef.get(FactFeed).refresh();
    expect(statusOf(DISTANCE)).toMatchObject({
      status: 'paused',
      pausedReason: expect.stringContaining('ممل (5)'),
    });
    expect((await harvest.list(DISTANCE)).stopped?.rejections).toHaveLength(5);
    await expect(collect(DISTANCE)).rejects.toMatchObject({
      response: { code: 'FAMILY_STOPPED_EARLY' },
    });
  });
});
