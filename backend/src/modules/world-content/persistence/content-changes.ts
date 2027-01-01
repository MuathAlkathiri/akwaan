import type { ClientSession, Schema } from 'mongoose';

let version = 0;

/** Grows with every change this process makes to what players can play. */
export function contentVersion(): number {
  return version;
}

const WRITES = [
  'save',
  'updateOne',
  'updateMany',
  'replaceOne',
  'findOneAndUpdate',
  'findOneAndReplace',
  'findOneAndDelete',
  'deleteOne',
  'deleteMany',
  'insertMany',
  'bulkWrite',
];

/**
 * Makes every write through this schema's model count as a change, whoever
 * makes it: an Admin screen, the content engine or a permanent deletion. A
 * write in a transaction counts again when its session ends, because nobody
 * else can see it before.
 */
export function announceChanges(schema: Schema): void {
  const changed = function (this: unknown): void {
    version += 1;
    sessionOf(this)?.once('ended', () => {
      version += 1;
    });
  };
  // By name: a pattern would pass over `insertMany` and `bulkWrite`.
  for (const write of WRITES) schema.post(write as 'save', changed);
}

/** The session of a query (`getOptions`) or of a document (`$session`). */
function sessionOf(target: unknown): ClientSession | null | undefined {
  const { getOptions, $session } = target as {
    getOptions?: () => { session?: ClientSession };
    $session?: () => ClientSession | null;
  };
  return getOptions ? getOptions.call(target).session : $session?.call(target);
}
