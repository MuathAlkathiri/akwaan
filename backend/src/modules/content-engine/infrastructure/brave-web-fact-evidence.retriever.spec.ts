import { ConfigService } from '@nestjs/config';
import {
  BraveWebFactEvidenceRetriever,
  subjectQuery,
} from './brave-web-fact-evidence.retriever';
import { factEvidenceRetrieverFor } from './fact-evidence-retriever.factory';
import { WigoloFactEvidenceRetriever } from './wigolo-fact-evidence.retriever';

describe('BraveWebFactEvidenceRetriever', () => {
  const payload = {
    web: {
      results: [
        {
          url: 'https://callofduty.fandom.com/wiki/Stealth_Chopper',
          title: 'Stealth Chopper | Call of Duty Wiki | Fandom',
          description:
            'The <strong>Stealth Chopper</strong> is a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile.',
          extra_snippets: ['It appears in several missions.'],
        },
        { url: 'not a url', description: 'dropped' },
        { url: 'https://example.test/empty', description: '   ' },
        {
          url: 'https://www.reddit.com/r/x',
          description: 'it doesn&#x27;t show on the mini-map',
        },
      ],
    },
  };
  const fetchImpl = jest.fn(
    async () =>
      ({ ok: true, status: 200, json: async () => payload }) as Response,
  );
  const retriever = () =>
    new BraveWebFactEvidenceRetriever('key-1', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      sleep: async () => undefined,
    });

  beforeEach(() => fetchImpl.mockClear());

  it('returns real pages with their own text, every one only mentioning the claim', async () => {
    const rows = await retriever().retrieve({
      claim:
        'Stealth Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2.',
      attempt: 1,
      maxResults: 5,
    });
    expect(rows).toEqual([
      expect.objectContaining({
        sourceId: 'callofduty.fandom.com#0',
        sourceName: 'Stealth Chopper | Call of Duty Wiki | Fandom',
        excerpt:
          'The Stealth Chopper is a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile. … It appears in several missions.',
        relation: 'mentions',
      }),
      expect.objectContaining({
        sourceName: 'www.reddit.com',
        excerpt: "it doesn't show on the mini-map",
        relation: 'mentions',
      }),
    ]);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      { headers: Record<string, string> },
    ];
    expect(new URL(url).searchParams.get('q')).toBe(
      'Stealth Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2',
    );
    expect(init.headers['x-subscription-token']).toBe('key-1');
  });

  it('asks for the subject alone on a second attempt', async () => {
    await retriever().retrieve({
      claim:
        'Stealth Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2.',
      attempt: 2,
      maxResults: 5,
    });
    const [url] = fetchImpl.mock.calls[0] as unknown as [string];
    expect(new URL(url).searchParams.get('q')).toBe(
      'Stealth Chopper Call of Duty',
    );
  });

  it.each([
    [
      'The Ballistic Knife is a throwing knife equipment item in Call of Duty: Modern Warfare 2',
      'Ballistic Knife Call of Duty',
    ],
    [
      'Tactical Insertion is a perk in Call of Duty: Black Ops that spawns the player',
      'Tactical Insertion Call of Duty',
    ],
    ['Rust was added in 2009', 'Rust wiki'],
    ['No verb here at all', 'No verb here at all wiki'],
  ])('subjectQuery(%s) is %s', (claim, query) => {
    expect(subjectQuery(claim)).toBe(query);
  });

  it('spaces its calls for the key plan', async () => {
    let clock = 0;
    const waits: number[] = [];
    const spaced = new BraveWebFactEvidenceRetriever('k', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      minIntervalMs: 1_000,
      now: () => clock,
      sleep: async (ms) => {
        waits.push(ms);
        clock += ms;
      },
    });
    clock = 5_000;
    await spaced.retrieve({ claim: 'a is b', attempt: 1, maxResults: 1 });
    clock += 300;
    await spaced.retrieve({ claim: 'a is b', attempt: 2, maxResults: 1 });
    expect(waits).toEqual([700]);
  });
});

describe('factEvidenceRetrieverFor', () => {
  const config = (values: Record<string, string>) =>
    ({ get: (key: string) => values[key] }) as unknown as ConfigService;
  const on = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_EVIDENCE_RETRIEVAL_ENABLED: 'true',
  };
  const wigolo = {} as never;

  it('stays unbound unless the engine and retrieval are both on', () => {
    expect(factEvidenceRetrieverFor(config({}), wigolo)).toBeUndefined();
    expect(
      factEvidenceRetrieverFor(
        config({ CONTENT_ENGINE_ENABLED: 'true', WIGOLO_ENABLED: 'true' }),
        wigolo,
      ),
    ).toBeUndefined();
  });

  it('keeps Wigolo as the default, behind its own switch', () => {
    expect(factEvidenceRetrieverFor(config(on), wigolo)).toBeUndefined();
    expect(
      factEvidenceRetrieverFor(
        config({ ...on, WIGOLO_ENABLED: 'true' }),
        wigolo,
      ),
    ).toBeInstanceOf(WigoloFactEvidenceRetriever);
  });

  it('uses Brave only when explicitly enabled, named, and given its key', () => {
    expect(
      factEvidenceRetrieverFor(
        config({
          ...on,
          ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'Brave',
          ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY: 'k',
        }),
        wigolo,
      ),
    ).toBeUndefined();
    expect(
      factEvidenceRetrieverFor(
        config({
          ...on,
          ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'Brave',
          ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED: 'true',
          ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY: 'k',
        }),
        wigolo,
      ),
    ).toBeInstanceOf(BraveWebFactEvidenceRetriever);
    expect(
      factEvidenceRetrieverFor(
        config({
          ...on,
          ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'brave',
          ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED: 'true',
        }),
        wigolo,
      ),
    ).toBeUndefined();
  });

  it('binds nothing for a provider it does not know, rather than another search', () => {
    expect(
      factEvidenceRetrieverFor(
        config({
          ...on,
          WIGOLO_ENABLED: 'true',
          ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'brvae',
          ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY: 'k',
        }),
        wigolo,
      ),
    ).toBeUndefined();
  });
});
