import type { TravelCallArticle } from '../domain/travel-call-places';
import { DiscoveryHttpOptions, discoveryJson } from './discovery-http';

/** About 2,000 tokens of English: the lead and the first sections. */
export const ARTICLE_MAX_CHARS = 8_000;
const ATTEMPTS = 2;
const TAIL_SECTIONS =
  /\n+==+ *(?:See also|References|Notes|Citations|Sources|Further reading|External links|Bibliography|انظر أيض[اً]+|مراجع|المراجع|وصلات خارجية|ملاحظات) *==+[\s\S]*$/i;

/** The plain text of one Wikipedia page. Free, and the only page it reads. */
export class WikipediaArticleReader {
  constructor(
    private readonly options: DiscoveryHttpOptions & {
      retryDelayMs?: number;
    } = {},
  ) {}

  /** Null when the page cannot be read; the caller draws another place. */
  async read(url: string): Promise<TravelCallArticle | null> {
    const page = /^https:\/\/(ar|en)\.wikipedia\.org\/wiki\/([^?#\s]+)$/.exec(
      url,
    );
    if (!page) return null;
    const api = new URL(`https://${page[1]}.wikipedia.org/w/api.php`);
    api.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      prop: 'extracts',
      explaintext: '1',
      redirects: '1',
      titles: decodeURIComponent(page[2]),
    }).toString();
    for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
      try {
        const reply = (await discoveryJson(
          api,
          'Wikipedia',
          this.options,
        )) as {
          query?: { pages?: Record<string, { extract?: unknown }> };
        };
        const extract = Object.values(reply.query?.pages ?? {})[0]?.extract;
        const text = typeof extract === 'string' ? trimmed(extract) : '';
        return text ? { url, text } : null;
      } catch {
        if (attempt < ATTEMPTS)
          await new Promise((done) =>
            setTimeout(done, this.options.retryDelayMs ?? 2_000),
          );
      }
    }
    return null;
  }
}

function trimmed(extract: string): string {
  const body = extract.replace(TAIL_SECTIONS, '').trim();
  if (body.length <= ARTICLE_MAX_CHARS) return body;
  const cut = body.slice(0, ARTICLE_MAX_CHARS);
  const end = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('\n'));
  return (end > 0 ? cut.slice(0, end + 1) : cut).trim();
}
