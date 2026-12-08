import {
  clipMaskToBoxes,
  cropBinaryMask,
  isRetryableProviderFailure,
  maskBounds,
  nearestFalAspectRatio,
  planOddPieceEditCrop,
  sanitizeNormalizedBoxes,
  restoreBadgesSoftly,
} from './odd-piece-edit-frame';
import type { BinaryMask2D } from './odd-piece-mask-geometry';

const rectMask = (
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): BinaryMask2D => {
  const data = new Uint8Array(width * height);
  for (let y = y0; y < y1; y += 1) data.fill(1, y * width + x0, y * width + x1);
  return { width, height, data };
};

const count = (mask: BinaryMask2D) => mask.data.reduce((a, b) => a + b, 0);

describe('nearestFalAspectRatio', () => {
  it('maps a photo to the closest ratio fal accepts', () => {
    expect(nearestFalAspectRatio(1600, 867)).toBe('16:9');
    expect(nearestFalAspectRatio(1600, 1200)).toBe('4:3');
    expect(nearestFalAspectRatio(1600, 982)).toBe('3:2');
    expect(nearestFalAspectRatio(0, 10)).toBe('auto');
  });
});

describe('planOddPieceEditCrop', () => {
  it('needs no crop when the photo already has a supported shape', () => {
    expect(
      planOddPieceEditCrop({ width: 1600, height: 900, maskBounds: null }),
    ).toBeNull();
  });

  it('zooms a 1600x982 photo to a 3:2 window around the mask', () => {
    const crop = planOddPieceEditCrop({
      width: 1600,
      height: 982,
      maskBounds: { left: 1300, top: 400, width: 200, height: 100 },
    })!;
    expect(crop.width / crop.height).toBeCloseTo(1.5, 2);
    // Zoomed: much smaller than the frame, but still holds the whole mask.
    expect(crop.width).toBeLessThan(1600 * 0.5);
    expect(crop.height).toBeGreaterThanOrEqual(982 * 0.45);
    expect(crop.left).toBeLessThanOrEqual(1300);
    expect(crop.left + crop.width).toBeGreaterThanOrEqual(1500);
    expect(crop.top).toBeLessThanOrEqual(400);
    expect(crop.top + crop.height).toBeGreaterThanOrEqual(500);
    // Mask sits near the right edge, so the window is clamped to it.
    expect(crop.left + crop.width).toBe(1600);
  });

  it('centres the crop when there is no mask', () => {
    const crop = planOddPieceEditCrop({
      width: 1600,
      height: 982,
      maskBounds: null,
    })!;
    expect(crop.left).toBe(Math.floor((1600 - 1473) / 2));
  });

  it('gives up when the mask is wider than any crop', () => {
    expect(
      planOddPieceEditCrop({
        width: 1600,
        height: 982,
        maskBounds: { left: 10, top: 10, width: 1580, height: 100 },
      }),
    ).toBeNull();
  });
});

describe('maskBounds and cropBinaryMask', () => {
  it('finds the foreground rectangle and crops it out', () => {
    const mask = rectMask(10, 8, 2, 3, 6, 5);
    expect(maskBounds(mask)).toEqual({ left: 2, top: 3, width: 4, height: 2 });
    const cropped = cropBinaryMask(mask, { left: 2, top: 3, width: 4, height: 2 });
    expect(count(cropped)).toBe(8);
    expect(maskBounds({ width: 2, height: 2, data: new Uint8Array(4) })).toBeNull();
  });
});

describe('sanitizeNormalizedBoxes', () => {
  it('clips to the frame and drops empty or malformed boxes', () => {
    expect(
      sanitizeNormalizedBoxes([
        { x: 0.9, y: 0.9, width: 0.3, height: 0.3 },
        { x: 0.5, y: 0.5, width: 0, height: 0.2 },
        { x: 'a', y: 0, width: 1, height: 1 },
        null,
      ]),
    ).toEqual([{ x: 0.9, y: 0.9, width: 0.1, height: 0.1 }]);
    expect(sanitizeNormalizedBoxes('nope')).toEqual([]);
  });
});

