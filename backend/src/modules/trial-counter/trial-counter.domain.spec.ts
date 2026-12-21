import { HttpException } from '@nestjs/common';
import {
  TrialCounterLimiter,
  riyadhDay,
  trialSource,
} from './trial-counter.domain';

describe('riyadhDay', () => {
  it('counts an evening in UTC for the next day in Riyadh', () => {
    expect(riyadhDay(new Date('2026-12-19T20:59:00Z'))).toBe('2026-12-19');
    expect(riyadhDay(new Date('2026-12-19T22:30:00Z'))).toBe('2026-12-20');
  });
});

describe('trialSource', () => {
  it('keeps a known source and files anything else under other', () => {
    expect(trialSource('snap')).toBe('snap');
    expect(trialSource('home')).toBe('home');
    expect(trialSource('utm-junk')).toBe('other');
    expect(trialSource(undefined)).toBe('other');
    expect(trialSource({ $gt: '' })).toBe('other');
  });
});

describe('TrialCounterLimiter', () => {
  it('lets sixty requests a minute through, then answers 429 until the window moves', () => {
    const limiter = new TrialCounterLimiter();
    for (let i = 0; i < 60; i += 1) limiter.consume('1.1.1.1', 1_000);
    expect(() => limiter.consume('1.1.1.1', 2_000)).toThrow(HttpException);
    try {
      limiter.consume('1.1.1.1', 2_000);
    } catch (error) {
      expect((error as HttpException).getStatus()).toBe(429);
    }
    expect(() => limiter.consume('2.2.2.2', 2_000)).not.toThrow();
    expect(() => limiter.consume('1.1.1.1', 61_001)).not.toThrow();
  });
});
