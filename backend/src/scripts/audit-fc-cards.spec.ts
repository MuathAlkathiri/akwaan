import {
  auditDifferences,
  auditFcCards,
  isAuditableSource,
  readRenderedPlayerPage,
} from './audit-fc-cards';
import type { FcCardRecord } from '../modules/content-engine/domain/fc-card.policy';

const source = 'https://www.futwiz.com/fc27/player/pele/111559';
const html = `
  <img class="fc25-card__art" src="https://cdn.futwiz.com/assets/img/fc27/items/12.png?v=1">
  <img src="https://cdn.futwiz.com/assets/img/fc27/faces/237067.png">
  <div class="fc25-card__rating">95</div><div class="fc25-card__position">CAM</div>
  <div class="fc25-card__name">Pele</div>
  <div class="fc25-card__extra-positions"><div class="fc25-card__position-tag">ST</div></div>
  <div class="fc25-card__attribute-value">93</div><div class="fc25-card__attribute-value">94</div>
  <div class="fc25-card__attribute-value">91</div><div class="fc25-card__attribute-value">94</div>
  <div class="fc25-card__attribute-value">58</div><div class="fc25-card__attribute-value">74</div>
  <div class="fc25-card__skill-moves"><span>5</span><svg></svg><span>4</span></div>
  <div class="fc25-card__foot"><span>Right</span></div>
  <img src="https://cdn.futwiz.com/assets/img/fc27/flags/54.png">
  <img src="https://cdn.futwiz.com/assets/img/fc27/leagues/2118.png">
  <img src="https://cdn.futwiz.com/assets/img/fc27/badges/112658.png">
  <img src="https://cdn.futwiz.com/assets/img/fc25/playstyles/finesseshot-plus.png">
  <img src="https://cdn.futwiz.com/assets/img/fc25/playstyles/quickstep.png">
`;
const expected: FcCardRecord = {
  cardId: 'fc27:111559',
  edition: 'fc27',
  rarity: 'icon',
  frameFile: 'fc27/items/12.png',
  playerId: '237067',
  nationId: '54',
  leagueId: '2118',
  clubId: '112658',
  name: 'Pele',
  rating: 95,
  position: 'CAM',
  altPositions: ['ST'],
  stats: { pac: 93, sho: 94, pas: 91, dri: 94, def: 58, phy: 74 },
  playStyles: [
    { key: 'quickstep', plus: false },
    { key: 'finesseshot', plus: true },
  ],
  skillMoves: 5,
  weakFoot: 4,
  foot: 'R',
  source,
  readAt: '2026-12-03',
};

describe('FC card independent page audit', () => {
  it('reads rendered page fields without using the Flight player object', () => {
    expect(
      auditDifferences(
        expected,
        readRenderedPlayerPage(html, source, expected.readAt),
      ),
    ).toEqual([]);
  });

  it('reports each mismatch and never repairs the batch', async () => {
    const reader = {
      playerPage: jest.fn().mockResolvedValue(html.replace('>95<', '>94<')),
    };
    const before = JSON.stringify(expected);
    const differences = await auditFcCards([expected], reader);
    expect(differences).toHaveLength(1);
    expect(differences[0]).toContain('rating');
    expect(JSON.stringify(expected)).toBe(before);
  });

  it('knows which sources this audit can actually re-read', () => {
    // The audit fetches the page and parses futwiz markup. A fut.gg URL is
    // rejected by the reader and would not parse even if it were fetched.
    expect(isAuditableSource(source)).toBe(true);
    expect(
      isAuditableSource(
        'https://www.fut.gg/players/241667-aitana-bonmati/27-241667/',
      ),
    ).toBe(false);
  });

  it('leaves a card it cannot re-read alone instead of calling it a mismatch', async () => {
    const futGg: FcCardRecord = {
      ...expected,
      cardId: 'fc27:241667',
      source: 'https://www.fut.gg/players/241667-aitana-bonmati/27-241667/',
    };
    const reader = { playerPage: jest.fn() };

    const differences = await auditFcCards([futGg], reader);

    expect(differences).toEqual([]);
    expect(reader.playerPage).not.toHaveBeenCalled();
  });
});
