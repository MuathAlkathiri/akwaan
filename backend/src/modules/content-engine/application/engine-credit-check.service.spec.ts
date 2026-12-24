import { TRAVEL_CALL_SLUG } from '../../world-content/domain/world-content.constants';
import {
  EngineCreditCheckService,
  estimatedSearches,
} from './engine-credit-check.service';
import {
  serperCreditsExhausted,
  serperGateFor,
} from '../infrastructure/serper-http';

const picture = {
  familyKey: 'dishes',
  evidenceType: 'image' as const,
  imageAcquisition: 'retrieve' as const,
};
const text = { familyKey: 'general', evidenceType: 'none' as const };
const composed = { familyKey: 'bomb-first-letters' };
const batch = (slots: object[], over: object = {}) => ({
  mechanicKey: 'bomb',
  scopeKey: 'restaurants-fast-food',
  slots: slots as never,
  ...over,
});

let keys = 0;
function build(
  answer: (url: string) => { status?: number; body?: unknown } | Error,
  env: Record<string, string | undefined> = {},
) {
  const serperKey = `serper-${(keys += 1)}`;
  const values: Record<string, string | undefined> = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    ENGINE_EVIDENCE_RETRIEVAL_ENABLED: 'true',
    ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'serper',
    ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY: serperKey,
    ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'sk-or-clean',
    ...env,
  };
  const fetchImpl = jest.fn(
    async (...[url]: [url: string, init?: RequestInit]) => {
      const reply = answer(url);
      if (reply instanceof Error) throw reply;
      const status = reply.status ?? 200;
      return { ok: status < 400, status, json: async () => reply.body };
    },
  );
  const service = new EngineCreditCheckService(
    { get: (key: string) => values[key] } as never,
    fetchImpl as unknown as typeof fetch,
  );
  return { service, fetchImpl, serperKey };
}

describe('the Serper balance before a batch', () => {
  it('is read with the key, by a GET, and a spent one is named', async () => {
    const { service, fetchImpl, serperKey } = build(() => ({
      body: { balance: 0, rateLimit: 5 },
    }));
    expect(await service.spentSearchService(batch([picture]))).toBe('serper');
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://google.serper.dev/account');
    expect(init).toMatchObject({
      method: 'GET',
      headers: { 'X-API-KEY': serperKey },
    });
  });

  it('counts a balance too small for one question as spent', async () => {
    const low = build(() => ({ body: { balance: 7 } }));
    expect(await low.service.spentSearchService(batch([text]))).toBe('serper');
    const enough = build(() => ({ body: { balance: 8 } }));
    expect(await enough.service.spentSearchService(batch([text]))).toBeNull();
  });

  it.each([
    ['a refused read', { status: 403, body: { message: 'Unauthorized' } }],
    ['a missing endpoint', { status: 404, body: {} }],
    ['a body with no balance', { body: { rateLimit: 5 } }],
    ['a balance that is no number', { body: { balance: null } }],
    ['a network failure', new Error('socket hang up')],
  ])('lets the batch run after %s', async (_name, reply) => {
    const { service } = build(() => reply as never);
    expect(await service.spentSearchService(batch([picture]))).toBeNull();
  });

  it('is not asked for a batch that searches for nothing', async () => {
    const { service, fetchImpl } = build(() => ({ body: { balance: 0 } }));
    expect(await service.spentSearchService(batch([composed]))).toBeNull();
    expect(
      await service.spentSearchService(
        batch([{ familyKey: 'banked', evidenceType: 'none' }], {
          families: [
            { familyKey: 'banked', bank: [{ readings: [{ source: 'x' }] }] },
          ],
        }),
      ),
    ).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('is not asked while neither search uses Serper', async () => {
    const { service, fetchImpl } = build(() => ({ body: { balance: 0 } }), {
      ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'wigolo',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'false',
    });
    expect(await service.spentSearchService(batch([picture]))).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('keeps a 402 while the balance cannot be read, and ends it on a topped-up one', async () => {
    let status = 500;
    const { service, serperKey } = build(() => ({
      status,
      body: { balance: 2500 },
    }));
    serperGateFor(serperKey).markCreditsExhausted();
    expect(await service.spentSearchService(batch([text]))).toBe('serper');
    status = 200;
    expect(await service.spentSearchService(batch([text]))).toBeNull();
    expect(serperCreditsExhausted(serperKey)).toBe(false);
  });

  it('may reuse a recent reading for a preview, never for a run', async () => {
    const { service, fetchImpl } = build(() => ({ body: { balance: 90 } }));
    await service.spentSearchService(batch([text]), { preview: true });
    await service.spentSearchService(batch([text]), { preview: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await service.spentSearchService(batch([text]));
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});

describe('the OpenRouter balance behind picture cleaning', () => {
  const credits = (total: number, used: number) => (url: string) =>
    url.endsWith('/credits')
      ? { body: { data: { total_credits: total, total_usage: used } } }
      : { body: { data: { limit_remaining: null } } };

  it('is low under the dollar image output needs', async () => {
    const { service, fetchImpl } = build(credits(10, 9.4));
    expect(await service.cleaningCreditLow(batch([picture]))).toBe(true);
    expect(fetchImpl.mock.calls[0][0]).toBe(
      'https://openrouter.ai/api/v1/credits',
    );
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({
      headers: { authorization: 'Bearer sk-or-clean' },
    });
    const enough = build(credits(10, 8));
    expect(await enough.service.cleaningCreditLow(batch([picture]))).toBe(
      false,
    );
  });

  it('falls back to the key’s own limit when the key may not read the account', async () => {
    const { service } = build((url) =>
      url.endsWith('/credits')
        ? { status: 403, body: {} }
        : { body: { data: { limit_remaining: 0.2 } } },
    );
    expect(await service.cleaningCreditLow(batch([picture]))).toBe(true);
  });

  it('is not low when it cannot be read', async () => {
    const { service } = build((url) =>
      url.endsWith('/credits')
        ? { status: 403, body: {} }
        : { body: { data: { limit_remaining: null } } },
    );
    expect(await service.cleaningCreditLow(batch([picture]))).toBe(false);
  });

  it('is not asked without a picture to clean, or on Google’s own transport', async () => {
    const words = build(credits(1, 1));
    expect(await words.service.cleaningCreditLow(batch([text]))).toBe(false);
    expect(words.fetchImpl).not.toHaveBeenCalled();
    const google = build(credits(1, 1), {
      ENGINE_GEMINI_IMAGE_CLEAN_API_KEY: 'AIza',
    });
    expect(await google.service.cleaningCreditLow(batch([picture]))).toBe(
      false,
    );
    expect(google.fetchImpl).not.toHaveBeenCalled();
  });
});

describe('the searches a batch may make', () => {
  const banked = { familyKey: 'banked', evidenceType: 'none' as const };
  const planned = batch([text, picture, banked], {
    families: [
      { familyKey: 'banked', bank: [{ readings: [{ source: 'x' }] }] },
    ],
  });

  it('are two for every slot that searches, facts and pictures apart', () => {
    // `text` searches its facts, `picture` its facts and a picture, and
    // `banked` nothing: its entry carries the sources' own words.
    expect(estimatedSearches(planned)).toBe(6);
    expect(estimatedSearches(batch([composed]))).toBe(0);
    expect(
      estimatedSearches({ ...planned, mechanicKey: TRAVEL_CALL_SLUG }),
    ).toBe(0);
  });
});
