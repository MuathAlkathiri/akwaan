import { discoverySearches } from './discovery-searches';
import type { FactRecipe } from './fact-recipe';

const recipe = {
  oldestYear: 2023,
  search: {
    discover: [{ q: 'ترندات {year}', language: 'ar' }],
    discoverMonthly: [
      { q: 'ترندات {month} {year}', language: 'ar' },
      { q: 'trends {month} {year}', language: 'en' },
    ],
  },
} as unknown as FactRecipe;
const searches = (now: string, year?: number) =>
  discoverySearches(recipe, { year, now: new Date(now) }).map(({ q }) => q);

describe('the searches that find a recipe’s subjects', () => {
  it('starts with this month, and puts one yearly search after each month', () => {
    const made = searches('2026-03-05T00:00:00Z');
    expect(made.slice(0, 4)).toEqual([
      'ترندات مارس 2026',
      'trends March 2026',
      'ترندات 2026',
      'ترندات فبراير 2026',
    ]);
    expect(made).toHaveLength(1 + 3 * 2 + 1 + 12 * 2 + 2);
    expect(made.slice(-3)).toEqual([
      'trends January 2025',
      'ترندات 2024',
      'ترندات 2023',
    ]);
  });

  it('never searches a month that has not come', () => {
    expect(
      searches('2026-03-05T00:00:00Z').filter((q) =>
        /أبريل 2026|April 2026/.test(q),
      ),
    ).toEqual([]);
  });

  it('one asked year has its months only when it is this one or the last', () => {
    expect(searches('2026-03-05T00:00:00Z', 2025)).toHaveLength(1 + 24);
    expect(searches('2026-03-05T00:00:00Z', 2024)).toEqual(['ترندات 2024']);
  });
});
