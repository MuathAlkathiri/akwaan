import {
  qassaAtharLookalikes,
  validateQassaAtharDataset,
} from './qassa-athar-clues';
import { QASSA_ATHAR_DATASET } from './qassa-athar-dataset';

describe('the قصّ الأثر animal list', () => {
  it('is playable: every animal has one value per column from the closed lists', () => {
    expect(validateQassaAtharDataset(QASSA_ATHAR_DATASET)).toEqual([]);
  });

  it('is the 27 animals the owner approved', () => {
    expect(QASSA_ATHAR_DATASET.animals).toHaveLength(27);
  });

  it('has exactly the three lookalike pairs that were accepted', () => {
    // A new pair here means two animals the table cannot tell apart were
    // added; that needs the owner's eye, not a longer list in this test.
    const pairs = qassaAtharLookalikes(QASSA_ATHAR_DATASET)
      .map((group) => [...group].sort().join(' + '))
      .sort();
    expect(pairs).toEqual([
      'bluefin-tuna + tiger-shark',
      'desert-hedgehog + sand-cat',
      'giant-manta-ray + whale-shark',
    ]);
  });

  it('keeps the size bands smallest first', () => {
    expect(QASSA_ATHAR_DATASET.sizeBands.map((band) => band.id)).toEqual([
      'small',
      'medium',
      'large',
      'huge',
    ]);
  });
});
