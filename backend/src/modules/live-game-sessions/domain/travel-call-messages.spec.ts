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
const writing = (perTeam = 2) =>
  new TravelCallGame(travelCallPlayers(perTeam)).open().bothReady();
/** One team's messages, as one of its players reads them. */
const read = (game: TravelCallGame, teamId: string, playerId: string) =>
  JSON.parse(String(game.view(teamId, playerId).messagesJson)) as string[];
const travellerView = (game: TravelCallGame, teamId: string) =>
  JSON.parse(
    String(game.view(teamId, game.traveller(teamId)!).travellerJson),
  ) as {
    messagesLeft: number;
    blocked: { text: string; word: string; costsPoint: boolean } | null;
  };
const five = (game: TravelCallGame, teamId: string) => {
  for (let index = 1; index <= 5; index += 1)
    game.write(teamId, `برج مايل ${index}`);
  return game;
};

describe('رسالة من المسافر — what a traveller writes', () => {
  it('reaches the traveller’s own team, in order, tidied', () => {
    const game = writing().write(TEAM_A, '  برج   مايل ');
    game.write(TEAM_A, 'قريب من البحر');
    const expected = ['برج مايل', 'قريب من البحر'];
    expect(read(game, TEAM_A, game.holder(TEAM_A))).toEqual(expected);
    expect(read(game, TEAM_A, game.traveller(TEAM_A)!)).toEqual(expected);
    expect(travellerView(game, TEAM_A).messagesLeft).toBe(3);
    expect(game.runtime.endsAt).toBe(game.runtime.deadlineAt);
  });

  it('tells the TV how many, and the other team nothing', () => {
    const game = writing().write(TEAM_A, 'برج مايل');
    expect(JSON.parse(String(game.view().messageCountsJson))).toEqual({
      [TEAM_A]: 1,
      [TEAM_B]: 0,
    });
    expect(JSON.stringify(game.view())).not.toContain('مايل');
    // A copy of the TV shows the same count, and no more.
    const copy = game.plugin.projectRuntimeStateForActor!(game.runtime, {
      controller: false,
      screen: true,
    });
    expect(copy.messageCountsJson).toBe(game.view().messageCountsJson);
    expect(JSON.stringify(copy)).not.toContain('مايل');
    for (const view of [
      game.view(TEAM_B, game.holder(TEAM_B)),
      game.view(TEAM_B, game.traveller(TEAM_B)!),
      game.plugin.projectRuntimeState(game.runtime),
    ]) {
      expect(JSON.stringify(view)).not.toContain('مايل');
      expect(view).not.toHaveProperty('messageCountsJson');
    }
  });

  it('refuses the sixth', () => {
    const game = five(writing(), TEAM_A);
    expect(codeOf(() => game.write(TEAM_A, 'السادسة'))).toBe(
      'TRAVEL_CALL_NO_MESSAGES_LEFT',
    );
    expect(travellerView(game, TEAM_A).messagesLeft).toBe(0);
    // One team's five are its own.
    expect(codeOf(() => game.write(TEAM_B, 'أول رسالة'))).toBeUndefined();
  });

  it.each([
    ['61 characters', 'ا'.repeat(61)],
    ['only spaces', '   \n '],
    ['only invisible characters', '\u200f\u200b'],
    ['nothing', ''],
  ])('refuses %s, and it costs nothing', (_what, text) => {
    const game = writing();
    expect(codeOf(() => game.write(TEAM_A, text))).toBe(
      'INVALID_TRAVEL_CALL_MESSAGE',
    );
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    expect(game.graded(TEAM_A)).toMatchObject({ penalty: 0, points: 3 });
  });

  it('takes exactly 60, counting an emoji as one', () => {
    const game = writing().write(TEAM_A, 'ا'.repeat(60));
    game.write(TEAM_A, '🗼'.repeat(60));
    expect(travellerView(game, TEAM_A).messagesLeft).toBe(3);
  });

  it('refuses a payload that names a team or is not text', () => {
    const game = writing();
    for (const payload of <Record<string, string | number>[]>[
      { roundIndex: 0, text: 'برج', teamId: TEAM_B },
      { roundIndex: 0, text: 5 },
      { text: 'برج' },
    ])
      expect(
        codeOf(() =>
          game.send(
            'send-travel-call-message',
            payload,
            game.traveller(TEAM_A)!,
          ),
        ),
      ).toBe('INVALID_TRAVEL_CALL_MESSAGE');
  });

  it('takes words from the traveller only', () => {
    const game = writing(3);
    const teammate = 'team-a-p3';
    expect([game.holder(TEAM_A), game.traveller(TEAM_A)]).not.toContain(
      teammate,
    );
    for (const sender of [game.holder(TEAM_A), teammate, 'stranger'])
      expect(codeOf(() => game.write(TEAM_A, 'برج', sender))).toBe(
        'TRAVEL_CALL_NOT_TRAVELLER',
      );
  });

  it('takes nothing before the clock, after the lock, or after the end', () => {
    const early = new TravelCallGame(travelCallPlayers(2)).open();
    expect(codeOf(() => early.write(TEAM_A, 'برج'))).toBe(
      'MODE_COMMAND_UNAVAILABLE',
    );

    const locked = writing().lock(TEAM_A, ROME);
    expect(codeOf(() => locked.write(TEAM_A, 'برج'))).toBe(
      'TRAVEL_CALL_ALREADY_LOCKED',
    );
    expect(codeOf(() => locked.write(TEAM_B, 'برج'))).toBeUndefined();

    // The server's own timer may be a moment late; the clock is not.
    const late = writing().later(45);
    expect(codeOf(() => late.write(TEAM_A, 'برج'))).toBe(
      'TRAVEL_CALL_STALE_ROUND',
    );
    expect(codeOf(() => late.write(TEAM_A, 'ممنوعة11'))).toBe(
      'TRAVEL_CALL_STALE_ROUND',
    );
    late.wake();
    expect(codeOf(() => late.write(TEAM_A, 'برج'))).toBe(
      'TRAVEL_CALL_STALE_ROUND',
    );
    expect(late.graded(TEAM_A).penalty).toBe(0);
  });

  it('starts every round with a clean page', () => {
    const game = five(writing(), TEAM_A).write(TEAM_B, 'ممنوعة11');
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME).wake().bothReady();
    expect(read(game, TEAM_A, game.holder(TEAM_A))).toEqual([]);
    expect(travellerView(game, TEAM_A).messagesLeft).toBe(5);
    expect(travellerView(game, TEAM_B).blocked).toBeNull();
  });
});

