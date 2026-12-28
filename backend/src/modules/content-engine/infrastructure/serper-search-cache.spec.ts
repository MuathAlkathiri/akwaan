import { createHash } from 'node:crypto';
import { searchRequestBudget } from '../domain/search-request-budget';
import { EngineSearchCacheSchema } from '../schemas/engine-search-cache.schema';
import { SerperRateGate } from './serper-http';
import { SerperImageSearchDiscoveryProvider } from './serper-image-search.discovery';
import { SerperSearchCache, serperSearch } from './serper-search-cache';
import { SerperWebFactEvidenceRetriever } from './serper-web-fact-evidence.retriever';

const DAY = 24 * 60 * 60_000;

/** The collection, as far as the cache uses it. */
const collection = () => {
  const docs = new Map<string, Record<string, any>>();
  const model = {
    findOne: jest.fn((filter: { key: string; expiresAt: { $gt: Date } }) => ({
      lean: () => ({
        exec: async () => {
          const doc = docs.get(filter.key);
          return doc && doc.expiresAt > filter.expiresAt.$gt ? doc : null;
        },
      }),
    })),
    updateOne: jest.fn(
      (filter: { key: string }, update: { $set: Record<string, any> }) => ({
        exec: async () => {
          docs.set(filter.key, structuredClone(update.$set));
        },
      }),
    ),
  };
  return { docs, model };
};

const IMAGE = {
  title: 'Kabsa',
  imageUrl: 'https://cdn.example.com/kabsa.jpg',
  imageWidth: 1200,
  imageHeight: 800,
  link: 'https://example.com/kabsa',
  position: 1,
};
const PAGE = {
  link: 'https://example.com/kabsa',
  title: 'Kabsa',
  snippet: 'Kabsa is a rice dish.',
};

const setup = (answer: () => { status?: number; body: unknown }) => {
  const store = collection();
  let now = Date.parse('2026-12-22T00:00:00Z');
  const cache = new SerperSearchCache(store.model as never, () => now);
  const fetchImpl = jest.fn(async () => {
    const { status = 200, body } = answer();
    return {
      ok: status < 400,
      status,
      json: async () => body,
      text: async () => JSON.stringify(body),
    };
  });
  const gate = new SerperRateGate({ retryBackoffMs: 0 });
  const options = { fetchImpl: fetchImpl as never, gate, cache };
  const images = new SerperImageSearchDiscoveryProvider('key', options);
  const facts = new SerperWebFactEvidenceRetriever('key', options);
  return {
    ...store,
    cache,
    gate,
    fetchImpl,
    images: (phrase: string, limit = 5) =>
      images.search(phrase, { limit } as never),
    facts: (claim: string, maxResults = 5) =>
      facts.retrieve({ claim, attempt: 1, maxResults }),
    later: (ms: number) => (now += ms),
  };
};

