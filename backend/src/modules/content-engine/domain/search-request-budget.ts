import { AsyncLocalStorage } from 'node:async_hooks';

import type { CreditServiceName } from './service-credits';

/**
 * Paid web searches one batch may make.
 *
 * The fact search and the image search are singletons shared by every batch,
 * so the limit travels with the batch's own async work instead: the
 * orchestrator opens a budget around a run, and every paid search made inside
 * it counts against that run alone.
 */
export interface SearchRequestBudget {
  used: number;
  readonly max: number;
  /** Paid services that refused this run for lack of credit. */
  spent?: Set<CreditServiceName>;
  /** Searches made since they were last written to the job. */
  usage?: SearchUsage;
}

/** Answered searches of one job: the paid ones by purpose, and the kept ones. */
export interface SearchUsage {
  factSearches: number;
  pictureSearches: number;
  cacheHits: number;
}

export const noSearches = (): SearchUsage => ({
  factSearches: 0,
  pictureSearches: 0,
  cacheHits: 0,
});

export const searchRequestBudget = new AsyncLocalStorage<SearchRequestBudget>();

/** Paid searches per question a batch is allowed by default. */
export const DEFAULT_SEARCH_REQUESTS_PER_QUESTION = 8;
export const ENGINE_SEARCH_REQUESTS_PER_QUESTION =
  'ENGINE_SEARCH_REQUESTS_PER_QUESTION';

/** The search provider's balance is spent; no batch starts until it is not. */
export const SEARCH_CREDITS_EXHAUSTED = 'SEARCH_CREDITS_EXHAUSTED';

/** A paid service refused the current run for lack of credit. */
export function noteCreditsSpent(service: CreditServiceName): void {
  const run = searchRequestBudget.getStore();
  if (run) (run.spent ??= new Set()).add(service);
}

/** A search of the current run was answered. */
export function noteSearch(kind: keyof SearchUsage): void {
  const run = searchRequestBudget.getStore();
  if (run) (run.usage ??= noSearches())[kind] += 1;
}
