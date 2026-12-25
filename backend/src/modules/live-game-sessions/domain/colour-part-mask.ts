/**
 * «تذكّر اللون»: which pixels of a picture are the part being asked about.
 *
 * The colour alone finds the part when nothing else in the picture shares it.
 * When something does (a tiger on orange ground), a person's outline says where
 * to look. The result is never judged here: a mask over the wrong thing looks
 * as healthy as a right one, so a picture is painted only after somebody has
 * looked at it (`ClosestColourPaint`).
 */

/** A polygon in fractions of the picture's width and height. */
export type ColourPartOutline = [number, number][];

export interface ColourPartMaskInput {
  /** Three bytes a pixel. */
  rgb: Uint8Array;
  width: number;
  height: number;
  hue: number;
  outline?: ColourPartOutline[];
  /** Degrees the paler and darker neighbours may stray from the hue. */
  spread?: number;
  /** The outline was drawn along the part itself: take all of it. */
  whole?: boolean;
}

const HUE_TOLERANCE = 20;
export const COLOUR_PART_DEFAULT_SPREAD = 32;
/** An island smaller than this share of the biggest one is a stray. */
const ISLAND_SHARE = 0.08;
/** Below this share of the picture there is no part to paint. */
const MINIMUM_COVER = 0.0008;

function hueApart(a: number, b: number): number {
  const around = Math.abs(a - b) % 360;
  return Math.min(around, 360 - around);
}

/** Even-odd across all the polygons: a second one can be a second island. */
function outlineOf(
  outline: ColourPartOutline[],
  width: number,
  height: number,
): Uint8Array {
  const area = new Uint8Array(width * height);
  for (const polygon of outline) {
    for (let y = 0; y < height; y++) {
      const at = (y + 0.5) / height;
      const crossings: number[] = [];
      polygon.forEach(([x1, y1], i) => {
        const [x2, y2] = polygon[(i + 1) % polygon.length];
        if (y1 <= at !== y2 <= at)
          crossings.push(x1 + ((at - y1) / (y2 - y1)) * (x2 - x1));
      });
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const from = Math.max(0, Math.ceil(crossings[i] * width - 0.5));
        const to = Math.min(width, Math.ceil(crossings[i + 1] * width - 0.5));
        area.fill(1, y * width + from, y * width + Math.max(from, to));
      }
    }
  }
  return area;
}

/** Each pixel becomes what most of its neighbours are: no specks, no pinholes. */
function smoothed(
  source: Uint8Array,
  width: number,
  height: number,
  radius: number,
  needed: number,
): Uint8Array {
  const out = new Uint8Array(source.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let on = 0;
      let seen = 0;
      const bottom = Math.min(height - 1, y + radius);
      const right = Math.min(width - 1, x + radius);
      for (let v = Math.max(0, y - radius); v <= bottom; v++)
        for (let u = Math.max(0, x - radius); u <= right; u++) {
          seen++;
          on += source[v * width + u];
        }
      out[y * width + x] = on / seen >= needed ? 1 : 0;
    }
  return out;
}

/** Spreads from `queue` to touching pixels `accept` takes; returns how many. */
function flood(
  queue: number[],
  width: number,
  total: number,
  accept: (pixel: number) => boolean,
): number {
  let taken = queue.length;
  while (queue.length) {
    const pixel = queue.pop()!;
    const x = pixel % width;
    for (const next of [
      x > 0 ? pixel - 1 : -1,
      x < width - 1 ? pixel + 1 : -1,
      pixel - width,
      pixel + width,
    ])
      if (next >= 0 && next < total && accept(next)) {
        taken++;
        queue.push(next);
      }
  }
  return taken;
}

/** 255 on the part, 0 off it; null when the picture has no such part. */
export function buildColourPartMask(
  input: ColourPartMaskInput,
): Uint8Array | null {
  const { rgb, width, height, hue } = input;
  const total = width * height;
  const area = input.outline?.length
    ? outlineOf(input.outline, width, height)
    : null;
  if (area && input.whole) {
    const drawn = area.map((on) => on * 255);
    return drawn.some(Boolean) ? drawn : null;
  }
  const spread = input.spread ?? COLOUR_PART_DEFAULT_SPREAD;
  const minimum = area ? 24 : 36;
  const hit = new Uint8Array(total);
  const loose = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (area && !area[i]) continue;
    const r = rgb[i * 3];
    const g = rgb[i * 3 + 1];
    const b = rgb[i * 3 + 2];
    const most = Math.max(r, g, b);
    const chroma = most - Math.min(r, g, b);
    if (chroma < 14 || chroma / most < 0.12) continue;
    const sector =
      most === r
        ? ((g - b) / chroma) % 6
        : most === g
          ? (b - r) / chroma + 2
          : (r - g) / chroma + 4;
    const apart = hueApart((sector * 60 + 360) % 360, hue);
    if (apart <= HUE_TOLERANCE && chroma >= minimum && chroma / most >= 0.22)
      hit[i] = 1;
    if (area && apart <= spread) loose[i] = 1;
  }
  if (area) {
    const seeds: number[] = [];
    hit.forEach((on, i) => on && seeds.push(i));
    flood(seeds, width, total, (i) => {
      if (!loose[i] || hit[i]) return false;
      hit[i] = 1;
      return true;
    });
  }
  const clean = smoothed(
    smoothed(hit, width, height, 1, 0.5),
    width,
    height,
    2,
    0.45,
  );
  const island = new Int32Array(total).fill(-1);
  const sizes: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!clean[i] || island[i] >= 0) continue;
    const key = sizes.length;
    island[i] = key;
    sizes.push(
      flood([i], width, total, (next) => {
        if (!clean[next] || island[next] >= 0) return false;
        island[next] = key;
        return true;
      }),
    );
  }
  const biggest = sizes.reduce((a, b) => Math.max(a, b), 0);
  if (biggest < total * MINIMUM_COVER) return null;
  const floor = Math.max(biggest * ISLAND_SHARE, total * MINIMUM_COVER);
  const mask = new Uint8Array(total);
  for (let i = 0; i < total; i++)
    if (island[i] >= 0 && sizes[island[i]] >= floor) mask[i] = 255;
  return mask;
}
