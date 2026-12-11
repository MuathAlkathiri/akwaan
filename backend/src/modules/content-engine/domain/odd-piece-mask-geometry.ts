import {
  ODD_PIECE_HOTSPOT_MAX_TOLERANCE,
  validateHotspotTolerance,
  validateNormalizedPolygon,
} from '../../world-content/domain/odd-piece-hotspot.geometry';
import { OddPieceNormalizedPoint } from '../../world-content/domain/world-content.types';
import type { RgbaImage } from './pixel-lock-compositor';

export interface BinaryMask2D {
  width: number;
  height: number;
  /** 0 = background, >0 = foreground; length === width * height. */
  data: Uint8Array;
}

export interface ExtractMaskPolygonOptions {
  /** Maximum number of polygon vertices (default 16, clamped to >= 4). */
  maxPoints?: number;
  /** Minimum foreground area ratio (default 0.01 = 1%). */
  minAreaRatio?: number;
  /** Maximum foreground area ratio (default 0.45 = 45%). */
  maxAreaRatio?: number;
  /** Initial Douglas-Peucker simplification tolerance in normalized [0, 1] space. */
  epsilon?: number;
}

export type MaskPolygonExtractionResult =
  | {
      ok: true;
      polygon: OddPieceNormalizedPoint[];
      /**
       * The second instance of a paired part (the other lamp or wheel), when
       * the mask holds one big enough to tap. Both count as the answer.
       */
      secondaryPolygon?: OddPieceNormalizedPoint[];
      areaRatio: number;
      defaultTolerance: number;
    }
  | {
      ok: false;
      code: string;
      message: string;
      areaRatio: number;
    };

export interface OddPiecePostEditValidationInput {
  original: RgbaImage;
  edited: RgbaImage;
  mask: BinaryMask2D;
  polygon: OddPieceNormalizedPoint[];
  tolerance?: number;
  featherRadiusPx?: number;
  minInsideDelta?: number;
  maxOutsideDelta?: number;
}

export interface OddPiecePostEditIssue {
  code: string;
  message: string;
}

export interface OddPiecePostEditValidationResult {
  passed: boolean;
  issues: OddPiecePostEditIssue[];
  metrics: {
    insideMeanDelta: number;
    outsideMeanDelta: number;
    maskAreaRatio: number;
  };
}

interface Point2D {
  x: number;
  y: number;
}

const DEFAULT_MAX_POINTS = 16;
const MIN_OUTPUT_POINTS = 4;
const DEFAULT_MIN_AREA_RATIO = 0.01;
const DEFAULT_MAX_AREA_RATIO = 0.45;
const DEFAULT_DP_EPSILON = 0.005;
const DEFAULT_FEATHER_RADIUS_PX = 3;
const DEFAULT_MIN_INSIDE_DELTA = 8;
const DEFAULT_MAX_OUTSIDE_DELTA = 0.5;
const DEFAULT_TOLERANCE = 0.02;

function round4(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return Math.round(clamped * 10000) / 10000;
}

function chooseDefaultTolerance(areaRatio: number): number {
  let tolerance: number;
  if (areaRatio < 0.03) {
    tolerance = 0.03;
  } else if (areaRatio < 0.08) {
    tolerance = 0.025;
  } else {
    tolerance = DEFAULT_TOLERANCE;
  }
  return Math.min(ODD_PIECE_HOTSPOT_MAX_TOLERANCE, tolerance);
}

interface LargestComponentResult {
  count: number;
  componentMask: Uint8Array;
  startX: number;
  startY: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Extracts the largest 4-connected foreground component so stray noise pixels
 * do not corrupt the extracted hotspot contour.
 */
function findLargestConnectedComponent(
  mask: BinaryMask2D,
): LargestComponentResult | null {
  const { width, height, data } = mask;
  const total = width * height;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);

  let nextLabel = 1;
  let bestLabel = 0;
  let bestCount = 0;
  let bestStartX = 0;
  let bestStartY = 0;
  let bestMinX = width;
  let bestMinY = height;
  let bestMaxX = -1;
  let bestMaxY = -1;

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = rowOffset + x;
      if (data[idx] === 0 || labels[idx] !== 0) continue;

      const label = nextLabel;
      nextLabel += 1;

      let head = 0;
      let tail = 0;
      queue[tail] = idx;
      tail += 1;
      labels[idx] = label;

      let count = 0;
      let minX = x;
      let minY = y;
      let maxX = x;
      let maxY = y;

