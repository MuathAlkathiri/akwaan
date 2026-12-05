import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FC_EDITIONS,
  FC_RARITIES,
  fcCardProblems,
  isFcCardRecord,
} from './fc-card.policy';

const DATASET = resolve(
  __dirname,
  '../../../../../docs/content/fc-cards/fc_cards.json',
);

interface Dataset {
  count: number;
  cards: unknown[];
}

describe('committed FC card dataset', () => {
  const data = JSON.parse(readFileSync(DATASET, 'utf8')) as Dataset;

  it('matches its own declared count', () => {
    expect(data.cards).toHaveLength(data.count);
    expect(data.count).toBeGreaterThan(0);
  });

  it('passes the card policy with no problems', () => {
    const failures = data.cards
      .map((card, index) => ({ index, problems: fcCardProblems(card) }))
      .filter(({ problems }) => problems.length > 0);
    expect(failures).toEqual([]);
    for (const card of data.cards) {
      expect(isFcCardRecord(card)).toBe(true);
    }
  });

  it('carries only in-scope editions and rarities, and no goalkeepers', () => {
    for (const card of data.cards as Array<Record<string, unknown>>) {
      expect(FC_EDITIONS).toContain(card.edition);
      expect(FC_RARITIES).toContain(card.rarity);
      expect(card.position).not.toBe('GK');
    }
  });

  it('names a frame file per edition rather than deriving one', () => {
    // D-114 trap: FC26 frames are named, FC27 frames are numbered.
    for (const card of data.cards as Array<Record<string, string>>) {
      expect(card.frameFile.startsWith(`${card.edition}/items/`)).toBe(true);
    }
    const fc26 = (data.cards as Array<Record<string, string>>).filter(
      (c) => c.edition === 'fc26' && c.rarity === 'gold-rare',
    );
    const fc27 = (data.cards as Array<Record<string, string>>).filter(
      (c) => c.edition === 'fc27' && c.rarity === 'gold-rare',
    );
    for (const c of fc26) expect(c.frameFile).toBe('fc26/items/gold-rare.png');
    for (const c of fc27) expect(c.frameFile).toBe('fc27/items/1_3.png');
  });

  it('gives every card a unique id', () => {
    const ids = (data.cards as Array<{ cardId: string }>).map((c) => c.cardId);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
