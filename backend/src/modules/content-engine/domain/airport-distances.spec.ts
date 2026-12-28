import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { airportDistanceFacts, distanceKm } from './airport-distances';
import { FAMOUS_AIRPORTS } from './famous-airports.data';

const airport = (code: string) =>
  FAMOUS_AIRPORTS.find((one) => one.code === code)!;

describe('distances between two cities', () => {
  // The four the design checked by hand.
  it.each([
    ['JFK', 10480],
    ['JED', 852],
    ['LHR', 4941],
    ['HND', 8688],
  ])('RUH to %s is %i km, within 1 km', (code, km) => {
    expect(
      Math.abs(distanceKm(airport('RUH'), airport(code)) - km),
    ).toBeLessThanOrEqual(1);
  });

  it('is the same both ways, and nothing from a city to itself', () => {
    expect(distanceKm(airport('JFK'), airport('RUH'))).toBe(
      distanceKm(airport('RUH'), airport('JFK')),
    );
    expect(distanceKm(airport('RUH'), airport('RUH'))).toBe(0);
  });

  it('gives each pair once, with a whole number and its source', () => {
    const facts = airportDistanceFacts();
    expect(facts.length).toBeGreaterThan(80);
    expect(new Set(facts.map(({ key }) => key)).size).toBe(facts.length);
    for (const fact of facts) {
      expect(Number.isInteger(fact.km)).toBe(true);
      expect(fact.km).toBeGreaterThanOrEqual(300);
      expect(fact.quote).toContain(String(fact.km));
    }
    const pairs = facts.map(({ from, to }) => [from, to].sort().join('|'));
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('lists no Israeli airport or city', () => {
    expect(FAMOUS_AIRPORTS.some(({ country }) => country === 'IL')).toBe(false);
    for (const { city, name } of FAMOUS_AIRPORTS)
      expect(mentionsIsrael(`${city} ${name}`)).toBe(false);
  });
});
