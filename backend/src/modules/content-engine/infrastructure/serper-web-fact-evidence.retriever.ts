import {
  FactEvidenceRetriever,
  RetrievedFactEvidence,
} from '../domain/fact-verification.types';
import { subjectQuery } from './brave-web-fact-evidence.retriever';
import { DiscoveryHttpOptions } from './discovery-http';
import {
  SerperRateGate,
  serperGateFor,
  serperPostJson,
} from './serper-http';

const API_URL = 'https://google.serper.dev/search';

interface SerperOrganicResult {
  link?: unknown;
  title?: unknown;
  snippet?: unknown;
}

interface SerperAnswerBox {
  link?: unknown;
  title?: unknown;
  snippet?: unknown;
  answer?: unknown;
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
 * Factual evidence from Serper.dev (Google web search).
 *
 * Transport only: returns real pages with their snippets and marks every one
 * `mentions`; `FactEvidenceAssessorService` decides what each source means.
 */
export class SerperWebFactEvidenceRetriever implements FactEvidenceRetriever {
  private readonly gate: SerperRateGate;

  constructor(
    private readonly apiKey: string,
    private readonly options: DiscoveryHttpOptions & {
      gate?: SerperRateGate;
    } = {},
  ) {
    this.gate = options.gate ?? serperGateFor(apiKey);
  }

  async retrieve(input: {
    claim: string;
    attempt: number;
    maxResults: number;
  }): Promise<RetrievedFactEvidence[]> {
    const claim = input.claim.trim().replace(/[.。]+$/, '');
    if (!claim) return [];
    const q = input.attempt > 1 ? subjectQuery(claim) : claim;
    const num = Math.max(1, Math.min(input.maxResults, 10));

    const payload = await serperPostJson(
      this.gate,
      API_URL,
      this.apiKey,
      { q, num },
      this.options,
    );

    const data = payload as {
      organic?: unknown;
      answerBox?: SerperAnswerBox;
    };
    const rows: SerperOrganicResult[] = [];
    if (data?.answerBox && typeof data.answerBox === 'object') {
      const boxSnippet = [
        typeof data.answerBox.answer === 'string' ? data.answerBox.answer : '',
        typeof data.answerBox.snippet === 'string'
          ? data.answerBox.snippet
          : '',
      ]
        .filter(Boolean)
        .join(' — ');
      if (typeof data.answerBox.link === 'string' && boxSnippet) {
        rows.push({
          link: data.answerBox.link,
          title: data.answerBox.title,
          snippet: boxSnippet,
        });
      }
    }
    if (Array.isArray(data?.organic)) {
      rows.push(...(data.organic as SerperOrganicResult[]));
    }

    const retrievedAt = new Date().toISOString();
    const seenUrls = new Set<string>();
    const out: RetrievedFactEvidence[] = [];
    for (const row of rows) {
      if (out.length >= input.maxResults) break;
      const item = this.toEvidence(row, out.length, retrievedAt);
      if (!item || seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);
      out.push(item);
    }
    return out;
  }

  private toEvidence(
    row: SerperOrganicResult,
    index: number,
    retrievedAt: string,
  ): RetrievedFactEvidence | undefined {
    const url = typeof row.link === 'string' ? row.link.trim() : '';
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return undefined;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    const excerpt =
      typeof row.snippet === 'string' ? plain(row.snippet) : '';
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
      relation: 'mentions',
    };
  }
}
