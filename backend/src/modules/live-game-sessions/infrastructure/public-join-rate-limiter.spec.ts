import { PublicJoinRateLimiter } from './public-join-rate-limiter';

const MINUTE = 60_000;
const HOUR = 3_600_000;

describe('PublicJoinRateLimiter', () => {
  let now = 0;
  let limiter: PublicJoinRateLimiter;
  const allowed = (attempt: () => void): boolean => {
    try {
      attempt();
      return true;
    } catch {
      return false;
    }
  };
  /** How many keys it holds in memory. */
  const held = () =>
    (limiter as unknown as { attempts: Map<string, unknown> }).attempts.size;

  beforeEach(() => {
    now = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    limiter = new PublicJoinRateLimiter();
  });
  afterEach(() => jest.restoreAllMocks());

  it('refuses past the maximum and allows again once the window has passed', () => {
    for (let n = 0; n < 3; n += 1) limiter.consume('a', 3);
    expect(() => limiter.consume('a', 3)).toThrow('Too many join requests');
    now += MINUTE;
    expect(allowed(() => limiter.consume('a', 3))).toBe(true);
  });

  // It dropped the key it had held the longest, so an address in the middle of
  // a flood was forgotten and could begin again.
  it('keeps the count of a key in use while thousands of phones arrive', () => {
    for (let n = 0; n < 5; n += 1) limiter.consume('flooding', 5, HOUR);
    for (let phone = 0; phone < 120_000; phone += 1) {
      limiter.consume(`phone:${phone}`, 10, HOUR);
      if (phone % 1_000 === 0) {
        expect(allowed(() => limiter.consume('flooding', 5, HOUR))).toBe(false);
      }
    }
    expect(allowed(() => limiter.consume('flooding', 5, HOUR))).toBe(false);
  });

  it('remembers every phone of a crowd of ten thousand', () => {
    for (let phone = 0; phone < 10_000; phone += 1) {
      limiter.consume(`phone:${phone}`, 1, HOUR);
    }
    expect(allowed(() => limiter.consume('phone:0', 1, HOUR))).toBe(false);
  });

  it('never holds more than its cap, whatever is sent', () => {
    for (let phone = 0; phone < 120_000; phone += 1) {
      limiter.consume(`phone:${phone}`, 10, HOUR);
    }
    expect(held()).toBeLessThanOrEqual(30_000);
  });

  it('forgets the keys whose window has passed, and only those', () => {
    limiter.consume('long', 1, HOUR);
    for (let phone = 0; phone < 1_000; phone += 1) {
      limiter.consume(`phone:${phone}`, 10, MINUTE);
    }
    now += 2 * MINUTE;
    limiter.consume('next', 10);
    expect(held()).toBe(2);
    expect(allowed(() => limiter.consume('long', 1, HOUR))).toBe(false);
  });

  describe('several limits on one request', () => {
    const ask = (phone: string, perPhone = 2, perAddress = 5) =>
      allowed(() =>
        limiter.consumeAll([
          { key: 'address', maximum: perAddress, windowMs: HOUR },
          { key: `phone:${phone}`, maximum: perPhone, windowMs: HOUR },
        ]),
      );

    it('refuses when any of them is reached', () => {
      expect([ask('a'), ask('a'), ask('a')]).toEqual([true, true, false]);
      expect([ask('b'), ask('b'), ask('c')]).toEqual([true, true, true]);
      expect(ask('d')).toBe(false);
    });

    // One phone pressing over and over must not use up its neighbours' room.
    it('counts a refused request against none of them', () => {
      for (let press = 0; press < 50; press += 1) ask('a');
      expect([ask('b'), ask('c'), ask('d')]).toEqual([true, true, true]);
    });

    it('holds no key for a phone the address refused', () => {
      for (const phone of ['a', 'b', 'c', 'd', 'e']) ask(phone);
      const before = held();
      for (let phone = 0; phone < 100; phone += 1) ask(`flood-${phone}`);
      expect(held()).toBe(before);
    });
  });
});
