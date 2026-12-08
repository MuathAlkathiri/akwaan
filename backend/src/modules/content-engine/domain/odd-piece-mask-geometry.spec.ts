import {
  pointInNormalizedPolygon,
  validateHotspotTolerance,
  validateNormalizedPolygon,
} from '../../world-content/domain/odd-piece-hotspot.geometry';
import {
  BinaryMask2D,
  extractNormalizedPolygonFromMask,
  validateOddPiecePostEdit,
} from './odd-piece-mask-geometry';
import {
  compositeMaskedEditRgba,
  RgbaImage,
} from './pixel-lock-compositor';

function createBlankMask(width: number, height: number): BinaryMask2D {
  return { width, height, data: new Uint8Array(width * height) };
}

function fillRect(
  mask: BinaryMask2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): void {
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      mask.data[y * mask.width + x] = 1;
    }
  }
}

function fillCircle(
  mask: BinaryMask2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  const r2 = radius * radius;
  for (let y = 0; y < mask.height; y += 1) {
    for (let x = 0; x < mask.width; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        mask.data[y * mask.width + x] = 1;
      }
    }
  }
}

function makeSolidImage(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): RgbaImage {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = a;
  }
  return { width, height, data };
}

describe('odd-piece-mask-geometry', () => {
  describe('extractNormalizedPolygonFromMask', () => {
    it('extracts a 4-point normalized rectangle passing validateNormalizedPolygon', () => {
      const mask = createBlankMask(100, 100);
      fillRect(mask, 20, 30, 50, 70); // 30x40 = 1200 px -> 12%

      const result = extractNormalizedPolygonFromMask(mask);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.areaRatio).toBeCloseTo(0.12, 4);
      expect(result.polygon).toHaveLength(4);
      expect(validateNormalizedPolygon(result.polygon)).toEqual([]);
      expect(validateHotspotTolerance(result.defaultTolerance)).toEqual([]);

      expect(pointInNormalizedPolygon({ x: 0.35, y: 0.5 }, result.polygon)).toBe(
        true,
      );
      expect(pointInNormalizedPolygon({ x: 0.1, y: 0.1 }, result.polygon)).toBe(
        false,
      );
    });

    it('extracts a simplified valid polygon for a circular mask within maxPoints', () => {
      const mask = createBlankMask(120, 120);
      fillCircle(mask, 60, 60, 22); // ~1520 px -> ~10.5%

      const result = extractNormalizedPolygonFromMask(mask, { maxPoints: 12 });
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.polygon.length).toBeGreaterThanOrEqual(4);
      expect(result.polygon.length).toBeLessThanOrEqual(12);
      expect(validateNormalizedPolygon(result.polygon)).toEqual([]);

      expect(pointInNormalizedPolygon({ x: 0.5, y: 0.5 }, result.polygon)).toBe(
        true,
      );
      expect(pointInNormalizedPolygon({ x: 0.05, y: 0.05 }, result.polygon)).toBe(
        false,
      );
    });

    it('returns the second instance of a paired part as a second answer area', () => {
      const mask = createBlankMask(100, 100);
      fillRect(mask, 10, 40, 30, 60); // left lamp (largest)
      fillRect(mask, 70, 42, 88, 58); // right lamp
      const result = extractNormalizedPolygonFromMask(mask);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(pointInNormalizedPolygon({ x: 0.2, y: 0.5 }, result.polygon)).toBe(true);
      expect(result.secondaryPolygon).toBeDefined();
      expect(validateNormalizedPolygon(result.secondaryPolygon)).toEqual([]);
      expect(
        pointInNormalizedPolygon({ x: 0.79, y: 0.5 }, result.secondaryPolygon!),
      ).toBe(true);
    });

    it('ignores a second blob too small to be the other instance', () => {
      const mask = createBlankMask(100, 100);
      fillRect(mask, 10, 40, 30, 60);
      fillRect(mask, 80, 80, 84, 84);
      const result = extractNormalizedPolygonFromMask(mask);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.secondaryPolygon).toBeUndefined();
    });

    it('preserves concave L-shape geometry and passes validateNormalizedPolygon', () => {
      const mask = createBlankMask(100, 100);
      // Vertical bar: x in [20..35), y in [20..70)
      fillRect(mask, 20, 20, 35, 70);
      // Horizontal bar: x in [20..70), y in [55..70)
      fillRect(mask, 20, 55, 70, 70);

      const result = extractNormalizedPolygonFromMask(mask);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.polygon.length).toBe(6);
      expect(validateNormalizedPolygon(result.polygon)).toEqual([]);

      // Inside vertical arm
      expect(pointInNormalizedPolygon({ x: 0.27, y: 0.35 }, result.polygon)).toBe(
        true,
      );
      // Inside horizontal arm
      expect(pointInNormalizedPolygon({ x: 0.55, y: 0.62 }, result.polygon)).toBe(
        true,
      );
      // Inside the concave cutout (outside the L-shape)
      expect(pointInNormalizedPolygon({ x: 0.55, y: 0.35 }, result.polygon)).toBe(
        false,
      );
    });

    it('ignores stray noise pixels and extracts only the largest connected component', () => {
      const mask = createBlankMask(100, 100);
      fillRect(mask, 30, 30, 60, 50); // 600 px -> 6%
      // Stray noise clusters at opposite corners
      fillRect(mask, 2, 2, 4, 4);
      fillRect(mask, 95, 95, 98, 98);

      const result = extractNormalizedPolygonFromMask(mask);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.areaRatio).toBeCloseTo(0.06, 4);
      expect(validateNormalizedPolygon(result.polygon)).toEqual([]);
      // Polygon must not stretch to the stray corner noise
      expect(pointInNormalizedPolygon({ x: 0.03, y: 0.03 }, result.polygon)).toBe(
        false,
      );
      expect(pointInNormalizedPolygon({ x: 0.96, y: 0.96 }, result.polygon)).toBe(
        false,
      );
      expect(pointInNormalizedPolygon({ x: 0.45, y: 0.4 }, result.polygon)).toBe(
        true,
      );
    });

    it('rejects masks that are empty, too small, or too large', () => {
      const empty = createBlankMask(100, 100);
      const emptyRes = extractNormalizedPolygonFromMask(empty);
      expect(emptyRes.ok).toBe(false);
      if (!emptyRes.ok) expect(emptyRes.code).toBe('MASK_EMPTY');

      const tiny = createBlankMask(100, 100);
      fillRect(tiny, 10, 10, 15, 15); // 25 / 10000 = 0.25% < 1%
      const tinyRes = extractNormalizedPolygonFromMask(tiny);
      expect(tinyRes.ok).toBe(false);
      if (!tinyRes.ok) expect(tinyRes.code).toBe('MASK_AREA_TOO_SMALL');

      const huge = createBlankMask(100, 100);
      fillRect(huge, 10, 10, 90, 90); // 6400 / 10000 = 64% > 45%
      const hugeRes = extractNormalizedPolygonFromMask(huge);
      expect(hugeRes.ok).toBe(false);
      if (!hugeRes.ok) expect(hugeRes.code).toBe('MASK_AREA_TOO_LARGE');
    });
  });

  describe('validateOddPiecePostEdit', () => {
    it('passes when composited via pixel-lock compositor with visible inside edit', () => {
      const width = 80;
      const height = 80;
      const original = makeSolidImage(width, height, 40, 50, 60);
      const rawEdit = makeSolidImage(width, height, 180, 90, 200);
      const mask = createBlankMask(width, height);
      fillRect(mask, 20, 20, 50, 50); // 900 / 6400 = 14.06%

      const composited = compositeMaskedEditRgba(original, rawEdit, mask, {
        featherRadiusPx: 3,
      });
      const extracted = extractNormalizedPolygonFromMask(mask);
      expect(extracted.ok).toBe(true);
      if (!extracted.ok) return;

      const report = validateOddPiecePostEdit({
        original,
        edited: composited,
        mask,
        polygon: extracted.polygon,
        tolerance: extracted.defaultTolerance,
        featherRadiusPx: 3,
      });

      expect(report.passed).toBe(true);
      expect(report.issues).toEqual([]);
      expect(report.metrics.outsideMeanDelta).toBe(0);
      expect(report.metrics.insideMeanDelta).toBeGreaterThan(50);
      expect(report.metrics.maskAreaRatio).toBeCloseTo(900 / 6400, 4);
    });

    it('fails with INSUFFICIENT_INSIDE_EDIT when the edited image is unchanged', () => {
      const width = 60;
      const height = 60;
      const original = makeSolidImage(width, height, 100, 100, 100);
      const unchanged = makeSolidImage(width, height, 100, 100, 100);
      const mask = createBlankMask(width, height);
      fillRect(mask, 15, 15, 35, 35);

      const extracted = extractNormalizedPolygonFromMask(mask);
      expect(extracted.ok).toBe(true);
      if (!extracted.ok) return;

      const report = validateOddPiecePostEdit({
        original,
        edited: unchanged,
        mask,
        polygon: extracted.polygon,
        tolerance: extracted.defaultTolerance,
      });

      expect(report.passed).toBe(false);
      expect(report.issues.some((i) => i.code === 'INSUFFICIENT_INSIDE_EDIT')).toBe(
        true,
      );
      expect(report.metrics.insideMeanDelta).toBe(0);
    });

    it('fails with OUTSIDE_MASK_DRIFT when pixels outside the dilated mask are altered', () => {
      const width = 60;
      const height = 60;
      const original = makeSolidImage(width, height, 50, 50, 50);
      // Global drift across the entire image (as happens without pixel-lock)
      const leaked = makeSolidImage(width, height, 70, 70, 70);
      const mask = createBlankMask(width, height);
      fillRect(mask, 20, 20, 40, 40);

      const extracted = extractNormalizedPolygonFromMask(mask);
      expect(extracted.ok).toBe(true);
      if (!extracted.ok) return;

      const report = validateOddPiecePostEdit({
        original,
        edited: leaked,
        mask,
        polygon: extracted.polygon,
        tolerance: extracted.defaultTolerance,
      });

      expect(report.passed).toBe(false);
      expect(report.issues.some((i) => i.code === 'OUTSIDE_MASK_DRIFT')).toBe(
        true,
      );
      expect(report.metrics.outsideMeanDelta).toBeCloseTo(20, 4);
    });

    it('fails with DIMENSION_MISMATCH when image or mask dimensions differ', () => {
      const original = makeSolidImage(60, 60, 10, 20, 30);
      const edited = makeSolidImage(58, 60, 200, 200, 200);
      const mask = createBlankMask(60, 60);
      fillRect(mask, 15, 15, 35, 35);

      const extracted = extractNormalizedPolygonFromMask(mask);
      expect(extracted.ok).toBe(true);
      if (!extracted.ok) return;

      const report = validateOddPiecePostEdit({
        original,
        edited,
        mask,
        polygon: extracted.polygon,
        tolerance: extracted.defaultTolerance,
      });

      expect(report.passed).toBe(false);
      expect(report.issues.some((i) => i.code === 'DIMENSION_MISMATCH')).toBe(
        true,
      );
    });
  });
});
