import { Logger } from '@nestjs/common';
import {
  ItunesSongPreviewDiscoveryProvider,
  isItunesPreviewUrl,
} from './itunes-song-preview.discovery';

const preview = (name: string) =>
  `https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/${name}.m4a`;

const row = (over: Record<string, unknown>) => ({
  trackName: 'Al Amaken',
  artistName: 'Mohammad Abdu',
  collectionName: 'Al Amaken',
  previewUrl: preview('a'),
  trackViewUrl: 'https://music.apple.com/sa/album/1?i=1',
  releaseDate: '2005-01-01T08:00:00Z',
  ...over,
});

const json = (results: unknown[]) =>
  ({
    ok: true,
    status: 200,
    json: async () => ({ results }),
  }) as unknown as Response;

describe('ItunesSongPreviewDiscoveryProvider', () => {
  it('returns original studio versions with a preview, and drops remixes, live takes and covers', async () => {
    const fetchImpl = jest.fn(async () =>
      json([
        row({}),
        row({ trackName: 'Al Amaken (Live)', previewUrl: preview('b') }),
        row({ trackName: 'Al Amaken - Remix', previewUrl: preview('c') }),
        row({ trackName: 'الأماكن ريمكس', previewUrl: preview('d') }),
        row({ trackName: 'Al Amaken', previewUrl: 'https://evil.example/x.m4a' }),
        row({ trackName: 'Al Amaken' }), // duplicate
        row({ trackName: 'Ya Ghayeb', previewUrl: preview('e') }),
      ]),
    );
    const provider = new ItunesSongPreviewDiscoveryProvider({
      fetchImpl: fetchImpl as never,
    });
    const songs = await provider.searchSongs({ term: 'Al Amaken Mohammed Abdu' });
    expect(songs.map((s) => s.trackName)).toEqual(['Al Amaken', 'Ya Ghayeb']);
    expect(songs[0]).toEqual(
      expect.objectContaining({ releaseYear: 2005, previewUrl: preview('a') }),
    );
    const url = new URL(String((fetchImpl.mock.calls[0] as unknown[])[0]));
    expect(url.searchParams.get('country')).toBe('sa');
    expect(url.searchParams.get('media')).toBe('music');
    expect(url.searchParams.get('term')).toBe('Al Amaken Mohammed Abdu');
  });

  it('falls back to the Arabic search when the Latin one finds nothing', async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(json([]))
      .mockResolvedValueOnce(json([row({})]));
    const provider = new ItunesSongPreviewDiscoveryProvider({ fetchImpl });
    const songs = await provider.searchSongs({
      term: 'Al Amaken',
      termAr: 'الأماكن محمد عبده',
    });
    expect(songs).toHaveLength(1);
    const second = new URL(String(fetchImpl.mock.calls[1][0]));
    expect(second.searchParams.get('term')).toBe('الأماكن محمد عبده');
  });

  it('throws on a failed search so the caller can record it', async () => {
    const provider = new ItunesSongPreviewDiscoveryProvider({
      fetchImpl: jest.fn(async () => ({ ok: false, status: 503 })) as never,
    });
    await expect(provider.searchSongs({ term: 'x' })).rejects.toThrow('503');
  });

  it('downloads only iTunes preview URLs, within the size limit', async () => {
    const provider = new ItunesSongPreviewDiscoveryProvider({
      fetchImpl: jest.fn(async () => ({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-length': '10' }),
        arrayBuffer: async () => new ArrayBuffer(10),
      })) as never,
    });
    await expect(provider.fetchPreviewBytes(preview('a'))).resolves.toHaveLength(10);
    await expect(
      provider.fetchPreviewBytes('https://evil.example/a.m4a'),
    ).rejects.toThrow('not an iTunes preview URL');
    expect(isItunesPreviewUrl(preview('a'))).toBe(true);
  });
});

describe('ItunesSongPreviewDiscoveryProvider.lookupTracks', () => {
  it('reads pinned tracks by id with their length, live takes included', async () => {
    const fetchImpl = jest.fn(async (_url: string) =>
      json([
        row({ trackId: 841088461, artistId: 514550666, trackName: 'Makader', trackTimeMillis: 1233673 }),
        row({ trackId: 2, artistId: 9, trackName: 'Anady (Live)', previewUrl: preview('l'), trackTimeMillis: 1350000 }),
        row({ trackId: 3, artistId: 9, previewUrl: 'https://evil.example/x.m4a' }),
        { wrapperType: 'artist', artistId: 9 },
      ]),
    );
    const provider = new ItunesSongPreviewDiscoveryProvider({
      fetchImpl: fetchImpl as never,
    });
    const found = await provider.lookupTracks([841088461, 2, 3, 841088461]);
    const url = new URL(fetchImpl.mock.calls[0][0]);
    expect(url.pathname).toBe('/lookup');
    expect(url.searchParams.get('id')).toBe('841088461,2,3');
    expect(found.map((song) => [song.trackId, song.trackSeconds])).toEqual([
      [841088461, 1234],
      [2, 1350],
    ]);
  });

  it('names the tracks a full-looking answer left out', async () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const provider = new ItunesSongPreviewDiscoveryProvider({
      fetchImpl: (async () =>
        json([
          row({ trackId: 1, artistId: 9 }),
          row({ trackId: 2, artistId: 9, previewUrl: undefined }),
        ])) as never,
    });
    expect(await provider.lookupTracks([1, 2, 3])).toHaveLength(1);
    expect(warn.mock.calls.map(([line]) => String(line))).toEqual([
      expect.stringMatching(/2 of 3: 2, 3$/),
    ]);
    warn.mockClear();
    await provider.lookupTracks([1]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
