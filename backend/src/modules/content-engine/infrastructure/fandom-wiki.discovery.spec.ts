import {
  FANDOM_WIKI_PROVIDER,
  FandomWikiDiscoveryProvider,
  fandomSearchPhrase,
} from './fandom-wiki.discovery';

describe('FandomWikiDiscoveryProvider', () => {
  it('strips trailing anime title when searching the anime own Fandom wiki', () => {
    expect(fandomSearchPhrase('Minato Namikaze, Naruto', 'Naruto')).toBe(
      'Minato Namikaze',
    );
    expect(fandomSearchPhrase('Itachi Uchiha - Naruto', 'Naruto')).toBe(
      'Itachi Uchiha',
    );
    expect(fandomSearchPhrase('Naruto Uzumaki', 'Naruto')).toBe(
      'Naruto Uzumaki',
    );
  });

  it('rejects invalid wiki subdomains safely without calling fetch', async () => {
    const fetchFn = jest.fn();
    const provider = new FandomWikiDiscoveryProvider({
      fetchImpl: fetchFn as unknown as typeof fetch,
    });
    expect(
      await provider.searchOnWiki('evil.com/path#', 'Minato', { limit: 4 }),
    ).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('returns high-res anime frames and filters out small, SVG, stat, and cosplay files', async () => {
    const fetchFn = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        query: {
          pages: {
            '1': {
              index: 1,
              title: 'File:Minato Namikaze.PNG',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/naruto/images/1/1f/Minato_Namikaze.PNG',
                  descriptionurl:
                    'https://naruto.fandom.com/wiki/File:Minato_Namikaze.PNG',
                  thumburl:
                    'https://static.wikia.nocookie.net/naruto/images/1/1f/Minato_Namikaze.PNG/revision/latest/scale-to-width-down/1280',
                  thumbwidth: 1280,
                  thumbheight: 719,
                  width: 1920,
                  height: 1078,
                  mime: 'image/png',
                },
              ],
            },
            '2': {
              index: 2,
              title: 'File:Minato_stat_fr.svg',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/naruto/images/a/a1/Minato_stat_fr.svg',
                  width: 1280,
                  height: 1280,
                  mime: 'image/svg+xml',
                },
              ],
            },
            '3': {
              index: 3,
              title: 'File:Minato Cosplay.jpg',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/naruto/images/b/b2/Minato_Cosplay.jpg',
                  width: 1000,
                  height: 1000,
                  mime: 'image/jpeg',
                },
              ],
            },
            '4': {
              index: 4,
              title: 'File:Minato tiny.png',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/naruto/images/c/c3/Minato_tiny.png',
                  width: 219,
                  height: 588,
                  mime: 'image/png',
                },
              ],
            },
          },
        },
      }),
    }));

    const provider = new FandomWikiDiscoveryProvider({
      fetchImpl: fetchFn as unknown as typeof fetch,
    });
    const results = await provider.searchOnWiki(
      'naruto',
      'Minato Namikaze, Naruto',
      { limit: 4, title: 'Naruto' },
    );

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const requestedUrl = String(
      (fetchFn.mock.calls[0] as unknown as [URL | string])[0],
    );
    expect(requestedUrl).toContain('https://naruto.fandom.com/api.php');
    expect(requestedUrl).toContain('gsrnamespace=6');
    expect(requestedUrl).toContain('gsrsearch=Minato+Namikaze');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      provider: FANDOM_WIKI_PROVIDER,
      title: 'Minato Namikaze.PNG',
      width: 1280,
      height: 719,
      originalMimetype: 'image/png',
      credit: 'naruto.fandom.com',
    });
  });
});
