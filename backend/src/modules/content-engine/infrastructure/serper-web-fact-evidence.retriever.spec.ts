import { ConfigService } from '@nestjs/config';
import { factEvidenceRetrieverFor } from './fact-evidence-retriever.factory';
import { SerperRateGate } from './serper-http';
import { SerperWebFactEvidenceRetriever } from './serper-web-fact-evidence.retriever';

describe('SerperWebFactEvidenceRetriever', () => {
  it('posts to Serper web search and maps answerBox + organic results', async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    const fetchImpl = jest.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init?.body)) });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          answerBox: {
            title: 'Call of Duty Wiki',
            link: 'https://callofduty.fandom.com/wiki/Stealth_Chopper',
            answer: 'Black Ops II',
            snippet: 'The Stealth Chopper is a Scorestreak in Black Ops II.',
          },
          organic: [
            {
              title: 'Stealth Chopper - Duplicate Link',
              link: 'https://callofduty.fandom.com/wiki/Stealth_Chopper',
              snippet: 'Duplicate URL should be skipped.',
            },
            {
              title: 'IGN Guide',
              link: 'https://www.ign.com/wikis/cod',
              snippet: 'Scorestreak overview &amp; guide.',
            },
          ],
        }),
      };
    });

    const retriever = new SerperWebFactEvidenceRetriever('serper-key', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      gate: new SerperRateGate({ retryBackoffMs: 0 }),
    });

    const first = await retriever.retrieve({
      claim: 'Stealth Chopper is a killstreak in Call of Duty: Modern Warfare 2.',
      attempt: 1,
      maxResults: 5,
    });
    expect(calls[0]).toEqual({
      url: 'https://google.serper.dev/search',
      body: {
        q: 'Stealth Chopper is a killstreak in Call of Duty: Modern Warfare 2',
        num: 5,
      },
    });
    expect(first).toHaveLength(2);
    expect(first[0]).toMatchObject({
      sourceId: 'callofduty.fandom.com#0',
      sourceName: 'Call of Duty Wiki',
      url: 'https://callofduty.fandom.com/wiki/Stealth_Chopper',
      excerpt: 'Black Ops II — The Stealth Chopper is a Scorestreak in Black Ops II.',
      relation: 'mentions',
    });
    expect(first[1]).toMatchObject({
      sourceId: 'www.ign.com#1',
      sourceName: 'IGN Guide',
      excerpt: 'Scorestreak overview & guide.',
      relation: 'mentions',
    });

    await retriever.retrieve({
      claim: 'Stealth Chopper is a killstreak in Call of Duty: Modern Warfare 2.',
      attempt: 2,
      maxResults: 3,
    });
    expect(calls[1].body).toEqual({
      q: 'Stealth Chopper Call of Duty',
      num: 3,
    });
  });

  it('wires Serper in factEvidenceRetrieverFor when named with its key', () => {
    const config = (values: Record<string, string>) =>
      ({ get: (key: string) => values[key] }) as unknown as ConfigService;
    const on = {
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_EVIDENCE_RETRIEVAL_ENABLED: 'true',
    };
    const wigolo = {} as never;

    expect(
      factEvidenceRetrieverFor(
        config({
          ...on,
          ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'serper',
          ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY: 'sk-serper',
        }),
        wigolo,
      ),
    ).toBeInstanceOf(SerperWebFactEvidenceRetriever);

    expect(
      factEvidenceRetrieverFor(
        config({
          ...on,
          ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'serper',
        }),
        wigolo,
      ),
    ).toBeUndefined();
  });
});
