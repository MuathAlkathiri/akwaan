import { postIdFromLink } from './trial-reply-post.domain';

const ID = '2004857312345678901';

describe('postIdFromLink', () => {
  it.each([
    `https://x.com/playakwaan/status/${ID}`,
    `  https://x.com/playakwaan/status/${ID}  `,
    `https://x.com/playakwaan/status/${ID}/`,
    `https://x.com/playakwaan/status/${ID}?s=20&t=abc`,
    `https://x.com/playakwaan/status/${ID}/photo/1`,
    `https://twitter.com/playakwaan/status/${ID}`,
    `https://www.twitter.com/playakwaan/status/${ID}`,
    `https://mobile.x.com/playakwaan/status/${ID}`,
    `https://x.com/i/status/${ID}`,
    `https://x.com/i/web/status/${ID}`,
  ])('reads the number in %s', (link) => {
    expect(postIdFromLink(link)).toBe(ID);
  });

  it.each([
    '',
    ID,
    'playakwaan',
    `http://x.com/playakwaan/status/${ID}`,
    `javascript:alert(${ID})`,
    'https://x.com/playakwaan',
    'https://x.com/playakwaan/status/',
    'https://x.com/playakwaan/status/12a',
    'https://x.com/playakwaan/status/012',
    `https://x.com/playakwaan/status/${ID}9`,
    `https://x.com/playakwaan/status/${ID}/likes`,
    `https://x.com/a/b/status/${ID}`,
    `https://x.com/name-too-long-here/status/${ID}`,
    `https://x.com.evil.com/playakwaan/status/${ID}`,
    `https://evilx.com/playakwaan/status/${ID}`,
    `https://x.com@evil.com/playakwaan/status/${ID}`,
    `https://me:pass@x.com/playakwaan/status/${ID}`,
    `https://x.com:8443/playakwaan/status/${ID}`,
    `https://evil.com/?u=https://x.com/playakwaan/status/${ID}`,
    'https://t.co/abc',
  ])('refuses %j', (link) => {
    expect(postIdFromLink(link)).toBeNull();
  });
});
