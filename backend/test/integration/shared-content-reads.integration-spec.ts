import { Connection, Model, Types } from 'mongoose';
import { SharedContentReads } from '../../src/modules/world-content/application/shared-content-reads';
import {
  ContentItem,
  ContentItemSchema,
} from '../../src/modules/world-content/schemas/content-item.schema';
import {
  World,
  WorldSchema,
} from '../../src/modules/world-content/schemas/world.schema';
import {
  connectTestDatabase,
  resetTestDatabase,
} from '../helpers/test-database';

/** The shared reads of a crowd, against the writes an Admin really makes. */
describe('content shared for a short time follows real writes', () => {
  let database: Connection;
  let worlds: Model<World>;
  let items: Model<ContentItem>;
  const shared = new SharedContentReads<string>();
  const _id = new Types.ObjectId();
  const other = new Types.ObjectId();

  const status = () =>
    shared.get('status', async () => {
      const world = await worlds.findById(_id).lean();
      const ready = await items.countDocuments({ status: 'ready' });
      return `${world?.status ?? 'gone'} ${ready}`;
    });

  beforeAll(async () => {
    database = await connectTestDatabase('shared-content-reads');
    await resetTestDatabase(database);
    worlds = database.model(World.name, WorldSchema) as never;
    items = database.model(ContentItem.name, ContentItemSchema) as never;
    await Promise.all([worlds.init(), items.init()]);
    // As they are stored, past the models: this announces nothing.
    await worlds.collection.insertOne({ _id, status: 'active' });
    await items.collection.insertMany([
      { _id: other, status: 'ready' },
      { _id: new Types.ObjectId(), status: 'ready' },
    ] as never);
  }, 60_000);

  afterAll(async () => {
    await resetTestDatabase(database);
    await database.close();
  });

  it('is dropped by each kind of write, and by nothing else', async () => {
    await expect(status()).resolves.toBe('active 2');
    await worlds.collection.updateOne({ _id }, { $set: { status: 'draft' } });
    await expect(status()).resolves.toBe('active 2');

    await worlds.updateOne({ _id }, { status: 'active' });
    await items.findByIdAndUpdate(other, { status: 'archived' });
    await expect(status()).resolves.toBe('active 1');
    await items.bulkWrite([
      { updateOne: { filter: { _id: other }, update: { status: 'ready' } } },
    ]);
    await expect(status()).resolves.toBe('active 2');
    await worlds.findOneAndUpdate({ _id }, { status: 'draft' });
    await expect(status()).resolves.toBe('draft 2');
  });

  it('is dropped after the commit of a permanent deletion', async () => {
    const session = await database.startSession();
    await session.withTransaction(async () => {
      await items.deleteMany({ status: 'ready' }, { session });
      await worlds.deleteOne({ _id }, { session });
      // A visitor in the middle of it still gets what was true.
      await expect(status()).resolves.toBe('draft 2');
    });
    await session.endSession();
    await expect(status()).resolves.toBe('gone 0');
  });
});
