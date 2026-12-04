import { StartRakkibha } from './start-rakkibha.use-case';
import { LiveSessionDomainError } from '../domain/live-session.errors';

/**
 * ركّبها is switched off (owner decision, 2026-12-05). StartRakkibha is the one
 * start path — behind both the Match launcher and the development route
 * `POST …/runtime/development/rakkibha/start` — so it refuses while retired,
 * before it reads or writes anything.
 */
describe('StartRakkibha while ركّبها is retired', () => {
  it('refuses with MECHANIC_RETIRED and touches no repository', async () => {
    const untouchable = new Proxy(
      {},
      {
        get: () => {
          throw new Error('a retired start must not reach its dependencies');
        },
      },
    );
    const deps = Array.from({ length: 12 }, () => untouchable);
    const useCase = new (
      StartRakkibha as unknown as new (...args: unknown[]) => StartRakkibha
    )(...deps);

    const attempt = useCase.execute({
      sessionId: 'session-1',
      actorId: 'user-1',
      worldId: 'world-1',
      slotKey: 'slot_1' as never,
      contentItemIds: ['a', 'b', 'c'],
    });

    await expect(attempt).rejects.toBeInstanceOf(LiveSessionDomainError);
    await expect(attempt).rejects.toMatchObject({ code: 'MECHANIC_RETIRED' });
  });
});
