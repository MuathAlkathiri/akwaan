import * as library from './eraser-ready-drawings.data.json';
import { DrawingOp, MAX_POINTS, SIZE } from './eraser-canvas';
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

/** Where the character's last line ends: late enough to be a race. */
const ENDS_FROM_MS = 35_000;
const ENDS_TO_MS = 39_500;
/** One message from the hand, as often as a phone sends while drawing. */
const STEP_MS = 160;
/** Points on a line are this far apart while it is being bent. */
const APART = 2;
/** Room left at the edge of the page. */
const EDGE = 12;
/** A line longer than this is drawn in pieces, the pen lifted at a corner. */
const PIECE = 230;

type Dot = [x: number, y: number];
type Random = () => number;

/** The same numbers from the same seed, on any server (mulberry32). */
function randomFrom(seed: string): Random {
  let state = 2166136261;
  for (const letter of seed)
    state = Math.imul(state ^ letter.codePointAt(0)!, 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
const between = (random: Random, low: number, high: number): number =>
  low + random() * (high - low);
const either = (random: Random, size: number): number =>
  between(random, -size, size);

/** A slow, aimless swing between -1 and 1: what a hand does along a line. */
function sway(random: Random, wave: number): (along: number) => number {
  const parts = [1, 0.53, 0.29].map((share) => ({
    speed: (2 * Math.PI) / (wave * share * between(random, 0.8, 1.25)),
    from: random() * 2 * Math.PI,
    share,
  }));
  return (along) =>
    parts.reduce(
      (sum, { speed, from, share }) =>
        sum + share * Math.sin(from + along * speed),
      0,
    ) / 1.82;
}

const distance = (one: Dot, two: Dot): number =>
  Math.hypot(two[0] - one[0], two[1] - one[1]);
const lengthOf = (dots: Dot[]): number =>
  dots.reduce(
    (sum, dot, index) => (index ? sum + distance(dots[index - 1], dot) : 0),
    0,
  );
function boxOf(dots: Dot[]) {
  const xs = dots.map(([x]) => x);
  const ys = dots.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return {
    left,
    top,
    width: right - left,
    height: bottom - top,
    middle: [(left + right) / 2, (top + bottom) / 2] as Dot,
  };
}

/** The line again, with a dot every two cells. */
function evenly(points: number[]): Dot[] {
  const dots: Dot[] = [[points[0], points[1]]];
  for (let at = 2; at < points.length; at += 2) {
    const from: Dot = [points[at - 2], points[at - 1]];
    const to: Dot = [points[at], points[at + 1]];
    const steps = Math.max(1, Math.round(distance(from, to) / APART));
    for (let step = 1; step <= steps; step += 1)
      dots.push([
        from[0] + ((to[0] - from[0]) * step) / steps,
        from[1] + ((to[1] - from[1]) * step) / steps,
      ]);
  }
  return dots;
}

/** How sharply the line turns at each dot, 0 to 1. */
const turnAt = (dots: Dot[], at: number): number => {
  const [before, here, next] = [dots[at - 4], dots[at], dots[at + 4]];
  if (!before || !next) return 0;
  const turn = Math.abs(
    Math.atan2(next[1] - here[1], next[0] - here[0]) -
      Math.atan2(here[1] - before[1], here[0] - before[0]),
  );
  return Math.min(turn, 2 * Math.PI - turn) / Math.PI;
};

/** A long outline in several goes, each lift at the corner nearest its turn. */
function pieces(dots: Dot[]): Dot[][] {
  const count = Math.min(5, Math.round((dots.length * APART) / PIECE));
  if (count < 2) return [dots];
  const each = dots.length / count;
  const cuts = [0];
  for (let piece = 1; piece < count; piece += 1) {
    let best = Math.round(piece * each);
    const middle = best;
    for (
      let at = Math.round(middle - each * 0.35);
      at < middle + each * 0.35;
      at += 1
    )
      if (turnAt(dots, at) > turnAt(dots, best) + 0.02) best = at;
    cuts.push(best);
  }
  return cuts.map((cut, index) =>
    dots.slice(cut, (cuts[index + 1] ?? dots.length - 1) + 1),
  );
}

/** The whole picture a little crooked, squeezed, bent and off the middle. */
function crooked(random: Random, all: Dot[]): (dot: Dot) => Dot {
  const { middle, width, height } = boxOf(all);
  const angle = (either(random, 9) * Math.PI) / 180;
  const size = between(random, 0.86, 1.04);
  const squeeze = between(random, 0.88, 1.13);
  const [wide, tall] = [size * squeeze, size / squeeze];
  const lean = either(random, 0.12);
  const bend = Math.max(width, height) * 0.045;
  const [bendX, bendY] = [sway(random, 230), sway(random, 230)];
  const free = Math.max(0, (SIZE - Math.max(width, height) * size) / 2 - EDGE);
  const to: Dot = [
    SIZE / 2 + either(random, free * 0.75),
    SIZE / 2 + either(random, free * 0.75),
  ];
  return ([atX, atY]) => {
    const x = (atX - middle[0]) * wide + bend * bendX(atY + atX * 0.3);
    const y = (atY - middle[1]) * tall + bend * bendY(atX - atY * 0.3);
    const leant = x + lean * y;
    return [
      to[0] + leant * Math.cos(angle) - y * Math.sin(angle),
      to[1] + leant * Math.sin(angle) + y * Math.cos(angle),
    ];
  };
}

/** One line as a finger makes it: soft corners, a shake, and a missed end. */
function byHand(random: Random, dots: Dot[], loose: number): Dot[] {
  if (dots.length < 3) return dots;
  const length = lengthOf(dots);
  // A small detail shakes less, or nothing would be left of it.
  const scale = Math.min(1, length / 110) * loose;
  const round = Math.round(3 * scale);
  const [shakeX, shakeY] = [sway(random, 150), sway(random, 150)];
  const [tremorX, tremorY] = [sway(random, 34), sway(random, 34)];
  const slip = [either(random, 9), either(random, 9)].map((by) => by * scale);
  const drawn = dots.map((_, at): Dot => {
    const near = dots.slice(Math.max(0, at - round), at + round + 1);
    const along = at * APART;
    const share = at / (dots.length - 1);
    return [0, 1].map((axis) => {
      const smooth = near.reduce((sum, dot) => sum + dot[axis], 0);
      const [shake, tremor] = axis ? [shakeY, tremorY] : [shakeX, tremorX];
      return (
        smooth / near.length +
        5.5 * scale * shake(along) +
        0.8 * scale * tremor(along) +
        slip[axis] * share * share
      );
    }) as Dot;
  });
  // The finger goes on past the end, or leaves too early.
  const over = Math.round(between(random, -2, 4) * scale);
  if (over < 0 && drawn.length > 12) return drawn.slice(0, over);
  const [from, end] = [drawn[Math.max(0, drawn.length - 5)], drawn.at(-1)!];
  const far = distance(from, end) || 1;
  for (let step = 1; step <= over; step += 1)
    drawn.push([
      end[0] + ((end[0] - from[0]) / far) * step * APART,
      end[1] + ((end[1] - from[1]) / far) * step * APART,
    ]);
  return drawn;
}

interface Line {
  colour: number;
  dots: Dot[];
  /** How long the hand rests before it, against the other rests. */
  rest: number;
}

/** Its parts touch, so a loose hand leaves nothing to know it by. */
const CROWDED = new Set(['satellite']);

/** The drawing's lines in the order a person makes them. */
function linesOf(
  random: Random,
  { id, strokes }: (typeof readyDrawings)[number],
): Line[] {
  // An outline alone has no detail to help it, so it is drawn with more care.
  const care = strokes.length === 1 || CROWDED.has(id);
  const loose = care ? 0.55 : 1;
  const shapes = strokes.map(([colour, points]) => ({
    colour,
    dots: evenly(points),
  }));
  const place = crooked(
    random,
    shapes.flatMap(({ dots }) => dots),
  );
  const reach = (dots: Dot[]) => {
    const { width, height } = boxOf(dots);
    return Math.hypot(width, height);
  };
  const biggest = Math.max(...shapes.map(({ dots }) => reach(dots)));
  const inOrder = shapes
    .map((shape) => {
      const size = reach(shape.dots) / biggest;
      // Shapes much alike in size keep a loose order; a detail never leads.
      return { ...shape, size, turn: size * between(random, 0.9, 1.1) };
    })
    .sort((one, two) => two.turn - one.turn);
  const lines: Line[] = [];
  let details = false;
  for (const { colour, dots, size } of inOrder) {
    // Each part is a little too big or small, and a little out of place.
    const own = 1 + either(random, 0.1) * loose;
    const move = [either(random, 5), either(random, 5)].map(
      (by) => by * loose * Math.max(0.35, size),
    );
    const placed = dots.map(place);
    const { middle } = boxOf(placed);
    const part = placed.map(([x, y]): Dot => [
      middle[0] + (x - middle[0]) * own + move[0],
      middle[1] + (y - middle[1]) * own + move[1],
    ]);
    const goes = pieces(part);
    goes.forEach((piece, index) => {
      const rest = index
        ? between(random, 0.3, 0.8)
        : between(random, 0.7, 1.6);
      // A look at the drawing before the small things that give it away.
      const look = !details && size < 0.4 && lines.length ? 2.5 : 0;
      if (look) details = true;
      lines.push({
        colour,
        dots: byHand(random, piece, loose),
        rest: rest + look,
      });
    });
    // Not happy with a line: over part of it once more, beside the first.
    const again = goes[Math.floor(random() * goes.length)];
    if (random() < 0.4 && again.length > 24 && !CROWDED.has(id)) {
      const many = Math.round(again.length * between(random, 0.3, 0.55));
      const from = Math.floor(random() * (again.length - many));
      lines.push({
        colour,
        dots: byHand(random, again.slice(from, from + many), loose * 1.3),
        rest: between(random, 0.5, 1),
      });
    }
  }
  return lines;
}

/**
 * One drawing as a person would make it on a phone, from the round's own seed.
 *
 * The same seed always gives the same operations at the same times, so a phone
 * that comes back and a server that restarts go on with the same drawing.
 */
export function readyTimeline(id: string, seed: string): TimedOp[] {
  const drawing = readyDrawings.find((one) => one.id === id);
  if (!drawing) return [];
  const random = randomFrom(`${seed}:${id}`);
  const lines = linesOf(random, drawing);
  const cell = (value: number) =>
    Math.min(SIZE - 1 - EDGE / 2, Math.max(EDGE / 2, Math.round(value)));

  // How long each step of each line takes, before it is fitted to the clock.
  const paced = lines.map(({ dots }) => {
    const speed = between(random, 0.75, 1.35);
    const uneven = sway(random, 70);
    const ease = Math.min(1, 40 / dots.length + 0.35);
    return dots.map((_, at) =>
      at
        ? (speed + 2.2 * turnAt(dots, at)) *
          (1 + 0.45 * uneven(at * APART)) *
          // A short line is slower for its size than a long one.
          (0.6 + ease)
        : dots.length < 3
          ? 5
          : 0,
    );
  });
  const starts = between(random, 1_000, 2_200);
  const whole = between(random, ENDS_FROM_MS, ENDS_TO_MS) - starts;
  const rests = lines.slice(1).reduce((sum, { rest }) => sum + rest, 0);
  // Rests are at most two fifths of the time, and none is a stop.
  const restMs = Math.min((whole * 0.4) / Math.max(rests, 0.1), 1_500);
  const penMs =
    (whole - rests * restMs) / paced.flat().reduce((sum, one) => sum + one, 0);

  const timeline: TimedOp[] = [];
  let now = starts;
  lines.forEach(({ colour, dots, rest }, index) => {
    if (index) now += rest * restMs;
    let batch: number[] = [];
    let sent = now;
    const flush = () => {
      timeline.push({
        at: Math.round(now),
        op: ['p', index + 1, colour, 0, batch],
      });
      batch = batch.slice(-2);
      sent = now;
    };
    dots.forEach((dot, at) => {
      now += paced[index][at] * penMs;
      const [x, y] = [cell(dot[0]), cell(dot[1])];
      if (batch.at(-2) !== x || batch.at(-1) !== y) batch.push(x, y);
      if (
        batch.length > 2 &&
        (now - sent >= STEP_MS || batch.length >= MAX_POINTS * 2)
      )
        flush();
    });
    if (batch.length > 2 || dots.length < 3) flush();
  });
  return timeline;
}
