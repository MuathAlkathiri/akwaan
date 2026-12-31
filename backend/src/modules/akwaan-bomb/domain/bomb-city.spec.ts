import { bombCity } from './bomb-city';

describe('the city a phone may name', () => {
  it('is one of the list, or nothing', () => {
    expect(bombCity('riyadh')).toBe('riyadh');
    expect(bombCity('makkah')).toBeUndefined();
    expect(bombCity('madinah')).toBeUndefined();
    expect(bombCity('<b>')).toBeUndefined();
    expect(bombCity(undefined)).toBeUndefined();
  });
});
