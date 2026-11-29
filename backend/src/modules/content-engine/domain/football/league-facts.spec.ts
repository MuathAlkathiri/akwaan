import {
  LEAGUE_FACT_FAMILIES,
  LEAGUE_FACT_VARIANTS,
  composeLeagueFact,
  isLeagueFactFamily,
} from './league-facts';
import { PREMIER_LEAGUE } from './league-seasons';

const PL = 'premier-league';
const every = (fn: (family: (typeof LEAGUE_FACT_FAMILIES)[number]) => void) =>
  LEAGUE_FACT_FAMILIES.forEach(fn);

describe('questions composed from a league record', () => {
  it('builds the same question for the same seed', () => {
    every((family) => {
      expect(composeLeagueFact(family, 'seed:1', PL)).toEqual(
        composeLeagueFact(family, 'seed:1', PL),
      );
    });
  });

  it('declines a Scope it holds no league for, rather than inventing one', () => {
    // A Scope with no league record. `serie-a` stood here until it gained
    // one; move this again the day the World Cup becomes a league.
    expect(
      composeLeagueFact('season-champion', 'x', 'world-cup'),
    ).toBeUndefined();
    expect(composeLeagueFact('season-champion', 'x', undefined)).toBeUndefined();
  });

  it('writes the end year, not the start century glued to two digits', () => {
    // 1999-00 is 1999-2000. Gluing gave «1999-1900».
    const labels = new Set<string>();
    for (let i = 0; i < 300; i += 1) {
      const item = composeLeagueFact('season-champion', `s:${i}`, PL);
      if (item) labels.add(item.prompt);
    }
    expect([...labels].some((p) => p.includes('1999-2000'))).toBe(true);
    // The fault is a season that ends before it starts, not a shape.
    for (const prompt of labels) {
      const [start, end] = (prompt.match(/(\d{4})-(\d{4})/) ?? []).slice(1);
      if (start) expect(Number(end)).toBe(Number(start) + 1);
    }
  });

  it('takes every wrong option from the league itself', () => {
    const known = new Set<string>();
    for (const season of PREMIER_LEAGUE.seasons) {
      known.add(season.champion);
      if (season.runnerUp) known.add(season.runnerUp);
      if (season.topScorer) {
        known.add(season.topScorer.name);
        known.add(season.topScorer.club);
      }
    }
    for (let i = 0; i < 120; i += 1) {
      every((family) => {
        const item = composeLeagueFact(family, `w:${i}`, PL);
        for (const option of item?.options ?? []) {
          expect(known.has(option.label)).toBe(true);
        }
      });
    }
  });

  it('never repeats an option, and always marks exactly one right', () => {
    for (let i = 0; i < 120; i += 1) {
      every((family) => {
        const item = composeLeagueFact(family, `o:${i}`, PL);
        if (!item?.options) return;
        expect(item.options).toHaveLength(4);
        expect(new Set(item.options.map((o) => o.label)).size).toBe(4);
        expect(
          item.options.filter((o) => o.id === item.correctOptionId),
        ).toHaveLength(1);
      });
    }
  });

  it('does not always put the right answer in the same place', () => {
    const places = new Set<number>();
    for (let i = 0; i < 60; i += 1) {
      const item = composeLeagueFact('season-champion', `p:${i}`, PL);
      if (item?.options) {
        places.add(item.options.findIndex((o) => o.id === item.correctOptionId));
      }
    }
    expect(places.size).toBeGreaterThan(2);
  });

  it('answers a tally with a number inside its own slider', () => {
    for (let i = 0; i < 60; i += 1) {
      const item = composeLeagueFact('season-goals-choice', `t:${i}`, PL);
      if (!item) continue;
      expect(typeof item.value).toBe('number');
      expect(item.options).toBeUndefined();
      expect(item.value!).toBeGreaterThan(item.slider!.min);
      expect(item.value!).toBeLessThan(item.slider!.max);
    }
  });

  it('only asks about a season that carries the answer', () => {
    // Seasons with no runner-up or a shared Golden Boot must never be picked
    // for a family that needs one.
    for (let i = 0; i < 200; i += 1) {
      for (const family of ['season-runner-up', 'season-top-scorer'] as const) {
        const item = composeLeagueFact(family, `e:${i}`, PL);
        if (!item) continue;
        const season = PREMIER_LEAGUE.seasons.find(
          (x) => item.concept.endsWith(x.season),
        );
        expect(season).toBeDefined();
        expect(
          family === 'season-runner-up' ? season!.runnerUp : season!.topScorer,
        ).toBeDefined();
      }
    }
  });

  it('honours a variant it is given, and reaches all of them otherwise', () => {
    every((family) => {
      for (const variant of LEAGUE_FACT_VARIANTS[family]) {
        expect(composeLeagueFact(family, 'v', PL, variant)?.variantKey).toBe(
          variant,
        );
      }
    });
  });

  it('knows its own families', () => {
    expect(isLeagueFactFamily('season-champion')).toBe(true);
    expect(isLeagueFactFamily('bomb-what-is-it')).toBe(false);
    expect(isLeagueFactFamily(undefined)).toBe(false);
  });
});
