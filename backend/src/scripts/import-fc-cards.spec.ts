import {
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
});
