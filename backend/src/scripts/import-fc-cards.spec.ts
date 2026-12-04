import {
  chooseGold,
  compareStored,
  parseImportOptions,
  readCardFile,
  validateFileCards,
} from './import-fc-cards';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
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

  it('takes a file source that needs no futwiz page', () => {
    expect(
      parseImportOptions(['--source=futgg', '--file=x.json', '--edition=fc27']),
    ).toMatchObject({ source: 'futgg', file: 'x.json', editions: ['fc27'] });
    expect(() => parseImportOptions(['--source=futgg'])).toThrow(/--file/);
    expect(() => parseImportOptions(['--source=web', '--file=x'])).toThrow();
    expect(() =>
      parseImportOptions(['--source=recorded', '--file=other.json']),
    ).toThrow(/fc_cards\.json/);
  });

  it('reads a bare array or an object holding cards', () => {
    expect(readCardFile('[1,2]')).toEqual([1, 2]);
    expect(readCardFile('{"cards":[1]}')).toEqual([1]);
    expect(() => readCardFile('{"x":1}')).toThrow();
  });

  it('checks fut.gg cards against the contract and their own page, and withholds the rest', () => {
    const good = {
      ...card('241667', 'fc27', 'CM'),
      fullName: 'Aitana Bonmatí',
      source: 'https://www.fut.gg/players/241667-aitana-bonmati/27-241667/',
      layerPaths: { frame: 'fc27/items/1_3.png' },
    };
    const keeper = {
      ...card('9', 'fc27'),
      position: 'GK',
      source: 'https://www.fut.gg/players/9/27-9/',
    };
    const wrongPage = {
      ...card('7', 'fc27'),
      source: 'https://www.fut.gg/players/8/27-8/',
    };
    const futwizSourced = card('6', 'fc27');
    const out = validateFileCards(
      [good, keeper, wrongPage, futwizSourced, good],
      'futgg',
      ['fc27'],
    );
    expect(out.cards).toHaveLength(1);
    expect(out.cards[0]).not.toHaveProperty('layerPaths');
    expect(out.cards[0].fullName).toBe('Aitana Bonmatí');
    expect(out.withheld).toEqual([
      'fc27:9: FC_CARD_GOALKEEPER_OUT_OF_SCOPE',
      'fc27:7: SOURCE_NOT_ITS_FUTGG_PAGE',
      'fc27:6: SOURCE_NOT_ITS_FUTGG_PAGE',
      'fc27:241667: DUPLICATE_CARD',
    ]);
  });

  const DATA = resolve(
    __dirname,
    '../../../content-sources/video-games/fifa/fc27-gold-rare-import.json',
  );
  (existsSync(DATA) ? it : it.skip)(
    "accepts every one of Data's 157 import-ready fut.gg cards",
    () => {
      const out = validateFileCards(
        readCardFile(readFileSync(DATA, 'utf8')),
        'futgg',
        ['fc27'],
      );
      expect(out.withheld).toEqual([]);
      expect(out.cards).toHaveLength(157);
      expect(out.cards.every((c) => c.rarity === 'gold-rare')).toBe(true);
    },
  );
});
