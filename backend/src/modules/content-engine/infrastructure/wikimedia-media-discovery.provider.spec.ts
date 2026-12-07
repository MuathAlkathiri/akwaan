import { MediaProviderError } from '../domain/media-acquisition.ports';
import {
  stripHtmlTags,
  WikimediaMediaDiscoveryProvider,
} from './wikimedia-media-discovery.provider';

const makeWikimediaResponse = (
  pages: Record<string, unknown>,
  status = 200,
): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ query: { pages } }),
    text: async () => JSON.stringify({ query: { pages } }),
  }) as unknown as Response;

describe('WikimediaMediaDiscoveryProvider', () => {
  it('queries Wikimedia Commons API with expected parameters and User-Agent header', async () => {
    let seenUrl = '';
    let seenHeaders: Record<string, string> = {};
    const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
      seenUrl = url;
      seenHeaders = (init?.headers ?? {}) as Record<string, string>;
      return makeWikimediaResponse({
        '101': {
          title: 'File:Porsche 911 GT3 front view.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Porsche_911_GT3.jpg',
              descriptionurl:
                'https://commons.wikimedia.org/wiki/File:Porsche_911_GT3_front_view.jpg',
              width: 2400,
              height: 1600,
              size: 1_234_567,
              mime: 'image/jpeg',
              extmetadata: {
                LicenseShortName: { value: 'CC BY-SA 4.0' },
                Artist: {
                  value: '<a href="https://commons.wikimedia.org/wiki/User:CarSpotter">CarSpotter</a>',
                },
              },
            },
          ],
        },
      });
    }) as unknown as typeof fetch;

    const provider = new WikimediaMediaDiscoveryProvider({ fetchFn });
    const results = await provider.discoverImages({
      query: 'Porsche 911 GT3 front',
      limit: 5,
    });

    expect(provider.providerName).toBe('wikimedia-commons');
    expect(seenUrl).toContain('https://commons.wikimedia.org/w/api.php?');
    const parsed = new URL(seenUrl);
    expect(parsed.searchParams.get('action')).toBe('query');
    expect(parsed.searchParams.get('generator')).toBe('search');
    expect(parsed.searchParams.get('gsrnamespace')).toBe('6');
    expect(parsed.searchParams.get('prop')).toBe('imageinfo');
    expect(parsed.searchParams.get('iiprop')).toBe('url|size|mime|extmetadata');
    expect(parsed.searchParams.get('format')).toBe('json');
    expect(parsed.searchParams.get('origin')).toBe('*');
    expect(parsed.searchParams.get('gsrsearch')).toBe('Porsche 911 GT3 front');
    expect(seenHeaders['User-Agent']).toBe('AkwaanContentEngine/1.0');

    expect(results).toEqual([
      {
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/a/a1/Porsche_911_GT3.jpg',
        sourcePageUrl:
          'https://commons.wikimedia.org/wiki/File:Porsche_911_GT3_front_view.jpg',
        title: 'File:Porsche 911 GT3 front view.jpg',
        width: 2400,
        height: 1600,
        mimetype: 'image/jpeg',
        byteSize: 1_234_567,
        licence: 'CC BY-SA 4.0',
        artist: 'CarSpotter',
        provider: 'wikimedia-commons',
      },
    ]);
  });

  it('asks for a 1600px rendition and returns it in place of a 6000px original', async () => {
    let seenUrl = '';
    const fetchFn = jest.fn(async (url: string) => {
      seenUrl = url;
      return makeWikimediaResponse({
        '7': {
          title: 'File:2019 Ford Mustang Shelby GT350.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/original/Mustang.jpg',
              thumburl: 'https://upload.wikimedia.org/thumb/1600px-Mustang.jpg',
              thumbwidth: 1600,
              thumbheight: 1067,
              descriptionurl:
                'https://commons.wikimedia.org/wiki/File:2019_Ford_Mustang_Shelby_GT350.jpg',
              width: 6000,
              height: 4000,
              size: 4_816_896,
              mime: 'image/jpeg',
            },
          ],
        },
      });
    }) as unknown as typeof fetch;

    const provider = new WikimediaMediaDiscoveryProvider({ fetchFn });
    const [chosen] = await provider.discoverImages({
      query: 'Ford Mustang S550 front',
      minWidth: 1024,
      minHeight: 600,
    });

    expect(new URL(seenUrl).searchParams.get('iiurlwidth')).toBe('1600');
    expect(chosen).toMatchObject({
      imageUrl: 'https://upload.wikimedia.org/thumb/1600px-Mustang.jpg',
      width: 1600,
      height: 1067,
    });
    // The original's byte count would misdescribe the rendition.
    expect(chosen.byteSize).toBeUndefined();
  });

  it('filters out non-photo MIME types, undersized images, and logo/badge/icon/diagram/flag filenames', async () => {
    const fetchFn = jest.fn(async () =>
      makeWikimediaResponse({
        '1': {
          title: 'File:BMW_logo.png',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/BMW_logo.png',
              width: 2000,
              height: 2000,
              mime: 'image/png',
            },
          ],
        },
        '2': {
          title: 'File:Ferrari-badge.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Ferrari-badge.jpg',
              width: 1920,
              height: 1080,
              mime: 'image/jpeg',
            },
          ],
        },
        '3': {
          title: 'File:Engine_diagram.png',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Engine_diagram.png',
              width: 1920,
              height: 1080,
              mime: 'image/png',
            },
          ],
        },
        '4': {
          title: 'File:Car_icon.webp',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Car_icon.webp',
              width: 1920,
              height: 1080,
              mime: 'image/webp',
            },
          ],
        },
        '5': {
          title: 'File:Germany_flag_car.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Germany_flag_car.jpg',
              width: 1920,
              height: 1080,
              mime: 'image/jpeg',
            },
          ],
        },
        '6': {
          title: 'File:Vector_car.svg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Vector_car.svg',
              width: 2000,
              height: 1500,
              mime: 'image/svg+xml',
            },
          ],
        },
        '7': {
          title: 'File:Archival_car.tiff',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Archival_car.tiff',
              width: 2000,
              height: 1500,
              mime: 'image/tiff',
            },
          ],
        },
        '8': {
          title: 'File:Animated_car.gif',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Animated_car.gif',
              width: 2000,
              height: 1500,
              mime: 'image/gif',
            },
          ],
        },
        '9': {
          title: 'File:Small_car.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Small_car.jpg',
              width: 800,
              height: 600,
              mime: 'image/jpeg',
            },
          ],
        },
        '10': {
          title: 'File:Toyota_Supra_MK4.webp',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Toyota_Supra_MK4.webp',
              width: 1600,
              height: 900,
              mime: 'image/webp',
            },
          ],
        },
      }),
    ) as unknown as typeof fetch;

    const provider = new WikimediaMediaDiscoveryProvider({ fetchFn });
    const results = await provider.discoverImages({ query: 'sports car' });

    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('File:Toyota_Supra_MK4.webp');
  });

  it('sorts highest resolution within sane bounds first and caps to limit', async () => {
    const fetchFn = jest.fn(async () =>
      makeWikimediaResponse({
        '1': {
          title: 'File:Car_1280.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Car_1280.jpg',
              width: 1280,
              height: 720,
              mime: 'image/jpeg',
            },
          ],
        },
        '2': {
          title: 'File:Car_4000.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Car_4000.jpg',
              width: 4000,
              height: 2667,
              mime: 'image/jpeg',
            },
          ],
        },
        '3': {
          title: 'File:Car_2400.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Car_2400.jpg',
              width: 2400,
              height: 1600,
              mime: 'image/jpeg',
            },
          ],
        },
        '4': {
          title: 'File:Car_Oversized_Scan.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/Car_Oversized_Scan.jpg',
              width: 9000,
              height: 6000,
              mime: 'image/jpeg',
            },
          ],
        },
      }),
    ) as unknown as typeof fetch;

    const provider = new WikimediaMediaDiscoveryProvider({ fetchFn });
    const results = await provider.discoverImages({
      query: 'Porsche 911',
      limit: 2,
    });

    expect(results.map((c) => c.title)).toEqual([
      'File:Car_4000.jpg',
      'File:Car_2400.jpg',
    ]);
  });

  it('strips HTML tags and decodes entities from licence and artist metadata', () => {
    expect(
      stripHtmlTags(
        '<span class="lic"><a href="/wiki/CC">CC BY-SA 4.0 &amp; GFDL</a></span>',
      ),
    ).toBe('CC BY-SA 4.0 & GFDL');
    expect(stripHtmlTags('<div>  <p>  </p> </div>')).toBeNull();
    expect(stripHtmlTags(undefined)).toBeNull();
  });

  it('throws MediaProviderError on empty query, HTTP errors, and network failures', async () => {
    const provider = new WikimediaMediaDiscoveryProvider({
      fetchFn: jest.fn() as unknown as typeof fetch,
    });
    await expect(provider.discoverImages({ query: '   ' })).rejects.toMatchObject(
      {
        name: 'MediaProviderError',
        code: 'DISCOVERY_INVALID_QUERY',
      },
    );

    const httpErrProvider = new WikimediaMediaDiscoveryProvider({
      fetchFn: jest.fn(async () =>
        makeWikimediaResponse({}, 503),
      ) as unknown as typeof fetch,
    });
    await expect(
      httpErrProvider.discoverImages({ query: 'Ferrari F40' }),
    ).rejects.toMatchObject({
      code: 'DISCOVERY_HTTP_ERROR',
    });

    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    const timeoutProvider = new WikimediaMediaDiscoveryProvider({
      fetchFn: jest.fn(async () => {
        throw abortErr;
      }) as unknown as typeof fetch,
    });
    await expect(
      timeoutProvider.discoverImages({ query: 'Ferrari F40' }),
    ).rejects.toBeInstanceOf(MediaProviderError);
    await expect(
      timeoutProvider.discoverImages({ query: 'Ferrari F40' }),
    ).rejects.toMatchObject({
      code: 'DISCOVERY_TIMEOUT',
    });
  });

  describe('resolveVehicleCategory', () => {
    it('queries Commons namespace 14 with User-Agent and picks Category:Chevrolet Corvette C7 over in competition', async () => {
      let seenUrl = '';
      let seenHeaders: Record<string, string> = {};
      const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
        seenUrl = url;
        seenHeaders = (init?.headers ?? {}) as Record<string, string>;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            query: {
              search: [
                { ns: 14, title: 'Category:Chevrolet Corvette C7 in competition' },
                { ns: 14, title: 'Category:Chevrolet Corvette C7 convertibles' },
                { ns: 14, title: 'Category:Chevrolet Corvette C7' },
              ],
            },
          }),
        } as unknown as Response;
      }) as unknown as typeof fetch;

      const provider = new WikimediaMediaDiscoveryProvider({ fetchFn });
      const category = await provider.resolveVehicleCategory(
        'chevrolet-corvette-c7-2014',
      );

      expect(category).toBe('Chevrolet Corvette C7');
      const parsed = new URL(seenUrl);
      expect(parsed.searchParams.get('action')).toBe('query');
      expect(parsed.searchParams.get('list')).toBe('search');
      expect(parsed.searchParams.get('srnamespace')).toBe('14');
      expect(parsed.searchParams.get('srsearch')).toBe(
        'intitle:"chevrolet corvette c7"',
      );
      expect(seenHeaders['User-Agent']).toBe('AkwaanContentEngine/1.0');
    });

    it('returns null (never throws) on rate-limit HTTP error, empty/non-JSON body, or network failure', async () => {
      const rateLimited = new WikimediaMediaDiscoveryProvider({
        fetchFn: jest.fn(async () => ({
          ok: false,
          status: 429,
          text: async () => 'Too Many Requests',
        })) as unknown as typeof fetch,
      });
      expect(
        await rateLimited.resolveVehicleCategory('chevrolet-corvette-c7-2014'),
      ).toBeNull();

      const invalidJson = new WikimediaMediaDiscoveryProvider({
        fetchFn: jest.fn(async () => ({
          ok: true,
          status: 200,
          json: async () => {
            throw new SyntaxError('Unexpected end of JSON input');
          },
        })) as unknown as typeof fetch,
      });
      expect(
        await invalidJson.resolveVehicleCategory('chevrolet-corvette-c7-2014'),
      ).toBeNull();

      const networkErr = new WikimediaMediaDiscoveryProvider({
        fetchFn: jest.fn(async () => {
          throw new Error('ECONNRESET');
        }) as unknown as typeof fetch,
      });
      expect(
        await networkErr.resolveVehicleCategory('chevrolet-corvette-c7-2014'),
      ).toBeNull();
    });
  });
});
