import { MediaDiscoveryError } from '../domain/media-discovery';
import { DiscoveryHttpOptions, discoveryJson } from './discovery-http';

/** The Brave key's plan allows about one request a second. */
export const BRAVE_MIN_INTERVAL_MS = 1_100;
/** A 429 is waited out and asked again this many times before it counts. */
export const BRAVE_RATE_LIMIT_RETRIES = 2;

export interface BraveRateGateOptions {
  minIntervalMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

/**
 * One queue for every request made with one Brave key.
 *
 * The fact search and the image search share the key, and «عبّي الناقص» runs
 * every batch of a World at once. Each client used to space only its own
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
    await gate.acquire();
    try {
      return await discoveryJson(url, 'Brave Search', options, signal);
    } catch (error) {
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
