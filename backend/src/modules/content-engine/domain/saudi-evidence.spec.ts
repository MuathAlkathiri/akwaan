import type { FoundPage, ReadPage } from './fact-evidence';
import {
  accountOf,
  isKnownHere,
  isSaudiSection,
  saudiEvidence,
  socialEvidence,
} from './saudi-evidence';

/** Made-up accounts and posts. */
const post = (url: string, title: string, snippet = ''): FoundPage => ({
  url,
  title,
  snippet,
});
const FIRST = post(
  'https://www.tiktok.com/@made.up.one/video/1',
  'تجربة ترند زوزو في الرياض',
);
const SECOND = post(
  'https://www.instagram.com/made_up_two/reel/abc',
  'ترند زوزو وصل السعودية',
);

describe('posts as evidence that a trend reached Saudi Arabia', () => {
  const kinds = (rows: FoundPage[]) =>
    socialEvidence(['زوزو'], rows).map(({ kind }) => kind);

  it('counts two people who name it and Saudi Arabia', () => {
    expect(kinds([FIRST, SECOND])).toEqual(['saudi-social', 'saudi-social']);
  });

  it.each([
    ['one person', [FIRST]],
    [
      'one person posting twice',
      [FIRST, { ...FIRST, url: `${FIRST.url}2`, title: 'ترند زوزو في جدة' }],
    ],
    [
      'one person on two sites',
      [FIRST, { ...SECOND, url: 'https://www.instagram.com/made_up_one/p/x' }],
    ],
    [
      'a post that only came back for a Saudi search',
      [FIRST, { ...SECOND, title: 'ترند زوزو الجديد' }],
    ],
    [
      'a post that names it and never calls it a trend',
      [FIRST, { ...SECOND, title: 'زوزو في السعودية' }],
    ],
    ['a post about another thing', [FIRST, { ...SECOND, title: 'السعودية' }]],
    [
      'a page of the site itself',
      [FIRST, { ...SECOND, url: 'https://www.tiktok.com/discover/zuzu' }],
    ],
    [
      'sport, the grandfather and another kingdom',
      [
        FIRST,
        { ...SECOND, title: 'ترند زوزو الرياضية مع جده في المملكة المتحدة' },
      ],
    ],
    [
      'a site that is not social',
      [FIRST, { ...SECOND, url: 'https://a.sa/x' }],
    ],
  ])('does not count %s', (_what, rows) => expect(kinds(rows)).toEqual([]));

  it('reads who posted from the address, or from the search’s own words', () => {
    expect(accountOf(FIRST)).toBe('madeupone');
    expect(
      accountOf(
        post(
          'https://www.instagram.com/reel/x',
          'زوزو',
          '3 likes - @made.up on May 3',
        ),
      ),
    ).toBe('madeup');
    expect(
      accountOf(post('https://www.instagram.com/reel/x', 'زوزو')),
    ).toBeNull();
    expect(
      accountOf(post('https://www.youtube.com/watch?v=1', 'زوزو')),
    ).toBeNull();
  });

  it('never stands alone, whatever a recipe asks for', () => {
    const social = socialEvidence(['زوزو'], [FIRST, SECOND]);
    expect(isKnownHere(social, 1)).toBe(false);
    const news = { ...social[0], kind: 'saudi-news' as const };
    expect(isKnownHere([...social, news], 2)).toBe(true);
    expect(isKnownHere([...social, news], 3)).toBe(false);
  });
});

describe('pages as evidence', () => {
  const kindsOf = (page: ReadPage) =>
    saudiEvidence({
      names: ['زوزو', 'Zuzu'],
      arabicNames: ['زوزو'],
      year: null,
      pages: [page],
      found: [],
      social: [],
      kinds: ['saudi-news', 'saudi-official'],
    }).map(({ kind }) => kind);

  it('a world brand’s part for Saudi Arabia is a shop here', () => {
    for (const url of [
      'https://www.zuzu.example/sa-ar/',
      'https://sa.zuzu.com/ar',
      'https://www.mall.example/ar/saudi-arabia/zuzu',
    ])
      expect(isSaudiSection(url)).toBe(true);
    for (const url of ['https://www.zuzu.com/us/', 'https://sales.zuzu.com/'])
      expect(isSaudiSection(url)).toBe(false);
    expect(
      kindsOf({ url: 'https://sa.zuzu.com/ar', title: 'زوزو', text: '' }),
    ).toEqual(['saudi-official']);
  });

  it('a mall guide counts for the shop its page is of, not one it lists', () => {
    const page = { url: 'https://mallsruh.com/shop/1', text: 'زوزو، كيكو' };
    expect(kindsOf({ ...page, title: 'فروع زوزو في الرياض' })).toEqual([
      'saudi-official',
    ]);
    expect(kindsOf({ ...page, title: 'فروع كيكو في الرياض' })).toEqual([]);
  });

  it('a paper for all Arabs counts when it names Saudi Arabia', () => {
    const page = { url: 'https://www.alarabiya.net/x', title: 'زوزو' };
    expect(kindsOf({ ...page, text: 'في الرياض' })).toEqual(['saudi-news']);
    expect(kindsOf({ ...page, text: 'الأخبار الرياضية' })).toEqual([]);
  });
});
