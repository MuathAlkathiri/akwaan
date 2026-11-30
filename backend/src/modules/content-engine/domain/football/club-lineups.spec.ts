import {
  CLUB_LINEUPS,
  ClubLineup,
  clubLineupProblems,
  drawableClubLineups,
} from './club-lineups';
import { composeLineupFlags } from '../composed-football';
import { findFlagDirectory } from '../country-flags';
import { existsSync } from 'fs';
import { join } from 'path';

const seeds = Array.from({ length: 20 }, (_, i) => `spec:${i}`);

describe('club elevens, by nationality', () => {
  it('holds nothing it cannot draw', () => {
    for (const lineup of CLUB_LINEUPS) {
      expect(clubLineupProblems(lineup)).toEqual([]);
    }
  });

  /**
   * A flag code with no file renders an empty circle, and an empty circle on
   * a pitch is a question with a hole in it. The files are vendored, so this
   * is checkable rather than hopeful.
   */
  it('names only flags this repository actually carries', () => {
    const directory = findFlagDirectory();
    expect(directory).not.toBeNull();
    for (const lineup of CLUB_LINEUPS) {
      for (const country of lineup.countries) {
        expect(existsSync(join(directory!, `${country}.svg`))).toBe(true);
      }
    }
  });

  it('carries a source and a read date for every eleven', () => {
    for (const lineup of CLUB_LINEUPS) {
      expect(lineup.source).toMatch(/^https:\/\//);
      expect(lineup.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('never prints the answer on the card', () => {
    for (const lineup of CLUB_LINEUPS) {
      expect(lineup.occasion).not.toContain(lineup.club);
    }
  });
});

/**
 * The bar is the owner's, 2026-11-30: the eleven need not be varied, because a
 * club's foreigners are where the recognition lives. Nine of one country and
 * two of another is a card. Eleven of one is not — there is no contrast to
 * read. An earlier version of this file demanded five countries and a
 * singleton, which would have refused most of the clubs the family exists for.
 */
describe('only an eleven of one nationality is refused', () => {
  const base = CLUB_LINEUPS[0];
  const withCountries = (countries: string[]): ClubLineup => ({
    ...base,
    countries,
    bands: [1, 4, 3, 1, 2],
  });

  it('accepts nine of one country and two of another', () => {
    expect(
      clubLineupProblems(
        withCountries([
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'br',
          'pt',
        ]),
      ),
    ).toEqual([]);
  });

  it('accepts ten of one country and one of another', () => {
    expect(
      clubLineupProblems(
        withCountries([
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'sa',
          'br',
        ]),
      ),
    ).toEqual([]);
  });

  it('refuses eleven of one nationality', () => {
    const problems = clubLineupProblems(
      withCountries([
        'it',
        'it',
        'it',
        'it',
        'it',
        'it',
        'it',
        'it',
        'it',
        'it',
        'it',
      ]),
    );
    expect(problems.join(' ')).toContain('eleven of one nationality');
  });

  it('refuses bands that do not hold eleven', () => {
    // [1, 4, 4, 2] sums to eleven and is a perfectly good shape — the rule is
    // about the total, not the number of bands.
    expect(clubLineupProblems({ ...base, bands: [1, 4, 4, 2] })).toEqual([]);
    const problems = clubLineupProblems({ ...base, bands: [1, 4, 4, 1] });
    expect(problems.join(' ')).toContain('bands hold 10 of 11');
  });

  it('refuses a code with no flag', () => {
    const problems = clubLineupProblems(
      withCountries([
        'br',
        'br',
        'nl',
        'it',
        'it',
        'it',
        'it',
        'nl',
        'br',
        'ua',
        'XX',
      ]),
    );
    expect(problems.join(' ')).toContain('not a flag code');
  });

  it('keeps a refused eleven out of what can be drawn', () => {
    const scopes = new Set(CLUB_LINEUPS.map((lineup) => lineup.scopeKey));
    for (const scopeKey of scopes) {
      for (const lineup of drawableClubLineups(scopeKey)) {
        expect(clubLineupProblems(lineup)).toEqual([]);
      }
    }
  });
});

describe('the card it draws', () => {
  it('asks for the club and accepts only it', () => {
    for (const seed of seeds) {
      const item = composeLineupFlags(seed, 'champions-league')!;
      expect(item).not.toBeNull();
      expect(item.acceptedAnswers).toHaveLength(1);
      const lineup = CLUB_LINEUPS.find(
        (candidate) => candidate.club === item.acceptedAnswers[0],
      );
      expect(lineup).toBeDefined();
      // Eleven flags drawn, and the title names the occasion, never the club.
      expect((item.svg.match(/<g clip-path/g) ?? []).length).toBe(11);
      expect(item.svg).not.toContain(lineup!.club);
    }
  });

  it('declines a Scope it holds no eleven for', () => {
    expect(composeLineupFlags('seed', 'premier-league')).toBeNull();
    expect(composeLineupFlags('seed', undefined)).toBeNull();
  });

  it('states what it claims, in the order the picture draws', () => {
    const item = composeLineupFlags('seed:claim', 'champions-league')!;
    const lineup = CLUB_LINEUPS.find(
      (c) => c.club === item.acceptedAnswers[0],
    )!;
    expect(item.factualClaim).toContain(lineup.countries.join('، '));
    expect(item.factualClaim).toContain(lineup.club);
  });

  it('draws the same card for the same seed', () => {
    const first = composeLineupFlags('seed:same', 'champions-league')!;
    const second = composeLineupFlags('seed:same', 'champions-league')!;
    expect(second.svg).toBe(first.svg);
    expect(second.acceptedAnswers).toEqual(first.acceptedAnswers);
  });
});