      while (head < tail) {
        const cur = queue[head];
        head += 1;
        count += 1;

        const cx = cur % width;
        const cy = (cur - cx) / width;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        if (cx > 0) {
          const left = cur - 1;
          if (data[left] > 0 && labels[left] === 0) {
            labels[left] = label;
            queue[tail] = left;
            tail += 1;
          }
        }
        if (cx + 1 < width) {
          const right = cur + 1;
          if (data[right] > 0 && labels[right] === 0) {
            labels[right] = label;
            queue[tail] = right;
            tail += 1;
          }
        }
        if (cy > 0) {
          const up = cur - width;
          if (data[up] > 0 && labels[up] === 0) {
            labels[up] = label;
            queue[tail] = up;
            tail += 1;
          }
        }
        if (cy + 1 < height) {
          const down = cur + width;
          if (data[down] > 0 && labels[down] === 0) {
            labels[down] = label;
            queue[tail] = down;
            tail += 1;
          }
        }
      }

      if (count > bestCount) {
        bestCount = count;
        bestLabel = label;
        bestStartX = x;
        bestStartY = y;
        bestMinX = minX;
        bestMinY = minY;
        bestMaxX = maxX;
        bestMaxY = maxY;
      }
    }
  }

  if (bestCount === 0) return null;

  const componentMask = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (labels[i] === bestLabel) {
      componentMask[i] = 1;
    }
  }

  return {
    count: bestCount,
    componentMask,
    startX: bestStartX,
    startY: bestStartY,
    minX: bestMinX,
    minY: bestMinY,
    maxX: bestMaxX,
    maxY: bestMaxY,
  };
}

/**
 * Traces the clockwise outer boundary of a single 4-connected component on the
 * `(width + 1) x (height + 1)` pixel-corner grid.
 */
function traceOuterBoundaryCorners(
  componentMask: Uint8Array,
  width: number,
  height: number,
  startX: number,
  startY: number,
): Point2D[] {
  const isFg = (px: number, py: number): boolean => {
    if (px < 0 || py < 0 || px >= width || py >= height) return false;
    return componentMask[py * width + px] > 0;
  };

  // Direction vectors: 0=East, 1=South, 2=West, 3=North
  const dx = [1, 0, -1, 0];
  const dy = [0, 1, 0, -1];

  const corners: Point2D[] = [{ x: startX, y: startY }];
  let dir = 0;
  let vx = startX + 1;
  let vy = startY;

  const maxSteps = 4 * width * height + 16;
  for (let step = 0; step < maxSteps; step += 1) {
    let aheadLeftFg: boolean;
    let aheadRightFg: boolean;

    if (dir === 0) {
      aheadLeftFg = isFg(vx, vy - 1);
      aheadRightFg = isFg(vx, vy);
    } else if (dir === 1) {
      aheadLeftFg = isFg(vx, vy);
      aheadRightFg = isFg(vx - 1, vy);
    } else if (dir === 2) {
      aheadLeftFg = isFg(vx - 1, vy);
      aheadRightFg = isFg(vx - 1, vy - 1);
    } else {
      aheadLeftFg = isFg(vx - 1, vy - 1);
      aheadRightFg = isFg(vx, vy - 1);
    }

    let nextDir: number;
    if (aheadLeftFg) {
      nextDir = (dir + 3) % 4; // turn left
    } else if (aheadRightFg) {
      nextDir = dir; // straight
    } else {
      nextDir = (dir + 1) % 4; // turn right
    }

    if (vx === startX && vy === startY && nextDir === 0) {
      break;
    }

    if (nextDir !== dir) {
      corners.push({ x: vx, y: vy });
    }

    dir = nextDir;
    vx += dx[dir];
    vy += dy[dir];
  }

  return corners;
}

function perpendicularDistance(
  point: Point2D,
  lineStart: Point2D,
  lineEnd: Point2D,
): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) {
    return Math.hypot(point.x - lineStart.x, point.y - lineStart.y);
  }
  return (
    Math.abs(
      dy * point.x - dx * point.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x,
    ) / Math.sqrt(lenSq)
  );
}

function douglasPeuckerOpen(points: Point2D[], epsilon: number): Point2D[] {
  if (points.length <= 2) return points;

  let maxDist = -1;
  let splitIndex = 0;
  const first = points[0];
  const last = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i += 1) {
    const dist = perpendicularDistance(points[i], first, last);
    if (dist > maxDist) {
      maxDist = dist;
      splitIndex = i;
    }
  }

  if (maxDist > epsilon) {
    const left = douglasPeuckerOpen(points.slice(0, splitIndex + 1), epsilon);
    const right = douglasPeuckerOpen(points.slice(splitIndex), epsilon);
    return [...left.slice(0, -1), ...right];
  }

  return [first, last];
}

