import {
  isYoutubeVideoId,
  rankYoutubeVideos,
  YoutubeSongSearchProvider,
  youtubeVideoIdOf,
  youtubeWatchUrl,
} from './youtube-song-search.provider';

class FakeSearch extends YoutubeSongSearchProvider {
  calls: string[][] = [];
  constructor(private readonly out: string) {
    super();
  }
  protected run(args: string[]) {
    this.calls.push(args);
    return Promise.resolve({ ok: true, out: this.out, err: '' });
  }
}

describe('YoutubeSongSearchProvider', () => {
  it('reads id, length, channel and title from each line', async () => {
    const provider = new FakeSearch(
      'abcdefghijk\t212\tSpacetoon\tشارة القناص\nnot-an-id\t1\tx\ty\nAAAAAAAAAAA\tNA\tFan\tA\ttab title\n',
    );
    await expect(provider.search('  سبيستون   القناص ', 5)).resolves.toEqual([
      {
        id: 'abcdefghijk',
        seconds: 212,
        channel: 'Spacetoon',
        title: 'شارة القناص',
      },
      {
        id: 'AAAAAAAAAAA',
        seconds: null,
        channel: 'Fan',
        title: 'A tab title',
      },
    ]);
    // The query is one argument behind the search prefix, never an option.
    expect(provider.calls[0].at(-1)).toBe('ytsearch5:سبيستون القناص');
  });

  it('does not search for nothing', async () => {
    const provider = new FakeSearch('');
    await expect(provider.search('   ')).resolves.toEqual([]);
    expect(provider.calls).toHaveLength(0);
  });

  it('only recognises its own watch URLs', () => {
    expect(youtubeVideoIdOf(youtubeWatchUrl('abcdefghijk'))).toBe(
      'abcdefghijk',
    );
    expect(
      youtubeVideoIdOf('https://evil.test/watch?v=abcdefghijk'),
    ).toBeNull();
    expect(
      youtubeVideoIdOf('https://www.youtube.com/watch?v=abc&x=1'),
    ).toBeNull();
    expect(isYoutubeVideoId('--exec')).toBe(false);
  });
});

describe('rankYoutubeVideos', () => {
  const video = (
    id: string,
    channel: string,
    seconds: number | null = 200,
  ) => ({
    id: id.padEnd(11, 'x'),
    title: id,
    channel,
    seconds,
  });

  it("puts official channels and the artist's own channel first, in order", () => {
    const ranked = rankYoutubeVideos(
      [
        video('fan', 'أغاني زمان'),
        video('label', 'Rotana'),
        video('own', 'Rabeh Saqer | رابح صقر'),
        video('fan2', 'someone'),
      ],
      ['رابح صقر'],
    );
    expect(ranked.map((entry) => entry.title)).toEqual([
      'label',
      'own',
      'fan',
      'fan2',
    ]);
  });

  it('drops shorts and all-night streams, keeps unknown lengths', () => {
    const ranked = rankYoutubeVideos([
      video('short', 'x', 20),
      video('mix', 'x', 3 * 3600),
      video('live', 'x', null),
      video('song', 'x', 240),
    ]);
    expect(ranked.map((entry) => entry.title)).toEqual(['live', 'song']);
  });
});
