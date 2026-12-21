import { MediaDiscoveryError } from '../domain/media-discovery';
import {
  noteCreditsSpent,
  searchRequestBudget,
} from '../domain/search-request-budget';
import {
  DEFAULT_DISCOVERY_USER_AGENT,
  DiscoveryHttpOptions,
} from './discovery-http';

const DEFAULT_TIMEOUT_MS = 10_000;
/** A 429 is waited out and retried this many times before failing. */
export const SERPER_RATE_LIMIT_RETRIES = 2;
/** Base backoff on 429 (ms). Serper allows high QPS so no baseline throttle is needed. */
export const SERPER_RETRY_BACKOFF_MS = 500;
/** Cooldown after Serper reports spent credits, so batches fail fast without wasting calls. */
export const SERPER_CREDITS_COOLDOWN_MS = 5 * 60_000;

export interface SerperRateGateOptions {
  retryBackoffMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

/**
 * Shared credit-exhaustion and retry tracker for one Serper API key.
 * Both image discovery and web fact retrieval share the same Serper balance.
 */
export class SerperRateGate {
  private creditsExhaustedAt: number | null = null;

  constructor(private readonly options: SerperRateGateOptions = {}) {}

  markCreditsExhausted(): void {
    this.creditsExhaustedAt = (this.options.now ?? Date.now)();
  }

  /** The balance was read and holds credit again. */
  clearCreditsExhausted(): void {
    this.creditsExhaustedAt = null;
  }

  creditsExhausted(): boolean {
    if (this.creditsExhaustedAt === null) return false;
    const now = (this.options.now ?? Date.now)();
    if (now - this.creditsExhaustedAt < SERPER_CREDITS_COOLDOWN_MS) return true;
    this.creditsExhaustedAt = null;
    return false;
  }

  async waitRetry(attempt: number): Promise<void> {
    const base = this.options.retryBackoffMs ?? SERPER_RETRY_BACKOFF_MS;
    const wait = base * (attempt + 1);
    if (wait <= 0) return;
    await (
      this.options.sleep ??
      ((ms: number) => new Promise((done) => setTimeout(done, ms)))
    )(wait);
  }
}

const sharedGates = new Map<string, SerperRateGate>();

export function serperGateFor(apiKey: string): SerperRateGate {
  let gate = sharedGates.get(apiKey);
  if (!gate) {
    gate = new SerperRateGate();
    sharedGates.set(apiKey, gate);
  }
  return gate;
}

export function serperCreditsExhausted(apiKey: string | undefined): boolean {
  const key = apiKey?.trim();
  return Boolean(key) && serperGateFor(key!).creditsExhausted();
}

const looksLikeCreditsSpent = (status: number, bodyText: string): boolean => {
  if (status === 402) return true;
  if (status !== 400 && status !== 403) return false;
  return /not enough credits|insufficient credits|credit[s]?\s+(?:exhausted|spent|depleted)/i.test(
    bodyText,
  );
};

/**
 * POST a JSON query to Serper (`https://google.serper.dev/images` or `/search`),
 * respecting the batch search budget, 429 retries, and spent-credits cooldown.
 */
export async function serperPostJson(
  gate: SerperRateGate,
  url: string,
  apiKey: string,
  body: Record<string, unknown>,
  options: DiscoveryHttpOptions = {},
  outer?: AbortSignal,
): Promise<unknown> {
  const fetchImpl = options.fetchImpl ?? fetch;

  for (let retry = 0; ; retry++) {
    if (gate.creditsExhausted()) {
      noteCreditsSpent('serper');
      throw new MediaDiscoveryError(
        'DISCOVERY_CREDITS_EXHAUSTED',
        'Serper balance is spent; top it up in the Serper dashboard',
        402,
      );
    }
    const budget = searchRequestBudget.getStore();
    if (budget && budget.used >= budget.max) {
      throw new MediaDiscoveryError(
        'DISCOVERY_BATCH_LIMIT',
        `this batch has made its ${budget.max} paid searches`,
      );
    }
    if (budget) budget.used += 1;

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
    const forward = () => controller.abort();
    outer?.addEventListener('abort', forward, { once: true });
    if (outer?.aborted) controller.abort();

    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'user-agent': options.userAgent ?? DEFAULT_DISCOVERY_USER_AGENT,
          ...options.headers,
          'X-API-KEY': apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        if (looksLikeCreditsSpent(response.status, errorBody)) {
          gate.markCreditsExhausted();
          noteCreditsSpent('serper');
          throw new MediaDiscoveryError(
            'DISCOVERY_CREDITS_EXHAUSTED',
            'Serper balance is spent; top it up in the Serper dashboard',
            response.status,
          );
        }
        if (response.status === 429 && retry < SERPER_RATE_LIMIT_RETRIES) {
          await gate.waitRetry(retry);
          continue;
        }
        throw new MediaDiscoveryError(
          'DISCOVERY_HTTP_STATUS',
          `Serper responded ${response.status}`,
          response.status,
        );
      }

      const payload = await response.json().catch(() => {
        throw new MediaDiscoveryError(
          'DISCOVERY_BAD_RESPONSE',
          'Serper did not return JSON',
        );
      });
      return payload;
    } catch (error) {
      if (error instanceof MediaDiscoveryError) throw error;
      if (timedOut) {
        throw new MediaDiscoveryError(
          'DISCOVERY_TIMEOUT',
          'Serper did not answer in time',
        );
      }
      throw new MediaDiscoveryError(
        'DISCOVERY_FAILED',
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      clearTimeout(timer);
      outer?.removeEventListener('abort', forward);
    }
  }
}
