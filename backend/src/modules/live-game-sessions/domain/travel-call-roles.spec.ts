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
