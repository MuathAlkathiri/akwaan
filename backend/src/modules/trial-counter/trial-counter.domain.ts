import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

/** Named as the trial page sends them (`frontend/src/features/solo-trial/track.ts`). */
export const TRIAL_EVENTS = [
  'open',
  'start',
  'finish-1',
  'finish-2',
  'finish-3',
  'complete',
  'share',
  // «ردّ على X» was pressed; whether anything was posted is not known.
  'reply-x',
  'with-friends',
  // How the game ended, sent once together with `complete`.
  'player-won',
  'opponent-won',
  'draw',
] as const;
export type TrialEvent = (typeof TRIAL_EVENTS)[number];

export const TRIAL_SOURCES = [
  'x',
  'snap',
  'tiktok',
  'instagram',
  'whatsapp',
  'friends',
  'other',
] as const;
export type TrialSource = (typeof TRIAL_SOURCES)[number];

export const PACK_ID = /^[a-z0-9-]{1,40}$/;

/** Where the visitor came from, as far as the link says. */
export function trialSource(value: unknown): TrialSource {
  return TRIAL_SOURCES.find((source) => source === value) ?? 'other';
}

/** Riyadh has kept UTC+3 all year round since 1947. */
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;

export function riyadhDay(now: Date): string {
  return new Date(now.getTime() + RIYADH_OFFSET_MS).toISOString().slice(0, 10);
}

const MAX_PER_WINDOW = 60;
const WINDOW_MS = 60_000;
const MAX_KEYS = 5_000;

/**
 * Sixty counts a minute from one address, in memory. A speed bump against a
 * loop, not a security control: the addresses are never written anywhere.
 */
@Injectable()
export class TrialCounterLimiter {
  private readonly attempts = new Map<string, number[]>();

  consume(key: string, now = Date.now()): void {
    const recent = (this.attempts.get(key) ?? []).filter(
      (timestamp) => now - timestamp < WINDOW_MS,
    );
    if (recent.length >= MAX_PER_WINDOW) {
      throw new HttpException(
        'Too many requests.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.attempts.set(key, recent);
    if (this.attempts.size > MAX_KEYS) {
      const oldestKey = this.attempts.keys().next().value;
      if (typeof oldestKey === 'string') this.attempts.delete(oldestKey);
    }
  }
}
