import {
  FLORENCE,
  ROME,
  TEAM_A,
  TEAM_B,
  TravelCallGame,
  travelCallPlayers,
} from './travel-call.fixture';

const secondsFrom = (start: Date, value: unknown) =>
  (new Date(value as string | Date).getTime() - start.getTime()) / 1000;
/** Three a side: p1 travels, p2 holds the map, p3 has nothing to do. */
const trio = (captains: Record<string, string> = {}) =>
  new TravelCallGame(travelCallPlayers(3), {
    [TEAM_A]: 'team-a-p2',
    ...captains,
  }).open();
const playing = () => trio().bothReady();
const T = 'team-a-p1';
const H = 'team-a-p2';
const SPARE = 'team-a-p3';

describe('رسالة من المسافر — a traveller who drops', () => {
  it('is replaced after 5 seconds, not before, and the clock never moves', () => {
    const game = playing().later(10);
    const { endsAt } = game.runtime;
    const start = game.now;
    game.drop(T);
    expect(game.traveller(TEAM_A)).toBe(T);
    expect(secondsFrom(start, game.runtime.deadlineAt)).toBe(5);
    expect(game.runtime.endsAt).toBe(endsAt);

    game.wake();
    expect(secondsFrom(start, game.now)).toBe(5);
    expect(game.traveller(TEAM_A)).toBe(SPARE);
    expect(game.holder(TEAM_A)).toBe(H);
    expect(game.runtime).toMatchObject({
      phase: 'playing',
      endsAt,
      deadlineAt: endsAt,
    });
  });

  it('keeps the role by coming back within 5 seconds', () => {
    const game = playing().drop(T).later(4).back(T);
    expect(game.traveller(TEAM_A)).toBe(T);
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
    expect(game.roster()).toBeNull();
  });

  it('keeps the role if back by the time the server looks, told or not', () => {
    const game = playing().drop(T).connect(true, T).wake();
    expect(game.traveller(TEAM_A)).toBe(T);
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
  });

  it('does not count twice when the server is told twice', () => {
    const game = playing().drop(T).later(3);
    expect(game.roster()).toBeNull();
    game.wake();
    expect(game.traveller(TEAM_A)).toBe(SPARE);
    // Back too late: a teammate has the photo now.
    expect(game.connect(true, T).roster()).toBeNull();
    expect(game.traveller(TEAM_A)).toBe(SPARE);
  });

  it('plays on with what was written when only the map holder is left', () => {
    const game = new TravelCallGame(travelCallPlayers(2)).open().bothReady();
    game.write(TEAM_A, 'برج مايل');
    const traveller = game.traveller(TEAM_A)!;
    const before = game.runtime;
    game.connect(false, traveller);
    expect(game.roster()).toBeNull();
    expect(game.runtime).toBe(before);
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    expect(game.graded(TEAM_A)).toMatchObject({
      points: 3,
      messages: ['برج مايل'],
      travellerId: traveller,
    });
  });

  it('gives a teammate who arrives later the seat, 5 seconds after', () => {
    const game = playing().connect(false, SPARE).drop(T);
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
    game.later(9).back(SPARE).wake();
    expect(game.traveller(TEAM_A)).toBe(SPARE);
  });

  it('hands over the messages that were left, not five new ones', () => {
    const game = playing()
      .write(TEAM_A, 'برج مايل')
      .write(TEAM_A, 'قريب من البحر')
      .write(TEAM_A, 'أنا في شكل11 الحين')
      .drop(T)
      .wake();
    const view = game.view(TEAM_A, SPARE);
    expect(JSON.parse(String(view.travellerJson))).toMatchObject({
      messagesLeft: 3,
      // Somebody else's blocked message stays theirs.
      blocked: null,
    });
    expect(JSON.stringify(view)).toContain('secret-photo-1');
    expect(JSON.parse(String(view.messagesJson))).toHaveLength(2);
    // The player who left has nothing of the photo any more.
    expect(JSON.stringify(game.view(TEAM_A, T))).not.toContain('secret-photo');
  });

  it('keeps the pin from a replaced traveller who comes back', () => {
    const pinOf = (game: TravelCallGame, id: string) =>
      JSON.parse(String(game.view(TEAM_A, id).ownPinJson));
    const game = playing().drop(T).wake().back(T).pin(TEAM_A, FLORENCE);
    expect(game.traveller(TEAM_A)).toBe(SPARE);
    // Having seen the photo, they would steer it by words.
    expect(pinOf(game, T)).toBeNull();
    expect(game.view(TEAM_A, T).hasSeenPhoto).toBe(true);
    expect(pinOf(game, H)).toEqual(FLORENCE);
    expect(game.view(TEAM_A, H).hasSeenPhoto).toBe(false);
    // The reveal hides nothing from anyone.
    game.lock(TEAM_A, FLORENCE).lock(TEAM_B, ROME);
    expect(pinOf(game, T)).toEqual(FLORENCE);
  });

  it('is not replaced once their team has locked or written all five', () => {
    const locked = playing().lock(TEAM_A, ROME).connect(false, T);
    expect(locked.roster()).toBeNull();

    const written = playing();
    for (let index = 1; index <= 5; index += 1)
      written.write(TEAM_A, `برج ${index}`);
    expect(written.connect(false, T).roster()).toBeNull();

    const lockedMeanwhile = playing().drop(T).lock(TEAM_A, ROME).wake();
    expect(lockedMeanwhile.traveller(TEAM_A)).toBe(T);
    expect(lockedMeanwhile.runtime.phase).toBe('playing');
  });

  it('is replaced in both teams at their own times', () => {
    const game = playing().drop(T).later(2).drop('team-b-p1');
    game.wake();
    expect([game.traveller(TEAM_A), game.traveller(TEAM_B)]).toEqual([
      SPARE,
      'team-b-p1',
    ]);
    const first = game.now;
    game.wake();
    expect(secondsFrom(first, game.now)).toBe(2);
    expect(game.traveller(TEAM_B)).not.toBe('team-b-p1');
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
  });

  it('never outlives the round', () => {
    const game = playing().later(43).drop(T);
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
    game.wake();
    expect(game.runtime.phase).toBe('revealed');
    game.connect(true, T).wake();
    expect(game.runtime).toMatchObject({ phase: 'briefing', roundIndex: 1 });
    expect(secondsFrom(game.now, game.runtime.deadlineAt)).toBe(10);
  });
});

