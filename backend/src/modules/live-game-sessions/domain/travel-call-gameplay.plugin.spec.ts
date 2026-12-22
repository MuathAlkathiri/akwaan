import {
  FLORENCE,
  PARIS,
  ROME,
  TEAM_A,
  TEAM_B,
  TravelCallGame,
  travelCallPlayers,
} from './travel-call.fixture';

const codeOf = (action: () => unknown): string | undefined => {
  try {
    action();
    return undefined;
  } catch (error) {
    return (error as { code?: string }).code;
  }
};
const cluesOf = (game: TravelCallGame) =>
  JSON.parse(String(game.view().cluesJson)) as string[];

describe('رسالة من المسافر — the character round', () => {
  it('opens behind the shared count, then gives a full 36 seconds', () => {
    const game = new TravelCallGame().activate();
    expect(game.runtime).toMatchObject({ phase: 'gathering' });
    expect(game.runtime.visibleFrom).toBe(game.runtime.deadlineAt);
    const again = { ...game.runtime };
    game.later(1).activate();
    expect(game.runtime).toEqual(again);

    game.wake();
    expect(game.runtime).toMatchObject({
      phase: 'playing',
      form: 'character',
      clueIndex: 0,
      endsAt: new Date(game.now.getTime() + 36_000).toISOString(),
    });
  });

  it('adds a clue at 12 s and 24 s, resolves at 36 s, and never moves the end', () => {
    const game = new TravelCallGame().open();
    const start = game.now.getTime();
    const endsAt = game.runtime.endsAt;
    expect(cluesOf(game)).toEqual(['دليل صعب 1']);

    game.wake();
    expect(game.now.getTime() - start).toBe(12_000);
    expect(cluesOf(game)).toEqual(['دليل صعب 1', 'دليل متوسط 1']);
    expect(game.runtime.endsAt).toBe(endsAt);

    game.wake();
    expect(game.now.getTime() - start).toBe(24_000);
    expect(cluesOf(game)).toHaveLength(3);
    expect(game.runtime.endsAt).toBe(endsAt);

    game.wake();
    expect(game.now.getTime() - start).toBe(36_000);
    expect(game.runtime.phase).toBe('revealed');
  });

  it('does not let one late wake-up delay the clues after it', () => {
    const game = new TravelCallGame().open();
    const start = game.now.getTime();
    game.later(14).send('expire-travel-call');
    expect(game.runtime.clueIndex).toBe(1);
    expect(Date.parse(String(game.runtime.deadlineAt)) - start).toBe(24_000);
    game.later(11).send('expire-travel-call');
    expect(game.runtime.clueIndex).toBe(2);
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
  });

  it('refuses to be hurried before its own time', () => {
    const game = new TravelCallGame().open();
    expect(codeOf(() => game.later(5).send('expire-travel-call'))).toBe(
      'MODE_COMMAND_UNAVAILABLE',
    );
  });

  it('pays 3 for a near lock during clue 1 and 2 for the same during clue 2', () => {
    const game = new TravelCallGame().open().lock(TEAM_A, FLORENCE).wake();
    game.lock(TEAM_B, FLORENCE);
    expect(game.graded(TEAM_A)).toMatchObject({ points: 3, lockedAtClue: 0 });
    expect(game.graded(TEAM_B)).toMatchObject({ points: 2, lockedAtClue: 1 });
    expect(game.graded(TEAM_A).km).toBeGreaterThan(200);
  });

  it('pays nothing for an early lock that is too far', () => {
    const game = new TravelCallGame().open();
    game.lock(TEAM_A, PARIS).lock(TEAM_B, ROME);
    expect(game.graded(TEAM_A).points).toBe(0);
    expect(game.graded(TEAM_B)).toMatchObject({ points: 3, km: 0 });
  });

  it('grades a pin nobody locked at the third clue, and no pin as nothing', () => {
    const game = new TravelCallGame().open().pin(TEAM_A, FLORENCE);
    game.wake().wake().wake();
    expect(game.graded(TEAM_A)).toMatchObject({ points: 1, lockedAtClue: 2 });
    expect(game.graded(TEAM_B)).toMatchObject({
      points: 0,
      km: null,
      pin: null,
      lockedAtClue: null,
    });
  });

  it('grades the position the lock carries, not the last pin', () => {
    const game = new TravelCallGame().open().pin(TEAM_A, PARIS);
    game.lock(TEAM_A, ROME).lock(TEAM_B, PARIS);
    expect(game.graded(TEAM_A)).toMatchObject({ pin: ROME, points: 3 });
  });

  it('refuses a second lock and a pin after locking', () => {
    const game = new TravelCallGame().open().lock(TEAM_A, ROME);
    expect(codeOf(() => game.lock(TEAM_A, PARIS))).toBe(
      'TRAVEL_CALL_ALREADY_LOCKED',
    );
    expect(codeOf(() => game.pin(TEAM_A, PARIS))).toBe(
      'TRAVEL_CALL_ALREADY_LOCKED',
    );
  });

  it('resolves at once when both teams have locked', () => {
    const game = new TravelCallGame().open().later(3);
    game.lock(TEAM_A, ROME);
    expect(game.runtime.phase).toBe('playing');
    game.lock(TEAM_B, ROME);
    expect(game.runtime.phase).toBe('revealed');
    expect(Date.parse(String(game.runtime.deadlineAt))).toBe(
      game.now.getTime() + 10_000,
    );
  });

  it('refuses a command meant for another round', () => {
    const game = new TravelCallGame().open();
    for (const type of ['place-travel-call-pin', 'lock-travel-call-pin']) {
      expect(
        codeOf(() =>
          game.send(type, { roundIndex: 1, ...ROME }, game.holder(TEAM_A)),
        ),
      ).toBe('TRAVEL_CALL_STALE_ROUND');
    }
  });

  it('refuses everyone but the player who holds the map', () => {
    const game = new TravelCallGame(travelCallPlayers(2, 1), {
      [TEAM_A]: 'team-a-p2',
    }).open();
    expect(game.holder(TEAM_A)).toBe('team-a-p2');
    for (const sender of ['team-a-p1', 'stranger', undefined]) {
      expect(
        codeOf(() =>
          game.send('lock-travel-call-pin', { roundIndex: 0, ...ROME }, sender),
        ),
      ).toBe('TRAVEL_CALL_NOT_MAP_HOLDER');
    }
  });

  it('takes a pin in the sea or at the edge of the world', () => {
    const game = new TravelCallGame().open();
    game.pin(TEAM_A, { lat: 0, lng: -30 }).pin(TEAM_A, { lat: 90, lng: 180 });
    expect(JSON.parse(String(game.runtime.pinsJson))).toMatchObject({
      [TEAM_A]: { lat: 90, lng: 180 },
    });
  });

  it('refuses what is not a position', () => {
    const game = new TravelCallGame().open();
    for (const lat of [NaN, 91, '41', null]) {
      expect(codeOf(() => game.pin(TEAM_A, { lat, lng: 10 } as never))).toBe(
        'INVALID_TRAVEL_CALL_POSITION',
      );
    }
    expect(
      codeOf(() =>
        game.send(
          'place-travel-call-pin',
          { roundIndex: 0, ...ROME, teamId: TEAM_B },
          game.holder(TEAM_A),
        ),
      ),
    ).toBe('INVALID_TRAVEL_CALL_POSITION');
  });

  it('calls a pin or lock that lands after time is up a stale one', () => {
    const game = new TravelCallGame().open();
    for (let clue = 0; clue < 3; clue += 1) game.wake();
    expect(game.runtime.phase).toBe('revealed');
    for (const type of ['place-travel-call-pin', 'lock-travel-call-pin']) {
      expect(
        codeOf(() =>
          game.send(type, { roundIndex: 0, ...ROME }, game.holder(TEAM_A)),
        ),
      ).toBe('TRAVEL_CALL_STALE_ROUND');
    }
  });

  it('pays a lock by the time it landed, though the next clue is late to show', () => {
    const second = new TravelCallGame().open().later(15).lock(TEAM_A, FLORENCE);
    second.lock(TEAM_B, FLORENCE);
    expect(second.graded(TEAM_A)).toMatchObject({ points: 2, lockedAtClue: 1 });
    const third = new TravelCallGame().open().later(35).lock(TEAM_A, FLORENCE);
    third.lock(TEAM_B, FLORENCE);
    expect(third.graded(TEAM_A)).toMatchObject({ points: 1, lockedAtClue: 2 });
  });

  it('refuses a pin or lock after the clock ran out, though the round is late to close', () => {
    for (const type of ['place-travel-call-pin', 'lock-travel-call-pin']) {
      const game = new TravelCallGame().open().later(36);
      expect(game.runtime.phase).toBe('playing');
      expect(
        codeOf(() =>
          game.send(type, { roundIndex: 0, ...ROME }, game.holder(TEAM_A)),
        ),
      ).toBe('TRAVEL_CALL_STALE_ROUND');
    }
  });

  it('refuses a pin before the count ends', () => {
    const game = new TravelCallGame().activate();
    expect(
      codeOf(() =>
        game.send(
          'place-travel-call-pin',
          { roundIndex: 0, ...ROME },
          'team-a-p1',
        ),
      ),
    ).toBe('MODE_COMMAND_UNAVAILABLE');
  });

  it('counts a player who joined after launch when the round opens', () => {
    const game = new TravelCallGame(travelCallPlayers(1)).activate();
    game.participants = travelCallPlayers(2).map((player) => ({
      ...player,
      connected: player.participantId !== 'team-a-p1',
    }));
    while (game.runtime.phase === 'gathering') game.wake();
    expect(game.holder(TEAM_A)).toBe('team-a-p2');
  });
});

