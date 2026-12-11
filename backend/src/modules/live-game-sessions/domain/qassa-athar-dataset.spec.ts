import {
  QASSA_ATHAR_ROUND_COUNT,
  qassaAtharNearLookalikes,
  validateQassaAtharDataset,
} from './qassa-athar-clues';
import {
  QASSA_ATHAR_ANIMALS_FILE_COLUMNS,
  QASSA_ATHAR_DATASET,
} from './qassa-athar-dataset';

/**
 * The six Scopes of the Animals World (proposed D-137). «حيوانات البر» (`wild`)
 * replaced the savanna (owner, 2026-12-11).
 */
const SCOPES = ['wild', 'jungle', 'marine', 'birds', 'desert', 'venomous'];

describe('the خمّن المخفي dataset', () => {
  it('declares five columns, weight as a number', () => {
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
    ]);
  });

  it('reads its animals from a file that names the same columns', () => {
    expect([...QASSA_ATHAR_ANIMALS_FILE_COLUMNS]).toEqual(
      QASSA_ATHAR_DATASET.columns.map((column) => column.key),
    );
  });

  it('passes every check the game makes, against the six Scopes', () => {
    // No twins, one known Scope each, every value of its column's type, no
    // name or alternative name shared, no two numbers that print alike.
    expect(
      validateQassaAtharDataset(QASSA_ATHAR_DATASET, { scopeIds: SCOPES }),
    ).toEqual([]);
  });

  it('holds enough animals in every Scope to play it alone', () => {
    for (const scope of SCOPES) {
      const pool = QASSA_ATHAR_DATASET.animals.filter(
        (animal) => animal.scopeId === scope,
      );
      expect(pool.length).toBeGreaterThanOrEqual(QASSA_ATHAR_ROUND_COUNT * 3);
    }
  });

  it('names the sea invertebrates and the locust in the class column', () => {
    const vocabulary = QASSA_ATHAR_DATASET.columns.find(
      (column) => column.key === 'class',
    )?.vocabulary;
    expect(vocabulary).toEqual(
      expect.arrayContaining([
        { id: 'invertebrate', labelAr: 'لافقاريات' },
        { id: 'insect', labelAr: 'حشرات' },
      ]),
    );
    const classOf = (id: string) =>
      QASSA_ATHAR_DATASET.animals.find((animal) => animal.id === id)?.values
        .class;
    expect(classOf('common-octopus')).toBe('invertebrate');
    expect(classOf('desert-locust')).toBe('insect');
  });

  it('leaves out the picture answers no weight sets apart (2026-12-12)', () => {
    // The desert scorpion would read like the venomous one in every column;
    // the seahorse has no usable weight. Both stay picture answers only.
    const ids = QASSA_ATHAR_DATASET.animals.map((animal) => animal.id);
    expect(ids).not.toContain('arabian-fat-tailed-scorpion');
    expect(ids).not.toContain('seahorse');
  });

  it('has no pair the table can barely tell apart', () => {
    expect(qassaAtharNearLookalikes(QASSA_ATHAR_DATASET)).toEqual([]);
  });
});