function simplifyClosedLoop(points: Point2D[], epsilon: number): Point2D[] {
  if (points.length <= MIN_OUTPUT_POINTS) return points;

  // Pick two farthest anchor points on the loop to split cleanly into two chains.
  let anchorA = 0;
  let maxDistA = -1;
  for (let i = 1; i < points.length; i += 1) {
    const d = Math.hypot(points[i].x - points[0].x, points[i].y - points[0].y);
    if (d > maxDistA) {
      maxDistA = d;
      anchorA = i;
    }
  }

  let anchorB = 0;
  let maxDistB = -1;
  for (let i = 0; i < points.length; i += 1) {
    if (i === anchorA) continue;
    const d = Math.hypot(
      points[i].x - points[anchorA].x,
      points[i].y - points[anchorA].y,
    );
    if (d > maxDistB) {
      maxDistB = d;
      anchorB = i;
    }
  }

  const startIdx = Math.min(anchorA, anchorB);
  const endIdx = Math.max(anchorA, anchorB);

  const chain1 = points.slice(startIdx, endIdx + 1);
  const chain2 = [...points.slice(endIdx), ...points.slice(0, startIdx + 1)];

  const simp1 = douglasPeuckerOpen(chain1, epsilon);
  const simp2 = douglasPeuckerOpen(chain2, epsilon);

  return [...simp1.slice(0, -1), ...simp2.slice(0, -1)];
}

function dedupeAndRound(points: Point2D[]): OddPieceNormalizedPoint[] {
  const rounded = points.map((p) => ({ x: round4(p.x), y: round4(p.y) }));
  const deduped: OddPieceNormalizedPoint[] = [];

  for (const pt of rounded) {
    const prev = deduped[deduped.length - 1];
    if (!prev || prev.x !== pt.x || prev.y !== pt.y) {
      deduped.push(pt);
    }
  }

  while (
    deduped.length > 1 &&
    deduped[0].x === deduped[deduped.length - 1].x &&
    deduped[0].y === deduped[deduped.length - 1].y
  ) {
    deduped.pop();
  }

  return deduped;
}

function cross2D(o: Point2D, a: Point2D, b: Point2D): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

