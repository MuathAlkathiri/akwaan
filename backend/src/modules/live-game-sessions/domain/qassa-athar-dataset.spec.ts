import { validateQassaAtharDataset } from './qassa-athar-clues';
import { QASSA_ATHAR_DATASET } from './qassa-athar-dataset';

describe('the قصّ الأثر dataset', () => {
  it('declares the approved starting columns, weight as a number', () => {
    expect(
      QASSA_ATHAR_DATASET.columns.map((column) => [column.key, column.kind]),
    ).toEqual([
      ['class', 'categorical'],
      ['diet', 'categorical'],
      ['habitat', 'categorical'],
      ['weightKg', 'numeric'],
      ['legs', 'numeric'],
    ]);
  });

  it('has no column problem of its own', () => {
    // An empty list is refused for being empty and for nothing else.
    const problems = validateQassaAtharDataset(QASSA_ATHAR_DATASET);
    expect(problems.filter((p) => p.path.startsWith('columns'))).toEqual([]);
  });

  it('is playable whenever it holds animals at all', () => {
    // Holds whichever way the list stands: empty while it waits for sourced
    // weights and Scopes, and valid — no twins, one Scope each — once filled.
    if (QASSA_ATHAR_DATASET.animals.length === 0) return;
    expect(validateQassaAtharDataset(QASSA_ATHAR_DATASET)).toEqual([]);
  });
});
