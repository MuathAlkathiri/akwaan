import type { Hold } from './autopilot.types';
import {
  batchSize,
  fittingCount,
  hourKey,
  nextCell,
  roundBudget,
  roundCells,
  type RoundCell,
  type RoundRow,
} from './autopilot-round';
import { DEFAULT_AUTOPILOT_SETTINGS } from './autopilot-settings';

const NOW = new Date('2026-12-24T12:00:00Z');
const earlier = new Date('2026-12-24T11:59:59Z');
const later = new Date('2026-12-24T12:00:01Z');

describe('the size of a round', () => {
  it('names the hour in UTC', () =>
    expect(hourKey(new Date('2026-12-24T09:59:59Z'))).toBe('2026-12-24T09'));

  it('leaves room under the waiting limit', () => {
    expect([
      roundBudget(0, 100),
      roundBudget(80, 100),
      roundBudget(90, 100),
      roundBudget(91, 100),
      roundBudget(120, 100),
    ]).toEqual([30, 20, 10, 0, 0]);
  });

  it('cuts a round so that no batch is under ten unless less is missing', () => {
    expect([
      batchSize(30, 40),
      batchSize(15, 40),
      batchSize(24, 40),
      batchSize(20, 40),
      batchSize(30, 4),
    ]).toEqual([15, 15, 14, 10, 4]);
    // Nineteen cannot be two tens, so its batch stays whole.
    expect([batchSize(19, 40), batchSize(22, 13)]).toEqual([15, 12]);
  });

  it('shrinks a batch to what is left of the day, or gives it up', () => {
    const estimate = { micros: 1_500_000, searches: 30 };
    const fits = (micros: number, searches: number) =>
      fittingCount(15, 30, estimate, { micros, searches });
    expect(fits(2_000_000, 200)).toBe(15);
    expect(fits(1_000_000, 200)).toBe(10);
    expect(fits(900_000, 200)).toBe(0);
    // Searches cut it the same way.
    expect([fits(2_000_000, 24), fits(2_000_000, 19)]).toEqual([12, 0]);
    expect(
      fittingCount(
        4,
        4,
        { micros: 0, searches: 0 },
        { micros: 1, searches: 1 },
      ),
    ).toBe(4);
  });

  it('never takes a batch whose price is not known', () => {
    expect(
      fittingCount(
        15,
        30,
        { micros: Infinity, searches: 30 },
        { micros: 5_000_000, searches: 200 },
      ),
    ).toBe(0);
  });
});

describe('the cell a round asks next', () => {
  const cell = (worldKey: string, seen: boolean, ask: number): RoundCell => ({
    worldKey,
    scopeKey: 'any',
    mechanicKey: 'closest',
    seen,
    ask,
  });

  it('takes seen Worlds first, another World next, then the largest gap', () => {
    const cells = [
      cell('hidden', false, 30),
      cell('movies', true, 12),
      cell('animals', true, 20),
      cell('animals', true, 28),
    ];
    expect(nextCell(cells, new Set())).toMatchObject({
      worldKey: 'animals',
      ask: 28,
    });
    expect(nextCell(cells, new Set(['animals']))).toMatchObject({
      worldKey: 'movies',
    });
    expect(nextCell(cells.slice(0, 1), new Set())).toMatchObject({
      worldKey: 'hidden',
    });
    expect(nextCell([], new Set())).toBeNull();
  });
});

describe('the cells a round may ask', () => {
  const CELL = {
    worldKey: 'animals',
    scopeKey: 'wild',
    mechanicKey: 'closest',
  };
  const row = (over: Partial<RoundRow> = {}): RoundRow => ({
    ...CELL,
    ready: 10,
    awaitingReview: 0,
    paused: false,
    latestJob: null,
    ...over,
  });
  const hold = (state: Hold['state'], until: Date | null = null): Hold => ({
    ...CELL,
    familyKey: null,
    familyName: null,
    state,
    until,
    reasonCode: null,
    failures: 0,
    judgedThrough: null,
    clearedAt: null,
    detail: null,
  });
  const cells = (over: Partial<RoundRow> = {}, holds: Hold[] = []) =>
    roundCells({
      rows: [row(over)],
      settings: DEFAULT_AUTOPILOT_SETTINGS,
      holds,
      now: NOW,
      seen: new Set(['animals/wild']),
    });
  const ask = (over: Partial<RoundRow> = {}, holds: Hold[] = []) =>
    cells(over, holds).map((one) => one.ask);

  it('asks for the target minus what is ready and what waits', () => {
    expect([
      ask(),
      ask({ awaitingReview: 8 }),
      ask({ ready: 30 }),
      ask({ ready: null }),
    ]).toEqual([[20], [12], [], []]);
    expect([ask({ worldKey: 'cars' }), ask({ mechanicKey: 'bomb' })]).toEqual([
      [],
      [],
    ]);
  });

  it('knows the Scopes players can open', () => {
    expect(cells()).toEqual([{ ...CELL, seen: true, ask: 20 }]);
    expect(cells({ scopeKey: 'sea' })).toEqual([
      { ...CELL, scopeKey: 'sea', seen: false, ask: 20 },
    ]);
  });

  it('passes over a held cell until its time is up', () => {
    expect([
      ask({}, [hold('stopped')]),
      ask({}, [hold('paused', later)]),
      ask({}, [hold('needs_families', later)]),
    ]).toEqual([[], [], []]);
    expect([
      ask({}, [hold('paused', earlier)]),
      ask({}, [{ ...hold('stopped'), familyKey: 'x' }]),
      ask({}, [{ ...hold('stopped'), mechanicKey: 'read-your-opponent' }]),
    ]).toEqual([[20], [20], [20]]);
  });
});