describe('رسالة من المسافر — a drop while the photo is loading', () => {
  it('waits for the new traveller’s photo, and never past the 10 seconds', () => {
    const game = trio();
    const start = game.now;
    game.ready(TEAM_A).later(1).drop(T).wake();
    expect(secondsFrom(start, game.now)).toBe(6);
    expect(game.runtime.phase).toBe('briefing');
    expect(game.traveller(TEAM_A)).toBe(SPARE);
    // The old traveller's photo does not stand for the new one's.
    game.ready(TEAM_B);
    expect(game.runtime.phase).toBe('briefing');
    expect(secondsFrom(start, game.runtime.deadlineAt)).toBe(10);
    game.ready(TEAM_A);
    expect(game.runtime.phase).toBe('playing');
  });

  it('still takes over when the clock starts first', () => {
    const game = trio().later(7);
    const dropped = game.now;
    game.drop(T).wake();
    expect(game.runtime.phase).toBe('playing');
    expect(secondsFrom(dropped, game.now)).toBe(3);
    const { endsAt } = game.runtime;
    game.wake();
    expect(secondsFrom(dropped, game.now)).toBe(5);
    expect(game.traveller(TEAM_A)).toBe(SPARE);
    expect(game.runtime).toMatchObject({ endsAt, deadlineAt: endsAt });
  });

  it('keeps the takeover when both photos come in first', () => {
    const game = trio().ready(TEAM_A).drop(T).ready(TEAM_B);
    expect(game.runtime.phase).toBe('playing');
    expect(secondsFrom(game.now, game.runtime.deadlineAt)).toBe(5);
  });
});

