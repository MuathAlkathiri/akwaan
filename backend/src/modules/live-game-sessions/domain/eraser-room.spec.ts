import { BLOCKS, SIZE } from './eraser-canvas';
import {
  ERASER_BLOCKS_PER_ROUND,
  ERASER_MAX_OPS,
  EraserRoom,
} from './eraser-room';

/** A wall of ink, so every block has something to take. */
const inked = () => {
  const room = new EraserRoom();
  for (let row = 0; row < BLOCKS; row += 1)
    room.draw(['s', 1, 3, 0, 0, 0, row * 8 + 4, SIZE - 1, row * 8 + 4]);
  return room;
};
/** Blocks far enough apart that none empties another. */
const spaced = (count: number, from = 0) =>
  Array.from({ length: count }, (_, i) => {
    const n = from + i;
    return Math.floor(n / 8) * 4 * BLOCKS + (n % 8) * 4;
  });

describe('the rival’s eraser', () => {
  it('takes at most 8 blocks a swipe and 20 a round', () => {
    const room = inked();
    expect(room.erase(1, spaced(12), 1_000)?.op).toEqual(['e', 1, spaced(8)]);
    expect(room.erase(1, spaced(2, 12), 1_100)).toBeNull();
    expect(room.erase(2, spaced(8, 8), 4_000)?.op[2]).toHaveLength(8);
    expect(room.erase(3, spaced(8, 16), 7_000)?.op[2]).toHaveLength(4);
    expect(room.state()).toMatchObject({ left: 0 });
    expect(room.erase(4, spaced(1, 30), 20_000)).toBeNull();
    expect(ERASER_BLOCKS_PER_ROUND).toBe(20);
  });

  it('rests 3 seconds from the lift', () => {
    const room = inked();
    room.erase(1, spaced(2), 1_000);
    room.lift(1, 1_500);
    expect(room.erase(2, spaced(1, 4), 4_499)).toBeNull();
    expect(room.erase(2, spaced(1, 4), 4_500)).not.toBeNull();
  });

  it('cannot start a new swipe to escape the rest or the 8', () => {
    const room = inked();
    room.erase(1, spaced(2), 1_000);
    expect(room.erase(2, spaced(1, 4), 1_100)).toBeNull();
    // The swipe it claimed to leave is over, so going back to it fails too.
    expect(room.erase(1, spaced(1, 4), 1_200)).toBeNull();
  });

  it('is over 2 seconds after its last block when nobody says it lifted', () => {
    const room = inked();
    room.erase(1, spaced(2), 1_000);
    expect(room.erase(1, spaced(1, 4), 3_001)).toBeNull();
    expect(room.erase(2, spaced(1, 4), 5_999)).toBeNull();
    expect(room.erase(2, spaced(1, 4), 6_000)).not.toBeNull();
  });

  it('pays nothing for empty paper, and does not rest after it', () => {
    const room = new EraserRoom();
    room.draw(['p', 1, 3, 0, [4, 4]]);
    expect(room.erase(1, [500], 1_000)).toBeNull();
    expect(room.state()).toMatchObject({ left: 20 });
    expect(room.erase(2, [0], 1_010)?.op).toEqual(['e', 2, [0]]);
  });

  it.each<[string, unknown, unknown]>([
    ['a block off the canvas', 1, [1024]],
    ['a negative block', 1, [-1]],
    ['no list', 1, 'x'],
    ['too many at once', 1, Array(9_000).fill(1)],
    ['a swipe that is not a number', 'x', [1]],
  ])('refuses %s', (_, swipe, blocks) =>
    expect(inked().erase(swipe, blocks, 1_000)).toBeNull(),
  );
});

describe('«صدّ!»', () => {
  const swiped = () => {
    const room = inked();
    room.erase(1, spaced(3), 1_000);
    return room;
  };

  it('returns the whole swipe and the rival still loses those blocks', () => {
    const room = inked();
    const before = [...room.canvas.grid];
    room.erase(1, spaced(2), 1_000);
    room.erase(1, spaced(1, 2), 1_500);
    room.lift(1, 1_600);
    expect(room.guard(2_000)?.op).toEqual(['b', 1]);
    expect([...room.canvas.grid]).toEqual(before);
    expect(room.state()).toMatchObject({ left: 17, guardUsed: true });
  });

  it('counts while the swipe runs, and stops it', () => {
    const room = swiped();
    expect(room.guard(1_050)).not.toBeNull();
    expect(room.erase(1, spaced(1, 4), 1_100)).toBeNull();
  });

  it('counts at 2 s after the lift plus the delay allowance, not after', () => {
    const lifted = () => {
      const room = swiped();
      room.lift(1, 1_200);
      return room;
    };
    expect(lifted().guard(3_500)).not.toBeNull();
    expect(lifted().guard(3_501)).toBeNull();
  });

  it('cannot be cut short or stretched by when the rival says it lifted', () => {
    const room = swiped();
    room.lift(1, 1_200);
    room.lift(1, 9_000);
    expect(room.guard(3_501)).toBeNull();
    const silent = swiped();
    expect(silent.guard(5_300)).not.toBeNull();
    expect(swiped().guard(5_301)).toBeNull();
  });

  it('works once a round', () => {
    const room = swiped();
    room.guard(1_100);
    expect(room.guard(1_200)).toBeNull();
    room.erase(2, spaced(2, 4), 5_000);
    expect(room.guard(5_100)).toBeNull();
  });

  it('needs a swipe', () => expect(inked().guard(1_000)).toBeNull());
});

describe('the drawing’s own limits', () => {
  it('stops drawing at 4,000 operations but not the rival or «صدّ!»', () => {
    const room = inked();
    let last = room.log.length;
    for (;;) {
      const number = room.draw(['p', 1, 3, 0, [4, 4]]);
      if (number === null) break;
      last = number;
    }
    expect(last).toBe(ERASER_MAX_OPS);
    expect(room.erase(1, spaced(1), 1_000)?.number).toBe(ERASER_MAX_OPS + 1);
    expect(room.guard(1_100)?.number).toBe(ERASER_MAX_OPS + 2);
  });

  it('refuses what a drawer may not send', () => {
    const room = inked();
    expect(room.draw(['e', 1, [3]])).toBeNull();
    expect(room.draw(['b', 1])).toBeNull();
    expect(room.draw({ word: 'x' })).toBeNull();
  });
});

describe('after a restart', () => {
  it('has the same picture, budget, rest and «صدّ!» as before', () => {
    const room = inked();
    room.erase(1, spaced(5), 1_000);
    room.lift(1, 1_200);
    const again = EraserRoom.restore(
      JSON.parse(JSON.stringify(room.snapshot())),
    );
    expect([...again.canvas.grid]).toEqual([...room.canvas.grid]);
    expect(again.state()).toEqual(room.state());
    expect(again.erase(2, spaced(1, 8), 4_199)).toBeNull();
    expect(again.guard(2_000)?.op).toEqual(['b', 1]);
    expect(again.guard(2_100)).toBeNull();
  });
});
