import { MediaDiscoveryError } from '../domain/media-discovery';
import {
  BraveImageSearchDiscoveryProvider,
  isStockPhotoHost,
} from './brave-image-search.discovery';
import { BraveRateGate } from './brave-rate-gate';

const result = (over: Record<string, unknown> = {}) => ({
  title: 'Leicester City crest',
  url: 'https://site.example/page',
  source: 'site.example',
  thumbnail: { src: 'https://imgs.search.brave.com/thumb' },
  properties: {
    url: 'https://cdn.example/crest.png',
    width: 1200,
    height: 1200,
  },
  ...over,
});

const build = (body: unknown, status = 200) => {
  const fetchImpl = jest.fn<Promise<Response>, [string, RequestInit?]>(
    async () =>
      ({
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
      }) as Response,
  );
  const provider = new BraveImageSearchDiscoveryProvider('secret-key', {
    fetchImpl: fetchImpl as unknown as typeof fetch,
    gate: new BraveRateGate({ minIntervalMs: 0 }),
  });
  return { provider, fetchImpl };
};

describe('BraveImageSearchDiscoveryProvider', () => {
  it('is a fallback provider', () => {
    expect(build({}).provider.tier).toBe('fallback');
  });

  it('sends the key as a header, never in the address, with safe search on', async () => {
    const { provider, fetchImpl } = build({ results: [] });
    await provider.search('Stamford Bridge (stadium)', { limit: 6 });
    const [address, init] = fetchImpl.mock.calls[0];
    const url = new URL(address);
    expect(url.searchParams.get('q')).toBe('Stamford Bridge stadium');
    expect(url.searchParams.get('safesearch')).toBe('strict');
    expect(address).not.toContain('secret-key');
    expect(
      (init!.headers as Record<string, string>)['x-subscription-token'],
    ).toBe('secret-key');
  });

  it('asks for the logo when the subject is a club or brand mark', async () => {
    const { provider, fetchImpl } = build({ results: [] });
    await provider.search('Leicester City F.C.', {
      limit: 6,
      kind: 'club-or-brand-mark',
    });
    expect(new URL(fetchImpl.mock.calls[0][0]).searchParams.get('q')).toBe(
      'Leicester City F.C. logo',
    );
  });

  it('maps a result with no licence and no author, keeping the page it came from', async () => {
    const { provider } = build({ results: [result()] });
    const [media] = await provider.search('Leicester City F.C.', { limit: 6 });
    expect(media).toMatchObject({
      provider: 'brave-search',
      title: 'Leicester City crest',
      downloadUrl: 'https://cdn.example/crest.png',
      pageUrl: 'https://site.example/page',
      width: 1200,
      height: 1200,
      originalMimetype: 'image/png',
      previewUrl: 'https://imgs.search.brave.com/thumb',
      licence: { name: null, url: null, attributionRequired: null },
      author: null,
    });
    expect(media.subjectVerified).toBeUndefined();
  });

  it('drops results with no size, no image address, or a non-HTTPS one', async () => {
    const { provider } = build({
      results: [
        result({ properties: { url: 'https://cdn.example/a.jpg' } }),
        result({ properties: { width: 800, height: 800 } }),
        result({
          properties: {
            url: 'http://cdn.example/b.jpg',
            width: 800,
            height: 800,
          },
        }),
        result(),
      ],
    });
    const found = await provider.search('x', { limit: 6 });
    expect(found.map((media) => media.downloadUrl)).toEqual([
      'https://cdn.example/crest.png',
    ]);
  });

  it('drops stock-photo agencies by image host or page host, keeping the rest in order', async () => {
    const stock = (image: string, page: string) =>
      result({
        url: page,
        properties: { url: image, width: 800, height: 600 },
      });
    const { provider } = build({
      results: [
        stock(
          'https://thumbs.dreamstime.com/b/giraffe-coat-pattern-143272857.jpg',
          'https://www.dreamstime.com/giraffe-image143272857',
        ),
        stock(
          'https://media.gettyimages.com/id/2222496546/photo/spotted-hyena.jpg',
          'https://www.gettyimages.fr/photos/spotted-hyena',
        ),
        stock(
          'https://media.istockphoto.com/id/1288430546/photo/giraffe.jpg',
          'https://www.istockphoto.com/photos/giraffe-coat',
        ),
        stock(
          'https://cdn.create.vista.com/api/media/small/315640144/stock-photo-hyena',
          'https://create.vista.com/photos/spotted-hyena/',
        ),
        stock(
          'https://c8.alamy.com/comp/X1/hyena.jpg',
          'https://www.alamy.com/hyena.html',
        ),
        // A clean image address on a stock page is still the agency's.
        stock(
          'https://cdn.example/lion.jpg',
          'https://www.shutterstock.com/search/lion',
        ),
        stock(
          'https://previews.123rf.com/images/x/lion.jpg',
          'https://www.123rf.com/photo_1_lion.html',
        ),
        stock(
          'https://st.depositphotos.com/1/lion.jpg',
          'https://depositphotos.com/photo/lion.html',
        ),
        stock(
          'https://upload.wikimedia.org/wikipedia/commons/a/ab/Hyena.jpg',
          'https://commons.wikimedia.org/wiki/File:Hyena.jpg',
        ),
        // A name that only contains an agency's is not the agency.
        stock('https://notalamy.com/hyena.jpg', 'https://notalamy.com/hyena'),
      ],
    });
    const found = await provider.search('Spotted hyena', { limit: 10 });
    expect(found.map((media) => media.downloadUrl)).toEqual([
      'https://upload.wikimedia.org/wikipedia/commons/a/ab/Hyena.jpg',
      'https://notalamy.com/hyena.jpg',
    ]);
    expect(found.map((media) => media.rank)).toEqual([0, 1]);
  });

  it('names stock hosts across country domains and leaves others alone', () => {
    expect(isStockPhotoHost('https://www.gettyimages.co.uk/photos/x')).toBe(
      true,
    );
    expect(isStockPhotoHost('https://t3.ftcdn.net/jpg/01/lion.jpg')).toBe(true);
    expect(isStockPhotoHost('https://stock.adobe.com/search?k=lion')).toBe(
      true,
    );
    expect(isStockPhotoHost('https://www.torontozoo.com/img/hyena.jpg')).toBe(
      false,
    );
    expect(isStockPhotoHost('not a url')).toBe(false);
  });

  /**
   * Animals/wild round 2: two rehosted Pinterest pictures and a stock
   * watermark served from an ordinary host passed as free pictures.
   */
  it('names Pinterest and a stock agency in the file name as stock too', () => {
    expect(
      isStockPhotoHost('https://i.pinimg.com/originals/ab/cd/ef/giraffe.jpg'),
    ).toBe(true);
    expect(isStockPhotoHost('https://www.pinterest.com/pin/123456/')).toBe(
      true,
    );
    expect(isStockPhotoHost('https://pinterest.co.uk/pin/123456/')).toBe(true);
    expect(
      isStockPhotoHost(
        'https://cdn.someblog.example/wp-content/uploads/shutterstock_144868894.jpg',
      ),
    ).toBe(true);
    expect(
      isStockPhotoHost('https://img.example/photos/iStock-1234567-zebra.jpg'),
    ).toBe(true);
    expect(
      isStockPhotoHost('https://img.example/a/Dreamstime%20lion%20123.jpg'),
    ).toBe(true);
  });

  it('leaves a word that only contains an agency name alone', () => {
    expect(
      isStockPhotoHost('https://img.example/photos/cobalamy-giraffe.jpg'),
    ).toBe(false);
    expect(
      isStockPhotoHost('https://pinterestingfacts.example/zebra.jpg'),
    ).toBe(false);
    expect(
      isStockPhotoHost(
        'https://upload.wikimedia.org/wikipedia/commons/a/ab/Giraffe.jpg',
      ),
    ).toBe(false);
  });

  it('reports a refused key as a provider failure', async () => {
    const { provider } = build({}, 401);
    await expect(provider.search('x', { limit: 6 })).rejects.toMatchObject({
      code: 'DISCOVERY_HTTP_STATUS',
      status: 401,
    } satisfies Partial<MediaDiscoveryError>);
  });
});
