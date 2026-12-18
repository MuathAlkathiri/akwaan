import { MongooseLiveGameSessionRepository } from './mongoose-live-game-session.repository';

describe('MongooseLiveGameSessionRepository owner read', () => {
  it('filters by persisted controllerActorId and projects no private state', async () => {
    const exec = jest.fn().mockResolvedValue([
      {
        sessionId: 'session-a',
        status: 'active',
        expiresAt: new Date('2026-08-27T00:00:00.000Z'),
      },
    ]);
    const lean = jest.fn(() => ({ exec }));
    const find = jest.fn(() => ({ lean }));
    const repository = new MongooseLiveGameSessionRepository(
      { find } as never,
      {} as never,
      {} as never,
    );

    const result = await repository.findOwnedSessionRefs('account-a');

    expect(find).toHaveBeenCalledWith(
      { controllerActorId: 'account-a' },
      { sessionId: 1, status: 1, expiresAt: 1 },
    );
    expect(result).toEqual([
      {
        sessionId: 'session-a',
        status: 'active',
        expiresAt: new Date('2026-08-27T00:00:00.000Z'),
      },
    ]);
    expect(JSON.stringify(result)).not.toContain('state');
    expect(JSON.stringify(result)).not.toContain('reconnectToken');
  });
});

describe('MongooseLiveGameSessionRepository title rosters', () => {
  it('reads every requested roster in one query and projects no private state', async () => {
    const exec = jest.fn().mockResolvedValue([
      {
        sessionId: 'session-a',
        state: {
          participants: [
            {
              id: 'p1',
              displayName: 'Sara',
              avatarKey: 'cat',
              teamId: 'team-1',
            },
            { id: 'host', displayName: 'Host' },
            { displayName: 'no id' },
          ],
          teams: [
            { id: 'team-1', name: 'الصقور', captainParticipantId: 'p1' },
            { id: 'team-2', name: 'النمور' },
          ],
        },
      },
      { sessionId: 'session-old', state: {} },
    ]);
    const lean = jest.fn(() => ({ exec }));
    const find = jest.fn(() => ({ lean }));
    const repository = new MongooseLiveGameSessionRepository(
      { find } as never,
      {} as never,
      {} as never,
    );

    const result = await repository.findTitleRosters([
      'session-a',
      'session-old',
    ]);

    expect(find).toHaveBeenCalledTimes(1);
    const [filter, projection] = find.mock.calls[0] as unknown as [
      unknown,
      Record<string, number>,
    ];
    expect(filter).toEqual({
      sessionId: { $in: ['session-a', 'session-old'] },
    });
    expect(Object.keys(projection).join()).not.toContain('reconnectToken');
    expect(projection).not.toHaveProperty('state');
    expect(projection).not.toHaveProperty('state.participants');
    expect(result).toEqual([
      {
        sessionId: 'session-a',
        participants: [
          { id: 'p1', displayName: 'Sara', avatarKey: 'cat', teamId: 'team-1' },
          { id: 'host', displayName: 'Host' },
        ],
        teams: [
          { id: 'team-1', name: 'الصقور', captainParticipantId: 'p1' },
          { id: 'team-2', name: 'النمور' },
        ],
      },
      { sessionId: 'session-old', participants: [], teams: [] },
    ]);
  });

  it('does not query when no session is asked for', async () => {
    const find = jest.fn();
    const repository = new MongooseLiveGameSessionRepository(
      { find } as never,
      {} as never,
      {} as never,
    );
    await expect(repository.findTitleRosters([])).resolves.toEqual([]);
    expect(find).not.toHaveBeenCalled();
  });
});
