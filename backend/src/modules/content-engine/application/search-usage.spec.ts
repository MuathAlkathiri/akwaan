import {
  noteSearch,
  searchRequestBudget,
} from '../domain/search-request-budget';
import { BraveRateGate } from '../infrastructure/brave-rate-gate';
import { BraveImageSearchDiscoveryProvider } from '../infrastructure/brave-image-search.discovery';
import { BraveWebFactEvidenceRetriever } from '../infrastructure/brave-web-fact-evidence.retriever';
import { SerperRateGate } from '../infrastructure/serper-http';
import { SerperImageSearchDiscoveryProvider } from '../infrastructure/serper-image-search.discovery';
import { SerperWebFactEvidenceRetriever } from '../infrastructure/serper-web-fact-evidence.retriever';
import { engineRun } from './engine-run.fixture';
import { GenerationJobService } from './generation-job.service';

const searched = async () => {
  noteSearch('factSearches');
  noteSearch('factSearches');
  return { state: 'SUPPORTED', claims: [] };
};

describe('what a batch says about its searches', () => {
  it('adds up the paid ones and the kept ones before it reads as finished', async () => {
    const job = engineRun({
      answers: [['كبسة', 'منسف']],
      verify: jest.fn(searched),
      enrich: async () => {
        noteSearch('pictureSearches');
        noteSearch('cacheHits');
        return null as never;
      },
    });
    let known: unknown;
    job.jobs.awaitReview.mockImplementationOnce(async () => {
      known = structuredClone(job.stored.searchUsage);
      return undefined;
    });
    await job.run();
    expect(known).toEqual({
      factSearches: 4,
      pictureSearches: 2,
      cacheHits: 2,
    });
    expect(job.stored.searchUsage).toEqual(known);
  });

  it('keeps the count of a run that died and adds the next run to it', async () => {
    const job = engineRun({ answers: [['كبسة', 'منسف']] });
    job.verify.mockImplementation(searched as never);
    job.verify.mockImplementationOnce(async () => {
      const result = await searched();
      job.loseLease();
      return result as never;
    });
    await expect(job.run(1)).rejects.toThrow();
    expect(job.stored.searchUsage).toMatchObject({ factSearches: 2 });
    job.regainLease();
    await job.run(2);
    // The first question was asked again: its result was never stored.
    expect(job.stored.searchUsage).toMatchObject({ factSearches: 6 });
  });

  it('records zeros for a batch that searched for nothing', async () => {
    const job = engineRun({ answers: [['كبسة']] });
    await job.run();
    expect(job.stored.searchUsage).toEqual({
      factSearches: 0,
      pictureSearches: 0,
      cacheHits: 0,
    });
  });

  it('is added to the job, never written over it', async () => {
    const updateOne = jest.fn(() => ({ exec: async () => ({}) }));
    await new GenerationJobService(
      { updateOne } as never,
      { get: () => undefined } as never,
    ).recordSearchUsage('j', {
      factSearches: 3,
      pictureSearches: 0,
      cacheHits: 1,
    });
    expect(updateOne).toHaveBeenCalledWith(
      { _id: 'j' },
      {
        $inc: {
          'searchUsage.factSearches': 3,
          'searchUsage.pictureSearches': 0,
          'searchUsage.cacheHits': 1,
        },
      },
    );
  });
});

describe('which searches are counted', () => {
  const fetching = (ok: boolean) =>
    (async () => ({
      ok,
      status: ok ? 200 : 500,
      json: async () => ({}),
      text: async () => '{}',
      headers: new Headers({ 'content-type': 'application/json' }),
    })) as never;
  const usageOf = async (call: () => Promise<unknown>) => {
    const run: { used: number; max: number; usage?: unknown } = {
      used: 0,
      max: 9,
    };
    await searchRequestBudget.run(run as never, () =>
      call().catch(() => undefined),
    );
    return run.usage;
  };
  const picture = { limit: 5 } as never;
  const claim = { claim: 'Kabsa', attempt: 1, maxResults: 5 };
  const none = { factSearches: 0, pictureSearches: 0, cacheHits: 0 };

  it('a picture search and a fact search, from either service', async () => {
    const serper = { fetchImpl: fetching(true), gate: new SerperRateGate() };
    const brave = {
      fetchImpl: fetching(true),
      gate: new BraveRateGate({ minIntervalMs: 0 }),
    };
    for (const provider of [
      new SerperImageSearchDiscoveryProvider('k', serper),
      new BraveImageSearchDiscoveryProvider('k', brave),
    ])
      await expect(
        usageOf(() => provider.search('Kabsa', picture)),
      ).resolves.toEqual({ ...none, pictureSearches: 1 });
    for (const retriever of [
      new SerperWebFactEvidenceRetriever('k', serper),
      new BraveWebFactEvidenceRetriever('k', brave),
    ])
      await expect(usageOf(() => retriever.retrieve(claim))).resolves.toEqual({
        ...none,
        factSearches: 1,
      });
  });

  it('a kept result as kept, and a failed search not at all', async () => {
    const kept = {
      find: async () => ({ results: {}, fetchedAt: new Date() }),
    } as never;
    await expect(
      usageOf(() =>
        new SerperWebFactEvidenceRetriever('k', {
          fetchImpl: fetching(false),
          cache: kept,
        }).retrieve(claim),
      ),
    ).resolves.toEqual({ ...none, cacheHits: 1 });
    await expect(
      usageOf(() =>
        new SerperWebFactEvidenceRetriever('k', {
          fetchImpl: fetching(false),
          gate: new SerperRateGate(),
        }).retrieve(claim),
      ),
    ).resolves.toBeUndefined();
  });
});
