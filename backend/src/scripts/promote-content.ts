import 'dotenv/config';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { BSON, Db, MongoClient } from 'mongodb';
import {
  PROMOTION_ORDER,
  planPromotion,
  type Collection,
  type Doc,
  type PromotionSource,
} from './promote-content.plan';

/**
 * Promotes approved content from staging to production (HQ-04).
 *
 *   cd backend
 *   SOURCE_MONGODB_URI="<staging>" TARGET_MONGODB_URI="<production>" \
 *     npx ts-node -r tsconfig-paths/register src/scripts/promote-content.ts \
 *     --world puzzles                      # prints the plan, writes nothing
 *   ... --world puzzles --apply            # backs up, then inserts
 *   ... --adopt-board                      # production's board slots of the
 *                                          # named Worlds take staging's
 *                                          # challenge (rollback restores them)
 *   ... --rollback <run folder>            # deletes exactly what a run inserted
 *   TARGET_MONGODB_URI=... ... --backup-only   # saves the target's content only
 *
 * --world takes a World's slug, name or _id and may repeat. The rules live in
 * promote-content.plan.ts. Before writing, every content collection of the
 * target is saved as EJSON in ai/workbench/artifacts/content-promotion-<time>/,
 * and the ids inserted are saved beside it as manifest.json, which is what
 * --rollback reads. Inserts only: nothing in production is updated or deleted.
 */

const ARTIFACTS = resolve(__dirname, '../../../ai/workbench/artifacts');

function argValues(flag: string): string[] {
  const values: string[] = [];
  process.argv.forEach((arg, index) => {
    if (arg === flag && process.argv[index + 1])
      values.push(...process.argv[index + 1].split(','));
  });
  return values.map((v) => v.trim()).filter(Boolean);
}

async function load(db: Db): Promise<PromotionSource> {
  const out = {} as PromotionSource;
  for (const name of PROMOTION_ORDER)
    out[name] = (await db.collection(name).find({}).toArray()) as Doc[];
  return out;
}

const where = (uri: string, db: Db) =>
  `${db.databaseName} @ ${(uri.split('@')[1] ?? uri.split('//')[1] ?? '').split('/')[0]}`;

/** Every content collection of the target, as EJSON, in a fresh run folder. */
async function backup(to: Db): Promise<string> {
  const folder = join(
    ARTIFACTS,
    `content-promotion-${new Date().toISOString().replace(/[:.]/g, '-')}`,
  );
  mkdirSync(folder, { recursive: true });
  for (const name of PROMOTION_ORDER) {
    const docs = await to.collection(name).find({}).toArray();
    writeFileSync(
      join(folder, `backup.${name}.json`),
      BSON.EJSON.stringify(docs, undefined, 0, { relaxed: false }),
    );
    console.log(`  ${name}: ${docs.length}`);
  }
  console.log(`\nالنسخة الاحتياطية: ${folder}`);
  return folder;
}

async function rollback(folder: string, uri: string): Promise<void> {
  const manifest = JSON.parse(
    readFileSync(join(folder, 'manifest.json'), 'utf8'),
  ) as {
    target: string;
    inserted: Record<Collection, string[]>;
    boardBefore?: string[];
  };
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db();
    if (where(uri, db) !== manifest.target)
      throw new Error(
        `This run wrote to ${manifest.target}, not ${where(uri, db)}.`,
      );
    for (const raw of manifest.boardBefore ?? []) {
      const before = BSON.EJSON.parse(raw) as Doc;
      await db
        .collection<Doc>('world_challenge_configurations')
        .replaceOne({ _id: before._id } as never, before as never);
      console.log(`  خانة ${String(before.slotKey)}: رجعت مثل ما كانت`);
    }
    for (const name of [...PROMOTION_ORDER].reverse()) {
      const ids = (manifest.inserted[name] ?? []).map((raw) =>
        BSON.EJSON.parse(raw),
      );
      if (!ids.length) continue;
      const { deletedCount } = await db
        .collection(name)
        .deleteMany({ _id: { $in: ids } });
      console.log(`  ${name}: انحذف ${deletedCount} من ${ids.length}`);
    }
  } finally {
    await client.close();
  }
}

