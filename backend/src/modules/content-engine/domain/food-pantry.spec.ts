import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { LA_TAHRIQHA_STAPLE_KEYS } from '../../world-content/domain/world-content.constants';
import {
  foodPantryKeys,
  foodPantryProblems,
  readFoodPantry,
  type FoodPantryFile,
} from './food-pantry';

const staples = LA_TAHRIQHA_STAPLE_KEYS.map((key) => ({
  canonicalKey: key,
  forms: [key],
}));
const pantry = (extra: FoodPantryFile['entries'] = []): FoodPantryFile => ({
  version: 1,
  entries: [...staples, ...extra],
});

describe('the Food pantry file', () => {
  it('accepts staples plus ordinary entries', () => {
    const file = pantry([
      { canonicalKey: normalizeAnswer('رز'), forms: ['رز', 'أرز'] },
    ]);
    expect(foodPantryProblems(file)).toEqual([]);
    expect(foodPantryKeys(file).has(normalizeAnswer('رز'))).toBe(true);
  });

  it('refuses a wrong version', () => {
    expect(
      foodPantryProblems({ ...pantry(), version: 2 } as never).join(),
    ).toMatch(/version/);
  });

  it('refuses a canonical key that is not normalized or not one of its forms', () => {
    expect(
      foodPantryProblems(pantry([{ canonicalKey: 'أرز', forms: ['أرز'] }]))
        .length,
    ).toBeGreaterThan(0);
    expect(
      foodPantryProblems(pantry([{ canonicalKey: 'رز', forms: ['عدس'] }]))
        .length,
    ).toBeGreaterThan(0);
  });

  it('refuses a duplicate canonical key', () => {
    const file = pantry([
      { canonicalKey: 'رز', forms: ['رز'] },
      { canonicalKey: 'رز', forms: ['رز', 'ارز'] },
    ]);
    expect(foodPantryProblems(file).join()).toMatch(/duplicate canonicalKey/);
  });

  it('refuses a normalized form shared by two entries', () => {
    const file = pantry([
      { canonicalKey: 'رز', forms: ['رز', 'ارز'] },
      { canonicalKey: 'عدس', forms: ['عدس', 'أرز'] },
    ]);
    expect(foodPantryProblems(file).join()).toMatch(/shared by entries/);
  });

  it('refuses a pantry missing a staple', () => {
    const file: FoodPantryFile = { version: 1, entries: staples.slice(1) };
    expect(foodPantryProblems(file).join()).toMatch(/staple/);
  });

  it('reads malformed input as an empty pantry', () => {
    expect(readFoodPantry(null).entries).toEqual([]);
    expect(readFoodPantry({ version: 2, entries: [{}] }).entries).toEqual([]);
    expect(readFoodPantry({ version: 1, entries: [{}, 3] }).entries).toEqual(
      [],
    );
  });
});
