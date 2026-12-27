import { SIZE } from "./eraser-canvas";

/** The nine colours, in the order an operation names them. */
export const DRAWING_COLOURS = [
  { name: "كحلي", hex: "#1b173b" },
  { name: "رمادي", hex: "#8b8996" },
  { name: "بني", hex: "#8a5a34" },
  { name: "أحمر", hex: "#e5322d" },
  { name: "برتقالي", hex: "#f28c1e" },
  { name: "أصفر", hex: "#f5c518" },
  { name: "أخضر", hex: "#2f9e4f" },
  { name: "أزرق", hex: "#2d7ff0" },
  { name: "وردي", hex: "#f07fb0" },
] as const;

type Rgb = readonly [number, number, number];

const INK: readonly Rgb[] = DRAWING_COLOURS.map(({ hex }) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]);
/** What an erasing leaves on the paper: just enough to see something was. */
const GHOST_ALPHA = 20;

export interface PaintOptions {
  /** The cells the rival took, and how far they have returned (0 to 1). */
  erased?: { cells: readonly number[]; colours: Int8Array; back: number };
  /** Cells being taken this moment. */
  hot?: readonly number[];
  /** The rival's colour. */
  tint: Rgb;
}

/** One picture, a pixel for each cell, on see-through paper. */
export function pixels(
  grid: Int8Array,
  { erased, hot, tint }: PaintOptions,
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  const put = (cell: number, [red, green, blue]: Rgb, alpha: number) => {
    data[cell * 4] = red;
    data[cell * 4 + 1] = green;
    data[cell * 4 + 2] = blue;
    data[cell * 4 + 3] = alpha;
  };
  for (let cell = 0; cell < grid.length; cell += 1)
    if (grid[cell] >= 0) put(cell, INK[grid[cell]], 255);
  if (erased)
    for (const cell of erased.cells) {
      if (grid[cell] >= 0) continue;
      if (!erased.back) {
        put(cell, INK[0], GHOST_ALPHA);
        continue;
      }
      const ink = INK[erased.colours[cell]];
      const mixed = ink.map(
        (value, part) => value * 0.6 + tint[part] * 0.4,
      ) as unknown as Rgb;
      put(cell, mixed, 255 * erased.back);
    }
  if (hot) for (const cell of hot) if (grid[cell] < 0) put(cell, tint, 255);
  return data;
}

/** «rgb(12 34 56 / 1)» as the browser hands a colour back. */
export function readRgb(colour: string): Rgb {
  const parts = colour.match(/[\d.]+/g)?.map(Number) ?? [];
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}
