import {
  QASSA_ATHAR_ROUND_COUNT,
  formatQassaAtharNumber,
  qassaAtharNearLookalikes,
  validateQassaAtharDataset,
} from './qassa-athar-clues';
import { QASSA_ATHAR_DATASET } from './qassa-athar-dataset';

/** The six Scopes of the Animals World (proposed D-137). */
const SCOPES = ['savanna', 'jungle', 'marine', 'birds', 'desert', 'venomous'];

describe('the قصّ الأثر dataset', () => {
  it('declares six columns, weight and length as numbers', () => {
    expect(
      QASSA_ATHAR_DATASET.columns.map((column) => [
        column.key,
        column.kind,
        column.unit,
      ]),
    ).toEqual([
      ['class', 'categorical', undefined],
      ['diet', 'categorical', undefined],
      ['habitat', 'categorical', undefined],
      ['weightKg', 'numeric', 'kg'],
      ['legs', 'numeric', 'count'],
      ['lengthCm', 'numeric', 'cm'],
    ]);
  });

  it('passes every check the game makes, against the six Scopes', () => {
    // No twins, one known Scope each, every value of its column's type, no
    // name or alternative name shared, no two numbers that print alike.
    expect(
      validateQassaAtharDataset(QASSA_ATHAR_DATASET, { scopeIds: SCOPES }),
    ).toEqual([]);
  });

  it('holds 72 animals, and enough in every Scope to play it alone', () => {
    expect(QASSA_ATHAR_DATASET.animals).toHaveLength(72);
    for (const scope of SCOPES) {
      const pool = QASSA_ATHAR_DATASET.animals.filter(
        (animal) => animal.scopeId === scope,
      );
      expect(pool.length).toBeGreaterThanOrEqual(QASSA_ATHAR_ROUND_COUNT * 3);
    }
  });

  it('has no pair the table can barely tell apart', () => {
    expect(qassaAtharNearLookalikes(QASSA_ATHAR_DATASET)).toEqual([]);
  });

  it('writes the smallest and the largest animal readably', () => {
    const weights = QASSA_ATHAR_DATASET.animals.map(
      (animal) => animal.values.weightKg as number,
    );
    expect(formatQassaAtharNumber(Math.min(...weights), 'kg')).toBe('1.8 جرام');
    expect(formatQassaAtharNumber(Math.max(...weights), 'kg')).toBe('190 طن');
  });
});
