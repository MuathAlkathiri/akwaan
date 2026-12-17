import { Request } from 'express';
import { PublicJoinRateLimiter } from '../infrastructure/public-join-rate-limiter';
import {
  LiveGameSessionJoinController,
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
});
