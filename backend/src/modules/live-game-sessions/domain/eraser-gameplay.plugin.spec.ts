import {
  EraserGame,
  eraserPlayers,
  eraserWords,
  TEAM_A,
  TEAM_B,
} from './eraser.fixture';
import { eraserChallengeResult } from './eraser-gameplay.plugin';
import { GameplayCommandPayload } from './gameplay-mode.plugin';

const code = (run: () => unknown): string | undefined => {
  try {
    run();
    return undefined;
  } catch (error) {
    return (error as { code?: string }).code;
  }
};

describe('a «رسمسح» round', () => {
  it('offers two words for 12 seconds, then draws for 60', () => {
    const game = new EraserGame().open();
    expect(game.runtime.phase).toBe('choosing');
    expect(Date.parse(String(game.runtime.choosingUntil))).toBe(
      game.now.getTime() + 12_000,
    );
    game.later(3).pick(1);
    expect(game.runtime.phase).toBe('drawing');
    expect(game.word().id).toBe('word-1');
    expect(Date.parse(String(game.runtime.endsAt))).toBe(
      game.now.getTime() + 60_000,
    );
  });

  it('takes the first word when the drawer does not choose', () => {
    const game = new EraserGame().open().wake();
    expect(game.runtime.phase).toBe('drawing');
    expect(game.word().id).toBe('word-0');
  });

  it('lets only the drawer choose, and only one of the two', () => {
    const game = new EraserGame().open();
    expect(code(() => game.pick(0, String(game.runtime.eraserId)))).toBe(
      'ERASER_NOT_DRAWER',
    );
    expect(code(() => game.pick(0, game.guesser()))).toBe('ERASER_NOT_DRAWER');
    expect(code(() => game.pick(2))).toBe('INVALID_ERASER_COMMAND');
  });

  it('plays four rounds, the starting team first, each drawing twice', () => {
    const game = new EraserGame().open();
    const drew: unknown[] = [];
    for (let round = 0; round < 4; round += 1) {
      drew.push(game.view().drawTeamId);
      game.drawing().until('revealed').wake();
    }
    expect(drew).toEqual([TEAM_A, TEAM_B, TEAM_A, TEAM_B]);
    expect(game.runtime.phase).toBe('completed');
    expect(
      new Set(game.results().map((round) => round.contentItemId)).size,
    ).toBe(4);
    // Each team stopped the other twice.
    expect(eraserChallengeResult(game.runtime)).toEqual({
      winnerTeamId: null,
      tie: true,
      totals: { [TEAM_A]: 2, [TEAM_B]: 2 },
    });
  });

  it('never offers one word twice in a play', () => {
    const game = new EraserGame().open();
    const offered: string[] = [];
    for (let round = 0; round < 4; round += 1) {
      offered.push(...(JSON.parse(String(game.runtime.offerJson)) as string[]));
      game.drawing().until('revealed').wake();
    }
    expect(new Set(offered).size).toBe(8);
  });
});

describe('a replay', () => {
  it('offers the one word that was drawn, each round', () => {
    const game = new EraserGame(
      eraserPlayers(2),
      eraserWords().slice(0, 4),
    ).open();
    for (let round = 0; round < 4; round += 1) {
      expect(JSON.parse(String(game.runtime.offerJson))).toEqual([
        `word-${round}`,
      ]);
      expect(code(() => game.pick(1))).toBe('INVALID_ERASER_COMMAND');
      game.pick(0).until('revealed').wake();
    }
    expect(game.runtime.phase).toBe('completed');
  });
});

describe('points', () => {
  it.each([
    [25, 3],
    [25.001, 2],
    [45, 2],
    [45.001, 1],
    [59.9, 1],
  ])('a guess after %s s gives the drawer’s team %s', (seconds, points) => {
    const game = new EraserGame().drawing().at(seconds).guess('طيارة');
    expect(game.runtime.phase).toBe('revealed');
    expect(game.results()[0]).toMatchObject({
      points: { [TEAM_A]: points, [TEAM_B]: 0 },
      guessedBy: 'team-a-p2',
    });
  });

  it('gives the erasing team one when the clock ends', () => {
    const game = new EraserGame().drawing().until('revealed');
    expect(game.results()[0]).toMatchObject({
      points: { [TEAM_A]: 0, [TEAM_B]: 1 },
      guessedBy: null,
    });
  });

  it('refuses a guess once the 60 seconds are up, even if the server is late', () => {
    const game = new EraserGame().drawing().at(60);
    expect(code(() => game.guess('طيارة'))).toBe('ERASER_STALE_ROUND');
  });

  it('gives nobody a point when the server was away as the clock ended', () => {
    const game = new EraserGame().drawing().at(50);
    game.now = new Date(Date.parse(String(game.runtime.endsAt)) + 6_000);
    game.send('expire-eraser');
    expect(game.results()[0]).toMatchObject({
      points: { [TEAM_A]: 0, [TEAM_B]: 0 },
      noPoints: 'interrupted',
    });
    expect(game.wake().runtime.phase).toBe('choosing');
  });

  it('does not let the host hurry the clock', () => {
    const game = new EraserGame().drawing().at(20);
    expect(code(() => game.send('expire-eraser'))).toBe(
      'MODE_COMMAND_UNAVAILABLE',
    );
  });
});

