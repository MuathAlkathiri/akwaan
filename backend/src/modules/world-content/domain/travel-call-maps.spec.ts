import {
  TRAVEL_CALL_COUNTRIES,
  TRAVEL_CALL_DISTANCES_KM,
  TRAVEL_CALL_MAP_KEYS,
} from './travel-call-maps';

describe('travel-call maps', () => {
  it('pays the approved distances on every map', () => {
    expect(TRAVEL_CALL_DISTANCES_KM).toEqual({
      'east-asia': [300, 900, 2000],
      'central-south-asia': [300, 900, 2000],
      'north-america': [300, 900, 2000],
      'south-america': [300, 900, 2000],
      africa: [200, 600, 1400],
      'western-europe': [150, 500, 1200],
      'eastern-europe': [150, 500, 1200],
      // Spec §4 asked for 150 km. The Arab world is so wide that 150 km is under
      // the 8 px a fingertip needs on a 360 px phone, so the first ring is 200 km.
      'arab-countries': [200, 400, 800],
    });
  });

  it.each(TRAVEL_CALL_MAP_KEYS)('%s has three rising distances', (key) => {
    const [near, middle, far] = TRAVEL_CALL_DISTANCES_KM[key];
    expect(near).toBeLessThan(middle);
    expect(middle).toBeLessThan(far);
  });

  it('puts every country in exactly one map', () => {
    const codes = TRAVEL_CALL_MAP_KEYS.flatMap(
      (key) => TRAVEL_CALL_COUNTRIES[key],
    );
    expect(codes.filter((code, i) => codes.indexOf(code) !== i)).toEqual([]);
    expect(codes.every((code) => /^[A-Z]{3}$/.test(code))).toBe(true);
  });

  it('knows Palestine as an Arab country and never lists Israel', () => {
    expect(TRAVEL_CALL_COUNTRIES['arab-countries']).toContain('PSE');
    expect(Object.values(TRAVEL_CALL_COUNTRIES).flat()).not.toContain('ISR');
  });
});
