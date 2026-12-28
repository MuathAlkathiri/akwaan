const SECOND_LEVEL = /^(?:com|co|net|org|gov|edu|ac|med|sch)$/;

/** The part of an address one owner holds: «news.example.com.sa» → «example.com.sa». */
export function siteOf(url: string): string {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
  const parts = host.split('.');
  const keep =
    parts.length > 2 &&
    parts[parts.length - 1].length === 2 &&
    SECOND_LEVEL.test(parts[parts.length - 2])
      ? 3
      : 2;
  return parts.slice(-keep).join('.');
}

export const onSite = (url: string, sites: readonly string[]): boolean => {
  const site = siteOf(url);
  return sites.some((one) => site === one || siteOf(`https://${one}`) === site);
};

/** Sites that print Wikipedia's text under another address. */
const WIKIPEDIA_COPIES =
  /^(?:artsandculture\.google\.|(?:www\.)?(?:wikitia|wikiwand|alchetron|dbpedia)\.)/;

/** Whose words a page prints: two addresses of one source are one source. */
export function sourceOf(url: string): string {
  try {
    if (WIKIPEDIA_COPIES.test(new URL(url).hostname)) return 'wikipedia.org';
  } catch {
    return '';
  }
  return siteOf(url);
}

/** The page a Google Translate link shows, and any other link as it is. */
export function realAddress(url: string): string {
  try {
    const { hostname, searchParams } = new URL(url);
    const original = searchParams.get('u');
    if (
      /^translate\.google\./.test(hostname) &&
      /^https?:\/\//.test(original ?? '')
    )
      return original!;
  } catch {
    // Read as it is, and refused where it is read.
  }
  return url;
}
