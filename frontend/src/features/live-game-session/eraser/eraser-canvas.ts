/**
 * «رسمسح»: the drawing rules, once, for the server, the phones and the TV.
 *
 * `frontend/src/features/live-game-session/eraser/eraser-canvas.ts` is a copy
 * of this file, and a test there fails when the two differ. Integers only: no
 * `**`, no `Math.pow`, no trigonometry, so two browser engines cannot round
 * differently.
 *
 * The picture is the operations applied in the server's order, nothing else.
 */

export const SIZE = 256;
export const BLOCKS = 32;
/** Undo steps kept. Every device uses the same number. */
export const UNDO_DEPTH = 20;

/** [x, y, x, y, …], each batch starting at the last point of the one before. */
type Points = number[];

/**
 * `p` pen, `r` the drawer's own rubber: [kind, actionId, colour, mirror, points]
 * `s` finished shape: [kind, actionId, colour, mirror, shape, x0, y0, x1, y1]
 * `f` fill: [kind, actionId, colour, mirror, x, y]
 * `c` clear: [kind, actionId]    `u` undo: [kind]
 * `e` rival erases: [kind, swipeId, blocks]    `b` «صدّ!»: [kind, swipeId]
 */
export type DrawingOp =
  | ['p' | 'r', number, number, 0 | 1, Points]
  | ['s', number, number, 0 | 1, 0 | 1 | 2, number, number, number, number]
  | ['f', number, number, 0 | 1, number, number]
  | ['c', number]
  | ['u']
  | ['e', number, number[]]
  | ['b', number];

type Point = [number, number];

function disc(limit: number, squaredRadius: number): Point[] {
  const cells: Point[] = [];
  for (let y = -limit; y <= limit; y += 1)
    for (let x = -limit; x <= limit; x += 1)
      if (x * x + y * y <= squaredRadius) cells.push([x, y]);
  return cells;
}

const PEN = disc(3, 10);
const RUBBER = disc(9, 81);

/** Every cell of an 8×8 block and the ring around it, as the mockup erases. */
function blockCells(block: number): number[] {
  const left = (block % BLOCKS) * 8;
  const top = Math.floor(block / BLOCKS) * 8;
  const cells: number[] = [];
  for (let y = top - 3; y <= top + 10; y += 1)
    for (let x = left - 3; x <= left + 10; x += 1) {
      const dx = 2 * (x - left) - 7;
      const dy = 2 * (y - top) - 7;
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
      // Radius 6.4 cells around the block's centre, doubled and squared.
      if (dx * dx + dy * dy <= 164) cells.push(y * SIZE + x);
    }
  return cells;
}
const BLOCK_CELLS = Array.from({ length: BLOCKS * BLOCKS }, (_, block) =>
  blockCells(block),
);

export function line(x: number, y: number, toX: number, toY: number): Point[] {
  const cells: Point[] = [];
  const dx = Math.abs(toX - x);
  const dy = -Math.abs(toY - y);
  const sx = x < toX ? 1 : -1;
  const sy = y < toY ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    cells.push([x, y]);
    if (x === toX && y === toY) return cells;
    const doubled = 2 * error;
    if (doubled >= dy) {
      error += dy;
      x += sx;
    }
    if (doubled <= dx) {
      error += dx;
      y += sy;
    }
  }
}

function box(x0: number, y0: number, x1: number, y1: number): Point[] {
  return [
    ...line(x0, y0, x1, y0),
    ...line(x1, y0, x1, y1),
    ...line(x1, y1, x0, y1),
    ...line(x0, y1, x0, y0),
  ];
}

