import { describe, expect, it } from "vitest";
import { validDrawing } from "@/features/live-game-session/eraser/eraser-canvas";
import {
  SHAPE_DRAWINGS,
  SHAPE_PARTS,
} from "@/features/live-game-session/eraser/eraser-shapes";
import {
  blocksBetween,
  even,
  follow,
  shapeOp,
  shapesFor,
  Stroke,
} from "@/features/live-game-session/eraser/eraser-tools";

const namesFor = (...accepted: string[]) =>
  shapesFor(accepted).flatMap((shape) => shape.names);

describe("a line under the finger", () => {
  it("goes out in pieces that join, each one the server takes", () => {
    const stroke = new Stroke("p", 4, 2, 1, 10, 10);
    stroke.add(12, 10);
    expect(stroke.take()).toEqual(["p", 4, 2, 1, [10, 10, 12, 10]]);
    expect(stroke.take()).toBeNull();
    stroke.add(15, 11);
    expect(stroke.waiting()).toEqual(["p", 4, 2, 1, [12, 10, 15, 11]]);
    expect(stroke.take()).toEqual(["p", 4, 2, 1, [12, 10, 15, 11]]);
  });

  it("is a dot when the finger does not move", () => {
    const stroke = new Stroke("p", 1, 0, 0, 7, 8);
    expect(stroke.take()).toEqual(["p", 1, 0, 0, [7, 8]]);
    stroke.add(7, 8);
    expect(stroke.take()).toBeNull();
  });

  it("never holds more points than one message may carry", () => {
    const stroke = new Stroke("p", 1, 0, 0, 0, 0);
    for (let x = 1; x < 200; x += 1) stroke.add(x, 0);
    const taken = [];
    for (let op = stroke.take(); op; op = stroke.take()) taken.push(op);
    expect(taken.length).toBeGreaterThan(1);
    expect(taken.every(validDrawing)).toBe(true);
    expect((taken.at(-1)![4] as number[]).slice(-2)).toEqual([199, 0]);
  });

  it("follows the finger calmly, and walks a traced line when near it", () => {
    const { soft, at } = follow([100, 100], [110, 100], []);
    expect(soft).toEqual([105, 100]);
    expect(at).toEqual([105, 100]);
    expect(follow([100, 100], [110, 100], [[106, 103]]).at).toEqual([106, 103]);
    expect(follow([100, 100], [110, 100], [[125, 100]]).at).toEqual([105, 100]);
  });
});

describe("shapes", () => {
  it("makes a near circle a circle, and leaves a long one alone", () => {
    expect(even([50, 50], [100, 93])).toEqual([100, 100]);
    expect(even([50, 50], [120, 70])).toEqual([120, 70]);
    // Never outside the page.
    expect(even([200, 100], [255, 146])).toEqual([255, 155]);
    expect(even([200, 10], [255, 4])).toEqual([255, 4]);
  });

  it("are operations the server takes", () => {
    for (const tool of ["line", "box", "oval"] as const)
      expect(validDrawing(shapeOp(tool, 3, 1, 0, [10, 10], [250, 240]))).toBe(
        true,
      );
    expect(shapeOp("line", 3, 1, 0, [1, 2], [3, 4])).toEqual([
      "s",
      3,
      1,
      0,
      0,
      1,
      2,
      3,
      4,
    ]);
  });
});

describe("the tray", () => {
  it("offers parts first, then every small drawing once", () => {
    const shapes = shapesFor(["كلمة ما لها شكل"]);
    expect(shapes.slice(0, SHAPE_PARTS.length)).toEqual(SHAPE_PARTS);
    expect(new Set(shapes).size).toBe(
      SHAPE_PARTS.length + SHAPE_DRAWINGS.length,
    );
  });

  it("never offers the answer, however it is written", () => {
    expect(namesFor("بيت")).not.toContain("بيت");
    expect(namesFor("القطة")).not.toContain("قطوة");
    expect(namesFor("إبريق الشاي")).not.toContain("دلة");
    expect(namesFor("نجمه")).not.toContain("نجمة");
    expect(namesFor("سيارة إسعاف")).not.toContain("سيارة");
    expect(namesFor("فأر")).not.toContain("فار");
    expect(namesFor("بيت")).toContain("فيل");
  });
});

describe("the rival's finger", () => {
  it("crosses every block between two places once", () => {
    expect(blocksBetween([4, 4], [30, 4])).toEqual([0, 1, 2, 3]);
    expect(blocksBetween([4, 4], [4, 4])).toEqual([0]);
  });
});