describe('رسالة من المسافر — a map holder who drops', () => {
  it('is replaced at once, never by the traveller, and the pin stands', () => {
    const game = playing().pin(TEAM_A, FLORENCE);
    const { endsAt, deadlineAt, pinsJson } = game.runtime;
    game.drop(H);
    expect(game.holder(TEAM_A)).toBe(SPARE);
    expect(game.traveller(TEAM_A)).toBe(T);
    expect(game.runtime).toMatchObject({ endsAt, deadlineAt, pinsJson });
    // Back again, and the map stays where it went.
    expect(game.connect(true, H).roster()).toBeNull();
  });

  it('leaves the pin where it is when only the traveller is left', () => {
    const game = new TravelCallGame(travelCallPlayers(2)).open().bothReady();
    game.pin(TEAM_A, FLORENCE).connect(false, game.holder(TEAM_A));
    expect(game.roster()).toBeNull();
    game.wake();
    expect(game.graded(TEAM_A)).toMatchObject({ points: 2, pin: FLORENCE });
  });

  it('never gives the map to somebody who has seen the photo', () => {
    const game = playing().drop(T).wake().back(T);
    expect(game.traveller(TEAM_A)).toBe(SPARE);
    // Only the first traveller is free, and they know the place.
    expect(game.connect(false, H).roster()).toBeNull();
    expect(game.holder(TEAM_A)).toBe(H);
  });

  it('goes to the captain first in the character form', () => {
    const game = new TravelCallGame(travelCallPlayers(3, 1), {
      [TEAM_A]: SPARE,
    });
    game.connect(false, SPARE).open();
    expect(game.runtime.form).toBe('character');
    expect(game.holder(TEAM_A)).toBe(T);
    // Being back does not take the map from who holds it.
    expect(game.connect(true, SPARE).roster()).toBeNull();
    const { endsAt, deadlineAt } = game.runtime;
    game.drop(T);
    expect(game.holder(TEAM_A)).toBe(SPARE);
    expect(game.runtime).toMatchObject({ endsAt, deadlineAt });
  });

  it('is let be once the team has locked', () => {
    const game = playing().lock(TEAM_A, ROME).connect(false, H);
    expect(game.roster()).toBeNull();
  });

  it('may be the same moment as the traveller', () => {
    const game = playing().drop(T, H);
    expect(game.holder(TEAM_A)).toBe(SPARE);
    // Nobody is left to travel.
    expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
  });
});

describe('رسالة من المسافر — a captain changed by the host', () => {
  it('holds the map from the next round, not this one', () => {
    const game = playing().captain(TEAM_A, SPARE);
    expect(game.holder(TEAM_A)).toBe(H);
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME).wake();
    expect(game.runtime.roundIndex).toBe(1);
    expect(game.traveller(TEAM_A)).toBe(H);
    expect(game.holder(TEAM_A)).toBe(SPARE);
  });

  it('is written down once, and can be taken back', () => {
    const game = playing().captain(TEAM_A, SPARE);
    expect(game.roster({ teamId: TEAM_A, captainId: SPARE })).toBeNull();
    game.captain(TEAM_A, undefined);
    expect(JSON.parse(String(game.runtime.captainsJson))).toEqual({});
  });
});

describe('رسالة من المسافر — a drop nothing depends on', () => {
  it('changes nothing before a round, at the reveal, or for a spare player', () => {
    const spare = playing().connect(false, SPARE);
    expect(spare.roster()).toBeNull();

    const counting = new TravelCallGame(travelCallPlayers(3)).activate();
    expect(counting.connect(false, T).roster()).toBeNull();

    const revealed = playing().lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    expect(revealed.connect(false, T, H).roster()).toBeNull();
  });
});
