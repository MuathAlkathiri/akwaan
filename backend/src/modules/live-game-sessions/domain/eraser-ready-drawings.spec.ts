import { BLOCKS, DrawingCanvas, SIZE, validDrawing } from './eraser-canvas';
import {
  readyDrawingFor,
  readyDrawings,
  readyTimeline,
  TimedOp,
} from './eraser-ready-drawings';

const SEEDS = ['runtime-1:0:0', 'runtime-2:2:0', 'runtime-3:1:0'];

const strokesOf = (timeline: TimedOp[]) => {
  const strokes = new Map<number, { from: number; points: number[] }>();
  for (const { at, op } of timeline) {
    const [, id, , , points] = op as [string, number, number, number, number[]];
    const stroke = strokes.get(id) ?? { from: at, points: [] };
    stroke.points.push(...points);
    strokes.set(id, stroke);
  }
  return [...strokes.values()];
};
const reach = (points: number[]) => {
  const xs = points.filter((_, index) => index % 2 === 0);
  const ys = points.filter((_, index) => index % 2 === 1);
  return Math.hypot(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  );
};
const inkOf = (timeline: TimedOp[]) => {
  const canvas = new DrawingCanvas();
  for (const { op } of timeline) canvas.apply(op);
  return canvas.grid;
};

describe('the character’s own drawings', () => {
  it('finds one by its word, however it is spelled', () => {
    expect(readyDrawingFor('طيّاره')).toBe('plane');
    expect(readyDrawingFor('كاميرا')).toBe('camera');
    expect(readyDrawingFor('هلال')).toBe('moon');
    expect(readyDrawingFor('فانوس')).toBeNull();
  });

  it.each(SEEDS)(
    'draws every one as any drawer could have, done at 35 to 40 s (%s)',
    (seed) => {
      for (const { id } of readyDrawings) {
        const timeline = readyTimeline(id, seed);
        let last = 0;
        for (const { at, op } of timeline) {
          expect(validDrawing(op)).toBe(true);
          expect(at).toBeGreaterThanOrEqual(last);
          last = at;
        }
        expect([id, last >= 34_500 && last <= 40_000]).toEqual([id, true]);
        expect(
          inkOf(timeline).filter((cell) => cell >= 0).length,
        ).toBeGreaterThan(700);
      }
    },
  );

  it('is the same drawing again from the same seed, and another from another', () => {
    for (const { id } of readyDrawings) {
      expect(readyTimeline(id, SEEDS[0])).toEqual(readyTimeline(id, SEEDS[0]));
      const [one, two] = [SEEDS[0], SEEDS[1]].map((seed) =>
        inkOf(readyTimeline(id, seed)),
      );
      const both = one.filter((cell, at) => cell >= 0 && two[at] >= 0).length;
      const ink = one.filter((cell) => cell >= 0).length;
      expect([id, both < ink * 0.8]).toEqual([id, true]);
    }
  });

  it('stays on the page', () => {
    for (const { id } of readyDrawings)
      for (const seed of SEEDS)
        for (const { points } of strokesOf(readyTimeline(id, seed)))
          expect(points.every((at) => at >= 4 && at <= SIZE - 5)).toBe(true);
    expect(SIZE % BLOCKS).toBe(0);
  });

  it('starts with the biggest shape, leaves small details late, and rests between', () => {
    for (const { id, strokes } of readyDrawings) {
      const sizes = strokes.map(([, points]) => reach(points));
      const biggest = Math.max(...sizes);
      const drawn = strokesOf(readyTimeline(id, SEEDS[0]));
      const small = drawn.filter(({ points }) => reach(points) < biggest / 5);
      // A piece of a long outline may be small too; whole details are not first.
      expect([id, reach(drawn[0].points) > biggest / 5]).toEqual([id, true]);
      if (sizes.some((size) => size < biggest / 6))
        expect([id, small.some(({ from }) => from > 18_000)]).toEqual([
          id,
          true,
        ]);
      const times = readyTimeline(id, SEEDS[0]).map(({ at }) => at);
      const rests = times.filter((at, index) => at - times[index - 1] > 400);
      expect([id, rests.length > 0]).toEqual([id, true]);
    }
  });

  it('gives each word one drawing', () => {
    const words = readyDrawings.flatMap((drawing) => drawing.words);
    expect(new Set(words).size).toBe(words.length);
  });
});
