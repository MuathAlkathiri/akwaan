import { mayRead } from './robots-rules';

const RULES = `
User-agent: BadBot
User-agent: Akwaan
Disallow: /closed   # not for us
Allow: /closed/open
Disallow: /*.pdf$

User-agent: *
Disallow: /
`;

describe('a site’s rules for automated readers', () => {
  it.each([
    ['/', true],
    ['/closed/page', false],
    ['/closed/open/page', true],
    ['/files/a.pdf', false],
    ['/files/a.pdf?x=1', true],
  ])('%s: %s', (path, allowed) => {
    expect(mayRead(RULES, 'akwaan', path)).toBe(allowed);
  });

  it('follows the rules for everybody when none names us', () => {
    expect(mayRead(RULES, 'other', '/')).toBe(false);
    expect(mayRead('User-agent: *\nDisallow:', 'akwaan', '/a')).toBe(true);
    expect(mayRead('<html>not found</html>', 'akwaan', '/a')).toBe(true);
  });
});