/** Andrew's monotone chain convex hull (guaranteed non-self-intersecting). */
function computeConvexHull(points: Point2D[]): Point2D[] {
  if (points.length <= 3) return [...points];

  const sorted = [...points].sort((a, b) =>
    a.x !== b.x ? a.x - b.x : a.y - b.y,
  );

  const lower: Point2D[] = [];
  for (const p of sorted) {
    while (
      lower.length >= 2 &&
      cross2D(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
    ) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: Point2D[] = [];
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const p = sorted[i];
    while (
      upper.length >= 2 &&
      cross2D(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
    ) {
      upper.pop();
    }
    upper.push(p);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

/** Reduces a convex polygon to at most `maxPoints` while preserving convexity. */
function reduceConvexPolygon(points: Point2D[], maxPoints: number): Point2D[] {
  const result = [...points];
  while (result.length > maxPoints && result.length > MIN_OUTPUT_POINTS) {
    let minArea = Infinity;
    let removeIdx = 0;
    const n = result.length;
    for (let i = 0; i < n; i += 1) {
      const prev = result[(i - 1 + n) % n];
      const curr = result[i];
      const next = result[(i + 1) % n];
      const area = Math.abs(cross2D(prev, curr, next));
      if (area < minArea) {
        minArea = area;
        removeIdx = i;
      }
    }
    result.splice(removeIdx, 1);
  }
  return result;
}

function ensureAtLeastFourVertices(
  polygon: OddPieceNormalizedPoint[],
): OddPieceNormalizedPoint[] {
  if (polygon.length !== 3) return polygon;

  let longestIdx = 0;
  let longestDist = -1;
  for (let i = 0; i < 3; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % 3];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d > longestDist) {
      longestDist = d;
      longestIdx = i;
    }
  }

  const a = polygon[longestIdx];
  const b = polygon[(longestIdx + 1) % 3];
  const mid = { x: round4((a.x + b.x) / 2), y: round4((a.y + b.y) / 2) };
  if (
    (mid.x === a.x && mid.y === a.y) ||
    (mid.x === b.x && mid.y === b.y)
  ) {
    return polygon;
  }

  const next = [...polygon];
  next.splice(longestIdx + 1, 0, mid);
  return next;
}

function buildNormalizedPolygonFromContour(
  rawContour: Point2D[],
  width: number,
  height: number,
  maxPoints: number,
  initialEpsilon: number,
  bbox: { minX: number; minY: number; maxX: number; maxY: number },
): OddPieceNormalizedPoint[] {
  const normalizedContour: Point2D[] = rawContour.map((p) => ({
    x: p.x / width,
    y: p.y / height,
  }));

  // 1. Try Douglas-Peucker simplification on the closed outer boundary contour.
  let eps = Math.max(0, initialEpsilon);
  let lastOverEps = 0;
  let candidate = dedupeAndRound(simplifyClosedLoop(normalizedContour, eps));

  if (candidate.length > maxPoints) {
    lastOverEps = eps;
    for (let iter = 0; iter < 40; iter += 1) {
      eps = eps === 0 ? 0.002 : eps * 1.35;
      candidate = dedupeAndRound(simplifyClosedLoop(normalizedContour, eps));
      if (candidate.length <= maxPoints) {
        break;
      }
      lastOverEps = eps;
    }

    // If we overshot below 4 vertices, binary search between lastOverEps and eps.
    if (candidate.length < MIN_OUTPUT_POINTS) {
      let lo = lastOverEps;
      let hi = eps;
      for (let iter = 0; iter < 20; iter += 1) {
        const mid = (lo + hi) / 2;
        const midCandidate = dedupeAndRound(
          simplifyClosedLoop(normalizedContour, mid),
        );
        if (
          midCandidate.length >= MIN_OUTPUT_POINTS &&
          midCandidate.length <= maxPoints
        ) {
          candidate = midCandidate;
          break;
        }
        if (midCandidate.length > maxPoints) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
    }
  }

  if (
    candidate.length >= MIN_OUTPUT_POINTS &&
    candidate.length <= maxPoints &&
    validateNormalizedPolygon(candidate).length === 0
  ) {
    return candidate;
  }

  // 2. Fallback to reduced convex hull (guaranteed non-self-intersecting).
  const hull = computeConvexHull(normalizedContour);
  const reducedHull = reduceConvexPolygon(hull, maxPoints);
  const hullPolygon = ensureAtLeastFourVertices(dedupeAndRound(reducedHull));

  if (
    hullPolygon.length >= MIN_OUTPUT_POINTS &&
    hullPolygon.length <= maxPoints &&
    validateNormalizedPolygon(hullPolygon).length === 0
  ) {
    return hullPolygon;
  }

  // 3. Final fallback: axis-aligned bounding box of the largest component.
  const x0 = round4(bbox.minX / width);
  const y0 = round4(bbox.minY / height);
  const x1 = round4((bbox.maxX + 1) / width);
  const y1 = round4((bbox.maxY + 1) / height);
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}

/**
 * Extracts a clean, normalized, non-self-intersecting hotspot polygon from a
 * binary edit mask, discarding stray noise pixels and enforcing mobile tap area bounds.
 */
export function extractNormalizedPolygonFromMask(
  mask: BinaryMask2D,
  options: ExtractMaskPolygonOptions = {},
): MaskPolygonExtractionResult {
  if (
    !mask ||
    !Number.isInteger(mask.width) ||
    !Number.isInteger(mask.height) ||
    mask.width < 2 ||
    mask.height < 2 ||
    mask.data.length !== mask.width * mask.height
  ) {
    return {
      ok: false,
      code: 'MASK_INVALID',
      message: 'Mask dimensions or buffer length are invalid',
      areaRatio: 0,
    };
  }

  const maxPoints = Math.max(
    MIN_OUTPUT_POINTS,
    Math.floor(options.maxPoints ?? DEFAULT_MAX_POINTS),
  );
  const minAreaRatio = options.minAreaRatio ?? DEFAULT_MIN_AREA_RATIO;
  const maxAreaRatio = options.maxAreaRatio ?? DEFAULT_MAX_AREA_RATIO;
  const epsilon = options.epsilon ?? DEFAULT_DP_EPSILON;

  const largest = findLargestConnectedComponent(mask);
  if (!largest) {
    return {
      ok: false,
      code: 'MASK_EMPTY',
      message: 'Mask contains no foreground pixels',
      areaRatio: 0,
    };
  }

  const totalPixels = mask.width * mask.height;
  const areaRatio = largest.count / totalPixels;

  if (areaRatio < minAreaRatio) {
    return {
      ok: false,
      code: 'MASK_AREA_TOO_SMALL',
      message: `Foreground area ratio ${areaRatio.toFixed(4)} is below minimum ${minAreaRatio}`,
      areaRatio,
    };
  }

  if (areaRatio > maxAreaRatio) {
    return {
      ok: false,
      code: 'MASK_AREA_TOO_LARGE',
      message: `Foreground area ratio ${areaRatio.toFixed(4)} exceeds maximum ${maxAreaRatio}`,
      areaRatio,
    };
  }

  const rawContour = traceOuterBoundaryCorners(
    largest.componentMask,
    mask.width,
    mask.height,
    largest.startX,
    largest.startY,
  );

  const polygon = buildNormalizedPolygonFromContour(
    rawContour,
    mask.width,
    mask.height,
    maxPoints,
    epsilon,
    {
      minX: largest.minX,
      minY: largest.minY,
      maxX: largest.maxX,
      maxY: largest.maxY,
    },
  );

  const polygonProblems = validateNormalizedPolygon(polygon);
  if (polygonProblems.length > 0) {
    return {
      ok: false,
      code: 'POLYGON_INVALID',
      message: polygonProblems.join('; '),
      areaRatio,
    };
  }

  const secondaryPolygon = extractSecondaryPolygon(
    mask,
    largest,
    maxPoints,
    epsilon,
  );

  return {
    ok: true,
    polygon,
    ...(secondaryPolygon ? { secondaryPolygon } : {}),
    areaRatio,
    defaultTolerance: chooseDefaultTolerance(areaRatio),
  };
}

/** A second instance smaller than this share of the first is noise, not a part. */
const SECONDARY_MIN_SHARE_OF_LARGEST = 0.25;

function extractSecondaryPolygon(
  mask: BinaryMask2D,
  largest: LargestComponentResult,
  maxPoints: number,
  epsilon: number,
): OddPieceNormalizedPoint[] | undefined {
  const rest = new Uint8Array(mask.data.length);
  for (let i = 0; i < rest.length; i += 1) {
    rest[i] = mask.data[i] && !largest.componentMask[i] ? 1 : 0;
  }
  const second = findLargestConnectedComponent({
    width: mask.width,
    height: mask.height,
    data: rest,
  });
  if (!second || second.count < largest.count * SECONDARY_MIN_SHARE_OF_LARGEST) {
    return undefined;
  }
  const polygon = buildNormalizedPolygonFromContour(
    traceOuterBoundaryCorners(
      second.componentMask,
      mask.width,
      mask.height,
      second.startX,
      second.startY,
    ),
    mask.width,
    mask.height,
    maxPoints,
    epsilon,
    {
      minX: second.minX,
      minY: second.minY,
      maxX: second.maxX,
      maxY: second.maxY,
    },
  );
  return validateNormalizedPolygon(polygon).length === 0 ? polygon : undefined;
}

/**
 * Computes a binary Chebyshev dilation of radius `r` in O(width * height) using
 * separable row/column prefix sums.
 */
function dilateMaskChebyshev(mask: BinaryMask2D, radius: number): Uint8Array {
  const { width, height, data } = mask;
  const total = width * height;
  const r = Math.max(0, Math.floor(radius));

  if (r === 0) {
    const out = new Uint8Array(total);
    for (let i = 0; i < total; i += 1) {
      out[i] = data[i] > 0 ? 1 : 0;
    }
    return out;
  }

  const horiz = new Uint8Array(total);
  const rowPrefix = new Int32Array(width + 1);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    rowPrefix[0] = 0;
    for (let x = 0; x < width; x += 1) {
      rowPrefix[x + 1] = rowPrefix[x] + (data[rowOffset + x] > 0 ? 1 : 0);
    }
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - r);
      const right = Math.min(width - 1, x + r);
      horiz[rowOffset + x] = rowPrefix[right + 1] - rowPrefix[left] > 0 ? 1 : 0;
    }
  }

  const dilated = new Uint8Array(total);
  const colPrefix = new Int32Array(height + 1);
  for (let x = 0; x < width; x += 1) {
    colPrefix[0] = 0;
    for (let y = 0; y < height; y += 1) {
      colPrefix[y + 1] = colPrefix[y] + horiz[y * width + x];
    }
    for (let y = 0; y < height; y += 1) {
      const top = Math.max(0, y - r);
      const bottom = Math.min(height - 1, y + r);
      dilated[y * width + x] =
        colPrefix[bottom + 1] - colPrefix[top] > 0 ? 1 : 0;
    }
  }

  return dilated;
}

