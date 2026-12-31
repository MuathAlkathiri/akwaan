import {
  FLORENCE,
  PARIS,
  ROME,
  TEAM_A,
  TEAM_B,
  TravelCallGame,
  travelCallPlace,
} from './travel-call.fixture';

const A = `${TEAM_A}-p1`;
const B = `${TEAM_B}-p1`;

const parsed = (view: Record<string, unknown>, key: string) =>
  JSON.parse(String(view[key]));

/** Round 1 is open and both photos are in. */
const writing = (placeOf = travelCallPlace) =>
  TravelCallGame.describing(placeOf).open().bothReady();
/** Both wrote and finished: رائد is reading. */
const reading = () =>
  writing()
    .write(TEAM_A, 'مدينة قديمة فيها حلبة')
    .write(TEAM_B, 'عاصمة فيها ناس تقاتل أسود')
    .finish(TEAM_A)
    .finish(TEAM_B);
const refusal = (run: () => unknown): string | undefined => {
  try {
    run();
    return undefined;
  } catch (error) {
    return (error as { code?: string }).code;
  }
};

describe('one against one: the players describe to رائد', () => {
  it('goes describe, character, describe', () => {
    const game = reading().raed({ [TEAM_A]: ROME, [TEAM_B]: ROME });
    const forms = [parsed(game.view(), 'revealJson').form];
    game.wake();
    expect(game.runtime).toMatchObject({ phase: 'playing', form: 'character' });
    expect(game.holder(TEAM_A)).toBe(A);
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    forms.push(parsed(game.view(), 'revealJson').form);
    game.wake();
    expect(game.runtime).toMatchObject({ phase: 'briefing', form: 'describe' });
    game.bothReady().write(TEAM_A, 'قلعة على جبل').later(45).wake();
    game.raed({ [TEAM_A]: null });
    forms.push(parsed(game.view(), 'revealJson').form);
    expect(forms).toEqual(['describe', 'character', 'describe']);
    expect(game.wake().runtime.phase).toBe('completed');
  });

  it('says before the first round which form it opens in', () => {
    expect(TravelCallGame.describing().view(TEAM_A, A)).toMatchObject({
      phase: 'preparing',
      form: 'describe',
    });
    expect(new TravelCallGame().view(TEAM_A, A)).not.toHaveProperty(
      'describes',
    );
  });

  it('shows both players the photo and the forbidden words, and no map', () => {
    const game = writing();
    for (const [team, player] of [
      [TEAM_A, A],
      [TEAM_B, B],
    ]) {
      const view = game.view(team, player);
      expect(view).toMatchObject({ isTraveller: true, isMapHolder: false });
      expect(parsed(view, 'travellerJson')).toMatchObject({
        forbidden: ['ممنوعة11', 'ممنوعة12', 'ممنوعة13'],
        messagesLeft: 5,
      });
    }
    expect(
      refusal(() =>
        game.send('lock-travel-call-pin', { roundIndex: 0, ...ROME }, A),
      ),
    ).toBe('MODE_COMMAND_UNAVAILABLE');
  });

  describe('points', () => {
    it('are how near رائد got from each player’s own words', () => {
      const game = reading().raed({ [TEAM_A]: FLORENCE, [TEAM_B]: ROME });
      expect(game.graded(TEAM_A)).toMatchObject({
        pin: FLORENCE,
        points: 2,
        travellerId: A,
        messages: ['مدينة قديمة فيها حلبة'],
      });
      expect(game.graded(TEAM_B)).toMatchObject({ pin: ROME, points: 3 });
    });

    it('are the same for the same pin', () => {
      const game = reading().raed({ [TEAM_A]: FLORENCE, [TEAM_B]: FLORENCE });
      expect(game.graded(TEAM_A).points).toBe(game.graded(TEAM_B).points);
    });

    it('are none when he read it and knew no place, or landed far', () => {
      const game = reading().raed({ [TEAM_A]: null, [TEAM_B]: PARIS });
      expect(game.graded(TEAM_A)).toMatchObject({ pin: null, points: 0 });
      expect(game.graded(TEAM_B).points).toBe(1);
    });

    it('cost one for a forbidden word', () => {
      const game = writing()
        .write(TEAM_A, 'هذي ممنوعة11')
        .write(TEAM_A, 'مدينة قديمة')
        .finish(TEAM_A)
        .write(TEAM_B, 'مدينة قديمة')
        .finish(TEAM_B)
        .raed({ [TEAM_A]: ROME, [TEAM_B]: ROME });
      expect(game.graded(TEAM_A)).toMatchObject({ penalty: 1, points: 2 });
      expect(game.graded(TEAM_B).points).toBe(3);
    });

    it('end level when both rounds of pins were', () => {
      const game = reading()
        .raed({ [TEAM_A]: ROME, [TEAM_B]: ROME })
        .wake();
      game.lock(TEAM_A, ROME).lock(TEAM_B, ROME).wake();
      game.bothReady().later(45).wake().wake();
      expect(JSON.parse(String(game.runtime.resultJson))).toMatchObject({
        tie: true,
        winnerTeamId: null,
      });
    });
  });

  describe('a line that hands رائد the place', () => {
    it.each(['ITA', '🇮🇹', '41.89 12.49', 'maps.app.goo.gl/x'])(
      'is stopped and costs nothing: %s',
      (text) => {
        const game = writing().write(TEAM_A, text);
        const mine = game.view(TEAM_A, A);
        expect(parsed(mine, 'messagesJson')).toEqual([]);
        expect(parsed(mine, 'travellerJson')).toMatchObject({
          messagesLeft: 5,
          blocked: { text, word: null, costsPoint: false },
        });
        expect(JSON.stringify(game.view(TEAM_B, B))).not.toContain(text);
        game
          .write(TEAM_A, 'مدينة قديمة')
          .finish(TEAM_A)
          .later(45)
          .wake()
          .raed({ [TEAM_A]: ROME });
        expect(game.graded(TEAM_A)).toMatchObject({
          penalty: 0,
          points: 3,
          lastBlocked: null,
        });
      },
    );

    it('is only a clue between teammates, as before', () => {
      const game = new TravelCallGame(
        ['a', 'b'].flatMap((team) =>
          [1, 2].map((n) => ({
            participantId: `team-${team}-p${n}`,
            teamId: `team-${team}`,
            connected: true,
          })),
        ),
      )
        .open()
        .bothReady()
        .write(TEAM_A, 'ITA');
      expect(parsed(game.view(TEAM_A, A), 'messagesJson')).toEqual(['ITA']);
    });
  });

  describe('the end of the writing', () => {
    it('is «خلصت» from both, or a fifth message', () => {
      const game = writing().write(TEAM_A, 'واحد').finish(TEAM_A);
      expect(game.runtime.phase).toBe('playing');
      expect(parsed(game.view(TEAM_B, B), 'teamStatusJson')).toMatchObject({
        [TEAM_A]: { locked: true },
        [TEAM_B]: { locked: false },
      });
      for (const text of ['واحد', 'اثنين', 'ثلاثة', 'أربعة'])
        game.write(TEAM_B, text);
      expect(game.runtime.phase).toBe('playing');
      game.write(TEAM_B, 'خمسة');
      expect(game.runtime.phase).toBe('reading');
    });

    it('takes no more words from a player who finished', () => {
      const game = writing()
        .write(TEAM_A, 'واحد')
        .finish(TEAM_A)
        .finish(TEAM_A);
      expect(refusal(() => game.later(4).write(TEAM_A, 'زيادة'))).toBe(
        'TRAVEL_CALL_ALREADY_LOCKED',
      );
    });

    it('needs something written', () => {
      expect(refusal(() => writing().finish(TEAM_A))).toBe(
        'TRAVEL_CALL_NOTHING_WRITTEN',
      );
    });

    it('goes straight to the place when nobody wrote', () => {
      const game = writing().later(45).wake();
      expect(game.runtime.phase).toBe('revealed');
      expect(game.graded(TEAM_A)).toMatchObject({ pin: null, points: 0 });
    });

    it('reads the one who wrote and gives the other nothing', () => {
      const game = writing().write(TEAM_A, 'مدينة قديمة').later(45).wake();
      expect(game.runtime.phase).toBe('reading');
      game.raed({ [TEAM_A]: ROME });
      expect(game.graded(TEAM_A).points).toBe(3);
      expect(game.graded(TEAM_B)).toMatchObject({ pin: null, points: 0 });
    });
  });

  describe('when رائد cannot read', () => {
    it.each([
      ['he says so', (game: TravelCallGame) => game.raed(null)],
      ['one pin is missing', (game) => game.raed({ [TEAM_A]: ROME })],
      ['nobody answers in time', (game) => game.wake()],
      [
        'a pin is no position',
        (game) => game.raed({ [TEAM_A]: ROME, [TEAM_B]: { lat: 95, lng: 0 } }),
      ],
    ] as [string, (game: TravelCallGame) => TravelCallGame][])(
      'the round turns for both: %s',
      (_, fail) => {
        const game = writing()
          .write(TEAM_A, 'ممنوعة11')
          .write(TEAM_A, 'حلبة')
          .write(TEAM_B, 'أسود')
          .finish(TEAM_A)
          .finish(TEAM_B);
        fail(game);
        expect(game.runtime).toMatchObject({
          phase: 'playing',
          form: 'character',
          turned: true,
        });
        const view = game.view(TEAM_A, A);
        expect(view).toMatchObject({
          turned: true,
          isMapHolder: true,
          hasSeenPhoto: false,
        });
        expect(parsed(view, 'cluesJson')).toEqual(['دليل صعب 1']);
        // Four seconds to see what happened, then twelve for the clue.
        game.later(15).lock(TEAM_A, ROME).lock(TEAM_B, ROME);
        expect(game.graded(TEAM_A)).toMatchObject({
          points: 3,
          penalty: 0,
          lockedAtClue: 0,
          messages: [],
        });
        expect(game.graded(TEAM_B).points).toBe(3);
        expect(parsed(game.view(), 'revealJson')).toMatchObject({
          form: 'character',
          turned: true,
        });
        // The next round is not marked by it.
        expect(game.wake().view(TEAM_A, A).turned).toBe(false);
      },
    );

    it('takes no pins that come after', () => {
      const game = reading().wake();
      expect(refusal(() => game.raed({ [TEAM_A]: ROME, [TEAM_B]: ROME }))).toBe(
        'TRAVEL_CALL_STALE_ROUND',
      );
    });
  });

  describe('the reading', () => {
    const claim = (game: TravelCallGame, server = true) =>
      game.send(
        'claim-travel-call-reading',
        { roundIndex: 0 },
        undefined,
        server,
      );

    it('is given out once', () => {
      const game = claim(reading());
      expect(refusal(() => claim(game))).toBe('TRAVEL_CALL_READING_CLAIMED');
    });

    it('is the server’s alone', () => {
      const game = reading();
      expect(refusal(() => claim(game, false))).toBe('TRAVEL_CALL_FORBIDDEN');
      expect(
        game.plugin.command('finish-travel-call-reading')?.authorization,
      ).toBe('internal');
    });
  });

  it('keeps the place, the other’s words and both pins until the reveal', () => {
    const game = writing()
      .write(TEAM_A, 'كلام اللاعب الأول')
      .write(TEAM_B, 'كلام اللاعب الثاني');
    const before = [game.view(TEAM_B, B), game.view()];
    game.finish(TEAM_A).finish(TEAM_B);
    before.push(game.view(TEAM_B, B), game.view());
    for (const view of before) {
      const seen = JSON.stringify(view);
      expect(seen).not.toContain('كلام اللاعب الأول');
      expect(seen).not.toContain('المكان السري');
      expect(seen).not.toContain('الدولة السرية');
      expect(seen).not.toContain('ITA');
      expect(seen).not.toContain('دليل');
      expect(seen).not.toContain(String(ROME.lat));
    }
    expect(JSON.stringify(game.events)).not.toMatch(/كلام|السري/);
    game.raed({ [TEAM_A]: ROME, [TEAM_B]: FLORENCE });
    const shown = JSON.stringify(parsed(game.view(TEAM_B, B), 'revealJson'));
    for (const text of [
      'كلام اللاعب الأول',
      'كلام اللاعب الثاني',
      'المكان السري',
    ])
      expect(shown).toContain(text);
  });
});
