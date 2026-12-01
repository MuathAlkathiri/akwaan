import {
  MATCH_LINEUPS,
  TEAM_FLAG_CODES,
  lineupNames,
  lineupShape,
} from './match-lineups';
import { WORLD_CUP_SQUADS } from './world-cup-squads';
import { FACE_SUBJECTS } from './player-faces';
import { findFlagDirectory } from '../country-flags';
import { existsSync } from 'fs';
import { join } from 'path';
import {
  SQUAD_EDITION_VARIANTS,
  composeSquadEdition,
  lineupSvg,
} from '../composed-football';

describe('the World Cup match lineups record', () => {
  it('records eleven starters for every match, goalkeeper first', () => {
    for (const lineup of MATCH_LINEUPS) {
      expect(lineupNames(lineup)).toHaveLength(11);
      expect(lineupShape(lineup)[0]).toBe(1);
      expect(lineupShape(lineup).every((size) => size > 0)).toBe(true);
      expect(new Set(lineupNames(lineup)).size).toBe(11);
    }
  });

  it('names no two lineups for the same year, team and round', () => {
    const keys = MATCH_LINEUPS.map(
      (lineup) => `${lineup.year}:${lineup.team}:${lineup.round}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('never draws the same eleven twice for one team in one edition', () => {
    const keys = MATCH_LINEUPS.map(
      (lineup) =>
        `${lineup.team}:${lineup.year}:${[...lineupNames(lineup)].sort().join('|')}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('cites an HTTPS match report for every lineup', () => {
    for (const lineup of MATCH_LINEUPS) {
      expect(lineup.source).toMatch(/^https:\/\//);
    }
  });

  it('retains both finalists except the two one-edition final sides', () => {
    const editions = Array.from({ length: 14 }, (_, i) => 1970 + i * 4);
    const finals = MATCH_LINEUPS.filter((lineup) => lineup.round === 'النهائي');
    expect(finals).toHaveLength(26);
    for (const year of editions) {
      const finalists = finals.filter((lineup) => lineup.year === year);
      if (year === 2010) {
        expect(finalists.map((lineup) => lineup.team)).toEqual(['هولندا']);
        continue;
      }
      if (year === 2018) {
        expect(finalists.map((lineup) => lineup.team)).toEqual(['فرنسا']);
        continue;
      }
      expect(finalists).toHaveLength(2);
      for (const lineup of finalists) {
        expect(
          finalists.some(
            (other) =>
              other.team === lineup.opponent && other.opponent === lineup.team,
          ),
        ).toBe(true);
      }
    }
  });

  it('never identifies an edition from the team flag and round alone', () => {
    const yearsByTeamAndRound = new Map<string, Set<number>>();
    for (const lineup of MATCH_LINEUPS) {
      const key = `${lineup.team}:${lineup.round}`;
      const years = yearsByTeamAndRound.get(key) ?? new Set<number>();
      years.add(lineup.year);
      yearsByTeamAndRound.set(key, years);
    }
    for (const years of yearsByTeamAndRound.values()) {
      expect(years.size).toBeGreaterThanOrEqual(2);
    }
  });

  it('uses only the short approved round labels', () => {
    const rounds = new Set([
      'النهائي',
      'نصف النهائي',
      'ربع النهائي',
      'دور الستة عشر',
      'دور المجموعات',
    ]);
    for (const lineup of MATCH_LINEUPS) {
      expect(rounds.has(lineup.round)).toBe(true);
    }
  });

  it('has at least two non-final editions for every team', () => {
    expect(MATCH_LINEUPS.length).toBeGreaterThanOrEqual(60);
    const teams = new Set(MATCH_LINEUPS.map((lineup) => lineup.team));
    for (const team of teams) {
      const years = new Set(
        MATCH_LINEUPS.filter(
          (lineup) => lineup.team === team && lineup.round !== 'النهائي',
        ).map((lineup) => lineup.year),
      );
      expect(years.size).toBeGreaterThanOrEqual(2);
    }
  });

  it('has a vendored flag for every team in the record', () => {
    const directory = findFlagDirectory();
    expect(directory).not.toBeNull();
    for (const team of new Set(MATCH_LINEUPS.map((lineup) => lineup.team))) {
      const code = TEAM_FLAG_CODES[team];
      expect(code).toBeDefined();
      expect(existsSync(join(directory!, `${code}.svg`))).toBe(true);
    }
  });

  /**
   * The two records, read against each other.
   *
   * `world-cup-squads.ts` holds the full squad each winner took, from the
   * tournament's own list. Where both files cover the same side in the same
   * year, a starter who is not in that squad means one of them has a name
   * wrong — which is the only way a hand-typed Arabic name gets caught.
   */
  it("starts nobody who was not in that edition's squad", () => {
    const missing: string[] = [];
    for (const lineup of MATCH_LINEUPS) {
      const squad = WORLD_CUP_SQUADS.find(
        (entry) => entry.year === lineup.year && entry.champion === lineup.team,
      );
      if (!squad) continue;
      for (const player of lineupNames(lineup)) {
        const recorded = squad.players.some(
          (entry) =>
            entry.ar === player ||
            (!entry.ar && entry.latin === lineup.latin?.[player]),
        );
        if (!recorded) {
          missing.push(`${lineup.year} ${lineup.team}: «${player}»`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('copies the Arabic spelling of every player shared with a squad record', () => {
    const squadArabicByLatin = new Map(
      WORLD_CUP_SQUADS.flatMap((squad) =>
        squad.players
          .filter((player) => player.ar)
          .map((player) => [player.latin, player.ar!] as const),
      ),
    );
    const mismatched: string[] = [];
    for (const lineup of MATCH_LINEUPS) {
      for (const name of lineupNames(lineup)) {
        const latin = lineup.latin?.[name];
        if (!latin) continue;
        const squadArabic = squadArabicByLatin.get(latin);
        if (squadArabic && squadArabic !== name) {
          mismatched.push(`${lineup.year} ${latin}: ${name} / ${squadArabic}`);
        }
      }
    }
    expect(mismatched).toEqual([]);
  });

  it('records a Latin spelling for all eleven starters in each new lineup', () => {
    const originalLineups = new Set([
      '2002:البرازيل',
      '1994:البرازيل',
      '2006:فرنسا',
    ]);
    for (const lineup of MATCH_LINEUPS) {
      if (originalLineups.has(`${lineup.year}:${lineup.team}`)) continue;
      expect(Object.keys(lineup.latin ?? {}).sort()).toEqual(
        [...lineupNames(lineup)].sort(),
      );
      expect(Object.values(lineup.latin ?? {}).every(Boolean)).toBe(true);
    }
  });

  /**
   * The guard for this file's own failure mode: the names are typed by hand,
   * and on 2026-11-30 four came out of a sibling file with a Latin letter
   * inside the Arabic. The composer's font draws Arabic; such a name reaches
   * a player as a broken word and nothing else in the pipeline looks at it.
   */
  it('writes every name in Arabic alone', () => {
    const broken: string[] = [];
    for (const lineup of MATCH_LINEUPS) {
      for (const name of lineupNames(lineup)) {
        if (!/^[ء-يٰٱ ]+$/.test(name)) {
          broken.push(`${lineup.year}: «${name}»`);
        }
      }
    }
    expect(broken).toEqual([]);
  });
});

/**
 * A face is searched for by its Latin name, so an eleven that has none can
 * never be drawn with faces — the badge falls back to names for good. Six of
 * France's 2006 eleven were in that state: only the winner's squad is on
 * record, and France lost that final (owner, 2026-12-01).
 */
it('knows a Latin spelling for every player on every lineup', () => {
  const missing: string[] = [];
  for (const lineup of MATCH_LINEUPS) {
    for (const name of lineupNames(lineup)) {
      const subject = FACE_SUBJECTS.find((entry) => entry.name === name);
      if (!subject?.latin)
        missing.push(`${lineup.year} ${lineup.team}: ${name}`);
    }
  }
  expect(missing).toEqual([]);
});

describe('the composed lineup card', () => {
  const seeds = Array.from({ length: 30 }, (_, i) => `spec:${i}`);

  it('draws the same card for the same seed', () => {
    const a = composeSquadEdition('spec:stable', 'edition');
    const b = composeSquadEdition('spec:stable', 'edition');
    expect(a?.svg).toBe(b?.svg);
    expect(a?.acceptedAnswers).toEqual(b?.acceptedAnswers);
  });

  it('draws a pitch with eleven players on it', () => {
    const item = composeSquadEdition('spec:count', 'edition');
    expect(item).not.toBeNull();
    // The pitch green: this card is a real lineup, so the pitch is honest.
    expect(item!.svg).toContain('#2F7D4F');
    expect(item!.svg.split('<circle').length - 1).toBeGreaterThanOrEqual(11);
  });

  // The round narrows nothing; the sides or the year would be the answer
  // printed on the picture.
  it('shows the round and never the year, the side or the opponent', () => {
    for (const seed of seeds) {
      for (const variant of SQUAD_EDITION_VARIANTS) {
        const item = composeSquadEdition(seed, variant);
        if (!item) continue;
        const [, year, team, opponent] = item.concept.split(':');
        expect(item.svg).not.toContain(year);
        expect(item.svg).not.toContain(team);
        expect(item.svg).not.toContain(opponent);
        const lineup = MATCH_LINEUPS.find(
          (entry) =>
            String(entry.year) === year &&
            entry.team === team &&
            entry.opponent === opponent,
        );
        expect(lineup).toBeDefined();
        expect(item.svg).toContain(lineup!.round);
      }
    }
  });

  it('asks one question, however the seed falls', () => {
    const prompts = new Set<string>();
    for (const seed of seeds) {
      for (const variant of SQUAD_EDITION_VARIANTS) {
        const item = composeSquadEdition(seed, variant);
        if (item) prompts.add(item.prompt);
      }
    }
    // Two wordings of it put the same eleven on the screen twice, once asking
    // for the year and once for the host (owner, 2026-12-01).
    expect([...prompts]).toEqual(['هذي التشكيلة من أي مونديال؟']);
  });

  it('answers with the edition the eleven really played in', () => {
    for (const seed of seeds) {
      const item = composeSquadEdition(seed, 'edition');
      if (!item) continue;
      const [, year] = item.concept.split(':');
      expect(item.acceptedAnswers[0]).toBe(year);
    }
  });

  it("takes the host's name for the edition, where it is not a giveaway", () => {
    const seen = new Set<string>();
    for (let ordinal = 0; ordinal < MATCH_LINEUPS.length; ordinal++) {
      const item = composeSquadEdition('spec:walk', 'edition', undefined, {
        seed: 'spec:walk',
        ordinal,
      });
      if (!item) continue;
      const [, year, team, , round] = item.concept.split(':');
      const lineup = MATCH_LINEUPS.find(
        (entry) =>
          String(entry.year) === year &&
          entry.team === team &&
          entry.round === round,
      )!;
      seen.add(`${year}:${team}:${round}`);
      if (lineup.singleHost && lineup.host !== lineup.team) {
        // «أمريكا» and «1994» are one answer said two ways; marking the first
        // wrong is what sent the owner looking.
        expect(item.acceptedAnswers).toEqual([year, lineup.host]);
      } else {
        // A co-hosted edition has no single country to name; a side that
        // played at home is named by its own eleven.
        expect(item.acceptedAnswers).toEqual([year]);
      }
    }
    // The host reading no longer narrows which matches can be asked about.
    expect(seen.size).toBe(MATCH_LINEUPS.length);
  });

  /**
   * The badge holds a face when one is on hand, and the clip is the thing to
   * get wrong: a clip path resolves in the coordinate system of the element
   * that references it, so a circle written beside the scale shrinks with the
   * picture and the badge renders empty — which is exactly how the flags
   * first came out.
   */
  it('draws a face inside the badge, clipped to the circle', () => {
    const faces = Array.from(
      { length: 11 },
      (_, i) => `https://example.test/${i}.jpg`,
    );
    const svg = lineupSvg({
      shape: [1, 4, 4, 2],
      kind: 'names',
      labels: Array.from({ length: 11 }, (_, i) => `لاعب ${i}`),
      faces,
    });
    expect(svg.split('<image').length - 1).toBe(11);
    expect(svg.split('clipPath').length - 1).toBe(22);
    // The clip is referenced by the image, never by the scaled group.
    expect(svg).toMatch(/<image[^>]*clip-path="url\(#p\d+-clip\)"/);
  });

  it('leaves every badge blank when the faces are not all there', () => {
    const svg = lineupSvg({
      shape: [1, 4, 4, 2],
      kind: 'names',
      labels: Array.from({ length: 11 }, (_, i) => `لاعب ${i}`),
    });
    expect(svg).not.toContain('<image');
  });

  it('carries no year in the prompt, because the pitch is the question', () => {
    for (const variant of SQUAD_EDITION_VARIANTS) {
      const item = composeSquadEdition('spec:prompt', variant);
      expect(item!.prompt).not.toMatch(/[0-9٠-٩]/);
    }
  });
});
