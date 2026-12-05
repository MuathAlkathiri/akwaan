import { MediaDiscoveryError } from '../domain/media-discovery';
import {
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
