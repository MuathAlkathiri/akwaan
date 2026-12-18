import {
  MARHALA_BOARD_SIZE,
  MARHALA_BOOSTS,
  MARHALA_DIFFICULTIES,
  MARHALA_DIFFICULTY_SECONDS,
  MARHALA_FINISH_POSITION,
  MARHALA_MOVEMENT_RANGES,
  MARHALA_QUESTION_SECONDS,
  MARHALA_ROLL_SECONDS,
  MARHALA_ROW_LENGTH,
  MARHALA_START_POSITION,
  MARHALA_TRAPS,
  marhalaMoveRevealMs,
  marhalaPossibleLandings,
  marhalaStationCell,
  marhalaTileDestination,
  marhalaTileKind,
  validateMarhalaBoard,
  marhalaMovementRoll,
  marhalaRollSeed,
  MarhalaDifficulty,
} from './marhala-board';

/**
 * The المرحلة board configuration.
 *
 * The numbers are pinned here where a rebalance is one obvious edit, and the
 * *invariants* are asserted separately so a rebalance cannot quietly break the
 * rules the mechanic depends on.
 */
describe('المرحلة board configuration', () => {
  describe('the batch-5 board', () => {
    it('is 21 stations in three rows of seven', () => {
      expect(MARHALA_BOARD_SIZE).toBe(21);
      expect(MARHALA_ROW_LENGTH).toBe(7);
      expect(MARHALA_FINISH_POSITION).toBe(21);
      expect(MARHALA_START_POSITION).toBe(1);
    });

    it('places the two ladders', () => {
      expect(MARHALA_BOOSTS).toEqual({ 6: 11, 10: 17 });
    });

    it('places the four slides', () => {
      expect(MARHALA_TRAPS).toEqual({ 12: 5, 13: 3, 16: 11, 18: 9 });
    });

    it('runs the rows as a serpentine', () => {
      expect(marhalaStationCell(1)).toEqual({ row: 0, column: 0 });
      expect(marhalaStationCell(7)).toEqual({ row: 0, column: 6 });
      expect(marhalaStationCell(8)).toEqual({ row: 1, column: 6 });
      expect(marhalaStationCell(14)).toEqual({ row: 1, column: 0 });
      expect(marhalaStationCell(15)).toEqual({ row: 2, column: 0 });
      expect(marhalaStationCell(21)).toEqual({ row: 2, column: 6 });
    });
  });

  describe('invariants a rebalance must not break', () => {
    it('validates as configured', () => {
      expect(validateMarhalaBoard()).toEqual([]);
    });

    it('gives every tile exactly one identity', () => {
      const boosts = Object.keys(MARHALA_BOOSTS).map(Number);
      const traps = Object.keys(MARHALA_TRAPS).map(Number);
      expect(boosts.filter((p) => traps.includes(p))).toEqual([]);
      for (const position of [...boosts, ...traps]) {
        expect(position).toBeGreaterThan(MARHALA_START_POSITION);
        expect(position).toBeLessThan(MARHALA_FINISH_POSITION);
      }
      expect(marhalaTileKind(MARHALA_FINISH_POSITION)).toBe('finish');
      expect(marhalaTileKind(MARHALA_START_POSITION)).toBe('normal');
    });

    it('never lets one effect chain into another', () => {
      const sources = [
        ...Object.keys(MARHALA_BOOSTS).map(Number),
        ...Object.keys(MARHALA_TRAPS).map(Number),
      ];
      for (const source of sources) {
        const destination = marhalaTileDestination(source);
        expect(sources).not.toContain(destination);
        expect(marhalaTileDestination(destination)).toBe(destination);
      }
    });

    it('draws every link on a diagonal between neighbouring rows', () => {
      for (const [from, to] of [
        ...Object.entries(MARHALA_BOOSTS),
        ...Object.entries(MARHALA_TRAPS),
      ]) {
        const a = marhalaStationCell(Number(from));
        const b = marhalaStationCell(Number(to));
        expect(Math.abs(a.row - b.row)).toBe(1);
        expect(a.column).not.toBe(b.column);
      }
    });

    it('ladders go up and slides go down', () => {
      for (const [from, to] of Object.entries(MARHALA_BOOSTS)) {
        expect(to).toBeGreaterThan(Number(from));
      }
      for (const [from, to] of Object.entries(MARHALA_TRAPS)) {
        expect(to).toBeLessThan(Number(from));
      }
    });
  });

  describe('clocks and pacing', () => {
    it('gives 60 s to answer, 20 s to choose and 5 s to roll', () => {
      expect(MARHALA_QUESTION_SECONDS).toBe(60);
      expect(MARHALA_DIFFICULTY_SECONDS).toBe(20);
      expect(MARHALA_ROLL_SECONDS).toBe(5);
    });

    it('narrates a ladder or slide longer than a plain move', () => {
      const plain = marhalaMoveRevealMs({ movement: 3, tile: 'normal' });
      expect(marhalaMoveRevealMs({ movement: 3, tile: 'boost' })).toBe(
        plain + 1200,
      );
      expect(marhalaMoveRevealMs({ movement: 3, tile: 'trap' })).toBe(
        plain + 1300,
      );
    });
  });

  describe('difficulty movement ranges', () => {
    it('matches the approved ranges', () => {
      expect(MARHALA_MOVEMENT_RANGES).toEqual({
        easy: { min: 1, max: 2 },
        medium: { min: 2, max: 4 },
        hard: { min: 4, max: 6 },
      });
    });

    it('overlaps on purpose, so hard is not automatically best', () => {
      // Medium's floor is inside easy's range and hard's floor is inside
      // medium's, which is what makes the choice positional rather than obvious.
      expect(MARHALA_MOVEMENT_RANGES.medium.min).toBeLessThanOrEqual(
        MARHALA_MOVEMENT_RANGES.easy.max,
      );
      expect(MARHALA_MOVEMENT_RANGES.hard.min).toBeLessThanOrEqual(
        MARHALA_MOVEMENT_RANGES.medium.max,
      );
    });

    it('knows the three difficulties', () => {
      expect(MARHALA_DIFFICULTIES).toEqual(['easy', 'medium', 'hard']);
    });
  });

  describe('possible landings, which is what the team reasons about', () => {
    it('shows the base landings before any tile effect', () => {
      // From 8, medium (2–4) can land on 10, 11 or 12 — a ladder and a slide
      // two stations apart, which is exactly the risk the board exposes.
      expect(marhalaPossibleLandings(8, 'medium')).toEqual([10, 11, 12]);
      expect(marhalaTileKind(10)).toBe('boost');
      expect(marhalaTileKind(11)).toBe('normal');
      expect(marhalaTileKind(12)).toBe('trap');
    });

    it('clamps at the finish rather than running off the board', () => {
      expect(marhalaPossibleLandings(17, 'hard')).toEqual([21]);
      expect(marhalaPossibleLandings(20, 'easy')).toEqual([21]);
    });

    it('gives easy the narrowest spread and hard the widest', () => {
      expect(marhalaPossibleLandings(1, 'easy')).toHaveLength(2);
      expect(marhalaPossibleLandings(1, 'medium')).toHaveLength(3);
      expect(marhalaPossibleLandings(1, 'hard')).toHaveLength(3);
      expect(marhalaPossibleLandings(1, 'hard')).toEqual([5, 6, 7]);
    });
  });
});

