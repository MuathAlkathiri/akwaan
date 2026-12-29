import {
  FactEvidenceRetriever,
  RetrievedFactEvidence,
} from '../domain/fact-verification.types';
import { noteSearch } from '../domain/search-request-budget';
import { DiscoveryHttpOptions } from './discovery-http';
import { BraveRateGate, braveGateFor, braveJson } from './brave-rate-gate';

const API_URL = 'https://api.search.brave.com/res/v1/web/search';

interface BraveWebResult {
  url?: unknown;
  title?: unknown;
  description?: unknown;
  extra_snippets?: unknown;
  page_age?: unknown;
}

const plain = (value: string) =>
  value
    .replace(/<[^>]+>/g, '')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The claim's subject, with its series when the claim names one: "Stealth
 * Chopper is a killstreak in Call of Duty: Modern Warfare 2" asks for "Stealth
 * Chopper Call of Duty". Searched with the wrong game in it, the claim found
 * only Modern Warfare 2 pages; the subject alone found the page that says it
 * is a Black Ops II scorestreak.
 */
export function subjectQuery(claim: string): string {
  const subject = claim
    .split(/\s(?:is|was|are|were|has|had)\s/i)[0]
    .replace(/^(?:the|a|an)\s+/i, '')
    .trim();
  const series = /\bin\s+(?:the\s+)?([^:.,;]+?):/i.exec(claim)?.[1]?.trim();
  if (!subject || subject === claim) return `${claim} wiki`;
  return series && !subject.toLowerCase().includes(series.toLowerCase())
    ? `${subject} ${series}`
    : `${subject} wiki`;
}

/**
 * The second search for a value that can change. The claim's own number is
 * left out: with «30 seconds» in it the search finds the old pages that say
 * 30, not the help page that says 90.
 */
export function currentValueQuery(claim: string): string {
  const words = claim.replace(/[\d٠-٩][\d٠-٩.,]*/g, ' ');
  return `${words.replace(/\s+/g, ' ').trim()} official current`;
}

/**
 * Factual evidence from the Brave web search.
 *
 * Transport only, like the Wigolo adapter: it returns real pages with their
 * own text and calls every one `mentions`. What a source *means* for a claim
 * is decided by `FactEvidenceAssessorService`, which reads it.
 *
 * Why a second adapter: on 2026-12-04 the Wigolo search returned, for "Stealth
 * Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2.",
 * Microsoft's DirectX help pages; for the Ballistic Knife, an Apple forum; and
 * nothing for three other Call of Duty claims. Brave returned the Call of Duty
 * Wiki's "The Stealth Chopper is a Scorestreak featured in Call of Duty: Black
 * Ops II and Call of Duty: Mobile." for the first.
 */
export class BraveWebFactEvidenceRetriever implements FactEvidenceRetriever {
  private readonly gate: BraveRateGate;

  constructor(
    private readonly apiKey: string,
    private readonly options: DiscoveryHttpOptions & {
      /** Spacing between calls; the key's plan allows about one a second. */
      minIntervalMs?: number;
      now?: () => number;
      sleep?: (ms: number) => Promise<void>;
      /** Defaults to the key's shared queue (see `braveGateFor`). */
      gate?: BraveRateGate;
    } = {},
  ) {
    // A caller that brings its own clock gets its own queue; everyone else
    // queues with every other client of the same key.
    this.gate =
      options.gate ??
      (options.now || options.sleep || options.minIntervalMs !== undefined
        ? new BraveRateGate(options)
        : braveGateFor(apiKey));
  }

  async retrieve(input: {
    claim: string;
    attempt: number;
    maxResults: number;
    current?: boolean;
  }): Promise<RetrievedFactEvidence[]> {
    const claim = input.claim.trim().replace(/[.。]+$/, '');
    if (!claim) return [];
    // A second attempt asks for the subject alone: a claim that puts it in
    // the wrong game finds pages about that game first.
    const q =
      input.attempt > 1
        ? input.current
          ? currentValueQuery(claim)
          : subjectQuery(claim)
        : claim;
    const url = new URL(API_URL);
    url.search = new URLSearchParams({
      q,
      count: String(Math.max(1, Math.min(input.maxResults, 10))),
      safesearch: 'strict',
      spellcheck: 'false',
      text_decorations: 'false',
    }).toString();

    const payload = await braveJson(this.gate, url, {
      ...this.options,
      headers: { 'x-subscription-token': this.apiKey },
    });
    noteSearch('factSearches');
    const results = (payload as { web?: { results?: unknown } })?.web?.results;
    if (!Array.isArray(results)) return [];
    const retrievedAt = new Date().toISOString();
    return (results as BraveWebResult[])
      .map((row, index) => this.toEvidence(row, index, retrievedAt))
      .filter((row): row is RetrievedFactEvidence => Boolean(row))
      .slice(0, input.maxResults);
  }

  private toEvidence(
    row: BraveWebResult,
    index: number,
    retrievedAt: string,
  ): RetrievedFactEvidence | undefined {
    const url = typeof row.url === 'string' ? row.url.trim() : '';
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return undefined;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    const snippets = Array.isArray(row.extra_snippets)
      ? row.extra_snippets.filter(
          (value): value is string => typeof value === 'string',
        )
      : [];
    const excerpt = plain(
      [typeof row.description === 'string' ? row.description : '', ...snippets]
        .filter(Boolean)
        .join(' … '),
    );
    if (!excerpt) return undefined;
    const title =
      typeof row.title === 'string' && plain(row.title)
        ? plain(row.title)
        : parsed.hostname;
    return {
      sourceId: `${parsed.hostname}#${index}`,
      sourceName: title.slice(0, 160),
      url,
      excerpt: excerpt.slice(0, 1_000),
      retrievedAt,
      ...(typeof row.page_age === 'string' &&
      !Number.isNaN(Date.parse(row.page_age))
        ? { publishedAt: row.page_age.slice(0, 10) }
        : {}),
      relation: 'mentions',
    };
  }
}
