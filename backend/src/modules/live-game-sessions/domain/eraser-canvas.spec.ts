import {
  BLOCKS,
  DrawingCanvas,
  DrawingOp,
  SIZE,
  validDrawing,
} from './eraser-canvas';

const at = (canvas: DrawingCanvas, x: number, y: number) =>
  canvas.grid[y * SIZE + x];
const blockAt = (x: number, y: number) =>
  Math.floor(y / 8) * BLOCKS + Math.floor(x / 8);
const played = (...ops: DrawingOp[]) => {
  const canvas = new DrawingCanvas();
  for (const op of ops) canvas.apply(op);
  return canvas;
};

describe('the «رسمسح» canvas', () => {
  const dot: DrawingOp = ['p', 1, 3, 0, [100, 100]];
  const onDot = blockAt(100, 100);

  it('gives the same picture for the same operations, live or replayed', () => {
    const ops: DrawingOp[] = [
      ['p', 1, 3, 1, [40, 40, 90, 70, 60, 120]],
      ['s', 2, 5, 0, 2, 30, 30, 120, 90],
      ['f', 3, 2, 0, 70, 50],
      ['e', 1, [blockAt(70, 50), blockAt(40, 40)]],
      ['s', 4, 1, 1, 1, 10, 140, 80, 200],
      ['u'],
      ['b', 1],
      ['r', 5, 0, 0, [70, 50, 80, 55]],
    ];
    const live = new DrawingCanvas();
    ops.forEach((op, index) => {
      live.apply(op);
      expect([...played(...ops.slice(0, index + 1)).grid]).toEqual([
        ...live.grid,
      ]);
    });
    expect(live.grid.some((cell) => cell >= 0)).toBe(true);
  });

  it('gives erased ink back only where the drawer has not drawn since', () => {
    const canvas = played(dot, ['e', 1, [onDot]]);
    expect(at(canvas, 100, 100)).toBe(-1);
    canvas.apply(['p', 2, 7, 0, [100, 100]]);
    canvas.apply(['b', 1]);
    expect(at(canvas, 100, 100)).toBe(7);
  });

  it('gives back the whole swipe, however many messages it took', () => {
    const far: DrawingOp = ['p', 2, 4, 0, [180, 180]];
    const canvas = played(
      dot,
      far,
      ['e', 1, [onDot]],
      ['e', 1, [blockAt(180, 180)]],
      ['b', 1],
    );
    expect([at(canvas, 100, 100), at(canvas, 180, 180)]).toEqual([3, 4]);
  });

  it('never brings erased ink back by undo', () => {
    const canvas = played(
      dot,
      ['p', 2, 4, 0, [180, 180]],
      ['e', 1, [onDot]],
      ['u'],
    );
    expect(at(canvas, 180, 180)).toBe(-1);
    expect(at(canvas, 100, 100)).toBe(-1);
  });

  it('undoes one action whole, twenty steps back and no more', () => {
    const canvas = new DrawingCanvas();
    for (let id = 1; id <= 21; id += 1)
      canvas.apply(['p', id, 3, 0, [id * 10, 20]]);
    for (let step = 0; step < 30; step += 1) canvas.apply(['u']);
    expect(at(canvas, 10, 20)).toBe(3);
    expect(at(canvas, 20, 20)).toBe(-1);
  });

  it('fills a closed shape and leaves an open one alone', () => {
    const closed = played(
      ['s', 1, 3, 0, 1, 50, 50, 100, 100],
      ['f', 2, 5, 0, 75, 75],
    );
    expect(at(closed, 75, 75)).toBe(5);
    const open = played(
      ['s', 1, 3, 0, 0, 50, 50, 100, 100],
      ['f', 2, 5, 0, 75, 20],
    );
    expect(at(open, 75, 20)).toBe(-1);
  });

  it('says which blocks a swipe would really take, up to a limit', () => {
    const canvas = played(['s', 1, 3, 0, 0, 20, 100, 200, 100]);
    const row = [4, 8, 12, 16].map((column) => 12 * BLOCKS + column);
    expect(canvas.takeable([0, ...row], 3)).toEqual(row.slice(0, 3));
    expect(canvas.takeable([0, 1], 8)).toEqual([]);
  });
});

describe('what counts as a drawing operation', () => {
  it.each<[string, unknown]>([
    ['a colour that does not exist', ['p', 1, 9, 0, [1, 1]]],
    ['a point off the canvas', ['p', 1, 1, 0, [256, 1]]],
    ['a half point', ['p', 1, 1, 0, [1, 1, 2]]],
    ['a fraction', ['p', 1, 1, 0, [1.5, 1]]],
    ['over forty points', ['p', 1, 1, 0, Array(84).fill(1)]],
    ['a shape that does not exist', ['s', 1, 1, 0, 3, 1, 1, 2, 2]],
    ['something extra', ['u', 1]],
    ['the rival’s eraser', ['e', 1, [3]]],
    ['a «صدّ!»', ['b', 1]],
    ['words', ['p', 1, 1, 0, ['سيارة', 1]]],
    ['nothing', null],
  ])('refuses %s', (_, op) => expect(validDrawing(op)).toBe(false));

  it.each<[string, unknown]>([
    ['pen', ['p', 1, 1, 0, Array(82).fill(1)]],
    ['rubber', ['r', 1, 0, 1, [5, 5]]],
    ['shape', ['s', 1, 1, 0, 2, 1, 1, 2, 2]],
    ['fill', ['f', 1, 1, 0, 1, 1]],
    ['clear', ['c', 4]],
    ['undo', ['u']],
  ])('takes a %s', (_, op) => expect(validDrawing(op)).toBe(true));
});
