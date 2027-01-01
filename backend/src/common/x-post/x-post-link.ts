const HOSTS = new Set([
  'x.com',
  'www.x.com',
  'mobile.x.com',
  'twitter.com',
  'www.twitter.com',
  'mobile.twitter.com',
]);
/** `/name/status/1`, `/i/web/status/1`, and either of them opened on a picture. */
const POST_PATH =
  /^\/(?:[A-Za-z0-9_]{1,15}|i\/web)\/status\/([1-9]\d{0,18})(?:\/(?:photo|video)\/\d)?\/?$/;

/** The number of the post a link names, or `null` when it names none. */
export function postIdFromLink(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (
    url.protocol !== 'https:' ||
    !HOSTS.has(url.hostname) ||
    url.port ||
    url.username ||
    url.password
  )
    return null;
  return POST_PATH.exec(url.pathname)?.[1] ?? null;
}
