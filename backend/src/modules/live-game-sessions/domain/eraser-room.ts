import {
  BLOCKS,
  DrawingCanvas,
  DrawingOp,
  id,
  validDrawing,
} from './eraser-canvas';

export const ERASER_BLOCKS_PER_ROUND = 20;
export const ERASER_BLOCKS_PER_SWIPE = 8;
export const ERASER_REST_MS = 3_000;
export const ERASER_GUARD_MS = 2_000;
/** A tap in time on the phone may reach the server this much later. */
export const ERASER_GUARD_DELAY_MS = 300;
/** A swipe nobody said was lifted is over this long after its last block. */
export const ERASER_SWIPE_IDLE_MS = 2_000;
/** What a drawer may send in one round. */
export const ERASER_MAX_OPS = 4_000;
/** No finger crosses more blocks than this between two messages. */
const MAX_BLOCKS_IN_MESSAGE = 64;

interface Swipe {
  id: number;
  blocks: number;
  lastAt: number;
  endedAt: number | null;
}

export interface EraserRoomSnapshot {
  log: DrawingOp[];
  used: number;
  guardUsed: boolean;
  swipe: Swipe | null;
}

/** What every screen may know of the rival's eraser. Times are the round's. */
export interface EraserRoomState {
  left: number;
  guardUsed: boolean;
  swipe: number | null;
  guardUntil: number | null;
  restUntil: number | null;
}

export interface Numbered {
  number: number;
  op: DrawingOp;
}

/**
 * One round's drawing, and the rival's eraser on it.
 *
 * Every `at` is milliseconds since the round began, by the server's clock. A
 * challenge put aside on the board stops that clock, so a budget, a rest and a
 * «صدّ!» window all stop with it and need nothing of their own.
 */
export class EraserRoom {
  readonly canvas = new DrawingCanvas();
  readonly log: DrawingOp[] = [];
  private used = 0;
  private guardUsed = false;
  private swipe: Swipe | null = null;

  static restore(saved: EraserRoomSnapshot): EraserRoom {
    const room = new EraserRoom();
    for (const op of saved.log) room.push(op);
    room.used = saved.used;
    room.guardUsed = saved.guardUsed;
    room.swipe = saved.swipe ? { ...saved.swipe } : null;
    return room;
  }

  snapshot(): EraserRoomSnapshot {
    return {
      log: this.log,
      used: this.used,
      guardUsed: this.guardUsed,
      swipe: this.swipe,
    };
  }

  /** The operation's number, or null when it is refused. */
  draw(op: unknown): number | null {
    if (this.log.length >= ERASER_MAX_OPS || !validDrawing(op)) return null;
    return this.push(op);
  }

  /** What the rival really took: the ink there, within the swipe and the 20. */
  erase(swipeId: unknown, blocks: unknown, at: number): Numbered | null {
    if (
      !id(swipeId) ||
      !Array.isArray(blocks) ||
      blocks.length > MAX_BLOCKS_IN_MESSAGE ||
      !blocks.every(
        (block) =>
          Number.isInteger(block) && block >= 0 && block < BLOCKS * BLOCKS,
      )
    )
      return null;
    if (this.swipe && this.swipe.id !== swipeId) {
      // Starting another swipe is lifting this one, whatever the sender says.
      this.lift(this.swipe.id, at);
      if (at < this.endOf(this.swipe) + ERASER_REST_MS) return null;
      this.swipe = null;
    }
    const swipe = this.swipe;
    if (swipe && (swipe.endedAt !== null || at > this.endOf(swipe)))
      return null;
    const taken = this.canvas.takeable(
      blocks as number[],
      Math.min(
        ERASER_BLOCKS_PER_SWIPE - (swipe?.blocks ?? 0),
        ERASER_BLOCKS_PER_ROUND - this.used,
      ),
    );
    if (!taken.length) return null;
    this.used += taken.length;
    const total = (swipe?.blocks ?? 0) + taken.length;
    this.swipe = {
      id: swipeId,
      blocks: total,
      lastAt: at,
      endedAt:
        total >= ERASER_BLOCKS_PER_SWIPE || this.used >= ERASER_BLOCKS_PER_ROUND
          ? at
          : null,
    };
    const op: DrawingOp = ['e', swipeId, taken];
    return { number: this.push(op), op };
  }

  /** The finger is up. Said late or twice, it changes nothing. */
  lift(swipeId: unknown, at: number): boolean {
    const swipe = this.swipe;
    if (!swipe || swipe.id !== swipeId || swipe.endedAt !== null) return false;
    if (at > this.endOf(swipe)) return false;
    swipe.endedAt = at;
    return true;
  }

  /** «صدّ!»: the swipe comes back, and the rival has still spent it. */
  guard(at: number): Numbered | null {
    const swipe = this.swipe;
    if (
      !swipe ||
      this.guardUsed ||
      at > this.endOf(swipe) + ERASER_GUARD_MS + ERASER_GUARD_DELAY_MS
    )
      return null;
    this.guardUsed = true;
    swipe.endedAt = Math.min(at, this.endOf(swipe));
    const op: DrawingOp = ['b', swipe.id];
    return { number: this.push(op), op };
  }

  state(): EraserRoomState {
    const end = this.swipe && this.endOf(this.swipe);
    return {
      left: ERASER_BLOCKS_PER_ROUND - this.used,
      guardUsed: this.guardUsed,
      swipe: this.swipe?.id ?? null,
      guardUntil: end === null || this.guardUsed ? null : end + ERASER_GUARD_MS,
      restUntil: end === null ? null : end + ERASER_REST_MS,
    };
  }

  private endOf(swipe: Swipe): number {
    return swipe.endedAt ?? swipe.lastAt + ERASER_SWIPE_IDLE_MS;
  }

  private push(op: DrawingOp): number {
    this.canvas.apply(op);
    return this.log.push(op);
  }
}