describe('المرحلة movement roll', () => {
  const seed = (turnNumber: number, difficulty: MarhalaDifficulty = 'medium') =>
    marhalaRollSeed({
      runtimeId: 'runtime-1',
      turnNumber,
      teamId: 'team-a',
      difficulty,
    });

  it.each([
    ['easy', 1, 2],
    ['medium', 2, 4],
    ['hard', 4, 6],
  ] as const)(
    'keeps %s inside %i–%i for every turn',
    (difficulty, min, max) => {
      // Exhaustive over a long race rather than a sample: a roll outside the range
      // would move a team somewhere the difficulty never promised.
      for (let turn = 0; turn < 500; turn += 1) {
        const rolled = marhalaMovementRoll(seed(turn, difficulty), difficulty);
        expect(rolled).toBeGreaterThanOrEqual(min);
        expect(rolled).toBeLessThanOrEqual(max);
        expect(Number.isInteger(rolled)).toBe(true);
      }
    },
  );

  it('reproduces the same roll for a replayed command', () => {
    // A lost acknowledgement must not move a team twice, nor a different distance
    // the second time.
    expect(marhalaMovementRoll(seed(3), 'hard')).toBe(
      marhalaMovementRoll(seed(3), 'hard'),
    );
  });

  it('gives consecutive turns independent rolls', () => {
    const rolls = Array.from({ length: 40 }, (_, turn) =>
      marhalaMovementRoll(seed(turn, 'hard'), 'hard'),
    );
    // Hard spans 4–6; a seed that collapsed would show one value throughout.
    expect(new Set(rolls).size).toBeGreaterThan(1);
  });

  it('uses the whole range over a race', () => {
    const seen = new Set<number>();
    for (let turn = 0; turn < 200; turn += 1) {
      seen.add(marhalaMovementRoll(seed(turn, 'medium'), 'medium'));
    }
    expect([...seen].sort()).toEqual([2, 3, 4]);
  });
});
