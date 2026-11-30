import { MATCH_LINEUPS, lineupNames, lineupShape } from './match-lineups';
import { WORLD_CUP_SQUADS, drawablePlayers } from './world-cup-squads';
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
      expect(new Set(lineupNames(lineup)).size).toBe(11);
    }
  });

  it('names no two matches the same', () => {
    const keys = MATCH_LINEUPS.map(
      (lineup) => `${lineup.year}:${lineup.team}:${lineup.round}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('cites a source for every match', () => {
    for (const lineup of MATCH_LINEUPS) {
      expect(lineup.source).toMatch(/^https?:\/\//);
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
      const named = new Set(drawablePlayers(squad));
      for (const player of lineupNames(lineup)) {
        if (!named.has(player)) {
          missing.push(`${lineup.year} ${lineup.team}: «${player}»`);
        }
      }
    }
    expect(missing).toEqual([]);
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

describe('the composed lineup card', () => {
  const seeds = Array.from({ length: 30 }, (_, i) => `spec:${i}`);

  it('draws the same card for the same seed', () => {
    const a = composeSquadEdition('spec:stable', 'edition-year');
    const b = composeSquadEdition('spec:stable', 'edition-year');
    expect(a?.svg).toBe(b?.svg);
    expect(a?.acceptedAnswers).toEqual(b?.acceptedAnswers);
  });

  it('draws a pitch with eleven players on it', () => {
    const item = composeSquadEdition('spec:count', 'edition-year');
    expect(item).not.toBeNull();
    // The pitch green: this card is a real lineup, so the pitch is honest.
    expect(item!.svg).toContain('#1F6B3A');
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

  it('answers with the edition the eleven really played in', () => {
    for (const seed of seeds) {
      const item = composeSquadEdition(seed, 'edition-year');
      if (!item) continue;
      const [, year] = item.concept.split(':');
      expect(item.acceptedAnswers).toEqual([year]);
    }
  });

  it('keeps the host question off the matches it cannot ask it of', () => {
    for (const seed of seeds) {
      const item = composeSquadEdition(seed, 'host-country');
      if (!item) continue;
      const [, year, team] = item.concept.split(':');
      const lineup = MATCH_LINEUPS.find(
        (entry) => String(entry.year) === year && entry.team === team,
      )!;
      // A co-hosted edition has no single country; a side that hosted is
      // answerable from the names alone.
      expect(lineup.singleHost).toBe(true);
      expect(lineup.host).not.toBe(lineup.team);
      expect(item.acceptedAnswers).toEqual([lineup.host]);
    }
  });

  /**
   * The badge holds a face when one is on hand, and the clip is the thing to
   * get wrong: a clip path resolves in the coordinate system of the element
   * that references it, so a circle written beside the scale shrinks with the
   * picture and the badge renders empty — which is exactly how the flags
   * first came out.
   */
  it('draws a face inside the badge, clipped to the circle', () => {
    const faces = Array.from({ length: 11 }, (_, i) => `https://example.test/${i}.jpg`);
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
