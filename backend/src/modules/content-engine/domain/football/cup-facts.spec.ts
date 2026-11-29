import { CUP_FACT_FAMILIES, CUP_FACT_VARIANTS, composeCupFact } from './cup-facts';
import { CHAMPIONS_LEAGUE, UEFA_SUPER_CUP } from './cup-finals';
import { AWARD_FACT_FAMILIES, composeAwardFact } from './award-facts';
import { BALLON_DOR } from './award-years';

const CL = 'champions-league';
const USC = 'uefa-super-cup';

describe('questions composed from a cup record', () => {
  it('builds the same question for the same seed, and declines elsewhere', () => {
    for (const family of CUP_FACT_FAMILIES) {
      expect(composeCupFact(family, 's', CL)).toEqual(composeCupFact(family, 's', CL));
      expect(composeCupFact(family, 's', 'premier-league')).toBeUndefined();
    }
  });

  it('calls a final by the name the cup carried that year', () => {
    // The Champions League name began in 1992-93; before it, the European Cup.
    const names = new Set<string>();
    for (let i = 0; i < 400; i += 1) {
      const item = composeCupFact('winner-by-edition', `n:${i}`, CL);
      if (item) names.add(item.prompt);
    }
    const early = [...names].filter((p) => /\b199[012]\b/.test(p));
    expect(early.length).toBeGreaterThan(0);
    for (const prompt of early) expect(prompt).toContain('كأس أوروبا');
    for (const prompt of [...names].filter((p) => /\b20\d\d\b/.test(p))) {
      expect(prompt).toContain('أبطال أوروبا');
    }
  });

  it('never asks a two-legged year for a scoreline', () => {
    // 1990-1997 Super Cups have no single score, and no aggregate is guessed.
    const twoLegged = UEFA_SUPER_CUP.finals
      .filter((final) => !final.score)
      .map((final) => final.edition);
    expect(twoLegged.length).toBeGreaterThan(0);
    for (let i = 0; i < 400; i += 1) {
      const item = composeCupFact('final-scoreline', `s:${i}`, USC);
      if (!item) continue;
      expect(twoLegged.some((year) => item.prompt.includes(year))).toBe(false);
    }
  });

  it('asks the shootout only where there was one', () => {
    const withPens = new Set(
      CHAMPIONS_LEAGUE.finals.filter((f) => f.shootout).map((f) => f.edition),
    );
    for (let i = 0; i < 300; i += 1) {
      const item = composeCupFact('final-shootout', `p:${i}`, CL);
      if (!item) continue;
      expect([...withPens].some((year) => item.prompt.includes(year))).toBe(true);
    }
  });

  it('takes every wrong option from the record itself', () => {
    const known = new Set<string>();
    for (const final of CHAMPIONS_LEAGUE.finals) {
      known.add(final.winner);
      known.add(final.opponent);
      if (final.score) known.add(final.score);
      if (final.shootout) known.add(final.shootout);
      if (final.venue) known.add(final.venue);
      if (final.city) known.add(final.city);
    }
    for (let i = 0; i < 200; i += 1) {
      for (const family of CUP_FACT_FAMILIES) {
        const item = composeCupFact(family, `w:${i}`, CL);
        for (const option of item?.options ?? []) {
          expect(known.has(option.label)).toBe(true);
        }
      }
    }
  });

  it('asks the ground or the city by its variant, never both at once', () => {
    expect(composeCupFact('final-venue', 'v', CL, 'city')!.prompt).toContain('مدينة');
    expect(composeCupFact('final-venue', 'v', CL, 'stadium')!.prompt).toContain('ملعب');
  });

  it('honours every variant it is given', () => {
    for (const family of CUP_FACT_FAMILIES) {
      for (const variant of CUP_FACT_VARIANTS[family]) {
        expect(composeCupFact(family, 'v', CL, variant)?.variantKey).toBe(variant);
      }
    }
  });
});

describe('questions composed from an award record', () => {
  it('never asks a year the award was not given', () => {
    // 2020 had no Ballon d'Or.
    expect(BALLON_DOR.years.some((year) => year.year === 2020)).toBe(false);
    for (let i = 0; i < 400; i += 1) {
      for (const family of AWARD_FACT_FAMILIES) {
        const item = composeAwardFact(family, `y:${i}`, 'football-legends');
        expect(item?.prompt.includes('2020') ?? false).toBe(false);
      }
    }
  });

  it('asks the player or his club, from the record either way', () => {
    const players = new Set(BALLON_DOR.years.map((y) => y.player));
    const clubs = new Set(BALLON_DOR.years.map((y) => y.club));
    for (let i = 0; i < 200; i += 1) {
      const who = composeAwardFact('ballon-dor', `a:${i}`, 'football-legends');
      for (const option of who?.options ?? []) expect(players.has(option.label)).toBe(true);
      const where = composeAwardFact('ballon-dor-club', `b:${i}`, 'football-legends');
      for (const option of where?.options ?? []) expect(clubs.has(option.label)).toBe(true);
    }
  });

  it('picks a year its winner had already won at another club, for after-move', () => {
    const item = composeAwardFact('ballon-dor-club', 'm', 'football-legends', 'after-move')!;
    const year = BALLON_DOR.years.find((y) => item.concept.endsWith(String(y.year)))!;
    const earlier = BALLON_DOR.years.filter(
      (y) => y.player === year.player && y.year < year.year,
    );
    expect(earlier.length).toBeGreaterThan(0);
    expect(earlier.some((y) => y.club !== year.club)).toBe(true);
  });
});

describe('a cup with few shootouts', () => {
  it('still offers four options, all of them real shootout scores', () => {
    // The Super Cup records three distinct shootout scores in all, so the
    // pool widens to every European final recorded here.
    const real = new Set(
      [CHAMPIONS_LEAGUE, UEFA_SUPER_CUP]
        .flatMap((cup) => cup.finals.map((final) => final.shootout))
        .filter(Boolean),
    );
    let built = 0;
    for (let i = 0; i < 300; i += 1) {
      const item = composeCupFact('final-shootout', `g:${i}`, USC);
      if (!item) continue;
      built += 1;
      expect(item.options).toHaveLength(4);
      for (const option of item.options) expect(real.has(option.label)).toBe(true);
    }
    expect(built).toBeGreaterThan(0);
  });
});