describe('guessing', () => {
  it.each([
    [0, 'الطيّارة'],
    [0, 'طياره'],
    [0, 'طائرة'],
    [1, '  فانُوس '],
  ])('takes the spelling a player would use: word %s, «%s»', (index, text) => {
    expect(
      new EraserGame().drawing(index).at(5).guess(text).runtime.phase,
    ).toBe('revealed');
  });

  it.each(['نافذة طيارة', 'النافذة الطيارة', 'شباك طياره'])(
    'takes «%s» for «نافذة الطيارة»: «ال» on any word',
    (text) => {
      const game = new EraserGame().drawing().until('revealed').wake();
      game.drawing(0).at(5).guess(text);
      expect(game.runtime.phase).toBe('revealed');
    },
  );

  it('shows a wrong guess to everyone and goes on', () => {
    const game = new EraserGame().drawing().at(5).guess('صقر');
    expect(game.runtime.phase).toBe('drawing');
    expect(JSON.parse(String(game.view().guessesJson))).toEqual([
      { by: 'team-a-p2', text: 'صقر' },
    ]);
    game.later(1).guess('صَقر');
    expect(JSON.parse(String(game.view().guessesJson))).toHaveLength(1);
  });

  it('refuses everyone who knows the word and the whole other team', () => {
    const game = new EraserGame().drawing().at(5);
    expect(code(() => game.guess('طيارة', String(game.runtime.drawerId)))).toBe(
      'ERASER_NOT_GUESSER',
    );
    for (const rival of ['team-b-p1', 'team-b-p2', 'team-b-p3'])
      expect(code(() => game.guess('طيارة', rival))).toBe('ERASER_NOT_GUESSER');
  });

  it('refuses a machine’s speed', () => {
    const game = new EraserGame().drawing().at(5).guess('صقر').later(0.1);
    expect(code(() => game.guess('طيارة'))).toBe('ERASER_TOO_FAST');
    expect(game.later(0.4).guess('طيارة').runtime.phase).toBe('revealed');
  });

  it.each<GameplayCommandPayload>([
    { text: '' },
    { text: ' ‏ ' },
    { text: 'ا'.repeat(41) },
    {},
  ])('refuses %j', (payload) =>
    expect(
      code(() =>
        new EraserGame()
          .drawing()
          .send('guess-eraser-word', { roundIndex: 0, ...payload }, 'x'),
      ),
    ).toBe('INVALID_ERASER_GUESS'),
  );

  it('refuses one meant for another round', () => {
    const game = new EraserGame().drawing();
    expect(
      code(() =>
        game.send(
          'guess-eraser-word',
          { roundIndex: 1, text: 'طيارة' },
          game.guesser(),
        ),
      ),
    ).toBe('ERASER_STALE_ROUND');
  });
});

describe('letters', () => {
  const letters = (game: EraserGame) =>
    JSON.parse(String(game.view().lettersJson)) as (string | null)[];

  it('says nothing before 55 seconds, not even how long the word is', () => {
    const game = new EraserGame().drawing(1).at(54.9);
    for (const who of [undefined, 'team-a-p1', 'team-a-p2', 'team-b-p1'])
      expect(JSON.parse(String(game.view(who).lettersJson ?? '[]'))).toEqual(
        [],
      );
  });

  it('shows the first at 55 s, and never a second', () => {
    const game = new EraserGame().drawing(1).at(55.1);
    expect(letters(game)).toEqual(['ف', null, null, null, null]);
    expect(letters(game.at(59.9))).toEqual(['ف', null, null, null, null]);
  });

  it('gives no hint at all when the owner switches it off', () => {
    jest.isolateModules(() => {
      const path = '../../world-content/domain/world-content.constants';
      jest.doMock(path, () => ({
        ...jest.requireActual<object>(path),
        ERASER_LETTER_SECONDS: null,
      }));
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const fixture = require('./eraser.fixture') as {
        EraserGame: typeof EraserGame;
      };
      const game = new fixture.EraserGame().drawing(1);
      expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
      expect(letters(game.at(59.9))).toEqual([]);
      expect(game.until('revealed').results()).toHaveLength(1);
      jest.dontMock(path);
    });
  });
});

