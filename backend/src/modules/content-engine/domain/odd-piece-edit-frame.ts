import type { BinaryMask2D } from './odd-piece-mask-geometry';
import type { RgbaImage } from './pixel-lock-compositor';

/**
 * Pure helpers that keep the odd-piece edit inside the part:
 * - the crop that gives the edit model a frame shape it supports,
 * - clipping the segmentation mask to the boxes the photo check drew,
 * - which provider failures are worth one retry.
 */

/** Ratios fal nano-banana/edit accepts besides 'auto'. */
export const FAL_EDIT_ASPECT_RATIOS = [
  '21:9',
  '16:9',
  '3:2',
  '4:3',
  '5:4',
  '1:1',
  '4:5',
  '3:4',
  '2:3',
  '9:16',
] as const;

function ratioValue(ratio: string): number {
  const [w, h] = ratio.split(':').map(Number);
  return w / h;
}

/**
 * The supported ratio closest to the photo's own shape. With 'auto' the
 * model sometimes returns 4:3 for a 1.85 photo, and the pixel lock then
 * refuses the result for changing the frame.
 */
export function nearestFalAspectRatio(width: number, height: number): string {
  if (!(width > 0) || !(height > 0)) return 'auto';
  const target = Math.log(width / height);
  let best = 'auto';
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const ratio of FAL_EDIT_ASPECT_RATIOS) {
    const distance = Math.abs(Math.log(ratioValue(ratio)) - target);
    if (distance < bestDistance) {
      best = ratio;
      bestDistance = distance;
    }
  }
  return best;
}

export interface PixelRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Context kept around the part on every side, as a share of its size. */
const CROP_CONTEXT_SHARE = 0.9;
/** The crop never gets smaller than this share of the photo's shorter side. */
const CROP_MIN_SHORT_SIDE_SHARE = 0.45;

/**
 * The frame the edit model sees: a supported-ratio window around the
 * part with some context, or null when the whole photo already fits.
 *
 * The edit model returns about one megapixel whatever it is given, so a
 * window around a small part comes back sharper than the whole photo
 * would. Only the edit sees the crop: the edited window is pasted back
 * into the full photo before the pixel lock, so the original never
 * changes.
 */
export function planOddPieceEditCrop(input: {
  width: number;
  height: number;
  maskBounds: PixelRect | null;
}): PixelRect | null {
  const { width, height } = input;
  if (!(width > 1) || !(height > 1)) return null;
  const ratio = nearestFalAspectRatio(width, height);
  if (ratio === 'auto') return null;
  const target = ratioValue(ratio);

  // Largest window of the supported ratio inside the photo.
  let maxW = width;
  let maxH = height;
  if (width / height > target) maxW = Math.round(height * target);
  else maxH = Math.round(width / target);

  const bounds = input.maskBounds;
  let cropW = maxW;
  let cropH = maxH;
  if (bounds) {
    const needW = bounds.width * (1 + 2 * CROP_CONTEXT_SHARE);
    const needH = bounds.height * (1 + 2 * CROP_CONTEXT_SHARE);
    const minH = Math.min(width, height) * CROP_MIN_SHORT_SIDE_SHARE;
    let h = Math.max(needH, needW / target, minH);
    if (h > maxH) h = maxH;
    cropH = Math.round(h);
    cropW = Math.min(maxW, Math.round(cropH * target));
    if (bounds.width > cropW || bounds.height > cropH) return null;
  }

  const fullFrame = cropW >= width - 1 && cropH >= height - 1;
  if (fullFrame) return null;

  const place = (full: number, size: number, start?: number, span?: number) => {
    if (size >= full) return 0;
    if (start === undefined || span === undefined) {
      return Math.floor((full - size) / 2);
    }
    const centred = Math.round(start + span / 2 - size / 2);
    return Math.min(Math.max(centred, 0), full - size);
  };
  return {
    left: place(width, cropW, bounds?.left, bounds?.width),
    top: place(height, cropH, bounds?.top, bounds?.height),
    width: cropW,
    height: cropH,
  };
}