describe('Serper results are kept and used again', () => {
  it('asks once for the same picture search, however it is spaced or cased', async () => {
    const at = setup(() => ({ body: { images: [IMAGE] } }));
    const first = await at.images('Saudi  Kabsa');
    const again = await at.images(' saudi kabsa ');
    expect(at.fetchImpl).toHaveBeenCalledTimes(1);
    expect(first).toHaveLength(1);
    expect(again[0].downloadUrl).toBe(first[0].downloadUrl);
  });

  it('asks again for another query, another count, or the other endpoint', async () => {
    const at = setup(() => ({ body: { images: [IMAGE], organic: [PAGE] } }));
    await at.images('كبسة');
    await at.images('منسف');
    await at.images('كبسة', 8);
    await at.facts('كبسة', 10);
    expect(at.fetchImpl).toHaveBeenCalledTimes(4);
  });

  it('keeps a search made from Saudi Arabia apart from one that names no country', async () => {
    const at = setup(() => ({ body: { organic: [PAGE] } }));
    const search = (place: { country?: string; language?: string }) =>
      serperSearch(
        { endpoint: 'search', query: 'لابوبو', count: 10, ...place },
        { apiKey: 'key', gate: at.gate, cache: at.cache },
        { fetchImpl: at.fetchImpl as never },
      );
    await search({});
    await search({ country: 'sa', language: 'ar' });
    await search({ country: 'sa', language: 'en' });
    await search({ country: 'us', language: 'ar' });
    expect(at.fetchImpl).toHaveBeenCalledTimes(4);
    const bodies = at.fetchImpl.mock.calls.map((call: unknown[]) =>
      JSON.parse((call[1] as { body: string }).body),
    );
    expect(bodies[0]).toEqual({ q: 'لابوبو', num: 10 });
    expect(bodies[1]).toEqual({ q: 'لابوبو', num: 10, gl: 'sa', hl: 'ar' });

    expect((await search({ country: 'SA', language: 'ar' })).kept).toBe(true);
    // A search kept before countries existed is found by its old key.
    expect([...at.docs.keys()][0]).toBe(
      createHash('sha256')
        .update(JSON.stringify(['search', 'لابوبو', 10]))
        .digest('hex'),
    );
    expect(at.fetchImpl).toHaveBeenCalledTimes(4);
  });

  it('does not count a kept result against the batch, nor need credit for it', async () => {
    const at = setup(() => ({ body: { organic: [PAGE] } }));
    const run = { used: 0, max: 1 };
    await searchRequestBudget.run(run, async () => {
      await at.facts('Kabsa is a rice dish.');
      at.gate.markCreditsExhausted();
      const kept = await at.facts('Kabsa is a rice dish.');
      expect(kept).toHaveLength(1);
    });
    expect(run.used).toBe(1);
  });

  it('dates kept evidence from the day it was fetched', async () => {
    const at = setup(() => ({ body: { organic: [PAGE] } }));
    const [fresh] = await at.facts('Kabsa');
    at.later(2 * DAY);
    const [kept] = await at.facts('Kabsa');
    expect(kept.retrievedAt).toBe('2026-12-22T00:00:00.000Z');
    expect(kept.retrievedAt).toBe(fresh.retrievedAt);
  });

  it('forgets facts after a week and pictures after a month', async () => {
    const at = setup(() => ({ body: { images: [IMAGE], organic: [PAGE] } }));
    await at.facts('Kabsa');
    await at.images('Kabsa');
    at.later(8 * DAY);
    await at.facts('Kabsa');
    await at.images('Kabsa');
    expect(at.fetchImpl).toHaveBeenCalledTimes(3);
    at.later(23 * DAY);
    await at.images('Kabsa');
    expect(at.fetchImpl).toHaveBeenCalledTimes(4);
  });

  it.each([
    ['a refusal', { status: 500, body: {} }],
    ['a spent balance', { status: 402, body: {} }],
    ['an empty answer', { body: { images: [] } }],
    ['an answer without results', { body: { message: 'odd' } }],
  ])('never keeps %s', async (_name, answer) => {
    const at = setup(() => answer);
    await at.images('Kabsa').catch(() => undefined);
    expect(at.docs.size).toBe(0);
  });

  it('keeps only the fields it reads', async () => {
    const at = setup(() => ({
      body: { images: [IMAGE], searchParameters: { q: 'x' }, credits: 1 },
    }));
    await at.images('Kabsa');
    const [doc] = [...at.docs.values()];
    const { position, ...read } = IMAGE;
    expect(position).toBe(1);
    expect(doc.results).toEqual({ images: [read] });
  });

  it('searches as before when the store cannot be read or written', async () => {
    const at = setup(() => ({ body: { images: [IMAGE] } }));
    at.model.findOne.mockImplementation(() => {
      throw new Error('db');
    });
    at.model.updateOne.mockImplementation(() => {
      throw new Error('db');
    });
    await expect(at.images('Kabsa')).resolves.toHaveLength(1);
  });

  it('is deleted by the database itself once it expires', () => {
    expect(EngineSearchCacheSchema.indexes()).toEqual(
      expect.arrayContaining([
        [{ key: 1 }, expect.objectContaining({ unique: true })],
        [{ expiresAt: 1 }, expect.objectContaining({ expireAfterSeconds: 0 })],
      ]),
    );
  });
});
