import { MediaDiscoveryError } from '../domain/media-discovery';
import {
  noteCreditsSpent,
  searchRequestBudget,
} from '../domain/search-request-budget';
import { DiscoveryHttpOptions, discoveryJson } from './discovery-http';

/** The Brave key's plan allows about one request a second. */
export const BRAVE_MIN_INTERVAL_MS = 1_100;
/** A 429 is waited out and asked again this many times before it counts. */
export const BRAVE_RATE_LIMIT_RETRIES = 2;
/**
 * After a 402 nobody asks again for this long: every request would be refused
 * the same way. Short, so a balance topped up is used within minutes.
 */
export const BRAVE_CREDITS_COOLDOWN_MS = 5 * 60_000;

export interface BraveRateGateOptions {
  minIntervalMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

/**
 * One queue for every request made with one Brave key.
 *
 * The fact search and the image search share the key, and several
 * batches may run at once. Each client used to space only its own
 * calls, and the spacing read its clock before the previous waiter had
 * written it, so concurrent calls left together: on 2026-12-05 the two Call
 * of Duty batches got a 429 for every fact search — 40 questions with no
 * evidence, no quality judgement and no picture — while God of War, a moment
 * ahead of them, got its answers.
 *
 * A slot is taken before waiting, never after, so no two callers can be given
 * the same moment.
 */
export class BraveRateGate {
  private nextSlotAt = 0;
  private creditsExhaustedAt: number | null = null;

  constructor(private readonly options: BraveRateGateOptions = {}) {}

  private get interval(): number {
    return this.options.minIntervalMs ?? BRAVE_MIN_INTERVAL_MS;
  }

  async acquire(): Promise<void> {
    const now = (this.options.now ?? Date.now)();
    const slot = Math.max(now, this.nextSlotAt);
    this.nextSlotAt = slot + this.interval;
    const wait = slot - now;
    if (wait > 0) await this.sleep(wait);
  }

  /** Brave answered 402: its paid balance is spent. */
  markCreditsExhausted(): void {
    this.creditsExhaustedAt = (this.options.now ?? Date.now)();
  }

  /** Whether a 402 came recently enough that asking again would be wasted. */
  creditsExhausted(): boolean {
    if (this.creditsExhaustedAt === null) return false;
    const now = (this.options.now ?? Date.now)();
    if (now - this.creditsExhaustedAt < BRAVE_CREDITS_COOLDOWN_MS) return true;
    this.creditsExhaustedAt = null;
    return false;
  }

  /** Brave said slow down: everyone behind this caller waits a little more. */
  backOff(): void {
    const now = (this.options.now ?? Date.now)();
    this.nextSlotAt = Math.max(this.nextSlotAt, now) + this.interval;
  }

  private sleep(ms: number): Promise<void> {
    return (
      this.options.sleep ??
      ((wait: number) => new Promise((done) => setTimeout(done, wait)))
    )(ms);
  }
}

const sharedGates = new Map<string, BraveRateGate>();

/** The process-wide gate for a key: every client holding it queues together. */
export function braveGateFor(apiKey: string): BraveRateGate {
  let gate = sharedGates.get(apiKey);
  if (!gate) {
    gate = new BraveRateGate();
    sharedGates.set(apiKey, gate);
  }
  return gate;
}

/** A Brave request through the key's queue, with a 429 waited out and retried. */
export async function braveJson(
  gate: BraveRateGate,
  url: URL,
  options: DiscoveryHttpOptions,
  signal?: AbortSignal,
): Promise<unknown> {
  for (let retry = 0; ; retry++) {
    // Neither refusal costs a request: the balance is known to be spent, or
    // this batch has made every search it may.
    if (gate.creditsExhausted()) {
      noteCreditsSpent('brave');
      throw new MediaDiscoveryError(
        'DISCOVERY_CREDITS_EXHAUSTED',
        'Brave Search balance is spent (402); top it up in the Brave dashboard',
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
    // Counted before the wait, so callers queued together cannot all pass the
    // limit; given back when the balance ran out while this one waited.
    if (budget) budget.used += 1;
    await gate.acquire();
    if (gate.creditsExhausted()) {
      if (budget) budget.used -= 1;
      noteCreditsSpent('brave');
      throw new MediaDiscoveryError(
        'DISCOVERY_CREDITS_EXHAUSTED',
        'Brave Search balance is spent (402); top it up in the Brave dashboard',
        402,
      );
    }
    try {
      return await discoveryJson(url, 'Brave Search', options, signal);
    } catch (error) {
      if (error instanceof MediaDiscoveryError && error.status === 402) {
        gate.markCreditsExhausted();
        noteCreditsSpent('brave');
        throw new MediaDiscoveryError(
          'DISCOVERY_CREDITS_EXHAUSTED',
          'Brave Search balance is spent (402); top it up in the Brave dashboard',
          402,
        );
      }
      if (
        error instanceof MediaDiscoveryError &&
        error.status === 429 &&
        retry < BRAVE_RATE_LIMIT_RETRIES
      ) {
        gate.backOff();
        continue;
      }
      throw error;
    }
  }
}

/** Whether the Brave key's balance was found spent within the cooldown. */
export function braveCreditsExhausted(apiKey: string | undefined): boolean {
  const key = apiKey?.trim();
  return Boolean(key) && braveGateFor(key!).creditsExhausted();
}
