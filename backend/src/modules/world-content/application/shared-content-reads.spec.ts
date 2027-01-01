import { Schema } from 'mongoose';
import * as changes from '../persistence/content-changes';
import { SHARED_CONTENT_MS, SharedContentReads } from './shared-content-reads';

/** Fires the hooks a write through the model would. */
const write = (schema: Schema, name: string, target: object) =>
  new Promise<void>((resolve, reject) =>
    (
      schema as unknown as {
        s: {
          hooks: {
            execPost: (
              name: string,
              context: object,
              args: unknown[],
              done: (error?: Error) => void,
            ) => void;
          };
        };
      }
    ).s.hooks.execPost(name, target, [null], (error) =>
      error ? reject(error) : resolve(),
    ),
  );

describe('content read once for a crowd', () => {
  const schema = new Schema({ name: String });
  changes.announceChanges(schema);
  let reads: number;
  let shared: SharedContentReads<number>;
  const read = () => {
    reads += 1;
    return Promise.resolve(reads);
  };

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    reads = 0;
    shared = new SharedContentReads();
  });
  afterEach(() => jest.useRealTimers());

  it('gives everybody the same answer for a short time, then reads again', async () => {
    await expect(
      Promise.all([shared.get('a', read), shared.get('a', read)]),
    ).resolves.toEqual([1, 1]);
    jest.advanceTimersByTime(SHARED_CONTENT_MS - 1);
    await expect(shared.get('a', read)).resolves.toBe(1);
    jest.advanceTimersByTime(1);
    await expect(shared.get('a', read)).resolves.toBe(2);
  });

  it('keeps one answer for each question', async () => {
    await shared.get('a', read);
    await expect(shared.get('b', read)).resolves.toBe(2);
  });

  it.each(['updateOne', 'findOneAndUpdate', 'deleteMany', 'insertMany'])(
    'reads again at once after %s',
    async (name) => {
      await shared.get('a', read);
      await write(schema, name, {});
      await expect(shared.get('a', read)).resolves.toBe(2);
    },
  );

  it('never hands out a read that began before the change', async () => {
    let finish!: (value: number) => void;
    const old = shared.get(
      'a',
      () => new Promise<number>((resolve) => (finish = resolve)),
    );
    await write(schema, 'save', {});
    await expect(shared.get('a', read)).resolves.toBe(1);
    finish(99);
    await expect(old).resolves.toBe(99);
    await expect(shared.get('a', read)).resolves.toBe(1);
  });

  it('reads again when the transaction of a change ends', async () => {
    let ended: () => void = () => undefined;
    const session = {
      once: (_event: string, then: () => void) => (ended = then),
    };
    await write(schema, 'deleteMany', { getOptions: () => ({ session }) });
    // Read before the commit: still what was true before it.
    await shared.get('a', read);
    ended();
    await expect(shared.get('a', read)).resolves.toBe(2);
  });

  it('does not keep a failure', async () => {
    await expect(
      shared.get('a', () => Promise.reject(new Error('database away'))),
    ).rejects.toThrow('database away');
    await expect(shared.get('a', read)).resolves.toBe(1);
  });
});
