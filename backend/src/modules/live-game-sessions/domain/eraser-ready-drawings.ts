import * as library from './eraser-ready-drawings.data.json';
import { DrawingOp, MAX_POINTS } from './eraser-canvas';
import { guessKey } from '../../world-content/domain/eraser-content.policy';

/**
 * What the Akwaan character draws for a team of one.
 *
 * Shapes from Lucide (ISC licence, lucide.dev/license), turned into pen strokes
 * by `ai/scripts/build_eraser_ready_drawings.mjs`. They stay on the server: a
 * phone that could read this list could look the drawing up.
 */
export const readyDrawings = library.drawings as unknown as {
  id: string;
  words: string[];
  strokes: [colour: number, points: number[]][];
}[];

/** The pen starts after a breath, and is done while a guess still pays three. */
const STARTS_AT_MS = 1_000;
const DRAWS_FOR_MS = 25_000;
const STEP_MS = 160;

const byWord = new Map(
  readyDrawings.flatMap((drawing) =>
    drawing.words.map((word) => [guessKey(word), drawing.id] as const),
  ),
);

export const readyDrawingFor = (word: string): string | null =>
  byWord.get(guessKey(word)) ?? null;

export interface TimedOp {
  /** Milliseconds since the round began. */
  at: number;
  op: DrawingOp;
}

const timelines = new Map<string, TimedOp[]>();

/** One drawing at a steady hand's pace. Always the same operations. */
export function readyTimeline(id: string): TimedOp[] {
  const known = timelines.get(id);
  if (known) return known;
  const strokes = readyDrawings.find((one) => one.id === id)?.strokes ?? [];
  const length = (points: number[]) => {
    let total = 0;
    for (let at = 2; at < points.length; at += 2)
      total += Math.hypot(
        points[at] - points[at - 2],
        points[at + 1] - points[at - 1],
      );
    // A dot takes a moment as well.
    return Math.max(total, 4);
  };
  const whole = strokes.reduce((sum, [, points]) => sum + length(points), 0);
  const step = (whole / DRAWS_FOR_MS) * STEP_MS;
  const timeline: TimedOp[] = [];
  let drawn = 0;
  strokes.forEach(([colour, points], index) => {
    let batch = points.slice(0, 2);
    let since = 0;
    const flush = () => {
      timeline.push({
        at: STARTS_AT_MS + Math.round((drawn / whole) * DRAWS_FOR_MS),
        op: ['p', index + 1, colour, 0, batch],
      });
      batch = batch.slice(-2);
      since = 0;
    };
    for (let at = 2; at < points.length; at += 2) {
      let [x, y] = points.slice(at - 2, at);
      const [toX, toY] = points.slice(at, at + 2);
      for (;;) {
        const left = Math.hypot(toX - x, toY - y);
        const go = Math.min(left, step - since);
        if (left > 0) {
          x += ((toX - x) * go) / left;
          y += ((toY - y) * go) / left;
        }
        since += go;
        drawn += go;
        const [cellX, cellY] = [Math.round(x), Math.round(y)];
        if (
          batch[batch.length - 2] !== cellX ||
          batch[batch.length - 1] !== cellY
        )
          batch.push(cellX, cellY);
        if (since >= step - 1e-6 || batch.length >= MAX_POINTS * 2) flush();
        if (go >= left) break;
      }
    }
    if (points.length <= 2) drawn += 4;
    if (batch.length > 2 || points.length <= 2) flush();
  });
  timelines.set(id, timeline);
  return timeline;
}