describe('who draws and who erases', () => {
  it('sends nobody twice before everyone here has drawn, and likewise the eraser', () => {
    const game = new EraserGame(eraserPlayers(2)).open();
    const drew: string[] = [];
    const erased: string[] = [];
    for (let round = 0; round < 4; round += 1) {
      drew.push(String(game.runtime.drawerId));
      erased.push(String(game.runtime.eraserId));
      game.drawing().until('revealed').wake();
    }
    expect(new Set(drew).size).toBe(4);
    expect(new Set(erased).size).toBe(4);
  });

  it('skips who is not here', () => {
    const players = eraserPlayers(3);
    players[0].connected = false;
    expect(new EraserGame(players).open().runtime.drawerId).toBe('team-a-p2');
  });

  it('replaces a drawer gone 8 seconds in the first 15, and restarts once', () => {
    const game = new EraserGame().drawing().at(10).guess('صقر');
    game.drop('team-a-p1');
    expect(Date.parse(String(game.runtime.deadlineAt))).toBe(
      game.now.getTime() + 8_000,
    );
    game.wake();
    expect(game.runtime).toMatchObject({
      phase: 'choosing',
      drawerId: 'team-a-p2',
      attempt: 1,
      roundIndex: 0,
    });
    expect(game.view().guessesJson).toBe('[]');
    // Back, but it has seen the words.
    game.back('team-a-p1').pick(1).at(3);
    expect(code(() => game.guess('فانوس', 'team-a-p1'))).toBe(
      'ERASER_NOT_GUESSER',
    );
    expect(game.view('team-a-p1')).toMatchObject({ role: 'watcher' });
    // Once only: this time the round goes on.
    game.drop('team-a-p2').later(9);
    expect(game.runtime).toMatchObject({ phase: 'drawing', attempt: 1 });
    expect(game.runtime.drawerTakeoverAt).toBeNull();
  });

  it('keeps a drawer who is back within 8 seconds', () => {
    const game = new EraserGame().drawing().at(5).drop('team-a-p1');
    game.later(7).back('team-a-p1');
    expect(game.runtime.drawerTakeoverAt).toBeNull();
    expect(game.until('revealed').results()[0].drawerId).toBe('team-a-p1');
  });

  it('goes on with what is drawn when the drawer goes after 15 seconds', () => {
    const game = new EraserGame().drawing().at(15.1).drop('team-a-p1');
    expect(game.runtime.drawerTakeoverAt).toBeNull();
    expect(game.at(40).guess('طيارة', 'team-a-p3').results()[0].points).toEqual(
      { [TEAM_A]: 2, [TEAM_B]: 0 },
    );
  });

  it('does not replace a drawer when nobody would be left to guess', () => {
    const game = new EraserGame(eraserPlayers(2)).drawing().at(5);
    expect(game.drop('team-a-p1').runtime.drawerTakeoverAt).toBeNull();
  });

  it('replaces a drawer who goes while choosing', () => {
    const game = new EraserGame().open().drop('team-a-p1').wake();
    expect(game.runtime).toMatchObject({
      phase: 'choosing',
      drawerId: 'team-a-p2',
      attempt: 1,
    });
  });

  it('gives the eraser to a teammate after 8 seconds, at any time', () => {
    const game = new EraserGame().drawing().at(30);
    const eraser = String(game.runtime.eraserId);
    game.drop(eraser).wake();
    expect(game.runtime.phase).toBe('drawing');
    expect(game.runtime.eraserId).not.toBe(eraser);
    expect(game.view(String(game.runtime.eraserId)).word).toBe('طيّارة');
    expect(game.view(eraser).word).toBeUndefined();
  });
});

