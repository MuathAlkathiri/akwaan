import {
  BLOCKS,
  line,
  MAX_POINTS,
  SIZE,
  type DrawingOp,
} from "./eraser-canvas";
import {
  SHAPE_DRAWINGS,
  SHAPE_PARTS,
  type TracingShape,
} from "./eraser-shapes";

export type Tool = "pen" | "line" | "oval" | "box" | "fill" | "rubber";
export type Point = readonly [number, number];

/** A line while it is drawn, handed out in pieces that join. */
export class Stroke {
  private points: number[];
  private started = false;

  constructor(
    private readonly kind: "p" | "r",
    private readonly id: number,
    private readonly colour: number,
    private readonly mirror: 0 | 1,
    x: number,
    y: number,
  ) {
    this.points = [x, y];
  }

  add(x: number, y: number): void {
    const { points } = this;
    if (points[points.length - 2] !== x || points[points.length - 1] !== y)
      points.push(x, y);
  }

  /** What has not been taken yet, as one operation; for the screen only. */
  waiting(): DrawingOp | null {
    return this.started && this.points.length === 2
      ? null
      : this.op(this.points);
  }

  /** The next piece to send. It starts where the one before it ended. */
  take(): DrawingOp | null {
    if (this.started && this.points.length === 2) return null;
    const piece = this.points.slice(0, 2 * (MAX_POINTS + 1));
    this.points = this.points.slice(piece.length - 2);
    this.started = true;
    return this.op(piece);
  }

  private op(points: number[]): DrawingOp {
    return [this.kind, this.id, this.colour, this.mirror, points.slice()];
  }
}

/** Squared distance, in cells, from which the pen walks a traced line. */
const SNAP = 64;

/** The pen follows the finger calmly, so a shaking hand draws a clean line. */
export function follow(
  soft: Point,
  finger: Point,
  traced: readonly Point[],
): { soft: Point; at: Point } {
  const next: Point = [
    soft[0] + (finger[0] - soft[0]) * 0.5,
    soft[1] + (finger[1] - soft[1]) * 0.5,
  ];
  let at: Point = [Math.round(next[0]), Math.round(next[1])];
  let near = SNAP;
  for (const point of traced) {
    const distance = (point[0] - next[0]) ** 2 + (point[1] - next[1]) ** 2;
    if (distance >= near) continue;
    near = distance;
    at = point;
  }
  return { soft: next, at };
}

/** Close to a circle or a square means one was meant. */
export function even(from: Point, to: Point): Point {
  const width = to[0] - from[0];
  const height = to[1] - from[1];
  const side = Math.max(Math.abs(width), Math.abs(height));
  if (Math.abs(Math.abs(width) - Math.abs(height)) > Math.max(1, side * 0.18))
    return to;
  const inside = (value: number) => Math.max(0, Math.min(SIZE - 1, value));
  return [
    inside(from[0] + side * (width < 0 ? -1 : 1)),
    inside(from[1] + side * (height < 0 ? -1 : 1)),
  ];
}

export function shapeOp(
  tool: "line" | "box" | "oval",
  id: number,
  colour: number,
  mirror: 0 | 1,
  from: Point,
  to: Point,
): DrawingOp {
  const [x, y] = tool === "line" ? to : even(from, to);
  const shape = tool === "line" ? 0 : tool === "box" ? 1 : 2;
  return ["s", id, colour, mirror, shape, from[0], from[1], x, y];
}

/** A word's letters as a player hears them, without «ال» or its marks. */
const heard = (text: string): string[] =>
  text
    .normalize("NFC")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .split(/\s+/)
    .map((part) => part.replace(/^ال(?=..)/, ""))
    .filter(Boolean);

/**
 * What the tray offers for this word: parts, then the small drawings in an
 * order of their own. A shape with any word of the answer in its name is left
 * out: tracing the answer is not drawing it.
 */
export function shapesFor(accepted: readonly string[]): TracingShape[] {
  const answer = new Set(accepted.flatMap(heard));
  const allowed = (shape: TracingShape) =>
    !shape.names.flatMap(heard).some((part) => answer.has(part));
  const drawings = SHAPE_DRAWINGS.filter(allowed);
  for (let last = drawings.length - 1; last > 0; last -= 1) {
    const other = Math.floor(Math.random() * (last + 1));
    [drawings[last], drawings[other]] = [drawings[other], drawings[last]];
  }
  return [...SHAPE_PARTS.filter(allowed), ...drawings];
}

const CELLS = SIZE / BLOCKS;

/** The blocks a finger crossed between two places on the page. */
export function blocksBetween(from: Point, to: Point): number[] {
  const at = (point: Point): [number, number] => [
    Math.floor(point[0] / CELLS),
    Math.floor(point[1] / CELLS),
  ];
  return line(...at(from), ...at(to)).map(([x, y]) => y * BLOCKS + x);
}
