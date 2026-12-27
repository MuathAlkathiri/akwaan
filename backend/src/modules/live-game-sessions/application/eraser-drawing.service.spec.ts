import { DrawingOp } from '../domain/eraser-canvas';
import { EraserRoomSnapshot } from '../domain/eraser-room';
import {
  EraserGame,
  eraserPlayers,
  eraserWords,
} from '../domain/eraser.fixture';
import { EraserDrawingService } from './eraser-drawing.service';
import { GameplayObserverRegistry } from './gameplay-observer.registry';

const LINE: DrawingOp = ['p', 1, 0, 0, [10, 100, 200, 100]];
const pen = (action: number, y: number): DrawingOp => [
  'p',
  action,
  0,
  0,
  [10, y, 200, y],
];

/** What the database keeps, by value, as a restarted server would read it. */
class Store {
  readonly saved = new Map<string, string>();
  saves = 0;
  broken = false;
  async load(id: string): Promise<EraserRoomSnapshot | null> {
    if (this.broken) throw new Error('no database');
    const found = this.saved.get(id);
    return found ? (JSON.parse(found) as EraserRoomSnapshot) : null;
  }
  async save(id: string, snapshot: string): Promise<void> {
    if (this.broken) throw new Error('no database');
    this.saves += 1;
    this.saved.set(id, snapshot);
  }
}

/** One match, one server at a time, on a clock the test moves. */
class Table {
  readonly store = new Store();
  readonly sent: {
    op?: [number, DrawingOp];
    state?: unknown;
    except?: string;
  }[] = [];
  service!: EraserDrawingService;
  revision = 1;
  suspended = false;

  constructor(readonly game: EraserGame) {
    this.boot();
  }

  /** A new process: nothing in memory but what the database gives back. */
  boot(): void {
    this.service?.stop();
    this.service = new EraserDrawingService(
      {
        findBySessionId: async () => ({ serialize: () => this.state() }),
      } as never,
      { now: () => new Date(Date.now()) },
      this.store as never,
      new GameplayObserverRegistry(),
    );
    this.service.audience = {
      op: (_, number, op, except) =>
        this.sent.push({ op: [number, op], ...(except ? { except } : {}) }),
      state: (_, state) => this.sent.push({ state }),
    };
  }

  state() {
    return {
      id: 'r',
      sessionId: 's',
      modeKey: 'eraser',
      status: 'active',
      revision: this.revision,
      suspendedAt: this.suspended ? 'x' : null,
      runtimeState: this.game.runtime,
    } as never;
  }

  /** The game moves on, and the server's observers hear of it. */
  async play(move: (game: EraserGame) => unknown): Promise<void> {
    this.game.now = new Date(Date.now());
    move(this.game);
    this.revision += 1;
    await this.service.onRuntimeMutated({
      sessionId: 's',
      runtimeId: 'r',
      runtimeState: this.state(),
    });
  }

  async join(after = 0, room?: string) {
    return (await this.service.join('s', { after, room }))!;
  }

  async send(op: unknown, by = String(this.game.runtime.drawerId)) {
    const { room } = await this.join();
    return this.service.send('s', { participantId: by, room, op, from: by });
  }

  erase(swipe: number, blocks: number[]) {
    return this.send(['e', swipe, blocks], String(this.game.runtime.eraserId));
  }
}

const drawing = async (game = new EraserGame()) => {
  jest.setSystemTime(game.now);
  game.open();
  jest.setSystemTime(game.now);
  const table = new Table(game);
  await table.play((g) => g.drawing());
  return table;
};
const wait = (seconds: number) => jest.advanceTimersByTimeAsync(seconds * 1000);
/** The blocks under a line at y = 100, from the left. */
const under = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => 12 * 32 + from + index);

