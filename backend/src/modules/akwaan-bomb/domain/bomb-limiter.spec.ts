import { BombLimiter } from './bomb-limiter';

describe('the bomb limiter', () => {
  const allowed = (
    limiter: BombLimiter,
    key: string,
    max: number,
    at: number,
  ) => limiter.take(key, max, at);

  it('counts each key alone and forgets after the minute', () => {
    const limiter = new BombLimiter();
    expect(allowed(limiter, 'a', 2, 0)).toBe(true);
    expect(allowed(limiter, 'a', 2, 1)).toBe(true);
    expect(allowed(limiter, 'a', 2, 2)).toBe(false);
    expect(allowed(limiter, 'b', 2, 3)).toBe(true);
    expect(allowed(limiter, 'a', 2, 60_000)).toBe(true);
  });

  it('keeps its count for 20,000 phones in the same minute', () => {
    const limiter = new BombLimiter();
    allowed(limiter, 'first', 1, 0);
    for (let i = 0; i < 20_000; i += 1) allowed(limiter, `p${i}`, 1, 1);
    expect(allowed(limiter, 'first', 1, 2)).toBe(false);
  });

  it('stops growing: past its size, new keys share one count', () => {
    const limiter = new BombLimiter(10);
    for (let i = 0; i < 10; i += 1) allowed(limiter, `p${i}`, 1, 0);
    for (let i = 0; i < 500; i += 1) allowed(limiter, `q${i}`, 1_000, 0);
    expect(limiter.size).toBeLessThanOrEqual(11);
  });
});
