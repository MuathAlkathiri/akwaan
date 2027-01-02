import { QASSA_ATHAR_COLUMNS } from '../../live-game-sessions/domain/qassa-athar-columns';
import { qassaAtharFactualClaims } from './qassa-athar-authoring';
import {
  isTypicalWeightClaim,
  statesNearWeight,
  weightsIn,
} from './typical-weight';

describe('a typical weight beside what a source says', () => {
  it('knows the weight claim the engine writes, and no other', () => {
    for (const weightKg of [0.03, 9, 450, 5000]) {
      const claims = qassaAtharFactualClaims(
        { nameAr: 'الدب القطبي', nameEn: 'Polar bear' },
        {
          variant: 'qassa-athar-animal',
          animalId: 'polar-bear',
          values: {
            class: 'mammal',
            diet: 'carnivore',
            habitat: 'polar',
            weightKg,
            legs: 4,
          },
        },
      );
      expect(claims.map(isTypicalWeightClaim)).toEqual(
        QASSA_ATHAR_COLUMNS.map((column) => column.key === 'weightKg'),
      );
    }
  });

  it.each([
    ['Adults weigh 130 to 200 kg (290–440 lb).', 150],
    ['They typically weigh between 290 and 440 pounds.', 150],
    ['An average adult is 380 kg – 720 kg.', 500],
    ['Males weigh 1,200 lb on average', 500],
    ['يتراوح وزنه بين ١٣٠ و٢٠٠ كيلوغرام', 150],
    ['يزن من 0.3 إلى 0.7 طن', 500],
    ['weighs 25 to 40 grams', 0.03],
    // Just outside the range is still about the same animal.
    ['Adults weigh 4 to 8 kg.', 9],
  ])('«%s» agrees with %d kg', (text, kg) => {
    expect(statesNearWeight(text, kg)).toBe(true);
  });

  it.each([
    ['Adults weigh 130 to 200 kg.', 400],
    ['Adults weigh 300 to 600 kg.', 60],
    ['It lives 15 to 20 years and is 150 cm tall.', 150],
    ['Found in 150 places.', 150],
    ['', 150],
  ])('«%s» does not agree with %d kg', (text, kg) => {
    expect(statesNearWeight(text, kg)).toBe(false);
  });

  it('takes the unit of a range from its end', () => {
    expect(weightsIn('4–9 kg')).toEqual([{ low: 4, high: 9 }]);
  });
});