/** Bounding rectangle of all foreground pixels, or null for an empty mask. */
export function maskBounds(mask: BinaryMask2D): PixelRect | null {
  let minX = mask.width;
  let minY = mask.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < mask.height; y += 1) {
    const row = y * mask.width;
    for (let x = 0; x < mask.width; x += 1) {
      if (mask.data[row + x] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return {
    left: minX,
    top: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

export function cropBinaryMask(
  mask: BinaryMask2D,
  rect: PixelRect,
): BinaryMask2D {
  const data = new Uint8Array(rect.width * rect.height);
  for (let y = 0; y < rect.height; y += 1) {
    const from = (rect.top + y) * mask.width + rect.left;
    data.set(mask.data.subarray(from, from + rect.width), y * rect.width);
  }
  return { width: rect.width, height: rect.height, data };
}

/** A part box in normalized [0, 1] photo coordinates. */
export interface NormalizedBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Each box grows by this share of its own size on every side. */
const BOX_MARGIN_SHARE = 0.15;
/** ...and by at least this share of the photo's shorter side. */
const BOX_MIN_MARGIN_SHARE = 0.01;
/**
 * If segmentation found less than this share of the box area, it missed
 * the part; the box itself becomes the mask.
 */
const BOX_FALLBACK_MIN_COVERAGE = 0.25;

export function sanitizeNormalizedBoxes(raw: unknown): NormalizedBox[] {
  if (!Array.isArray(raw)) return [];
  const boxes: NormalizedBox[] = [];
  for (const entry of raw.slice(0, 6)) {
    if (!entry || typeof entry !== 'object') continue;
    const { x, y, width, height } = entry as Record<string, unknown>;
    if (
      typeof x !== 'number' ||
      typeof y !== 'number' ||
      typeof width !== 'number' ||
      typeof height !== 'number' ||
      ![x, y, width, height].every(Number.isFinite)
    ) {
      continue;
    }
    const x0 = Math.min(Math.max(x, 0), 1);
    const y0 = Math.min(Math.max(y, 0), 1);
    const x1 = Math.min(Math.max(x + width, 0), 1);
    const y1 = Math.min(Math.max(y + height, 0), 1);
    if (x1 - x0 < 0.005 || y1 - y0 < 0.005) continue;
    const round = (n: number) => Math.round(n * 10_000) / 10_000;
    boxes.push({
      x: round(x0),
      y: round(y0),
      width: round(x1 - x0),
      height: round(y1 - y0),
    });
  }
  return boxes;
}

function boxToPixels(
  box: NormalizedBox,
  width: number,
  height: number,
  withMargin: boolean,
): { x0: number; y0: number; x1: number; y1: number } {
  const minMargin = BOX_MIN_MARGIN_SHARE * Math.min(width, height);
  const mx = withMargin
    ? Math.max(box.width * width * BOX_MARGIN_SHARE, minMargin)
    : 0;
  const my = withMargin
    ? Math.max(box.height * height * BOX_MARGIN_SHARE, minMargin)
    : 0;
  // Round first so float noise (0.6 * 100 = 60.000000001) adds no pixel.
  const px = (n: number) => Math.round(n * 1000) / 1000;
  return {
    x0: Math.max(0, Math.floor(px(box.x * width - mx))),
    y0: Math.max(0, Math.floor(px(box.y * height - my))),
    x1: Math.min(width, Math.ceil(px((box.x + box.width) * width + mx))),
    y1: Math.min(height, Math.ceil(px((box.y + box.height) * height + my))),
  };
}

export type ClipMaskResult = {
  mask: BinaryMask2D;
  /** segmentation kept / box fallback / no boxes given */
  source: 'segmentation' | 'boxes' | 'unclipped';
};

/**
 * Keeps only the mask pixels inside the (slightly enlarged) part boxes.
 * Text-prompted segmentation often returns the whole front or the whole
 * car; the boxes come from the photo check, which looks at the same photo.
 */
export function clipMaskToBoxes(
  mask: BinaryMask2D,
  boxes: readonly NormalizedBox[],
): ClipMaskResult {
  if (boxes.length === 0) return { mask, source: 'unclipped' };
  const { width, height } = mask;
  const allowed = new Uint8Array(width * height);
  const plain = new Uint8Array(width * height);
  for (const box of boxes) {
    const grown = boxToPixels(box, width, height, true);
    for (let y = grown.y0; y < grown.y1; y += 1) {
      allowed.fill(1, y * width + grown.x0, y * width + grown.x1);
    }
    const tight = boxToPixels(box, width, height, false);
    for (let y = tight.y0; y < tight.y1; y += 1) {
      plain.fill(1, y * width + tight.x0, y * width + tight.x1);
    }
  }

  const clipped = new Uint8Array(width * height);
  let kept = 0;
  let boxArea = 0;
  for (let i = 0; i < clipped.length; i += 1) {
    if (plain[i]) boxArea += 1;
    if (allowed[i] && mask.data[i] > 0) {
      clipped[i] = 1;
      kept += 1;
    }
  }

  if (boxArea > 0 && kept < boxArea * BOX_FALLBACK_MIN_COVERAGE) {
    return { mask: { width, height, data: plain }, source: 'boxes' };
  }
  return { mask: { width, height, data: clipped }, source: 'segmentation' };
}

/** A pixel counts as changed when its mean RGB difference passes this. */
const CHANGED_PIXEL_DELTA = 30;
/** Each instance of the part needs at least this share of its pixels changed. */
export const MIN_INSTANCE_CHANGED_SHARE = 0.1;
/**
 * Grilles are fine chrome mesh: a model that redraws the same grille moves
 * every slat a little, which reads as change pixel by pixel. After blurring
 * away detail finer than this share of the box, the overall shape must still
 * differ on at least GRILLE_MIN_SHAPE_CHANGE_SHARE of the box.
 */
export const GRILLE_SHAPE_BLUR_SHARE = 0.06;
export const GRILLE_MIN_SHAPE_CHANGE_SHARE = 0.1;
export const SHAPE_CHANGED_PIXEL_DELTA = 20;

/** Pixel rectangle of a normalized box, clipped to the image. */
export function normalizedBoxToRect(
  box: NormalizedBox,
  width: number,
  height: number,
): PixelRect | null {
  const left = Math.max(0, Math.floor(box.x * width));
  const top = Math.max(0, Math.floor(box.y * height));
  const right = Math.min(width, Math.ceil((box.x + box.width) * width));
  const bottom = Math.min(height, Math.ceil((box.y + box.height) * height));
  if (right - left < 4 || bottom - top < 4) return null;
  return { left, top, width: right - left, height: bottom - top };
}

/** Boxes holding fewer edit pixels than this are too small to judge. */
const MIN_INSTANCE_PIXELS = 50;

export interface InstanceChange {
  box: NormalizedBox;
  pixels: number;
  changedShare: number;
}

/**
 * For each part box, the share of edit-area pixels inside it that really
 * changed. Catches a pair where only one lamp or one wheel was redrawn, and
 * edits so faint that nobody could spot them.
 */
export function measureInstanceChanges(input: {
  original: { width: number; height: number; data: Uint8Array };
  edited: { width: number; height: number; data: Uint8Array };
  mask: BinaryMask2D;
  boxes: readonly NormalizedBox[];
}): InstanceChange[] {
  const { original, edited, mask, boxes } = input;
  const { width, height } = mask;
  const changes: InstanceChange[] = [];
  for (const box of boxes) {
    const r = boxToPixels(box, width, height, true);
    let pixels = 0;
    let changed = 0;
    for (let y = r.y0; y < r.y1; y += 1) {
      for (let x = r.x0; x < r.x1; x += 1) {
        const i = y * width + x;
        if (!mask.data[i]) continue;
        pixels += 1;
        const o = i * 4;
        const delta =
          (Math.abs(original.data[o] - edited.data[o]) +
            Math.abs(original.data[o + 1] - edited.data[o + 1]) +
            Math.abs(original.data[o + 2] - edited.data[o + 2])) /
          3;
        if (delta > CHANGED_PIXEL_DELTA) changed += 1;
      }
    }
    changes.push({ box, pixels, changedShare: pixels ? changed / pixels : 0 });
  }
  return changes;
}

/** Instances big enough to judge that did not change enough. */
export function unchangedInstances(
  changes: readonly InstanceChange[],
): InstanceChange[] {
  return changes.filter(
    (c) =>
      c.pixels >= MIN_INSTANCE_PIXELS &&
      c.changedShare < MIN_INSTANCE_CHANGED_SHARE,
  );
}

/** Where an instance sits, as the viewer sees it, for redo feedback. */
export function describeInstancePosition(box: NormalizedBox): string {
  const cx = box.x + box.width / 2;
  if (cx < 0.4) return 'left';
  if (cx > 0.6) return 'right';
  return 'centre';
}

/** Inside this share of the badge oval the original pixels come back fully. */
const BADGE_CORE_SHARE = 0.85;
/** Beyond this share of the badge oval the edit is left as it is. */
const BADGE_FADE_END_SHARE = 1.2;

/**
 * Puts the car's own badge back over the edited image: original pixels in an
 * oval inscribed in each badge box, fading smoothly into the edit around it.
 * A hard rectangle here left a visible patch of the old part around badges
 * that sit inside a grille.
 */
export function restoreBadgesSoftly(
  original: RgbaImage,
  edited: RgbaImage,
  boxes: readonly NormalizedBox[],
): RgbaImage {
  if (boxes.length === 0) return edited;
  const { width, height } = edited;
  const data = new Uint8Array(edited.data);
  for (const box of boxes) {
    const cx = (box.x + box.width / 2) * width;
    const cy = (box.y + box.height / 2) * height;
    const rx = Math.max(1, (box.width / 2) * width);
    const ry = Math.max(1, (box.height / 2) * height);
    const x0 = Math.max(0, Math.floor(cx - rx * BADGE_FADE_END_SHARE));
    const x1 = Math.min(width, Math.ceil(cx + rx * BADGE_FADE_END_SHARE));
    const y0 = Math.max(0, Math.floor(cy - ry * BADGE_FADE_END_SHARE));
    const y1 = Math.min(height, Math.ceil(cy + ry * BADGE_FADE_END_SHARE));
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        if (d >= BADGE_FADE_END_SHARE) continue;
        const t =
          d <= BADGE_CORE_SHARE
            ? 1
            : 1 - (d - BADGE_CORE_SHARE) / (BADGE_FADE_END_SHARE - BADGE_CORE_SHARE);
        const alpha = t * t * (3 - 2 * t);
        const i = (y * width + x) * 4;
        for (let c = 0; c < 3; c += 1) {
          data[i + c] = Math.round(
            original.data[i + c] * alpha + data[i + c] * (1 - alpha),
          );
        }
      }
    }
  }
  return { width, height, data };
}

/**
 * True for failures a second attempt can fix: timeouts, dropped
 * connections, rate limits and provider-side 5xx errors.
 */
export function isRetryableProviderFailure(
  code: string,
  message: string,
): boolean {
  if (/_TIMEOUT$|_NETWORK_ERROR$|_DOWNLOAD_ERROR$/.test(code)) return true;
  if (/_HTTP_ERROR$/.test(code)) {
    const status = Number(/responded (\d{3})/.exec(message)?.[1]);
    return status === 429 || status >= 500;
  }
  return false;
}
