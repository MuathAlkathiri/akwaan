import { createHash } from 'node:crypto';
import { Logger, type Provider } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { noteSearch } from '../domain/search-request-budget';
import { EngineSearchCacheDocument } from '../schemas/engine-search-cache.schema';
import type { DiscoveryHttpOptions } from './discovery-http';
import { serperPostJson, type SerperRateGate } from './serper-http';

const DAY_MS = 24 * 60 * 60_000;

/** What each endpoint answers with, how much is read, and how long it holds. */
const ENDPOINTS = {
  images: {
    url: 'https://google.serper.dev/images',
    keepMs: 30 * DAY_MS,
    fields: {
      images: [
        'title',
        'imageUrl',
        'imageWidth',
        'imageHeight',
        'thumbnailUrl',
        'source',
        'domain',
        'link',
      ],
    },
  },
  // Facts move: a record broken last week must not be checked against a month
  // old page.
  search: {
    url: 'https://google.serper.dev/search',
    keepMs: 7 * DAY_MS,
    fields: {
      organic: ['link', 'title', 'snippet'],
      answerBox: ['link', 'title', 'snippet', 'answer'],
    },
  },
} as const;

export type SerperEndpoint = keyof typeof ENDPOINTS;

export interface SerperSearch {
  endpoint: SerperEndpoint;
  query: string;
  count: number;
  /** Google's `gl`, «sa»: the results a person in that country sees. */
  country?: string;
  /** Google's `hl`, «ar». */
  language?: string;
}

export interface SerperResults {
  results: Record<string, unknown>;
  fetchedAt: Date;
  /** Answered from the store: nothing was paid. */
  kept?: true;
}

const normalized = (query: string): string =>
  query.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();

const placeOf = ({ country, language }: SerperSearch) => ({
  ...(country ? { gl: country.toLowerCase() } : {}),
  ...(language ? { hl: language.toLowerCase() } : {}),
});

/** The same words searched from two countries are two searches. */
const keyOf = (search: SerperSearch) => {
  const place = placeOf(search);
  return createHash('sha256')
    .update(
      JSON.stringify([
        search.endpoint,
        normalized(search.query),
        search.count,
        // Absent for a search without one, so its kept answers still serve.
        ...(Object.keys(place).length ? [place] : []),
      ]),
    )
    .digest('hex');
};

const pick = (value: unknown, fields: readonly string[]) =>
  Object.fromEntries(
    fields.flatMap((field) => {
      const held = (value as Record<string, unknown> | null)?.[field];
      return held === undefined ? [] : [[field, held]];
    }),
  );

/** The parts of an answer the engine reads; empty when it found nothing. */
function resultsOf(
  endpoint: SerperEndpoint,
  payload: unknown,
): Record<string, unknown> {
  const held = payload as Record<string, unknown> | null;
  const results: Record<string, unknown> = {};
  for (const [part, fields] of Object.entries(ENDPOINTS[endpoint].fields)) {
    const value = held?.[part];
    if (Array.isArray(value)) {
      if (value.length) results[part] = value.map((row) => pick(row, fields));
    } else if (value && typeof value === 'object') {
      results[part] = pick(value, fields);
    }
  }
  return results;
}

/**
 * Serper answers kept in the database. Best effort both ways: a store that
 * cannot be read is a search made again, never a batch that fails.
 */
export class SerperSearchCache {
  private readonly logger = new Logger(SerperSearchCache.name);

  constructor(
    private readonly entries: Model<EngineSearchCacheDocument>,
    private readonly now: () => number = Date.now,
  ) {}

  time(): Date {
    return new Date(this.now());
  }

  async find(search: SerperSearch): Promise<SerperResults | null> {
    try {
      // The database deletes expired entries about once a minute, so the
      // date is asked for as well.
      const entry = await this.entries
        .findOne({
          key: keyOf(search),
          expiresAt: { $gt: this.time() },
        })
        .lean()
        .exec();
      return entry
        ? { results: entry.results, fetchedAt: new Date(entry.fetchedAt) }
        : null;
    } catch (error) {
      this.failed('read', error);
      return null;
    }
  }

  async keep(
    search: SerperSearch,
    { results, fetchedAt }: SerperResults,
  ): Promise<void> {
    if (!Object.keys(results).length) return;
    const { endpoint, query, count } = search;
    const key = keyOf(search);
    try {
      await this.entries
        .updateOne(
          { key },
          {
            $set: {
              key,
              endpoint,
              query: normalized(query),
              count,
              ...placeOf(search),
              results,
              fetchedAt,
              expiresAt: new Date(
                fetchedAt.getTime() + ENDPOINTS[endpoint].keepMs,
              ),
            },
          },
          { upsert: true },
        )
        .exec();
    } catch (error) {
      this.failed('write', error);
    }
  }

  private failed(action: 'read' | 'write', error: unknown): void {
    this.logger.warn({
      event: 'engine_search_cache_failed',
      action,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/** Built by hand: Nest cannot inject the clock. */
export const SERPER_SEARCH_CACHE_PROVIDER: Provider = {
  provide: SerperSearchCache,
  inject: [getModelToken(EngineSearchCacheDocument.name)],
  useFactory: (entries: Model<EngineSearchCacheDocument>) =>
    new SerperSearchCache(entries),
};

/** One Serper search: kept from an earlier one, or paid for and then kept. */
export async function serperSearch(
  search: SerperSearch,
  serper: { apiKey: string; gate: SerperRateGate; cache?: SerperSearchCache },
  options: DiscoveryHttpOptions = {},
  signal?: AbortSignal,
): Promise<SerperResults> {
  const { endpoint, query, count } = search;
  const { cache } = serper;
  const kept = await cache?.find(search);
  if (kept) {
    noteSearch('cacheHits');
    return { ...kept, kept: true };
  }
  const payload = await serperPostJson(
    serper.gate,
    ENDPOINTS[endpoint].url,
    serper.apiKey,
    { q: query, num: count, ...placeOf(search) },
    options,
    signal,
  );
  noteSearch(endpoint === 'images' ? 'pictureSearches' : 'factSearches');
  const answer = {
    results: resultsOf(endpoint, payload),
    fetchedAt: cache?.time() ?? new Date(),
  };
  await cache?.keep(search, answer);
  return answer;
}
