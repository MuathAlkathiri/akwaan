import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DrawingCanvas,
  type DrawingOp,
} from "@/features/live-game-session/eraser/eraser-canvas";
import { DrawingSync } from "@/features/live-game-session/eraser/eraser-sync";

const pen = (id: number, ...points: number[]): DrawingOp => [
  "p",
  id,
  0,
  0,
  points,
];
/** What the server would hold after these, in its order. */
const picture = (ops: readonly DrawingOp[]) => {
  const canvas = new DrawingCanvas();
  ops.forEach((op) => canvas.apply(op));
  return canvas.grid;
};
const joined = (ops: DrawingOp[] = []) => {
  const sync = new DrawingSync();
  sync.replay({ room: "r", after: 0, ops });
  return sync;
};
const A = pen(1, 20, 20, 90, 20);
const B = pen(2, 20, 60, 90, 60);
const ERASE: DrawingOp = ["e", 7, [2 * 32 + 3, 2 * 32 + 4]];
const GUARD: DrawingOp = ["b", 7];

describe("the drawing rules", () => {
  it("are the server's own file, letter for letter", () => {
    const read = (path: string) =>
      readFileSync(resolve(__dirname, path), "utf8");
    expect(read("../features/live-game-session/eraser/eraser-canvas.ts")).toBe(
      read(
        "../../../backend/src/modules/live-game-sessions/domain/eraser-canvas.ts",
      ),
    );
  });
});

describe("DrawingSync", () => {
  it("shows the same picture on a screen that only watches", () => {
    const sync = joined([A]);
    sync.receive(2, B);
    sync.receive(3, ERASE);
    sync.drain();
    expect(sync.grid).toEqual(picture([A, B, ERASE]));
    expect(sync.log).toEqual([A, B, ERASE]);
  });

  it("puts what arrives out of order back in order", () => {
    const sync = joined();
    sync.receive(2, ERASE);
    sync.drain();
    expect(sync.grid).toEqual(picture([]));
    sync.receive(1, A);
    sync.drain();
    expect(sync.grid).toEqual(picture([A, ERASE]));
  });

  it("shows the drawer's own line before the server has it", () => {
    const sync = joined();
    sync.paint(A);
    expect(sync.grid).toEqual(picture([A]));
    expect(sync.log).toEqual([]);
    sync.acknowledge(1);
    sync.drain();
    expect(sync.log).toEqual([A]);
    expect(sync.grid).toEqual(picture([A]));
  });

  it("agrees with the server when an erasing lands between two of my lines", () => {
    const sync = joined([A]);
    const over = pen(3, 20, 20, 90, 20);
    // Mine was painted here first, and reached the server second.
    sync.paint(over);
    sync.receive(2, ERASE);
    sync.drain();
    sync.acknowledge(3);
    sync.drain();
    expect(sync.grid).toEqual(picture([A, ERASE, over]));
  });

  it("shows a line being drawn without keeping it", () => {
    const sync = joined([A]);
    sync.preview = B;
    expect(sync.view()).toEqual(picture([A, B]));
    sync.preview = null;
    expect(sync.view()).toEqual(picture([A]));
  });

  it("drops what the server refused and waits for the whole drawing", () => {
    const sync = joined([A]);
    sync.paint(B);
    sync.refuse();
    expect(sync.joining()).toEqual({});
    sync.replay({ room: "r", after: 0, ops: [A] });
    expect(sync.grid).toEqual(picture([A]));
    expect(sync.unsent()).toEqual([]);
  });

  it("asks only for what it missed, and sends what the server never got", () => {
    const sync = joined([A]);
    const C = pen(4, 5, 100, 60, 100);
    sync.paint(B);
    sync.paint(C);
    expect(sync.joining()).toEqual({ room: "r", after: 1 });
    // B had arrived; its answer was lost with the connection.
    sync.replay({ room: "r", after: 1, ops: [B, ERASE] });
    expect(sync.unsent()).toEqual([C]);
    expect(sync.grid).toEqual(picture([A, B, ERASE, C]));
  });

  it("starts from nothing in another drawing", () => {
    const sync = joined([A]);
    sync.paint(B);
    sync.replay({ room: "another", after: 0, ops: [ERASE] });
    expect(sync.grid).toEqual(picture([]));
    expect(sync.unsent()).toEqual([]);
  });

  it("keeps what a restarted server never got, in the same round", () => {
    const sync = new DrawingSync();
    sync.replay({ room: "run:0:0:first", after: 0, ops: [A] });
    sync.paint(B);
    sync.replay({ room: "run:0:0:second", after: 0, ops: [A] });
    expect(sync.unsent()).toEqual([B]);
    expect(sync.grid).toEqual(picture([A, B]));
    // A round that began again is another drawing.
    sync.replay({ room: "run:0:1:third", after: 0, ops: [] });
    expect(sync.unsent()).toEqual([]);
  });

  it("catches up after a stall over a few frames, and reaches the same picture", () => {
    const sync = joined();
    const ops = Array.from({ length: 40 }, (_unused, index) =>
      pen(index, index * 5, 10, index * 5, 200),
    );
    ops.forEach((op, index) => sync.receive(index + 1, op));
    let frames = 0;
    while (sync.drainSmoothly()) frames += 1;
    expect(frames).toBeGreaterThan(3);
    expect(frames).toBeLessThan(30);
    expect(sync.grid).toEqual(picture(ops));
  });

  it("knows when a message never came", () => {
    const sync = joined();
    for (let number = 2; number < 80; number += 1)
      sync.receive(number, pen(number, 1, 1));
    expect(sync.lost()).toBe(true);
  });

  it("tells what an erasing took and what came back", () => {
    const sync = joined([A]);
    sync.receive(2, ERASE);
    const [erased] = sync.drain();
    expect(erased.op).toEqual(ERASE);
    expect(erased.cells.length).toBeGreaterThan(0);
    expect(erased.cells.every((cell) => sync.grid[cell] < 0)).toBe(true);
    sync.receive(3, GUARD);
    sync.drain();
    expect(sync.grid).toEqual(picture([A]));
  });

  it("gives the whole drawing for the reveal, with what was erased", () => {
    const sync = joined([A, ERASE]);
    const { grid, back } = sync.whole();
    expect(back.length).toBeGreaterThan(0);
    expect(grid).toEqual(picture([A]));
    expect(back.every((cell) => sync.grid[cell] < 0 && grid[cell] >= 0)).toBe(
      true,
    );
  });
});
