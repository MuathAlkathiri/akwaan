import { realAddress, sourceOf } from './site-of';

describe('whose words a page prints', () => {
  it('a copy of Wikipedia is Wikipedia', () => {
    for (const url of [
      'https://artsandculture.google.com/entity/x',
      'https://en.wikipedia.org/wiki/x',
      'https://wikitia.com/wiki/x',
    ])
      expect(sourceOf(url)).toBe('wikipedia.org');
    expect(sourceOf('https://shop.example.com/x')).toBe('example.com');
  });

  it('a Google Translate link is the page it shows', () => {
    expect(
      realAddress(
        'https://translate.google.com/translate?u=https://en.wikipedia.org/wiki/X&hl=ar',
      ),
    ).toBe('https://en.wikipedia.org/wiki/X');
    expect(realAddress('https://a.example/?u=https://b.example')).toBe(
      'https://a.example/?u=https://b.example',
    );
    expect(
      realAddress('https://translate.google.com/translate?u=file:///etc/x'),
    ).toBe('https://translate.google.com/translate?u=file:///etc/x');
  });
});
