import { MediaDiscoveryError } from '../domain/media-discovery';
import { SerperRateGate } from './serper-http';
import {
  SERPER_SEARCH_PROVIDER,
  SerperImageSearchDiscoveryProvider,
} from './serper-image-search.discovery';

const okJson = (body: unknown) => ({
  ok: true,
  status: 200,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

describe('SerperImageSearchDiscoveryProvider', () => {
  it('posts to Serper images with X-API-KEY and filters stock, pinterest, wikia and invalid rows', async () => {
    let seenUrl = '';
    let seenInit: RequestInit | undefined;
    const fetchImpl = jest.fn(async (url: string, init?: RequestInit) => {
      seenUrl = url;
      seenInit = init;
      return okJson({
        images: [
          {
            title: 'Naruto Uzumaki',
            imageUrl: 'https://cdn.example.com/naruto.jpg',
            imageWidth: 1200,
            imageHeight: 800,
            thumbnailUrl: 'https://encrypted-tbn0.gstatic.com/thumb1',
            source: 'Example Anime',
            domain: 'example.com',
            link: 'https://example.com/naruto',
          },
          {
            title: 'Wikia blocked',
            imageUrl: 'https://static.wikia.nocookie.net/naruto/img.png',
            imageWidth: 1000,
            imageHeight: 1000,
            link: 'https://naruto.fandom.com/wiki/Naruto',
          },
          {
            title: 'Stock photo',
            imageUrl: 'https://media.gettyimages.com/id/123/photo.jpg',
            imageWidth: 1000,
            imageHeight: 800,
            link: 'https://www.gettyimages.com/detail/123',
          },
          {
            title: 'Pinterest repost',
            imageUrl: 'https://i.pinimg.com/736x/ab/cd/ef.jpg',
            imageWidth: 736,
            imageHeight: 736,
            link: 'https://www.pinterest.com/pin/123/',
          },
          {
            title: 'No dimensions',
            imageUrl: 'https://cdn.example.com/nodims.png',
            link: 'https://example.com/nodims',
          },
          {
            title: 'Insecure http',
            imageUrl: 'http://cdn.example.com/http.jpg',
            imageWidth: 800,
            imageHeight: 600,
            link: 'https://example.com/http',
          },
        ],
      });
    });

    const provider = new SerperImageSearchDiscoveryProvider('secret-serper-key', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      gate: new SerperRateGate({ retryBackoffMs: 0 }),
    });

    const results = await provider.search('Naruto (Uzumaki)', {
      limit: 5,
      kind: 'subject-photo',
    });

    expect(seenUrl).toBe('https://google.serper.dev/images');
    expect(seenInit?.method).toBe('POST');
    expect((seenInit?.headers as Record<string, string>)['X-API-KEY']).toBe(
      'secret-serper-key',
    );
    expect(JSON.parse(String(seenInit?.body))).toEqual({
      q: 'Naruto Uzumaki',
      num: 10,
    });
    expect(results).toEqual([
      {
        provider: SERPER_SEARCH_PROVIDER,
        rank: 0,
        matchedPhrase: 'Naruto (Uzumaki)',
        title: 'Naruto Uzumaki',
        downloadUrl: 'https://cdn.example.com/naruto.jpg',
        width: 1200,
        height: 800,
        originalUrl: 'https://cdn.example.com/naruto.jpg',
        pageUrl: 'https://example.com/naruto',
        originalMimetype: 'image/jpeg',
        licence: { name: null, url: null, attributionRequired: null },
        author: null,
        credit: 'Example Anime',
        previewUrl: 'https://encrypted-tbn0.gstatic.com/thumb1',
      },
    ]);
  });

  it('appends logo for club-or-brand-mark queries', async () => {
    let sentBody = '';
    const fetchImpl = jest.fn(async (_url: string, init?: RequestInit) => {
      sentBody = String(init?.body ?? '');
      return okJson({ images: [] });
    });

    const provider = new SerperImageSearchDiscoveryProvider('key-logo', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      gate: new SerperRateGate({ retryBackoffMs: 0 }),
    });

    await provider.search('Al Hilal', {
      limit: 3,
      kind: 'club-or-brand-mark',
    });
    expect(JSON.parse(sentBody)).toEqual({ q: 'Al Hilal logo', num: 6 });
  });

  it('retries 429 and marks credits exhausted on 400 Not enough credits without leaking the key', async () => {
    let calls = 0;
    const fetchImpl = jest.fn(async () => {
      calls += 1;
      if (calls === 1) {
        return {
          ok: false,
          status: 429,
          text: async () => 'Too Many Requests',
        };
      }
      return {
        ok: false,
        status: 400,
        text: async () => JSON.stringify({ message: 'Not enough credits' }),
      };
    });

    const gate = new SerperRateGate({ retryBackoffMs: 0 });
    const provider = new SerperImageSearchDiscoveryProvider('super-secret-key', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      gate,
    });

    await expect(
      provider.search('Elden Ring', { limit: 3, kind: 'subject-photo' }),
    ).rejects.toMatchObject({
      code: 'DISCOVERY_CREDITS_EXHAUSTED',
    });
    expect(calls).toBe(2);
    expect(gate.creditsExhausted()).toBe(true);

    // Subsequent call fails fast without hitting fetch again.
    try {
      await provider.search('Elden Ring', { limit: 3, kind: 'subject-photo' });
      fail('expected DISCOVERY_CREDITS_EXHAUSTED');
    } catch (err) {
      expect(err).toBeInstanceOf(MediaDiscoveryError);
      expect((err as Error).message).not.toContain('super-secret-key');
    }
    expect(calls).toBe(2);
  });
});