describe('clipMaskToBoxes', () => {
  it('cuts a whole-front mask down to the two headlight boxes', () => {
    // Segmentation returned most of the 100x100 frame.
    const wide = rectMask(100, 100, 5, 20, 95, 90);
    const { mask, source } = clipMaskToBoxes(wide, [
      { x: 0.1, y: 0.4, width: 0.2, height: 0.1 },
      { x: 0.7, y: 0.4, width: 0.2, height: 0.1 },
    ]);
    expect(source).toBe('segmentation');
    // Each 20x10 box grows by 3x1.5 px (15%), so roughly 2 * 26 * 13.
    expect(count(mask)).toBeLessThan(800);
    expect(count(mask)).toBeGreaterThan(400);
    expect(mask.data[50 * 100 + 50]).toBe(0);
  });

  it('falls back to the boxes when segmentation missed the part', () => {
    const elsewhere = rectMask(100, 100, 0, 0, 5, 5);
    const { mask, source } = clipMaskToBoxes(elsewhere, [
      { x: 0.4, y: 0.4, width: 0.2, height: 0.2 },
    ]);
    expect(source).toBe('boxes');
    expect(count(mask)).toBe(400);
  });

  it('leaves the mask alone without boxes', () => {
    const wide = rectMask(10, 10, 0, 0, 10, 10);
    expect(clipMaskToBoxes(wide, []).source).toBe('unclipped');
  });
});

describe('isRetryableProviderFailure', () => {
  it('retries timeouts, network errors, 429 and 5xx only', () => {
    expect(isRetryableProviderFailure('SEGMENTATION_TIMEOUT', '')).toBe(true);
    expect(isRetryableProviderFailure('IMAGE_EDIT_NETWORK_ERROR', '')).toBe(true);
    expect(
      isRetryableProviderFailure(
        'IMAGE_EDIT_HTTP_ERROR',
        'Image editing provider responded 503: busy',
      ),
    ).toBe(true);
    expect(
      isRetryableProviderFailure(
        'SEGMENTATION_HTTP_ERROR',
        'Segmentation provider responded 429: slow down',
      ),
    ).toBe(true);
    expect(
      isRetryableProviderFailure(
        'IMAGE_EDIT_HTTP_ERROR',
        'Image editing provider responded 422: bad',
      ),
    ).toBe(false);
    expect(isRetryableProviderFailure('MASK_AREA_TOO_LARGE', '')).toBe(false);
  });
});

describe('restoreBadgesSoftly', () => {
  const solid = (v: number) => {
    const data = new Uint8Array(100 * 100 * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    return { width: 100, height: 100, data };
  };
  const at = (img: { data: Uint8Array }, x: number, y: number) =>
    img.data[(y * 100 + x) * 4];
  const box = { x: 0.4, y: 0.4, width: 0.2, height: 0.2 };

  it('brings the original badge back in the middle and leaves the edit outside', () => {
    const out = restoreBadgesSoftly(solid(200), solid(20), [box]);
    expect(at(out, 50, 50)).toBe(200);
    expect(at(out, 20, 20)).toBe(20);
  });

  it('fades at the edge instead of a hard rectangle', () => {
    const out = restoreBadgesSoftly(solid(200), solid(20), [box]);
    // Box corner: outside the oval, so the edit stays.
    expect(at(out, 40, 40)).toBe(20);
    // Just past the oval's edge on the axis: a blend, not either image.
    const edge = at(out, 60, 50);
    expect(edge).toBeGreaterThan(20);
    expect(edge).toBeLessThan(200);
  });

  it('returns the edit untouched with no badges', () => {
    const edited = solid(20);
    expect(restoreBadgesSoftly(solid(200), edited, [])).toBe(edited);
  });
});
