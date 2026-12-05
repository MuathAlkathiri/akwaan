import { AsyncLocalStorage } from 'node:async_hooks';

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
}

export const searchRequestBudget = new AsyncLocalStorage<SearchRequestBudget>();

/** Paid searches per question a batch is allowed by default. */
export const DEFAULT_SEARCH_REQUESTS_PER_QUESTION = 8;
export const ENGINE_SEARCH_REQUESTS_PER_QUESTION =
  'ENGINE_SEARCH_REQUESTS_PER_QUESTION';

/** The search provider's balance is spent; no batch starts until it is not. */
export const SEARCH_CREDITS_EXHAUSTED = 'SEARCH_CREDITS_EXHAUSTED';
