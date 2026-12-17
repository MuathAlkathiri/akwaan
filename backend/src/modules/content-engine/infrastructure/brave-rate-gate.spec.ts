import { MediaDiscoveryError } from '../domain/media-discovery';
import { searchRequestBudget } from '../domain/search-request-budget';
import {
  BRAVE_CREDITS_COOLDOWN_MS,
  BRAVE_RATE_LIMIT_RETRIES,
  BraveRateGate,
  braveGateFor,
  braveJson,
} from './brave-rate-gate';
import { BraveImageSearchDiscoveryProvider } from './brave-image-search.discovery';
import { BraveWebFactEvidenceRetriever } from './brave-web-fact-evidence.retriever';

const response = (status: number, body: unknown = {}) =>
  ({ ok: status < 300, status, json: async () => body }) as Response;

describe('BraveRateGate', () => {
  it('never gives two concurrent callers the same moment', async () => {
    // The old spacing read its clock before the previous waiter wrote it, so
    // the third of three concurrent calls left with the second.
    const waits: number[] = [];
    const gate = new BraveRateGate({
      minIntervalMs: 1_000,
      now: () => 0,
      sleep: async (ms) => {
        waits.push(ms);
      },
    });
    await Promise.all([1, 2, 3, 4].map(() => gate.acquire()));
    // The first leaves at once; each after it a full interval later.
    expect(waits).toEqual([1_000, 2_000, 3_000]);
  });

  it('is one queue per key, shared by the fact search and the image search', () => {
    expect(braveGateFor('key-a')).toBe(braveGateFor('key-a'));
    expect(braveGateFor('key-a')).not.toBe(braveGateFor('key-b'));
    const facts = new BraveWebFactEvidenceRetriever('key-shared');
    const images = new BraveImageSearchDiscoveryProvider('key-shared');
    expect((facts as any).gate).toBe((images as any).gate);
  });
});

describe('braveJson', () => {
  const url = new URL('https://api.search.brave.com/res/v1/web/search?q=x');

  it('waits out a 429 and asks again', async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(response(429))
      .mockResolvedValueOnce(response(200, { web: { results: [] } }));
    const gate = new BraveRateGate({ minIntervalMs: 0 });
    const backOff = jest.spyOn(gate, 'backOff');
    await expect(
      braveJson(gate, url, { fetchImpl: fetchImpl as unknown as typeof fetch }),
    ).resolves.toEqual({ web: { results: [] } });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(backOff).toHaveBeenCalledTimes(1);
  });

  it('keeps calls made together within the batch’s searches', async () => {
    const fetchImpl = jest.fn().mockResolvedValue(response(200));
    const gate = new BraveRateGate({ now: () => 0, sleep: async () => {} });
    const budget = { used: 0, max: 2 };
    const results = await searchRequestBudget.run(budget, () =>
      Promise.allSettled(
        [1, 2, 3, 4].map(() =>
          braveJson(gate, url, {
            fetchImpl: fetchImpl as unknown as typeof fetch,
          }),
        ),
      ),
    );
    expect(results.map((result) => result.status)).toEqual([
      'fulfilled',
      'fulfilled',
      'rejected',
      'rejected',
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(budget.used).toBe(2);
  });

  it('gives up after its retries, and never retries another failure', async () => {
    const limited = jest.fn().mockResolvedValue(response(429));
    const gate = new BraveRateGate({ minIntervalMs: 0 });
    await expect(
      braveJson(gate, url, { fetchImpl: limited as unknown as typeof fetch }),
    ).rejects.toBeInstanceOf(MediaDiscoveryError);
    expect(limited).toHaveBeenCalledTimes(BRAVE_RATE_LIMIT_RETRIES + 1);

    const refused = jest.fn().mockResolvedValue(response(401));
    await expect(
      braveJson(gate, url, { fetchImpl: refused as unknown as typeof fetch }),
    ).rejects.toMatchObject({ status: 401 });
    expect(refused).toHaveBeenCalledTimes(1);
  });
});

describe('spending guards', () => {
  const url = new URL('https://api.search.brave.com/res/v1/web/search?q=x');

  it('stops asking after a 402 until the cooldown passes, and says so', async () => {
    // 2026-12-05: the balance ran out and every later request was refused;
    // each refusal still left the question without a check or a picture.
    let now = 0;
    const gate = new BraveRateGate({ minIntervalMs: 0, now: () => now });
    const spent = jest.fn().mockResolvedValue(response(402));
    await expect(
      braveJson(gate, url, { fetchImpl: spent as unknown as typeof fetch }),
    ).rejects.toMatchObject({ code: 'DISCOVERY_CREDITS_EXHAUSTED' });
    await expect(
      braveJson(gate, url, { fetchImpl: spent as unknown as typeof fetch }),
    ).rejects.toMatchObject({ code: 'DISCOVERY_CREDITS_EXHAUSTED' });
    expect(spent).toHaveBeenCalledTimes(1);
    expect(gate.creditsExhausted()).toBe(true);

    now += BRAVE_CREDITS_COOLDOWN_MS;
    const topped = jest.fn().mockResolvedValue(response(200, { ok: true }));
    await expect(
      braveJson(gate, url, { fetchImpl: topped as unknown as typeof fetch }),
    ).resolves.toEqual({ ok: true });
  });

  it('keeps a batch to its own number of paid searches', async () => {
    const gate = new BraveRateGate({ minIntervalMs: 0 });
    const fetchImpl = jest.fn().mockResolvedValue(response(200, {}));
    const options = { fetchImpl: fetchImpl as unknown as typeof fetch };
    await searchRequestBudget.run({ used: 0, max: 2 }, async () => {
      await braveJson(gate, url, options);
      await braveJson(gate, url, options);
      await expect(braveJson(gate, url, options)).rejects.toMatchObject({
        code: 'DISCOVERY_BATCH_LIMIT',
      });
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    // Outside a batch nothing is counted.
    await braveJson(gate, url, options);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });
});
