import type { Request } from 'express';
import { PublicJoinRateLimiter } from '../../live-game-sessions/infrastructure/public-join-rate-limiter';
import {
  MINI_MATCH_ADDRESS_DRAWS_PER_MINUTE,
  MINI_MATCH_ADDRESS_ROOMS_PER_HOUR,
  MINI_MATCH_ADDRESS_ROOMS_PER_MINUTE,
  MINI_MATCH_PHONE_DRAWS_PER_HOUR,
  MINI_MATCH_PHONE_ROOMS_PER_HOUR,
  MiniMatchController,
} from './mini-match.controller';

const MINUTE = 60_000;

/** Who may open rooms: each phone by itself, an address only in a flood. */
describe('MiniMatchController limits', () => {
  let now = 0;
  let controller: MiniMatchController;
  const mini = {
    enabled: true,
    assertEnabled: jest.fn(),
    drawScopes: jest.fn(),
    create: jest.fn(),
  };
  const voice = { enabled: false };
  const carrier = { ip: '203.0.113.7' } as Request;

  /** How many of these requests are let in; `phone(n)` names who sends each. */
  const letIn = (
    ask: 'scopes' | 'create',
    times: number,
    phone: (n: number) => string,
    from = carrier,
  ) => {
    let count = 0;
    for (let n = 0; n < times; n += 1) {
      try {
        void controller[ask]({ phoneId: phone(n) } as never, from);
        count += 1;
      } catch {
        // Refused.
      }
    }
    return count;
  };

  beforeEach(() => {
    now = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    controller = new MiniMatchController(
      mini as never,
      new PublicJoinRateLimiter(),
      voice as never,
    );
  });
  afterEach(() => jest.restoreAllMocks());

  it('names the call only while both the game and the call are on', () => {
    const status = () => controller.status() as { voice?: true };
    expect(status()).not.toHaveProperty('voice');
    voice.enabled = true;
    expect(status().voice).toBe(true);
    mini.enabled = false;
    expect(status()).not.toHaveProperty('voice');
    voice.enabled = false;
    mini.enabled = true;
  });

  // One mobile network puts very many phones behind one address.
  it('lets fifty phones behind one address open a room in one minute', () => {
    expect(letIn('scopes', 50, (n) => `phone-${n}`)).toBe(50);
    expect(letIn('create', 50, (n) => `phone-${n}`)).toBe(50);
  });

  it('stops one phone, and its neighbours still play', () => {
    expect(letIn('create', 100, () => 'greedy')).toBe(
      MINI_MATCH_PHONE_ROOMS_PER_HOUR,
    );
    expect(letIn('scopes', 100, () => 'greedy')).toBe(
      MINI_MATCH_PHONE_DRAWS_PER_HOUR,
    );
    expect(letIn('create', 40, (n) => `phone-${n}`)).toBe(40);
  });

  it('holds a phone to its limit when it changes address', () => {
    letIn('create', 100, () => 'greedy');
    const elsewhere = { ip: '198.51.100.9' } as Request;
    expect(letIn('create', 5, () => 'greedy', elsewhere)).toBe(0);
  });

  it('reads a phone id the same in capitals', () => {
    letIn('create', 100, () => 'abc-def');
    expect(letIn('create', 5, () => 'ABC-DEF')).toBe(0);
  });

  // A phone id is made up by the sender, so the address is what stops this.
  it('stops a flood of made-up phones from one address, for a minute', () => {
    expect(letIn('create', 1_000, (n) => `made-up-${n}`)).toBe(
      MINI_MATCH_ADDRESS_ROOMS_PER_MINUTE,
    );
    expect(letIn('scopes', 1_000, (n) => `made-up-${n}`)).toBe(
      MINI_MATCH_ADDRESS_DRAWS_PER_MINUTE,
    );
    now += MINUTE;
    expect(letIn('create', 1, () => 'real')).toBe(1);
  });

  it('stops a flood that goes on for an hour', () => {
    let opened = 0;
    for (let minute = 0; minute < 59; minute += 1) {
      opened += letIn('create', 200, (n) => `${minute}-${n}`);
      now += MINUTE;
    }
    expect(opened).toBe(MINI_MATCH_ADDRESS_ROOMS_PER_HOUR);
  });
});
