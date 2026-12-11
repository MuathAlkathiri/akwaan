import {
  ODD_PIECE_DEFAULT_MAX_MASK_AREA_RATIO,
  oddPieceMaxMaskAreaRatio,
} from './odd-piece-mask-cap';

describe('oddPieceMaxMaskAreaRatio', () => {
  it('uses the part cap when there is no share estimate', () => {
    expect(oddPieceMaxMaskAreaRatio({ partIdentity: 'front-grille' })).toBe(
      0.15,
    );
    expect(oddPieceMaxMaskAreaRatio({ partIdentity: 'wheel-rim' })).toBe(0.25);
  });

  it('keeps the old cap for parts without their own entry', () => {
    expect(oddPieceMaxMaskAreaRatio({ partIdentity: 'steering-wheel' })).toBe(
      ODD_PIECE_DEFAULT_MAX_MASK_AREA_RATIO,
    );
  });

  it('tightens to three times the estimated part share', () => {
    expect(
      oddPieceMaxMaskAreaRatio({
        partIdentity: 'front-grille',
        partFrameShare: 0.04,
      }),
    ).toBeCloseTo(0.12);
  });

  it('never goes below the floor for a tiny estimate', () => {
    expect(
      oddPieceMaxMaskAreaRatio({
        partIdentity: 'taillights-pair',
        partFrameShare: 0.005,
      }),
    ).toBe(0.06);
  });

  it('never goes above the part cap for a large estimate', () => {
    expect(
      oddPieceMaxMaskAreaRatio({
        partIdentity: 'headlights-pair',
        partFrameShare: 0.2,
      }),
    ).toBe(0.12);
  });
});
