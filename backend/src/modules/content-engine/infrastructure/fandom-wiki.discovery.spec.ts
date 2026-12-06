import {
  FANDOM_WIKI_PROVIDER,
  FandomWikiDiscoveryProvider,
  fandomAudioPhrases,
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
    expect(requestedUrl).not.toContain('iiurlwidth=');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      provider: FANDOM_WIKI_PROVIDER,
      title: 'Minato Namikaze.PNG',
      downloadUrl:
        'https://static.wikia.nocookie.net/naruto/images/1/1f/Minato_Namikaze.PNG',
      previewUrl:
        'https://static.wikia.nocookie.net/naruto/images/1/1f/Minato_Namikaze.PNG',
      width: 1920,
      height: 1078,
      originalMimetype: 'image/png',
      credit: 'naruto.fandom.com',
    });
  });

  it('filters out One Piece wanted/bounty posters and Netflix live-action stills while keeping clean anime frames', async () => {
    const fetchFn = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        query: {
          pages: {
            '1': {
              index: 1,
              title: 'File:Luffy_Wanted_Poster.png',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/onepiece/images/1/11/Luffy_Wanted_Poster.png',
                  width: 1000,
                  height: 1400,
                  mime: 'image/png',
                },
              ],
            },
            '2': {
              index: 2,
              title: 'File:Zoro_Live_Action_Netflix.jpg',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/onepiece/images/2/22/Zoro_Live_Action_Netflix.jpg',
                  width: 1280,
                  height: 720,
                  mime: 'image/jpeg',
                },
              ],
            },
            '3': {
              index: 3,
              title: 'File:Roronoa_Zoro_Anime_Post_Timeskip.png',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/onepiece/images/3/33/Roronoa_Zoro_Anime_Post_Timeskip.png',
                  descriptionurl:
                    'https://onepiece.fandom.com/wiki/File:Roronoa_Zoro_Anime_Post_Timeskip.png',
                  thumburl:
                    'https://static.wikia.nocookie.net/onepiece/images/3/33/Roronoa_Zoro_Anime_Post_Timeskip.png/revision/latest/scale-to-width-down/1280',
                  thumbwidth: 1280,
                  thumbheight: 720,
                  width: 1920,
                  height: 1080,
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
      'onepiece',
      'Roronoa Zoro, One Piece',
      { limit: 4, title: 'One Piece' },
    );

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      provider: FANDOM_WIKI_PROVIDER,
      title: 'Roronoa_Zoro_Anime_Post_Timeskip.png',
      downloadUrl:
        'https://static.wikia.nocookie.net/onepiece/images/3/33/Roronoa_Zoro_Anime_Post_Timeskip.png',
      previewUrl:
        'https://static.wikia.nocookie.net/onepiece/images/3/33/Roronoa_Zoro_Anime_Post_Timeskip.png',
      width: 1920,
      height: 1080,
      originalMimetype: 'image/png',
      credit: 'onepiece.fandom.com',
    });
  });

  describe('audio (D-130)', () => {
    it('searches the exact line first, then without punctuation, then the hero', () => {
      expect(fandomAudioPhrases("Cassidy - It's high noon!")).toEqual([
        "Cassidy - It's high noon!",
        'Cassidy - It s high noon',
        'Cassidy',
      ]);
      expect(fandomAudioPhrases('  ')).toEqual([]);
    });

    it('offers only audio files, each once, and never downloads them', async () => {
      const page = (
        index: number,
        title: string,
        mime: string,
        url: string,
      ) => ({
        index,
        title,
        imageinfo: [
          {
            url,
            mime,
            size: 26584,
            descriptionurl: `https://overwatch.fandom.com/wiki/${title}`,
          },
        ],
      });
      const fetchFn = jest.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          query: {
            pages: {
              '1': page(
                1,
                'File:D.Va - Nerf this.ogg',
                'application/ogg',
                'https://static.wikia.nocookie.net/a.ogg',
              ),
              '2': page(
                2,
                'File:D.Va Spray.png',
                'image/png',
                'https://static.wikia.nocookie.net/b.png',
              ),
              '3': page(
                3,
                'File:D.Va intro.webm',
                'video/webm',
                'https://static.wikia.nocookie.net/c.webm',
              ),
            },
          },
        }),
      }));
      const provider = new FandomWikiDiscoveryProvider({
        fetchImpl: fetchFn as unknown as typeof fetch,
      });
      const found = await provider.searchAudioOnWiki(
        'overwatch',
        'D.Va - Nerf this',
        {
          limit: 6,
        },
      );
      expect(found).toEqual([
        {
          title: 'D.Va - Nerf this.ogg',
          url: 'https://static.wikia.nocookie.net/a.ogg',
          pageUrl:
            'https://overwatch.fandom.com/wiki/File:D.Va - Nerf this.ogg',
          mimetype: 'application/ogg',
          byteSize: 26584,
          matchedPhrase: 'D.Va - Nerf this',
        },
      ]);
      const asked = (fetchFn.mock.calls as unknown as [URL | string][]).map(
        ([url]) => String(url),
      );
      expect(
        asked.every((url) =>
          url.startsWith('https://overwatch.fandom.com/api.php'),
        ),
      ).toBe(true);
    });

    it('refuses an invalid wiki without calling fetch', async () => {
      const fetchFn = jest.fn();
      const provider = new FandomWikiDiscoveryProvider({
        fetchImpl: fetchFn as unknown as typeof fetch,
      });
      expect(
        await provider.searchAudioOnWiki('evil.com/x', 'D.Va', { limit: 3 }),
      ).toEqual([]);
      expect(fetchFn).not.toHaveBeenCalled();
    });
  });
});

