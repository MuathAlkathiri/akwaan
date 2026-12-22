import {
  ARTICLE_MAX_CHARS,
  WikipediaArticleReader,
} from './wikipedia-article.reader';

const reply = (extract: string, status = 200) =>
  new Response(JSON.stringify({ query: { pages: { 1: { extract } } } }), {
    status,
  });

const readerOf = (fetchImpl: jest.Mock) =>
  new WikipediaArticleReader({ fetchImpl, retryDelayMs: 0 });

describe('WikipediaArticleReader', () => {
  it('asks the wiki of the address for the named page, as plain text', async () => {
    const fetchImpl = jest.fn(async () => reply('نص المقال كامل هنا.'));
    const url =
      'https://ar.wikipedia.org/wiki/%D8%B5%D8%AE%D8%B1%D8%A9_%D8%A7%D9%84%D8%B1%D9%88%D8%B4%D8%A9';
    expect(await readerOf(fetchImpl).read(url)).toEqual({
      url,
      text: 'نص المقال كامل هنا.',
    });
    const asked = new URL((fetchImpl.mock.calls[0] as unknown[])[0] as string);
    expect(asked.hostname).toBe('ar.wikipedia.org');
    expect(asked.searchParams.get('titles')).toBe('صخرة_الروشة');
  });

  it('leaves out the reference sections and cuts a long page at a sentence', async () => {
    const long = `${'A fact about it. '.repeat(2000)}`;
    const cut = await readerOf(jest.fn(async () => reply(long))).read(
      'https://en.wikipedia.org/wiki/Petra',
    );
    expect(cut!.text.length).toBeLessThanOrEqual(ARTICLE_MAX_CHARS);
    expect(cut!.text.endsWith('.')).toBe(true);
    const page = await readerOf(
      jest.fn(async () => reply('Body.\n\n\n== References ==\nA book.')),
    ).read('https://en.wikipedia.org/wiki/Petra');
    expect(page!.text).toBe('Body.');
  });

  it('tries once more when the wiki is busy, then gives up quietly', async () => {
    const busy = jest
      .fn()
      .mockResolvedValueOnce(reply('', 429))
      .mockResolvedValueOnce(reply('Body.'));
    expect(
      (await readerOf(busy).read('https://en.wikipedia.org/wiki/Petra'))?.text,
    ).toBe('Body.');
    const down = jest.fn(async () => reply('', 503));
    expect(
      await readerOf(down).read('https://en.wikipedia.org/wiki/Petra'),
    ).toBeNull();
    expect(down).toHaveBeenCalledTimes(2);
  });

  it('reads nothing but Wikipedia', async () => {
    const fetchImpl = jest.fn();
    expect(
      await readerOf(fetchImpl).read('https://example.org/wiki/Petra'),
    ).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
