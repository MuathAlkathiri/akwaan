import { pickRoles } from './travel-call-roles';

describe('who holds the map', () => {
  const roster = ['a', 'b', 'c'];
  const pick = (roundIndex: number, connected: string[], captainId?: string) =>
    pickRoles({
      form: 'character',
      roundIndex,
      roster,
      connected: new Set(connected),
      captainId,
    }).holderId;

  it('is the captain in every round while the captain is connected', () => {
    expect([0, 1, 2].map((round) => pick(round, roster, 'b'))).toEqual([
      'b',
      'b',
      'b',
    ]);
  });

  it('goes round the team when there is no captain here', () => {
    expect([0, 1, 2].map((round) => pick(round, roster))).toEqual(roster);
    expect(pick(1, ['a', 'c'], 'b')).toBe('c');
  });

  it('is always the only player of a team of one', () => {
    for (const roundIndex of [0, 1, 2]) {
      expect(
        pickRoles({
          form: 'character',
          roundIndex,
          roster: ['solo'],
          connected: new Set(['solo']),
        }),
      ).toEqual({ travellerId: null, holderId: 'solo' });
    }
  });

  it('still names somebody when the whole team has dropped', () => {
    expect(pick(1, [])).toBe('b');
  });
});

describe('who travels', () => {
  const round = (
    roster: string[],
    roundIndex: number,
    travelled: (string | null)[],
    captainId?: string,
    connected = roster,
  ) =>
    pickRoles({
      form: 'traveller',
      roundIndex,
      roster,
      connected: new Set(connected),
      captainId,
      travelled,
    });

  it.each([2, 3, 5])(
    'changes every round and never holds the map, in a team of %i',
    (size) => {
      const roster = ['a', 'b', 'c', 'd', 'e'].slice(0, size);
      for (const captainId of [undefined, ...roster]) {
        const travelled: (string | null)[] = [];
        for (const roundIndex of [0, 1, 2]) {
          const roles = round(roster, roundIndex, travelled, captainId);
          expect(roles.travellerId).not.toBeNull();
          expect(roles.travellerId).not.toBe(travelled.at(-1));
          expect(roles.holderId).not.toBe(roles.travellerId);
          expect(roster).toContain(roles.holderId);
          if (captainId && roles.travellerId !== captainId)
            expect(roles.holderId).toBe(captainId);
          travelled.push(roles.travellerId);
        }
        if (size > 2) expect(new Set(travelled).size).toBe(3);
      }
    },
  );

  it('does not send the same player twice while somebody has not been', () => {
    expect(round(['a', 'b', 'c'], 1, ['a'], undefined, ['a', 'c'])).toEqual({
      travellerId: 'c',
      holderId: 'a',
    });
    expect(round(['a', 'b', 'c'], 2, ['a', 'c']).travellerId).toBe('b');
    expect(
      round(['a', 'b', 'c'], 2, ['a', 'c'], undefined, ['a', 'c']).travellerId,
    ).toBe('a');
  });

  it('does not count a round without a traveller', () => {
    expect(round(['a', 'b'], 1, [null]).travellerId).not.toBeNull();
  });
});
