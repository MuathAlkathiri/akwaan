import { DrawingCanvas, type DrawingOp } from "./eraser-canvas";

/** What the server sends a screen that joins, or comes back. */
export interface DrawingReplay {
  room: string;
  after: number;
  ops: DrawingOp[];
}

/** One operation as it was applied, and the cells an erasing emptied. */
export interface AppliedOp {
  op: DrawingOp;
  cells: number[];
}

/** So many waiting on one that is missing means it is not coming. */
const LOST_AFTER = 50;
/** A stall is caught up in this share of what is waiting, each frame. */
const CATCH_UP = 6;

const same = (a: DrawingOp | undefined, b: DrawingOp): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const roundOf = (room: string | null) =>
  room?.slice(0, room.lastIndexOf(":") + 1) || room;

/**
 * One screen's copy of the drawing.
 *
 * `confirmed` is what the server has, in the server's order; it is the picture.
 * A drawer also sees their own lines before the server answers: those are laid
 * over it, and laid again whenever something of the rival's lands under them.
 * So every screen ends on the same cells, whatever arrived when.
 */
export class DrawingSync {
  room: string | null = null;
  /** The line or shape under the finger: seen here, not sent yet. */
  preview: DrawingOp | null = null;
  log: DrawingOp[] = [];
  private confirmed = new DrawingCanvas();
  private shown = this.confirmed;
  private mine: DrawingOp[] = [];
  private arrived = new Map<number, DrawingOp>();

  get grid(): Int8Array {
    return this.shown.grid;
  }

  /** The picture with whatever is under the finger. */
  view(): Int8Array {
    if (!this.preview) return this.shown.grid;
    const canvas = this.shown.fork();
    canvas.apply(this.preview);
    return canvas.grid;
  }

  /** What to say when joining: where this screen stopped, or nothing. */
  joining(): { room?: string; after?: number } {
    return this.room === null
      ? {}
      : { room: this.room, after: this.log.length };
  }

  replay({ room, after, ops }: DrawingReplay): void {
    // A restarted server names its room anew; the round before that name tells
    // whether this is still the drawing my unsent lines belong to.
    if (roundOf(room) !== roundOf(this.room)) this.mine = [];
    if (room !== this.room || after !== this.log.length) {
      this.log = [];
      this.confirmed = new DrawingCanvas();
      this.preview = null;
    }
    this.room = room;
    this.arrived.clear();
    for (const op of ops) {
      // Mine reached the server; only its answer was lost.
      if (same(this.mine[0], op)) this.mine.shift();
      this.keep(op);
    }
    this.lay();
  }

  /** My own operation, seen at once and sent by the caller. */
  paint(op: DrawingOp): void {
    if (this.shown === this.confirmed) this.shown = this.confirmed.fork();
    this.shown.apply(op);
    this.mine.push(op);
  }

  unsent(): readonly DrawingOp[] {
    return this.mine;
  }

  /** The server took my oldest unanswered operation, as this number. */
  acknowledge(number: number): void {
    const op = this.mine[0];
    if (!op) return;
    this.mine.shift();
    this.receive(number, op);
  }

  /** It refused one: what I painted is not the picture any more. */
  refuse(): void {
    this.mine = [];
    this.preview = null;
    this.room = null;
    this.lay();
  }

  receive(number: number, op: DrawingOp): void {
    if (number > this.log.length) this.arrived.set(number, op);
  }

  /** Applies what has arrived, in order. */
  drain(limit = Number.POSITIVE_INFINITY): AppliedOp[] {
    const applied: AppliedOp[] = [];
    while (applied.length < limit) {
      const op = this.arrived.get(this.log.length + 1);
      if (!op) break;
      this.arrived.delete(this.log.length + 1);
      const before = op[0] === "e" ? this.confirmed.grid.slice() : null;
      this.keep(op);
      const cells: number[] = [];
      before?.forEach((colour, cell) => {
        if (colour >= 0 && this.confirmed.grid[cell] < 0) cells.push(cell);
      });
      applied.push({ op, cells });
    }
    if (applied.length) this.lay();
    return applied;
  }

  /** One frame's share: everything while it flows, a part after a stall. */
  drainSmoothly(): AppliedOp[] | null {
    if (!this.arrived.size) return null;
    const applied = this.drain(
      Math.max(2, Math.ceil(this.arrived.size / CATCH_UP)),
    );
    return applied.length ? applied : null;
  }

  lost(): boolean {
    return (
      this.arrived.size > LOST_AFTER && !this.arrived.has(this.log.length + 1)
    );
  }

  /** The drawing as it would be had nobody erased, and the cells that returns. */
  whole(): { grid: Int8Array; back: number[] } {
    const canvas = new DrawingCanvas();
    for (const op of this.log)
      if (op[0] !== "e" && op[0] !== "b") canvas.apply(op);
    const grid = this.confirmed.grid.slice();
    const back: number[] = [];
    canvas.grid.forEach((colour, cell) => {
      if (colour < 0 || grid[cell] >= 0) return;
      grid[cell] = colour;
      back.push(cell);
    });
    return { grid, back };
  }

  private keep(op: DrawingOp): void {
    this.confirmed.apply(op);
    this.log.push(op);
  }

  private lay(): void {
    this.shown = this.confirmed;
    if (!this.mine.length) return;
    this.shown = this.confirmed.fork();
    for (const op of this.mine) this.shown.apply(op);
  }
}
