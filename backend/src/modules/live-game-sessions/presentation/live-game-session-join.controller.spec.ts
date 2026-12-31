import { Request } from 'express';
import { PublicJoinRateLimiter } from '../infrastructure/public-join-rate-limiter';
import {
  JOIN_LIMIT_PER_MINUTE,
  LiveGameParticipantsController,
  LiveGameSessionJoinController,
  RECONNECT_ADDRESS_LIMIT_PER_MINUTE,
  RECONNECT_LIMIT_PER_MINUTE,
  RESOLVE_LIMIT_PER_MINUTE,
} from './live-game-session-join.controller';

describe('LiveGameSessionJoinController', () => {
  const execute = jest.fn();
  const request = { ip: '203.0.113.7' } as Request;
  const controller = () =>
    new LiveGameSessionJoinController(
      { execute } as never,
      { execute: jest.fn() } as never,
      new PublicJoinRateLimiter(),
    );

  it('lets twelve phones on one Wi-Fi re-read the room every two seconds', () => {
    const subject = controller();
    const phones = 12;
    const readsPerMinute = 30;
    expect(() => {
      for (let read = 0; read < phones * readsPerMinute; read += 1) {
        subject.resolve('YQ6WBTN', request);
      }
    }).not.toThrow();
  });

  it('still refuses past the limit', () => {
    const subject = controller();
    for (let read = 0; read < RESOLVE_LIMIT_PER_MINUTE; read += 1) {
      subject.resolve('YQ6WBTN', request);
    }
    expect(() => subject.resolve('YQ6WBTN', request)).toThrow(
      'Too many join requests',
    );
  });

  // A full room is twelve phones behind one IP, each maybe retrying once after
  // losing a character to someone faster. At 10 the eleventh was refused.
  it('lets a room of twelve on one Wi-Fi join, with a retry each', () => {
    const subject = controller();
    const join = () => subject.join('YQ6WBTN', {} as never, request) as unknown;
    expect(() => {
      for (let attempt = 0; attempt < 24; attempt += 1) join();
    }).not.toThrow();
  });

  it('still refuses joins past the limit', () => {
    const subject = controller();
    for (let attempt = 0; attempt < JOIN_LIMIT_PER_MINUTE; attempt += 1) {
      subject.join('YQ6WBTN', {} as never, request);
    }
    expect(() => subject.join('YQ6WBTN', {} as never, request)).toThrow(
      'Too many join requests',
    );
  });
});

describe('LiveGameParticipantsController reconnect', () => {
  const request = { ip: '203.0.113.7' } as Request;
  const phone = (participantId: string) => ({
    actor: { kind: 'participant', actorId: participantId, participantId },
    credential: 'c',
  });
  const reconnects = (times: number, who: (n: number) => string) => {
    let count = 0;
    for (let n = 0; n < times; n += 1) {
      try {
        void subject.reconnect(phone(who(n)) as never, request);
        count += 1;
      } catch {
        // Refused.
      }
    }
    return count;
  };
  let subject: LiveGameParticipantsController;
  beforeEach(() => {
    subject = new LiveGameParticipantsController(
      { execute: jest.fn() } as never,
      {} as never,
      {} as never,
      new PublicJoinRateLimiter(),
      {} as never,
    );
  });

  // Everybody who opens a mini room comes back through here at once, and a
  // mobile network is one address: at 10 for all of them the eleventh lost
  // the seat they had just taken.
  it('lets a hundred phones behind one address back into their rooms', () => {
    expect(reconnects(100, (n) => `player-${n}`)).toBe(100);
  });

  it('still refuses one phone past its limit, and only that phone', () => {
    expect(reconnects(50, () => 'stuck')).toBe(RECONNECT_LIMIT_PER_MINUTE);
    expect(reconnects(1, () => 'neighbour')).toBe(1);
  });

  it('still refuses a flood from one address', () => {
    expect(reconnects(2_000, (n) => `player-${n}`)).toBe(
      RECONNECT_ADDRESS_LIMIT_PER_MINUTE,
    );
  });
});
