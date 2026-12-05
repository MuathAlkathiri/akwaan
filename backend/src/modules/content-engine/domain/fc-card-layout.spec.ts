import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FC_PILLS,
  FC_BADGE_ROW,
  FC_CARD_BOX,
  FC_FACE,
  FC_STAT_COLUMNS,
  FC_TYPOGRAPHY,
  isFcMaskSlot,
} from './fc-card-layout';

const SPEC = resolve(
  __dirname,
  '../../../../../docs/content/fc-cards/fc_layout_spec.json',
);

interface Spec {
  version: number;
  box: { w: number; h: number };
  typography: Record<
    string,
    { sizeFrac: number; x?: number; y: number; w: number }
  > & {
    statColumnX: number[];
  };
  geometry: {
    face: { x: number; y: number; w: number };
    badgeRow: { y: number; centresX: number[] };
  };
}

describe('FC card layout constants', () => {
  const spec = JSON.parse(readFileSync(SPEC, 'utf8')) as Spec;

  // The spec file is where each number is justified with the CSS rule it came
  // from; these constants are what the composer actually draws with. If they
  // drift, the drawing stops matching its own documentation.
  it('matches the box in the spec file', () => {
    expect(FC_CARD_BOX.w).toBe(spec.box.w);
    expect(FC_CARD_BOX.h).toBe(spec.box.h);
  });

  it('matches the typography in the spec file', () => {
    const pairs: Array<[keyof typeof FC_TYPOGRAPHY, string]> = [
      ['rating', 'rating'],
      ['position', 'position'],
      ['name', 'name'],
      ['statLabel', 'statLabels'],
      ['statValue', 'statValues'],
    ];
    for (const [ours, theirs] of pairs) {
      expect(FC_TYPOGRAPHY[ours].sizeFrac).toBeCloseTo(
        spec.typography[theirs].sizeFrac,
        6,
      );
      expect(FC_TYPOGRAPHY[ours].y).toBeCloseTo(spec.typography[theirs].y, 6);
      expect(FC_TYPOGRAPHY[ours].w).toBeCloseTo(spec.typography[theirs].w, 6);
    }
    expect([...FC_STAT_COLUMNS]).toEqual(spec.typography.statColumnX);
  });

  it('matches the measured face and badge row', () => {
    expect(FC_FACE.x).toBeCloseTo(spec.geometry.face.x, 6);
    expect(FC_FACE.y).toBeCloseTo(spec.geometry.face.y, 6);
    expect(FC_FACE.w).toBeCloseTo(spec.geometry.face.w, 6);
    expect(FC_BADGE_ROW.y).toBeCloseTo(spec.geometry.badgeRow.y, 6);
    expect([...FC_BADGE_ROW.centresX]).toEqual(spec.geometry.badgeRow.centresX);
  });

  it('keeps the six stat columns ordered left to right', () => {
    const sorted = [...FC_STAT_COLUMNS].sort((a, b) => a - b);
    expect([...FC_STAT_COLUMNS]).toEqual(sorted);
    expect(FC_STAT_COLUMNS).toHaveLength(6);
  });

  it('knows which slots a question may hide', () => {
    expect(isFcMaskSlot('face')).toBe(true);
    expect(isFcMaskSlot('pac')).toBe(true);
    expect(isFcMaskSlot('frame')).toBe(false);
  });

  it('keeps every drawn element inside the card', () => {
    // Measured from futwiz's card DOM: nothing on an FC card overhangs its
    // edge. This fails if a box is ever nudged past one, which would be
    // silently cropped by the canvas.
    for (const box of Object.values(FC_PILLS)) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w).toBeLessThanOrEqual(1);
      expect(box.y + box.h).toBeLessThanOrEqual(1);
    }
  });
});