function oval(ax: number, ay: number, bx: number, by: number): Point[] {
  const x0 = Math.min(ax, bx);
  const x1 = Math.max(ax, bx);
  const y0 = Math.min(ay, by);
  const y1 = Math.max(ay, by);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  if (w < 3 || h < 3) return box(ax, ay, bx, by);
  // The mockup divides; multiplied out it is the same test in whole numbers.
  const inside = (x: number, y: number) => {
    const u = (2 * x - x0 - x1) * h;
    const v = (2 * y - y0 - y1) * w;
    return u * u + v * v <= w * w * h * h;
  };
  const cells: Point[] = [];
  for (let y = y0; y <= y1; y += 1)
    for (let x = x0; x <= x1; x += 1)
      if (
        inside(x, y) &&
        !(
          inside(x - 1, y) &&
          inside(x + 1, y) &&
          inside(x, y - 1) &&
          inside(x, y + 1)
        )
      )
        cells.push([x, y]);
  return cells;
}

interface Cut {
  swipe: number;
  cells: number[];
  colours: number[];
}
interface Action {
  id: number;
  before: Int8Array;
  cut: Cut;
  /** What the rival did since, applied again when this action is undone. */
  rival: DrawingOp[];
}

export class DrawingCanvas {
  grid = new Int8Array(SIZE * SIZE).fill(-1);
  private actions: Action[] = [];
  private cut: Cut = { swipe: -1, cells: [], colours: [] };

  apply(op: DrawingOp): void {
    switch (op[0]) {
      case 'e':
        this.actions[this.actions.length - 1]?.rival.push(op);
        this.erase(op[1], op[2]);
        return;
      case 'b':
        this.actions[this.actions.length - 1]?.rival.push(op);
        this.giveBack(op[1]);
        return;
      case 'u':
        this.undo();
        return;
      case 'c':
        this.begin(op[1]);
        this.grid = new Int8Array(SIZE * SIZE).fill(-1);
        return;
      case 'f':
        this.begin(op[1]);
        this.fill(op[4], op[5], op[2]);
        if (op[3]) this.fill(SIZE - 1 - op[4], op[5], op[2]);
        return;
      case 's': {
        this.begin(op[1]);
        const shape = op[4] === 0 ? line : op[4] === 1 ? box : oval;
        this.ink(shape(op[5], op[6], op[7], op[8]), op[2], op[3], PEN);
        return;
      }
      default: {
        this.begin(op[1]);
        const points = op[4];
        const brush = op[0] === 'r' ? RUBBER : PEN;
        const colour = op[0] === 'r' ? -1 : op[2];
        if (points.length === 2)
          this.ink([[points[0], points[1]]], colour, op[3], brush);
        for (let i = 2; i < points.length; i += 2)
          this.ink(
            line(points[i - 2], points[i - 1], points[i], points[i + 1]),
            colour,
            op[3],
            brush,
          );
        return;
      }
    }
  }

  /** A second canvas in the same state; snapshots are never written to. */
  fork(): DrawingCanvas {
    const copy = new DrawingCanvas();
    copy.grid = this.grid.slice();
    copy.cut = copyCut(this.cut);
    copy.actions = this.actions.map((action) => ({
      ...action,
      rival: action.rival.slice(),
    }));
    return copy;
  }

  /**
   * The blocks of a swipe that would lose ink, in order and at most `limit`.
   * Empty ones are left out, so they cost nothing. Neighbouring blocks share a
   * ring of cells: what the first takes, the second no longer has.
   */
  takeable(blocks: readonly number[], limit: number): number[] {
    const gone = new Set<number>();
    const taken: number[] = [];
    for (const block of blocks) {
      if (taken.length >= limit) break;
      const inked = BLOCK_CELLS[block].filter(
        (cell) => this.grid[cell] >= 0 && !gone.has(cell),
      );
      if (!inked.length) continue;
      inked.forEach((cell) => gone.add(cell));
      taken.push(block);
    }
    return taken;
  }

  private begin(id: number): void {
    if (this.actions[this.actions.length - 1]?.id === id) return;
    this.actions.push({
      id,
      before: this.grid.slice(),
      cut: copyCut(this.cut),
      rival: [],
    });
    if (this.actions.length > UNDO_DEPTH) this.actions.shift();
  }

  private undo(): void {
    const action = this.actions.pop();
    if (!action) return;
    this.grid = action.before.slice();
    this.cut = copyCut(action.cut);
    for (const op of action.rival) this.apply(op);
  }

