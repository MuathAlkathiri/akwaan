import {
  cardsFromImportFile,
  importSummary,
  chooseGold,
  compareStored,
  parseImportOptions,
} from './import-fc-cards';
import type { FcCardRecord } from '../modules/content-engine/domain/fc-card.policy';

const card = (
  id: string,
  edition: 'fc26' | 'fc27',
  position = 'ST',
): FcCardRecord => ({
  cardId: `${edition}:${id}`,
  edition,
  rarity: 'gold-rare',
  frameFile: `${edition}/items/${edition === 'fc26' ? 'gold-rare' : '1_3'}.png`,
  playerId: id,
  nationId: '18',
  leagueId: '53',
  clubId: '243',
  name: id,
  rating: 88,
  position,
  altPositions: [],
  stats: { pac: 90, sho: 80, pas: 80, dri: 80, def: 40, phy: 70 },
  playStyles: [{ key: 'quickstep', plus: true }],
  skillMoves: 4,
  weakFoot: 4,
  foot: 'R',
  source: `https://www.futwiz.com/${edition}/player/p/${id}`,
  readAt: '2026-12-03',
});

describe('FC card import plan', () => {
  it('defaults to a dry run for both editions and limits gold to 40', () => {
    expect(parseImportOptions([])).toEqual({
      editions: ['fc26', 'fc27'],
      goldLimit: 40,
      dryRun: true,
    });
    expect(
      parseImportOptions(['--edition=fc26', '--limit=2', '--apply']),
    ).toMatchObject({
      editions: ['fc26'],
      goldLimit: 2,
      dryRun: false,
    });
    expect(() => parseImportOptions(['--edition=fc25'])).toThrow();
  });

  it('selects from both editions and diversifies by position', () => {
    const selected = chooseGold(
      [
        card('1', 'fc26'),
        card('2', 'fc26', 'CB'),
        card('3', 'fc27'),
        card('4', 'fc27', 'CB'),
      ],
      4,
    );
    expect(selected).toHaveLength(4);
    expect(new Set(selected.map((item) => item.edition))).toEqual(
      new Set(['fc26', 'fc27']),
    );
    expect(new Set(selected.map((item) => item.position))).toEqual(
      new Set(['ST', 'CB']),
    );
  });

  it('raises changed frozen values while ignoring read timestamp', () => {
    const original = card('1', 'fc26');
    expect(compareStored(original)).toBe('new');
    expect(compareStored(original, { ...original, readAt: '2026-12-04' })).toBe(
      'same',
    );
    expect(compareStored(original, { ...original, rating: 89 })).toBe(
      'changed',
    );
  });

  it('reads an import file written as a bare array', () => {
    const one = card('1', 'fc27');
    expect(cardsFromImportFile(JSON.stringify([one]))).toEqual([one]);
  });

  it('reads an import file that wraps its cards with provenance', () => {
    // The Data role writes {edition, generated, note, cards, withheld} so the
    // batch carries where it came from and what was deliberately left out.
    const one = card('1', 'fc27');
    const wrapped = JSON.stringify({
      edition: 'fc27',
      generated: '2026-12-03',
      note: 'fut.gg-sourced (curl).',
      cards: [one],
      withheld: [{ cardId: 'fc27:9', reason: 'disputed rating' }],
    });
    expect(cardsFromImportFile(wrapped)).toEqual([one]);
  });

  it('refuses a file that carries no card list', () => {
    expect(() => cardsFromImportFile(JSON.stringify({ edition: 'fc27' }))).toThrow(
      'input file must contain an array',
    );
  });

  it('counts the cards this run could not re-read, so the gap is on the record', () => {
    const futwiz = card('1', 'fc27');
    const futGg = {
      ...card('2', 'fc27'),
      source: 'https://www.fut.gg/players/241667-aitana-bonmati/27-241667/',
    };

    expect(importSummary([futwiz, futGg], [])).toEqual({
      total: 2,
      gold: 2,
      icons: 0,
      unaudited: 1,
      blocked: [],
    });
  });
});
