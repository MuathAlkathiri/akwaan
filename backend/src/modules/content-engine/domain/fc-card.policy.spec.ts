import {
  FC_CARD_ERROR,
  fcCardProblems,
  isFcCardRecord,
  type FcCardRecord,
} from './fc-card.policy';

const gold: FcCardRecord = {
  cardId: 'fc26:120722',
  edition: 'fc26',
  rarity: 'gold-rare',
  frameFile: 'fc26/items/gold-rare.png',
  playerId: '151226691',
  nationId: '18',
  leagueId: '53',
  clubId: '243',
  name: 'Mbappe',
  rating: 92,
  position: 'ST',
  altPositions: ['LW'],
  stats: { pac: 97, sho: 92, pas: 81, dri: 93, def: 30, phy: 77 },
  playStyles: [{ key: 'quickstep', plus: true }],
  skillMoves: 5,
  weakFoot: 4,
  foot: 'R',
  source: 'https://www.futwiz.com/fc26/player/x/120722',
  readAt: '2026-12-03',
};

describe('FC card policy', () => {
  it('accepts the two edition-specific gold frames and both Icon frames', () => {
    expect(isFcCardRecord(gold)).toBe(true);
    expect(
      isFcCardRecord({
        ...gold,
        cardId: 'fc27:120722',
        edition: 'fc27',
        frameFile: 'fc27/items/1_3.png',
      }),
    ).toBe(true);
    for (const edition of ['fc26', 'fc27'] as const) {
      expect(
        isFcCardRecord({
          ...gold,
          cardId: `${edition}:120722`,
          edition,
          rarity: 'icon',
          frameFile: `${edition}/items/12.png`,
        }),
      ).toBe(true);
    }
  });

  it('rejects goalkeepers before checking their incompatible stats', () => {
    expect(fcCardProblems({ ...gold, position: 'GK', stats: {} })).toEqual([
      FC_CARD_ERROR.GOALKEEPER_OUT_OF_SCOPE,
    ]);
  });

  it('requires six valid outfield stats and bounded rating and stars', () => {
    expect(
      fcCardProblems({
        ...gold,
        stats: { pac: 90, sho: 80, pas: 70, dri: 60, def: 50 },
      }),
    ).toContain(FC_CARD_ERROR.STATS_SHAPE_INVALID);
    for (const rating of [0, 100])
      expect(fcCardProblems({ ...gold, rating })).toContain(
        FC_CARD_ERROR.RATING_OUT_OF_RANGE,
      );
    for (const weakFoot of [0, 6])
      expect(fcCardProblems({ ...gold, weakFoot })).toContain(
        FC_CARD_ERROR.RATING_OUT_OF_RANGE,
      );
  });

  it('accepts a card that carries no PlayStyle+ at all', () => {
    // An EA card face shows PlayStyle+ icons only, and most base Gold cards
    // have none. An empty list is a fact about the card, not a missing field.
    expect(fcCardProblems({ ...gold, playStyles: [] })).toEqual([]);
  });

  it('still requires the playStyles field itself', () => {
    const { playStyles: _omitted, ...without } = gold;
    expect(fcCardProblems(without)).toContain(FC_CARD_ERROR.FIELD_MISSING);
    expect(fcCardProblems({ ...gold, playStyles: 'quickstep' })).toContain(
      FC_CARD_ERROR.FIELD_MISSING,
    );
  });

  it('blocks mismatched or unresolved frames', () => {
    expect(
      fcCardProblems({ ...gold, frameFile: 'fc26/items/1_3.png' }),
    ).toContain(FC_CARD_ERROR.FRAME_UNRESOLVED);
    expect(fcCardProblems({ ...gold, rarity: 'icon' })).toContain(
      FC_CARD_ERROR.FRAME_UNRESOLVED,
    );
    expect(fcCardProblems({ ...gold, position: 'X' })).toContain(
      FC_CARD_ERROR.POSITION_INVALID,
    );
  });

  it('rejects pre-FC24 playstyles', () => {
    expect(fcCardProblems({ ...gold, edition: 'fc23' })).toContain(
      FC_CARD_ERROR.PLAYSTYLES_BEFORE_FC24,
    );
  });
});