/**
 * Post-edit integrity gate verifying:
 * - exact dimension match across original, edited, and mask
 * - visible edit occurred inside the mask (`insideMeanDelta >= minInsideDelta`)
 * - pixel-lock held strictly outside the dilated mask (`outsideMeanDelta <= maxOutsideDelta`)
 * - polygon & tolerance satisfy the canonical Odd Piece V2 hotspot contract.
 */
export function validateOddPiecePostEdit(
  input: OddPiecePostEditValidationInput,
): OddPiecePostEditValidationResult {
  const issues: OddPiecePostEditIssue[] = [];
  const { original, edited, mask, polygon } = input;
  const tolerance = input.tolerance ?? DEFAULT_TOLERANCE;
  const featherRadiusPx = input.featherRadiusPx ?? DEFAULT_FEATHER_RADIUS_PX;
  const minInsideDelta = input.minInsideDelta ?? DEFAULT_MIN_INSIDE_DELTA;
  const maxOutsideDelta = input.maxOutsideDelta ?? DEFAULT_MAX_OUTSIDE_DELTA;

  for (const problem of validateNormalizedPolygon(polygon)) {
    issues.push({ code: 'INVALID_POLYGON', message: problem });
  }
  for (const problem of validateHotspotTolerance(tolerance)) {
    issues.push({ code: 'INVALID_TOLERANCE', message: problem });
  }

  const dimensionsMatch =
    original.width === edited.width &&
    original.height === edited.height &&
    original.width === mask.width &&
    original.height === mask.height &&
    original.width > 0 &&
    original.height > 0 &&
    original.data.length === original.width * original.height * 4 &&
    edited.data.length === edited.width * edited.height * 4 &&
    mask.data.length === mask.width * mask.height;

  if (!dimensionsMatch) {
    issues.push({
      code: 'DIMENSION_MISMATCH',
      message: `Dimensions or buffer sizes do not match (original ${original.width}x${original.height}, edited ${edited.width}x${edited.height}, mask ${mask.width}x${mask.height})`,
    });
    return {
      passed: false,
      issues,
      metrics: {
        insideMeanDelta: 0,
        outsideMeanDelta: 0,
        maskAreaRatio: 0,
      },
    };
  }

  const totalPixels = original.width * original.height;
  const dilated = dilateMaskChebyshev(mask, Math.max(0, Math.floor(featherRadiusPx)) + 1);

  let insideCount = 0;
  let insideDeltaSum = 0;
  let outsideCount = 0;
  let outsideDeltaSum = 0;

  const origData = original.data;
  const editData = edited.data;
  const maskData = mask.data;

  for (let i = 0; i < totalPixels; i += 1) {
    const offset = i * 4;
    const dr = Math.abs(origData[offset] - editData[offset]);
    const dg = Math.abs(origData[offset + 1] - editData[offset + 1]);
    const db = Math.abs(origData[offset + 2] - editData[offset + 2]);
    const meanChannelDelta = (dr + dg + db) / 3;

    if (maskData[i] > 0) {
      insideCount += 1;
      insideDeltaSum += meanChannelDelta;
    } else if (dilated[i] === 0) {
      outsideCount += 1;
      outsideDeltaSum += meanChannelDelta;
    }
  }

  const maskAreaRatio = insideCount / totalPixels;
  const insideMeanDelta = insideCount > 0 ? insideDeltaSum / insideCount : 0;
  const outsideMeanDelta =
    outsideCount > 0 ? outsideDeltaSum / outsideCount : 0;

  if (insideCount === 0) {
    issues.push({
      code: 'MASK_EMPTY',
      message: 'Mask contains no foreground pixels',
    });
  } else if (insideMeanDelta < minInsideDelta) {
    issues.push({
      code: 'INSUFFICIENT_INSIDE_EDIT',
      message: `Mean per-channel delta inside mask (${insideMeanDelta.toFixed(2)}) is below minimum ${minInsideDelta}`,
    });
  }

  if (outsideMeanDelta > maxOutsideDelta) {
    issues.push({
      code: 'OUTSIDE_MASK_DRIFT',
      message: `Mean per-channel delta outside dilated mask (${outsideMeanDelta.toFixed(4)}) exceeds maximum ${maxOutsideDelta}`,
    });
  }

  return {
    passed: issues.length === 0,
    issues,
    metrics: {
      insideMeanDelta,
      outsideMeanDelta,
      maskAreaRatio,
    },
  };
}
