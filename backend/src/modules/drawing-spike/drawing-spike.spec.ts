import { DrawingCanvas, DrawingOp, validOp } from './drawing-canvas';
import { DrawingSpikeModule } from './drawing-spike.module';
import { drawingSpikeKey } from './drawing-spike.switch';

const KEY = 'a-key-of-at-least-24-characters';
const STAGING = 'akwaan-api-staging.onrender.com';

describe('drawing spike switch', () => {
  it('is off unless its key is set', () => {
    expect(drawingSpikeKey({})).toBeUndefined();
    expect(drawingSpikeKey({ DRAWING_SPIKE_KEY: 'short' })).toBeUndefined();
    expect(DrawingSpikeModule.register().providers).toEqual([]);
  });

  it('answers on staging and refuses production, whatever is configured', () => {
    const deployed = {
      NODE_ENV: 'production',
      RENDER: 'true',
      DRAWING_SPIKE_KEY: KEY,
    };
    expect(
      drawingSpikeKey({ ...deployed, RENDER_EXTERNAL_HOSTNAME: STAGING }),
    ).toBe(KEY);
    expect(
      drawingSpikeKey({
        ...deployed,
        RENDER_EXTERNAL_HOSTNAME: 'akwaan-api.onrender.com',
      }),
    ).toBeUndefined();
    expect(drawingSpikeKey(deployed)).toBeUndefined();
    // A production host that lost NODE_ENV is still Render, so still off.
    expect(
      drawingSpikeKey({ RENDER: 'true', DRAWING_SPIKE_KEY: KEY }),
    ).toBeUndefined();
  });
});

describe('drawing canvas', () => {
  const play = (...ops: DrawingOp[]) => {
    const canvas = new DrawingCanvas();
    ops.forEach((op) => canvas.apply(op));
    return canvas;
  };
  const at = (canvas: DrawingCanvas, x: number, y: number) =>
    canvas.grid[y * 256 + x];
  const stroke: DrawingOp = ['p', 1, 3, 0, [96, 100, 140, 100]];
  // Blocks are 8 cells wide: this one holds x 96–103, y 96–103.
  const erase: DrawingOp = ['e', 1, [12 * 32 + 12]];

  it('does not bring erased ink back when a later stroke is undone', () => {
    const canvas = play(stroke, erase, ['p', 2, 4, 0, [10, 10, 40, 10]], ['u']);
    expect(at(canvas, 100, 100)).toBe(-1);
    expect(at(canvas, 130, 100)).toBe(3);
    expect(at(canvas, 20, 10)).toBe(-1);
  });

  it('does not bring a stroke back by «صدّ!» after it was undone', () => {
    const canvas = play(stroke, erase, ['u'], ['b', 1]);
    expect(canvas.grid.every((cell) => cell === -1)).toBe(true);
  });

  it('gives a swipe back, except where the drawer drew since', () => {
    const canvas = play(stroke, erase, ['p', 2, 5, 0, [97, 100]], ['b', 1]);
    expect(at(canvas, 97, 100)).toBe(5);
    expect(at(canvas, 102, 100)).toBe(3);
  });

  it('leaves an open shape unfilled', () => {
    const canvas = play(stroke, ['f', 2, 1, 0, 100, 50]);
    expect(at(canvas, 100, 50)).toBe(-1);
  });

  it('takes from each role only what that role may send', () => {
    expect(validOp('drawer', stroke)).toBe(true);
    expect(validOp('drawer', erase)).toBe(false);
    expect(validOp('eraser', erase)).toBe(true);
    expect(validOp('eraser', stroke)).toBe(false);
    expect(validOp('phone', stroke)).toBe(false);
    expect(validOp('drawer', ['p', 1, 3, 0, [96, 256]])).toBe(false);
    expect(validOp('eraser', ['e', 1, [1, 2, 3, 4, 5, 6, 7, 8, 9]])).toBe(
      false,
    );
    const points = (count: number) => new Array<number>(count * 2).fill(1);
    expect(validOp('drawer', ['p', 1, 3, 0, points(41)])).toBe(true);
    expect(validOp('drawer', ['p', 1, 3, 0, points(42)])).toBe(false);
  });
});