async function main(): Promise<void> {
  const sourceUri = process.env.SOURCE_MONGODB_URI;
  const targetUri = process.env.TARGET_MONGODB_URI;
  const targetOnly =
    process.argv.includes('--rollback') ||
    process.argv.includes('--backup-only');
  if (!targetUri || (!sourceUri && !targetOnly)) {
    console.error(
      'Set SOURCE_MONGODB_URI (staging) and TARGET_MONGODB_URI (production).',
    );
    process.exitCode = 1;
    return;
  }
  const [rollbackFolder] = argValues('--rollback');
  if (rollbackFolder) return rollback(resolve(rollbackFolder), targetUri);

  if (process.argv.includes('--backup-only')) {
    const client = new MongoClient(targetUri);
    await client.connect();
    try {
      console.log(`\nنسخة احتياطية من: ${where(targetUri, client.db())}`);
      await backup(client.db());
    } finally {
      await client.close();
    }
    return;
  }

  const apply = process.argv.includes('--apply');
  const worlds = argValues('--world');
  const source = new MongoClient(sourceUri!);
  const target = new MongoClient(targetUri);
  await Promise.all([source.connect(), target.connect()]);
  try {
    const from = source.db();
    const to = target.db();
    if (where(sourceUri!, from) === where(targetUri, to))
      throw new Error('Source and target are the same database.');
    console.log(
      `\nمن: ${where(sourceUri!, from)}\nإلى: ${where(targetUri, to)}`,
    );
    console.log(`العوالم الكاملة: ${worlds.join('، ') || '(ولا عالم)'}\n`);

    const adoptBoard = process.argv.includes('--adopt-board');
    const fromDocs = await load(from);
    const plan = planPromotion(fromDocs, await load(to), {
      worlds,
      adoptBoard,
    });

    console.log('اللي بينضاف للإنتاج:');
    for (const name of PROMOTION_ORDER)
      console.log(`  ${name}: ${plan.insert[name].length}`);
    const typeName = (typeId: unknown) => {
      const type = fromDocs.challenge_types.find(
        (t) => String(t._id) === String(typeId),
      );
      return String(type?.key ?? type?.name ?? typeId);
    };
    console.log('\nخانات اللوحة اللي بتتغير في الإنتاج:');
    if (!plan.boardUpdates.length) console.log('  ولا خانة');
    for (const update of plan.boardUpdates)
      console.log(
        `  ${String(update.before.slotKey)}: ${typeName(update.before.challengeTypeId)} ← ${typeName(update.set.challengeTypeId)}`,
      );
    const reasons = new Map<string, number>();
    for (const s of plan.skipped)
      reasons.set(
        `${s.collection}: ${s.reason}`,
        (reasons.get(`${s.collection}: ${s.reason}`) ?? 0) + 1,
      );
    console.log('\nاللي ما بينضاف:');
    if (!reasons.size) console.log('  ولا شي');
    for (const [reason, count] of reasons)
      console.log(`  ${count} × ${reason}`);
    console.log('\nمصادر الصور في الأسئلة المنقولة:');
    if (!Object.keys(plan.mediaHosts).length) console.log('  ولا صورة');
    for (const [host, count] of Object.entries(plan.mediaHosts))
      console.log(`  ${host}: ${count}`);

    if (!apply) {
      console.log('\nما انكتب شي. للتنفيذ: نفس الأمر مع --apply\n');
      return;
    }

    const folder = await backup(to);

    const inserted = {} as Record<Collection, string[]>;
    const boardBefore: string[] = [];
    try {
      for (const name of PROMOTION_ORDER) {
        inserted[name] = [];
        const docs = plan.insert[name];
        // One at a time, so the manifest names exactly what landed even if a
        // write fails half way.
        for (const doc of docs) {
          await to.collection<Doc>(name).insertOne(doc as never);
          inserted[name].push(
            BSON.EJSON.stringify(doc._id, { relaxed: false }),
          );
        }
        if (docs.length) console.log(`  ${name}: انضاف ${docs.length}`);
        // A slot can only point at a challenge type that is already there.
        if (name === 'challenge_types')
          for (const update of plan.boardUpdates) {
            await to
              .collection<Doc>('world_challenge_configurations')
              .updateOne({ _id: update.before._id } as never, {
                $set: update.set,
              });
            boardBefore.push(
              BSON.EJSON.stringify(update.before, { relaxed: false }),
            );
            console.log(`  خانة ${String(update.before.slotKey)}: اتغيرت`);
          }
      }
    } finally {
      writeFileSync(
        join(folder, 'manifest.json'),
        JSON.stringify(
          {
            target: where(targetUri, to),
            at: new Date().toISOString(),
            worlds,
            inserted,
            boardBefore,
          },
          null,
          2,
        ),
      );
      console.log(
        `السجل (للتراجع بـ --rollback): ${join(folder, 'manifest.json')}\n`,
      );
    }
  } finally {
    await Promise.all([source.close(), target.close()]);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