describe('the live drawing', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('numbers what the drawer sends and shows it to everybody else', async () => {
    const table = await drawing();
    expect(await table.send(LINE)).toBe(1);
    expect(table.sent).toEqual([
      { op: [1, LINE], except: table.game.runtime.drawerId },
    ]);
    expect(await table.join()).toMatchObject({ after: 0, ops: [LINE] });
  });

  it('refuses every other player, and every trick of a lying drawer', async () => {
    const table = await drawing();
    await table.send(LINE);
    const drawer = String(table.game.runtime.drawerId);
    const eraser = String(table.game.runtime.eraserId);
    for (const { participantId } of table.game.participants) {
      if (participantId !== drawer)
        expect(await table.send(pen(2, 50), participantId)).toBeNull();
      if (participantId !== eraser)
        expect(
          await table.send(['e', 1, under(2, 2)], participantId),
        ).toBeNull();
      if (participantId !== drawer)
        expect(await table.send(['b', 1], participantId)).toBeNull();
    }
    for (const op of [
      null,
      'x',
      [],
      ['p', 1],
      ['b', 1],
      ['p', 2, 99, 0, [1, 1]],
    ])
      expect(await table.send(op)).toBeNull();
    expect((await table.join()).ops).toHaveLength(1);
  });

  it('takes only the ink there, and tells everybody including the eraser', async () => {
    const table = await drawing();
    await table.send(LINE);
    table.sent.length = 0;
    expect(await table.erase(1, [0, ...under(2, 12)])).toBe(2);
    expect(table.sent[0]).toEqual({ op: [2, ['e', 1, under(2, 8)]] });
    expect(table.sent[1].state).toMatchObject({ left: 12, swipe: 1 });
  });

  it('gives a swipe back to «صدّ!» once, and to nobody late', async () => {
    const table = await drawing();
    await table.send(LINE);
    await table.erase(1, under(2, 3));
    await table.service.lift('s', {
      participantId: String(table.game.runtime.eraserId),
      swipe: 1,
    });
    await wait(1.9);
    expect(await table.send(['b', 0])).toBe(3);
    expect((await table.join()).state).toMatchObject({
      guardUsed: true,
      left: 17,
    });
    await wait(3);
    await table.erase(2, under(2, 3));
    expect(await table.send(['b', 0])).toBeNull();
  });

  it('refuses everything while the challenge is put aside, and charges no time', async () => {
    const table = await drawing();
    await table.send(LINE);
    await table.erase(1, under(2, 8));
    await wait(1);
    table.suspended = true;
    await table.play(() => undefined);
    expect(await table.send(pen(2, 50))).toBeNull();
    await wait(60);
    // Picked up again: the runtime moves its own times forward by the pause.
    table.suspended = false;
    await table.play((game) => {
      for (const key of ['endsAt', 'deadlineAt'])
        game.runtime[key] = new Date(
          Date.parse(String(game.runtime[key])) + 60_000,
        ).toISOString();
    });
    expect(await table.send(pen(2, 50))).toBe(3);
    // One second of the three has passed, not sixty-one.
    expect(await table.erase(2, under(11, 2))).toBeNull();
    await wait(2);
    expect(await table.erase(3, under(11, 2))).toBe(4);
  });

  it('refuses what comes after the 60 seconds or the reveal', async () => {
    const table = await drawing();
    await wait(59.9);
    expect(await table.send(LINE)).toBe(1);
    await wait(0.2);
    expect(await table.send(pen(2, 50))).toBeNull();
    const other = await drawing();
    await other.send(LINE);
    await other.play((game) => game.guess('طيارة'));
    expect(await other.send(pen(2, 50))).toBeNull();
    // The reveal still needs it.
    expect((await other.join()).ops).toEqual([LINE]);
  });

  it('starts a clean sheet for each round and each replaced drawer', async () => {
    const table = await drawing();
    await table.send(LINE);
    const first = (await table.join()).room;
    await table.play((game) => game.drop(String(game.runtime.drawerId)));
    await wait(8);
    await table.play((game) => game.send('expire-eraser'));
    await table.play((game) => game.pick(1));
    const second = await table.join(1, first);
    expect(second.room).not.toBe(first);
    expect(second).toMatchObject({ after: 0, ops: [] });
    // A late message for the old sheet does not land on the new one.
    expect(
      await table.service.send('s', {
        participantId: String(table.game.runtime.drawerId),
        room: first,
        op: LINE,
        from: 'x',
      }),
    ).toBeNull();
  });

  it('sends a returning phone only what it missed', async () => {
    const table = await drawing();
    await table.send(LINE);
    await table.send(pen(2, 50));
    const { room } = await table.join();
    expect(await table.join(1, room)).toMatchObject({
      after: 1,
      ops: [pen(2, 50)],
    });
    // Nonsense counts are answered with everything.
    for (const after of [-1, 7, 1.5, NaN])
      expect(await table.join(after, room)).toMatchObject({ after: 0 });
  });

  it('has nothing to show before the word is chosen', async () => {
    const game = new EraserGame().open();
    jest.setSystemTime(game.now);
    expect(await new Table(game).join()).toBeUndefined();
  });

  describe('when the server restarts', () => {
    it('goes on with the drawing, the budget and the used «صدّ!»', async () => {
      const table = await drawing();
      await table.send(LINE);
      await wait(2.1);
      await table.erase(1, under(2, 5));
      await table.send(['b', 0]);
      await wait(0.1);
      const before = await table.join();
      table.boot();
      const after = await table.join(3, before.room);
      // Another server cannot promise the same numbers, so it says it all again.
      expect(after.room).not.toBe(before.room);
      expect(after).toMatchObject({ after: 0, ops: before.ops });
      expect(after.state).toEqual(before.state);
      expect(await table.erase(1, under(2, 1))).toBeNull();
      expect(await table.send(['b', 0])).toBeNull();
      expect(await table.send(pen(2, 50))).toBe(4);
    });

    it('loses two seconds of drawing at the most', async () => {
      const table = await drawing();
      for (let second = 0; second < 5; second += 1) {
        await table.send(pen(second + 1, 20 + second * 20));
        await wait(1);
      }
      table.boot();
      expect((await table.join()).ops.length).toBeGreaterThanOrEqual(3);
    });

    it('still has the drawing to reveal', async () => {
      const table = await drawing();
      await table.send(LINE);
      await table.play((game) => game.guess('طيارة'));
      await wait(0);
      table.boot();
      expect((await table.join()).ops).toEqual([LINE]);
    });

    it('never puts an empty sheet over one it could not read', async () => {
      const table = await drawing();
      await table.send(LINE);
      await wait(2.1);
      table.boot();
      table.store.broken = true;
      await expect(table.join()).rejects.toThrow('no database');
      table.store.broken = false;
      expect((await table.join()).ops).toEqual([LINE]);
    });
  });

  it('writes at most every two seconds, and nothing when nothing changed', async () => {
    const table = await drawing();
    for (let index = 0; index < 100; index += 1) {
      await table.send(pen(index + 1, 10 + index));
      await wait(0.04);
    }
    expect(table.store.saves).toBeLessThanOrEqual(2);
    await wait(2.1);
    const saves = table.store.saves;
    await wait(20);
    expect(table.store.saves).toBe(saves);
  });

  it('tries again when a save fails', async () => {
    const table = await drawing();
    await table.join();
    table.store.broken = true;
    await table.send(LINE);
    await wait(2.1);
    table.store.broken = false;
    await wait(2.1);
    table.boot();
    expect((await table.join()).ops).toEqual([LINE]);
  });

  describe('when the character draws', () => {
    const withPlane = async () => {
      const words = eraserWords();
      words[0] = { ...words[0], ready: 'plane' };
      return drawing(new EraserGame(eraserPlayers(1), words));
    };

    it('draws by itself, and the rival can erase it', async () => {
      const table = await withPlane();
      await wait(10);
      const early = (await table.join()).ops.length;
      await wait(10);
      expect((await table.join()).ops.length).toBeGreaterThan(early);
      expect(await table.send(LINE, 'team-a-p1')).toBeNull();
      const inked = Array.from({ length: 1024 }, (_, block) => block);
      expect(await table.erase(1, inked.slice(300, 364))).not.toBeNull();
      // The lone guesser holds «صدّ!».
      expect(await table.send(['b', 0], 'team-a-p1')).not.toBeNull();
    });

    it('goes on from where it was after a pause and after a restart', async () => {
      const table = await withPlane();
      await wait(10);
      table.boot();
      await table.join();
      await wait(20);
      const { ops } = await table.join();
      const { ops: whole } = await (async () => {
        const straight = await withPlane();
        await wait(30);
        return straight.join();
      })();
      expect(ops).toEqual(whole);
    });
  });
});