  private ink(
    path: Point[],
    colour: number,
    mirror: 0 | 1,
    brush: Point[],
  ): void {
    for (const [x, y] of path)
      for (const [dx, dy] of brush) {
        const u = x + dx;
        const v = y + dy;
        if (u < 0 || v < 0 || u >= SIZE || v >= SIZE) continue;
        this.grid[v * SIZE + u] = colour;
        if (mirror) this.grid[v * SIZE + SIZE - 1 - u] = colour;
      }
  }

  /** An open shape leaks to the edge, and then nothing is filled. */
  private fill(x: number, y: number, colour: number): void {
    const start = y * SIZE + x;
    const was = this.grid[start];
    if (was === colour) return;
    const seen = new Uint8Array(SIZE * SIZE);
    const queue = new Int32Array(SIZE * SIZE);
    let end = 1;
    queue[0] = start;
    seen[start] = 1;
    const visit = (cell: number) => {
      if (seen[cell] || this.grid[cell] !== was) return;
      seen[cell] = 1;
      queue[end++] = cell;
    };
    for (let at = 0; at < end; at += 1) {
      const cell = queue[at];
      const u = cell & 255;
      const v = cell >> 8;
      const edge = u === 0 || v === 0 || u === SIZE - 1 || v === SIZE - 1;
      if (was < 0 && edge) return;
      if (u > 0) visit(cell - 1);
      if (u < SIZE - 1) visit(cell + 1);
      if (v > 0) visit(cell - SIZE);
      if (v < SIZE - 1) visit(cell + SIZE);
    }
    for (let at = 0; at < end; at += 1) this.grid[queue[at]] = colour;
  }

  private erase(swipe: number, blocks: number[]): void {
    if (this.cut.swipe !== swipe) this.cut = { swipe, cells: [], colours: [] };
    for (const block of blocks)
      for (const cell of BLOCK_CELLS[block]) {
        if (this.grid[cell] < 0) continue;
        this.cut.cells.push(cell);
        this.cut.colours.push(this.grid[cell]);
        this.grid[cell] = -1;
      }
  }

  /** What was erased returns, except where the drawer has drawn since. */
  private giveBack(swipe: number): void {
    if (this.cut.swipe !== swipe) return;
    this.cut.cells.forEach((cell, i) => {
      if (this.grid[cell] < 0) this.grid[cell] = this.cut.colours[i];
    });
    this.cut = { swipe: -1, cells: [], colours: [] };
  }
}

function copyCut(cut: Cut): Cut {
  return {
    swipe: cut.swipe,
    cells: cut.cells.slice(),
    colours: cut.colours.slice(),
  };
}

const cell = (value: unknown): boolean =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < SIZE;
/** An action, or a swipe. */
export const id = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < 1e6;

export const MAX_POINTS = 40;

/** Whether this is a whole operation, in range, that a drawer may send. */
export function validDrawing(op: unknown): op is DrawingOp {
  if (!Array.isArray(op)) return false;
  const [kind, ref, colour, mirror, rest] = op as unknown[];
  if (kind === 'u') return op.length === 1;
  if (kind === 'c') return op.length === 2 && id(ref);
  const inkValid =
    id(ref) &&
    Number.isInteger(colour) &&
    (colour as number) >= 0 &&
    (colour as number) < 9 &&
    (mirror === 0 || mirror === 1);
  if (!inkValid) return false;
  if (kind === 'f') return op.length === 6 && op.slice(4).every(cell);
  if (kind === 's')
    return (
      op.length === 9 &&
      (rest === 0 || rest === 1 || rest === 2) &&
      op.slice(5).every(cell)
    );
  return (
    (kind === 'p' || kind === 'r') &&
    op.length === 5 &&
    Array.isArray(rest) &&
    rest.length >= 2 &&
    rest.length % 2 === 0 &&
    // The repeated first point is not one of the forty.
    rest.length <= 2 * (MAX_POINTS + 1) &&
    rest.every(cell)
  );
}