describe('FandomWikiDiscoveryProvider.fetchAudioBytes', () => {
  const url =
    'https://static.wikia.nocookie.net/marvel-rivals/images/c/c5/Hela.ogg/revision/latest';
  const reply = (status: number, body: Buffer) =>
    jest.fn(async () => ({
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers({ 'content-length': String(body.length) }),
      arrayBuffer: async () =>
        body.buffer.slice(body.byteOffset, body.byteOffset + body.length),
    }));

  it('downloads from the CDN without naming our site', async () => {
    const fetchImpl = reply(200, Buffer.from('OggS-bytes'));
    const provider = new FandomWikiDiscoveryProvider({
      fetchImpl: fetchImpl as never,
    });
    const bytes = await provider.fetchAudioBytes(url, { maxBytes: 1000 });
    expect(bytes.toString()).toBe('OggS-bytes');
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.referrerPolicy).toBe('no-referrer');
    expect(JSON.stringify(init.headers)).not.toMatch(/referer/i);
  });

  it('fetches nothing outside the wiki CDN', async () => {
    const fetchImpl = jest.fn();
    const provider = new FandomWikiDiscoveryProvider({
      fetchImpl: fetchImpl as never,
    });
    await expect(
      provider.fetchAudioBytes('https://evil.example/Hela.ogg', {
        maxBytes: 1000,
      }),
    ).rejects.toThrow('AUDIO_SUGGESTION_URL_NOT_ALLOWED');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('turns a refusal or an oversized file into an error', async () => {
    const refused = new FandomWikiDiscoveryProvider({
      fetchImpl: reply(403, Buffer.alloc(10)) as never,
    });
    await expect(
      refused.fetchAudioBytes(url, { maxBytes: 1000 }),
    ).rejects.toThrow('HTTP 403');
    const big = new FandomWikiDiscoveryProvider({
      fetchImpl: reply(200, Buffer.alloc(2000)) as never,
    });
    await expect(big.fetchAudioBytes(url, { maxBytes: 1000 })).rejects.toThrow(
      'AUDIO_SIZE_INVALID',
    );
  });
});
