import {
  BOMB_REGIONS,
  RegionTurns,
  movedPlace,
  regionTable,
  regionWinner,
} from './bomb-region';

describe('the regions’ table', () => {
  const day = (rows: Record<string, [number, number]>): RegionTurns =>
    Object.fromEntries(
      Object.entries(rows).map(([key, [right, blew]]) => [
        key,
        { right, blew },
      ]),
    );
  const row = (turns: RegionTurns, key: string) =>
    regionTable(turns).find((one) => one.key === key);

  it('names no holy city, and always has the twelve', () => {
    expect(BOMB_REGIONS).toHaveLength(12);
    expect(BOMB_REGIONS.join()).not.toMatch(/mak|mecca|mad|medina/i);
    expect(regionTable({})).toHaveLength(12);
    expect(row({}, 'hail')).toEqual({
      key: 'hail',
      place: null,
      rate: 0,
      turns: 0,
      blewUp: 0,
      needed: 20,
    });
  });

  it('ranks by the share that survived, so a small region can win', () => {
    const turns = day({ riyadh: [700, 300], qassim: [16, 4], hail: [19, 0] });
    expect(row(turns, 'qassim')).toEqual({
      key: 'qassim',
      place: 1,
      rate: 80,
      turns: 20,
      blewUp: 4,
      needed: 0,
    });
    expect(row(turns, 'riyadh')!.place).toBe(2);
    // One turn short, however good.
    expect(row(turns, 'hail')).toMatchObject({ place: null, needed: 1 });
  });

  it('gives an equal share to the one with more turns', () => {
    const turns = day({ asir: [15, 5], jazan: [30, 10] });
    expect(row(turns, 'jazan')!.place).toBe(1);
    expect(row(turns, 'asir')!.place).toBe(2);
  });

  it('orders by the share itself, not by the rounded one', () => {
    const turns = day({ asir: [668, 332], jazan: [333, 167] });
    expect(row(turns, 'asir')!.rate).toBe(row(turns, 'jazan')!.rate);
    expect(row(turns, 'asir')!.place).toBe(1);
  });

  it('says what one turn did, from the numbers after it', () => {
    // 16 of 20 was below 81 of 100; 17 of 21 is still below.
    expect(
      movedPlace(day({ hail: [81, 19], najran: [17, 4] }), 'najran', true),
    ).toEqual({ key: 'najran', place: 2, moved: 'same' });
    expect(
      movedPlace(day({ hail: [80, 20], najran: [17, 4] }), 'najran', true),
    ).toEqual({ key: 'najran', place: 1, moved: 'up' });
    expect(
      movedPlace(day({ hail: [79, 21], najran: [16, 5] }), 'najran', false),
    ).toEqual({ key: 'najran', place: 2, moved: 'down' });
    // Its twentieth turn brings it in, whichever way it ended.
    expect(movedPlace(day({ hail: [10, 10] }), 'hail', false)).toEqual({
      key: 'hail',
      place: 1,
      moved: 'up',
    });
    expect(movedPlace(day({ hail: [10, 9] }), 'hail', true)).toBeNull();
  });

  it('has a winner only when a region had a place', () => {
    expect(regionWinner({})).toBeNull();
    expect(regionWinner(day({ hail: [19, 0] }))).toBeNull();
    expect(regionWinner(day({ hail: [19, 1], tabuk: [20, 1] }))).toBe('tabuk');
  });
});
