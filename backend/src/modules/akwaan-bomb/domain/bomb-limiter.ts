const WINDOW_MS = 60_000;
const MAX_KEYS = 50_000;
const REST = '';

/**
 * How many times each key asked in this minute. One number for a key, and all
 * of them dropped together when the minute ends.
 *
 * `PublicJoinRateLimiter` is not for this page: it holds 5,000 keys for the
 * whole server and drops the oldest, so many phones here would push out the
 * people joining real matches, and it keeps a time for every single request.
 */
export class BombLimiter {
  private counts = new Map<string, number>();
  private since = -Infinity;

  constructor(private readonly maxKeys: number = MAX_KEYS) {}

  get size(): number {
    return this.counts.size;
  }

  /** Whether this one is still within `maximum` for the minute. */
  take(key: string, maximum: number, now = Date.now()): boolean {
    if (now - this.since >= WINDOW_MS) {
      this.counts = new Map();
      this.since = now;
    }
    const known = this.counts.has(key) || this.counts.size < this.maxKeys;
    // A flood of made-up phone ids: they share one count, not the memory.
    const counted = known ? key : REST;
    const count = (this.counts.get(counted) ?? 0) + 1;
    this.counts.set(counted, count);
    return count <= maximum;
  }
}