describe('رسالة من المسافر — the whole challenge', () => {
  const playRound = (
    game: TravelCallGame,
    a: { lat: number; lng: number },
    b: { lat: number; lng: number },
  ) => game.lock(TEAM_A, a).lock(TEAM_B, b);

  it('opens the next round directly, with nothing left over', () => {
    const game = playRound(new TravelCallGame().open(), ROME, PARIS).wake();
    expect(game.runtime).toMatchObject({
      phase: 'playing',
      roundIndex: 1,
      clueIndex: 0,
      visibleFrom: null,
      endsAt: new Date(game.now.getTime() + 36_000).toISOString(),
    });
    expect(JSON.parse(String(game.runtime.pinsJson))).toEqual({});
    expect(JSON.parse(String(game.runtime.locksJson))).toEqual({});
    expect(cluesOf(game)).toEqual(['دليل صعب 2']);
  });

  it('gives the challenge to the higher total after three rounds', () => {
    const game = new TravelCallGame().open();
    playRound(game, ROME, PARIS).wake();
    playRound(game, PARIS, ROME).wake();
    playRound(game, ROME, PARIS).wake();
    expect(game.runtime.phase).toBe('completed');
    expect(game.runtime.deadlineAt).toBeNull();
    expect(JSON.parse(String(game.runtime.resultJson))).toEqual({
      winnerTeamId: TEAM_A,
      tie: false,
      totals: { [TEAM_A]: 6, [TEAM_B]: 3 },
    });
  });

  it('calls equal totals a tie', () => {
    const game = new TravelCallGame().open();
    for (let round = 0; round < 3; round += 1)
      playRound(game, ROME, ROME).wake();
    expect(JSON.parse(String(game.runtime.resultJson))).toMatchObject({
      winnerTeamId: null,
      tie: true,
    });
  });

  it('moves on only from a result', () => {
    const game = new TravelCallGame().open();
    expect(codeOf(() => game.send('advance-travel-call'))).toBe(
      'MODE_COMMAND_UNAVAILABLE',
    );
  });

  it('counts only the places that were on screen as shown', () => {
    const shown = (game: TravelCallGame) =>
      game.plugin.presentedContentItemIds!({
        runtimeState: game.runtime,
        roundState: game.round,
        orderedContentItemIds: [],
      });
    const game = new TravelCallGame();
    expect(shown(game)).toEqual([]);
    expect(shown(game.activate())).toEqual([]);
    expect(shown(game.wake())).toEqual(['place-1']);
    expect(shown(playRound(game, ROME, ROME))).toEqual(['place-1']);
    expect(shown(game.wake())).toEqual(['place-1', 'place-2']);
  });
});