describe('a team of one', () => {
  const lone = () => new EraserGame(eraserPlayers(1, 2), eraserWords([3, 6]));

  it('guesses what the character draws, and holds «صدّ!»', () => {
    const game = lone().open();
    expect(game.runtime).toMatchObject({
      form: 'character',
      drawerId: null,
      guardId: 'team-a-p1',
    });
    game.wake();
    expect(game.word().ready).toBe('drawing-3');
    expect(game.view('team-a-p1')).toMatchObject({
      role: 'guesser',
      holdsGuard: true,
    });
    expect(game.at(5).guess('أسد', 'team-a-p1').results()[0]).toMatchObject({
      form: 'character',
      points: { [TEAM_A]: 3, [TEAM_B]: 0 },
    });
  });

  it('keeps the ready drawings for its own rounds', () => {
    const game = lone().open();
    const ready: unknown[] = [];
    for (let round = 0; round < 4; round += 1) {
      game.drawing();
      ready.push([game.runtime.form, game.word().ready]);
      game.until('revealed').wake();
    }
    expect(ready).toEqual([
      ['character', 'drawing-3'],
      ['player', null],
      ['character', 'drawing-6'],
      ['player', null],
    ]);
    expect(game.runtime.phase).toBe('completed');
  });

  it('moves on without points when no word has a ready drawing', () => {
    const game = new EraserGame(eraserPlayers(1), eraserWords()).open();
    expect(game.runtime.phase).toBe('revealed');
    expect(game.results()[0]).toMatchObject({
      noPoints: 'no-drawing',
      points: { [TEAM_A]: 0, [TEAM_B]: 0 },
    });
    for (let round = 0; round < 4; round += 1) game.wake();
    expect(game.runtime.phase).toBe('completed');
  });

  it('waits 15 seconds for a second player who has only dropped', () => {
    const players = eraserPlayers(2);
    players[1].connected = false;
    const game = new EraserGame(players, eraserWords([3])).open();
    expect(game.runtime.phase).toBe('gathering');
    const start = game.now.getTime();
    game.until('choosing');
    expect(game.now.getTime() - start).toBe(15_000);
    expect(game.runtime.form).toBe('character');
  });

  it('opens at once when that player is back', () => {
    const players = eraserPlayers(2);
    players[1].connected = false;
    const game = new EraserGame(players).open().back('team-a-p2').wake();
    expect(game.runtime).toMatchObject({ phase: 'choosing', form: 'player' });
  });
});

describe('who sees the word', () => {
  const everyone = (game: EraserGame) => [
    undefined,
    ...game.participants.map((player) => player.participantId),
  ];
  const says = (view: unknown, text: string) =>
    JSON.stringify(view).includes(text);

  it('shows the two words to the drawer alone while choosing', () => {
    const game = new EraserGame().open();
    for (const who of everyone(game)) {
      const knows = who === game.runtime.drawerId;
      for (const word of ['طيّارة', 'طائرة', 'فانوس'])
        expect([who, says(game.view(who), word)]).toEqual([
          who,
          knows && word !== 'طائرة',
        ]);
    }
  });

  it('shows the word to the drawer and the eraser alone while drawing', () => {
    const game = new EraserGame().drawing().at(59);
    for (const who of everyone(game)) {
      const knows = [game.runtime.drawerId, game.runtime.eraserId].includes(
        who ?? '',
      );
      expect([who, says(game.view(who), 'طيّارة')]).toEqual([who, knows]);
      // Not chosen: nobody else is told what the drawer passed over, either.
      expect(says(game.view(who), 'فانوس')).toBe(false);
      for (const other of ['نافذة', 'مكنسة', 'word-0'])
        expect(says(game.view(who), other)).toBe(false);
    }
    // The spellings are for the drawer's tray, which leaves those shapes out.
    expect(says(game.view(String(game.runtime.drawerId)), 'طائرة')).toBe(true);
    expect(says(game.view(String(game.runtime.eraserId)), 'طائرة')).toBe(false);
  });

  it('tells a team of one nothing of what the character draws', () => {
    const game = new EraserGame(eraserPlayers(1), eraserWords([3])).open();
    for (const step of [0, 1]) {
      if (step) game.wake().at(50);
      const lonely = JSON.stringify(game.view('team-a-p1'));
      for (const secret of ['أسد', 'drawing-3', 'word-3'])
        expect(lonely).not.toContain(secret);
      expect(JSON.stringify(game.view())).not.toContain('أسد');
    }
  });

  it('shows it to everybody at the reveal, and no later round’s', () => {
    const game = new EraserGame().drawing().until('revealed');
    for (const who of everyone(game)) {
      expect(says(game.view(who), 'طيّارة')).toBe(true);
      expect(says(game.view(who), 'نافذة')).toBe(false);
    }
  });

  it('never puts a word, a guess or an item in an event', () => {
    const game = new EraserGame().drawing().at(5).guess('صقر').at(50);
    game.guess('طيارة').wake();
    const text = JSON.stringify(game.events);
    for (const secret of ['طي', 'صقر', 'فانوس', 'word-'])
      expect(text).not.toContain(secret);
  });
});

describe('exposure', () => {
  const shown = (game: EraserGame) =>
    game.plugin.presentedContentItemIds!({
      runtimeState: game.runtime,
      roundState: game.round,
      orderedContentItemIds: [],
    });

  it('counts a word once it is being drawn, and not the one passed over', () => {
    const game = new EraserGame().open();
    expect(shown(game)).toEqual([]);
    game.pick(1);
    expect(shown(game)).toEqual(['word-1']);
    game.until('revealed').wake();
    expect(shown(game)).toEqual(['word-1']);
    game.pick(0);
    expect(shown(game)).toEqual(['word-1', 'word-2']);
  });
});