describe('رسالة من المسافر — a forbidden word', () => {
  it('is stopped, and only its sender learns which word', () => {
    const game = writing(3).write(TEAM_A, 'أنا في شكل11 الحين');
    expect(travellerView(game, TEAM_A)).toMatchObject({
      messagesLeft: 5,
      blocked: {
        text: 'أنا في شكل11 الحين',
        word: 'ممنوعة11',
        costsPoint: true,
      },
    });
    for (const view of [
      game.view(TEAM_A, game.holder(TEAM_A)),
      game.view(TEAM_A, 'team-a-p3'),
      game.view(TEAM_B, game.traveller(TEAM_B)!),
      game.view(),
      game.plugin.projectRuntimeState(game.runtime),
    ])
      expect(JSON.stringify(view)).not.toContain('الحين');
    expect(JSON.parse(String(game.view().messageCountsJson))).toEqual({
      [TEAM_A]: 0,
      [TEAM_B]: 0,
    });
  });

  it('leaves no mark in the event that a phone could read', () => {
    const sent = writing().write(TEAM_A, 'برج مايل');
    const blocked = writing().write(TEAM_A, 'شكل11');
    expect(blocked.events[blocked.events.length - 1]).toEqual(
      sent.events[sent.events.length - 1],
    );
    expect(JSON.stringify(sent.events)).not.toContain('مايل');
  });

  it('is forgotten on screen once a message gets through', () => {
    const game = writing().write(TEAM_A, 'شكل11').write(TEAM_A, 'برج مايل');
    expect(travellerView(game, TEAM_A).blocked).toBeNull();
  });

  it('costs a point each, never below zero, and none of the five', () => {
    const game = writing()
      .write(TEAM_A, 'شكل11')
      .write(TEAM_A, 'شكل12')
      .write(TEAM_B, 'شكل13');
    five(game, TEAM_A);
    game.pin(TEAM_A, PARIS).lock(TEAM_B, FLORENCE).wake();
    expect(game.graded(TEAM_A)).toMatchObject({
      basePoints: 1,
      penalty: 1,
      points: 0,
      lastBlocked: { text: 'شكل12', word: 'ممنوعة12' },
    });
    expect(game.graded(TEAM_A).messages).toHaveLength(5);
    expect(game.graded(TEAM_B)).toMatchObject({
      basePoints: 2,
      penalty: 1,
      points: 1,
    });
    expect(JSON.parse(String(game.view().totalsJson))).toEqual({
      [TEAM_A]: 0,
      [TEAM_B]: 1,
    });
  });

  it('stops saying it cost a point once there are none left to lose', () => {
    const game = writing();
    for (const word of ['شكل11', 'شكل12', 'شكل13']) {
      game.write(TEAM_A, word);
      expect(travellerView(game, TEAM_A).blocked?.costsPoint).toBe(true);
    }
    game.write(TEAM_A, 'شكل11 مرة ثانية');
    expect(travellerView(game, TEAM_A).blocked?.costsPoint).toBe(false);
  });

  it('is the only thing the reveal says of a blocked message', () => {
    const game = writing().write(TEAM_A, 'شكل11').write(TEAM_A, 'برج مايل');
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    const reveal = JSON.parse(String(game.view().revealJson)) as {
      teams: unknown[];
    };
    expect(reveal.teams[0]).toMatchObject({
      messages: ['برج مايل'],
      lastBlocked: { text: 'شكل11', word: 'ممنوعة11' },
    });
  });
});

describe('رسالة من المسافر — a message that is sent again', () => {
  it('counts once within 3 seconds, sent or blocked', () => {
    const game = writing()
      .write(TEAM_A, 'برج مايل')
      .later(2)
      .write(TEAM_A, ' برج مايل ')
      .write(TEAM_B, 'شكل11')
      .later(2)
      .write(TEAM_B, 'شكل11');
    expect(read(game, TEAM_A, game.holder(TEAM_A))).toEqual(['برج مايل']);
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    expect(game.graded(TEAM_B).penalty).toBe(1);
  });

  it('counts again after 3 seconds', () => {
    const game = writing()
      .write(TEAM_A, 'برج مايل')
      .write(TEAM_B, 'شكل11')
      .later(3)
      .write(TEAM_A, 'برج مايل')
      .write(TEAM_B, 'شكل11');
    expect(read(game, TEAM_A, game.holder(TEAM_A))).toHaveLength(2);
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    expect(game.graded(TEAM_B).penalty).toBe(2);
  });

  it('is not an error when it was the fifth, or the team has locked since', () => {
    const game = five(writing(), TEAM_A);
    expect(codeOf(() => game.write(TEAM_A, 'برج مايل 5'))).toBeUndefined();
    game.lock(TEAM_A, ROME);
    expect(codeOf(() => game.write(TEAM_A, 'برج مايل 5'))).toBeUndefined();
    expect(read(game, TEAM_A, game.holder(TEAM_A))).toHaveLength(5);
  });
});
