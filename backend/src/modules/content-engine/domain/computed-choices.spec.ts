import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { airportRoutes, toCity, wrongTrips } from './airport-routes';
import {
  CALLING_CODE_GROUPS,
  callingCodeFacts,
  wrongCallers,
} from './calling-codes';
import { planetWeights } from './planet-weights';

const unique = (values: readonly unknown[]) =>
  expect(new Set(values).size).toBe(values.length);

describe('two airport codes read as a trip', () => {
  const routes = airportRoutes();

  it('gives each trip once, and none that names Israel', () => {
    expect(routes.length).toBeGreaterThan(80);
    unique(routes.map(({ key }) => key));
    unique(routes.map(({ trip }) => trip));
    for (const { trip, quote } of routes)
      expect(mentionsIsrael(`${trip} ${quote}`)).toBe(false);
  });

  it('writes the city after «ل» as people do', () => {
    expect(toCity('الرياض')).toBe('للرياض');
    expect(toCity('جدة')).toBe('لجدة');
  });

  it('offers two origins by two destinations, so one code is not enough', () => {
    for (const { key, trip } of routes) {
      const [sameFrom, sameTo, neither] = wrongTrips(key).map(
        ({ value }) => value,
      );
      unique([trip, sameFrom, sameTo, neither]);
      const from = (value: string) => value.slice(0, value.lastIndexOf(' ل'));
      const to = (value: string) => value.slice(value.lastIndexOf(' ل'));
      expect(from(sameFrom)).toBe(from(trip));
      expect(to(sameTo)).toBe(to(trip));
      expect(from(neither)).toBe(from(sameTo));
      expect(to(neither)).toBe(to(sameFrom));
    }
  });
});

describe('country calling codes', () => {
  it('no code belongs to two countries', () => {
    const codes = CALLING_CODE_GROUPS.flatMap((group) => Object.values(group));
    unique(codes);
    expect(codes).not.toContain('1');
    expect(codes).not.toContain('7');
    expect(codes).not.toContain('972');
  });

  it('asks each country both ways, beside countries of its own group', () => {
    const facts = callingCodeFacts();
    unique(facts.map(({ key }) => key));
    for (const { key, value } of facts) {
      const wrong = wrongCallers(key).map((one) => one.value);
      expect(wrong.length).toBeGreaterThanOrEqual(3);
      unique([value, ...wrong]);
      expect(mentionsIsrael([value, ...wrong].join(' '))).toBe(false);
    }
  });
});

describe('a weight on another planet', () => {
  it('is the weight here times NASA’s gravity ratio', () => {
    const facts = planetWeights();
    unique(facts.map(({ key }) => key));
    const value = (key: string) => facts.find((one) => one.key === key)?.value;
    expect(value('moon-weight-100')).toBe(17);
    expect(value('mars-weight-100')).toBe(38);
    expect(value('jupiter-weight-100')).toBe(236);
    // Lighter there, so you lift more.
    expect(value('moon-lift-40')).toBe(241);
    expect(facts.some(({ body }) => body === 'زحل')).toBe(false);
  });
});
