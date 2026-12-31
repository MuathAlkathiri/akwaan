import { Injectable } from '@nestjs/common';
import { LiveSessionDomainError } from '../domain/live-session.errors';

export interface RateLimit {
  key: string;
  maximum: number;
  windowMs: number;
}

interface Attempts {
  timestamps: number[];
  windowMs: number;
}

/**
 * Keys held at once. An hour of ten thousand mini-game phones is about twenty
 * thousand of them. At the cap they take some twenty megabytes of the server's 512.
 */
const MAX_KEYS = 30_000;
/** How often the keys whose window has passed are let go. */
const SWEEP_EVERY_MS = 60_000;

/** In memory, so for one server: a restart forgets every count. */
@Injectable()
export class PublicJoinRateLimiter {
  /** The least recently used first: a key moves to the end when it is asked. */
  private readonly attempts = new Map<string, Attempts>();
  private sweptAt = 0;

  consume(key: string, maximum: number, windowMs = 60_000): void {
    this.consumeAll([{ key, maximum, windowMs }]);
  }

  /**
   * Several limits on one request. A refused request is counted against none of
   * them: a phone past its own limit must not use up its address's.
   */
  consumeAll(limits: readonly RateLimit[]): void {
    const now = Date.now();
    this.sweep(now);
    const asked = limits.map((limit) => ({
      ...limit,
      timestamps: this.recent(limit, now),
    }));
    if (asked.some(({ timestamps, maximum }) => timestamps.length >= maximum)) {
      throw new LiveSessionDomainError(
        'JOIN_RATE_EXCEEDED',
        'Too many join requests. Try again shortly.',
      );
    }
    for (const { key, timestamps, windowMs } of asked) {
      timestamps.push(now);
      this.attempts.set(key, { timestamps, windowMs });
    }
    for (const key of this.attempts.keys()) {
      if (this.attempts.size <= MAX_KEYS) break;
      this.attempts.delete(key);
    }
  }

  /** The attempts still inside the window; asking keeps the key in use. */
  private recent({ key, windowMs }: RateLimit, now: number): number[] {
    const held = this.attempts.get(key);
    if (!held) return [];
    const timestamps = held.timestamps.filter((at) => now - at < windowMs);
    this.attempts.delete(key);
    this.attempts.set(key, { timestamps, windowMs });
    return timestamps;
  }

  private sweep(now: number): void {
    if (now - this.sweptAt < SWEEP_EVERY_MS) return;
    this.sweptAt = now;
    for (const [key, { timestamps, windowMs }] of this.attempts) {
      const last = timestamps[timestamps.length - 1] ?? 0;
      if (now - last >= windowMs) this.attempts.delete(key);
    }
  }
}
