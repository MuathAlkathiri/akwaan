import {
  FLORENCE,
  PARIS,
  ROME,
  TEAM_A,
  TEAM_B,
  travelCallPlace,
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
const travellerGame = (captains: Record<string, string> = {}) =>
  new TravelCallGame(travelCallPlayers(2), captains);
const secondsSince = (start: number, value: unknown) =>
  (Date.parse(String(value)) - start) / 1000;

describe('رسالة من المسافر — which form a round takes', () => {
  it('is the traveller form when each team has two players here', () => {
    const game = travellerGame().open();
    expect(game.runtime).toMatchObject({
      phase: 'briefing',
      form: 'traveller',
      endsAt: null,
    });
  });

  it('waits for a second player, looking every 3 seconds, and takes them', () => {
    const game = travellerGame().connect(false, 'team-b-p2').open();
    const start = game.now.getTime();
    expect(game.runtime.phase).toBe('gathering');
    expect(secondsSince(start, game.runtime.deadlineAt)).toBe(3);
    game.wake();
    expect(game.runtime.phase).toBe('gathering');
    expect(secondsSince(start, game.runtime.deadlineAt)).toBe(6);
    game.connect(true, 'team-b-p2').wake();
    expect(game.runtime).toMatchObject({ phase: 'briefing', roundIndex: 0 });
  });

  it('gives up at 15 seconds and plays the character form with both teams', () => {
    const game = travellerGame().connect(false, 'team-b-p2').open();
    const start = game.now.getTime();
    for (let look = 0; look < 4; look += 1) game.wake();
    expect(game.runtime.phase).toBe('gathering');
    game.wake();
    expect(game.now.getTime() - start).toBe(15_000);
    expect(game.runtime).toMatchObject({ phase: 'playing', form: 'character' });
    expect([game.traveller(TEAM_A), game.traveller(TEAM_B)]).toEqual([
      null,
      null,
    ]);
  });

  it('does not wait for a team that only ever had one player', () => {
    const game = new TravelCallGame(travelCallPlayers(3, 1)).open();
    expect(game.runtime).toMatchObject({ phase: 'playing', form: 'character' });
  });

  it('does not wait for a player who has left the team', () => {
    const game = travellerGame().activate();
    game.participants = game.participants.filter(
      (player) => player.participantId !== 'team-b-p2',
    );
    game.wake();
    expect(game.runtime).toMatchObject({ phase: 'playing', form: 'character' });
  });

  it('goes back to the traveller form once both teams have two again', () => {
    const game = travellerGame().connect(false, 'team-b-p2').open();
    while (game.runtime.phase === 'gathering') game.wake();
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    game.connect(true, 'team-b-p2').wake();
    expect(game.runtime).toMatchObject({
      phase: 'briefing',
      form: 'traveller',
      roundIndex: 1,
    });
  });

  it('starts the wait afresh in a later round', () => {
    const game = travellerGame().open().bothReady();
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    game.connect(false, 'team-a-p2').wake();
    const start = game.now.getTime();
    expect(game.runtime).toMatchObject({ phase: 'gathering', roundIndex: 1 });
    expect(secondsSince(start, game.runtime.gatherUntil)).toBe(15);
    // The next place has been drawn, not shown.
    expect(
      game.plugin.presentedContentItemIds!({
        runtimeState: game.runtime,
        roundState: game.round,
        orderedContentItemIds: [],
      }),
    ).toEqual(['place-1']);
  });
});

describe('رسالة من المسافر — the photo and the clock', () => {
  it('starts 45 seconds when both photos are in, not before', () => {
    const game = travellerGame().open().later(2).ready(TEAM_A);
    expect(game.runtime).toMatchObject({ phase: 'briefing', endsAt: null });
    game.later(1).ready(TEAM_B);
    expect(game.runtime.phase).toBe('playing');
    expect(secondsSince(game.now.getTime(), game.runtime.endsAt)).toBe(45);
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
  });

  it('starts at 10 seconds without the photo that never came', () => {
    const game = travellerGame().open();
    const start = game.now.getTime();
    game.later(1).ready(TEAM_A).wake();
    expect(game.now.getTime() - start).toBe(10_000);
    expect(game.runtime.phase).toBe('playing');
    expect(secondsSince(game.now.getTime(), game.runtime.endsAt)).toBe(45);
  });

  it('lets a late photo change nothing', () => {
    const game = travellerGame().open().ready(TEAM_A).wake().later(5);
    const { endsAt, deadlineAt } = game.runtime;
    game.ready(TEAM_B);
    expect(game.runtime).toMatchObject({
      phase: 'playing',
      endsAt,
      deadlineAt,
    });
  });

  it('takes a photo’s word from its own traveller only', () => {
    const game = travellerGame().open();
    for (const sender of [game.holder(TEAM_A), 'stranger', undefined]) {
      expect(
        codeOf(() =>
          game.send('ready-travel-call-photo', { roundIndex: 0 }, sender),
        ),
      ).toBe('TRAVEL_CALL_NOT_TRAVELLER');
    }
    expect(
      codeOf(() =>
        game.send(
          'ready-travel-call-photo',
          { roundIndex: 1 },
          game.traveller(TEAM_A)!,
        ),
      ),
    ).toBe('TRAVEL_CALL_STALE_ROUND');
  });

  it('keeps the map closed until the clock runs', () => {
    const game = travellerGame().open();
    expect(codeOf(() => game.pin(TEAM_A, ROME))).toBe(
      'MODE_COMMAND_UNAVAILABLE',
    );
  });

  it('changes the traveller each round and never gives them the map', () => {
    const game = travellerGame({ [TEAM_A]: 'team-a-p1' }).open();
    const travellers: (string | null)[] = [];
    for (let round = 0; round < 3; round += 1) {
      travellers.push(game.traveller(TEAM_A));
      expect(game.holder(TEAM_A)).not.toBe(game.traveller(TEAM_A));
      game.bothReady().lock(TEAM_A, ROME).lock(TEAM_B, ROME).wake();
    }
    expect(travellers).toEqual(['team-a-p1', 'team-a-p2', 'team-a-p1']);
  });

  it('pays by distance alone, whoever locked first', () => {
    const game = travellerGame().open().bothReady().later(40);
    game.pin(TEAM_A, FLORENCE).lock(TEAM_B, PARIS).wake();
    expect(game.graded(TEAM_A)).toMatchObject({
      points: 2,
      lockedAtClue: null,
      travellerId: game.traveller(TEAM_A),
    });
    expect(game.graded(TEAM_B)).toMatchObject({
      points: 1,
      lockedAtClue: null,
    });
  });
});

describe('رسالة من المسافر — what a traveller round sends to each screen', () => {
  const place = travelCallPlace(1);
  const labels = place.forbidden.map((word) => word.label);
  const forms = place.forbidden.flatMap((word) => word.forms);

  it.each(['briefing', 'playing'])(
    'gives the photo and the forbidden words to the two travellers only (%s)',
    (phase) => {
      const game = travellerGame().open();
      if (phase === 'playing') game.bothReady();
      expect(game.runtime.phase).toBe(phase);
      for (const teamId of [TEAM_A, TEAM_B]) {
        const text = JSON.stringify(game.view(teamId, game.traveller(teamId)!));
        expect(text).toContain('secret-photo-1');
        for (const label of labels) expect(text).toContain(label);
        for (const secret of [
          ...forms,
          place.placeName,
          place.country,
          String(place.lat),
          ...place.clues,
          'secret-photo-2',
        ])
          expect(text).not.toContain(secret);
      }
      const travellers = [game.traveller(TEAM_A)!, game.traveller(TEAM_B)!];
      for (const view of [
        game.plugin.projectRuntimeState(game.runtime),
        game.view(),
        game.view(TEAM_A, game.holder(TEAM_A)),
        game.view(TEAM_B, game.holder(TEAM_B)),
        // A traveller of one team is nobody special in the other.
        game.view(TEAM_B, travellers[0]),
        game.view(undefined, travellers[0]),
        // The room's screen, even if its host is also playing.
        game.plugin.projectRuntimeStateForActor!(game.runtime, {
          controller: true,
          teamId: TEAM_A,
          participantId: travellers[0],
        }),
      ]) {
        const text = JSON.stringify(view);
        for (const secret of [
          'secret-photo',
          ...labels,
          ...forms,
          ...place.clues,
          place.placeName,
          place.country,
          String(place.lat),
        ])
          expect(text).not.toContain(secret);
      }
    },
  );

  it('never shows the traveller their team’s pin, only that it is locked', () => {
    const game = travellerGame().open().bothReady().pin(TEAM_A, FLORENCE);
    const view = () => game.view(TEAM_A, game.traveller(TEAM_A)!);
    expect(JSON.stringify(view())).not.toContain(String(FLORENCE.lat));
    game.lock(TEAM_A, FLORENCE);
    expect(JSON.stringify(view())).not.toContain(String(FLORENCE.lat));
    expect(JSON.parse(String(view().teamStatusJson))).toMatchObject({
      [TEAM_A]: { locked: true },
    });
    expect(
      JSON.parse(String(game.view(TEAM_A, game.holder(TEAM_A)).ownPinJson)),
    ).toEqual(FLORENCE);
  });
});
