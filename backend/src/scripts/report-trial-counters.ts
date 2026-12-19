import 'dotenv/config';
import { MongoClient } from 'mongodb';
import {
  TRIAL_EVENTS,
  riyadhDay,
} from '../modules/trial-counter/trial-counter.domain';

/**
 * How the solo trial at `/try` is doing: one table per pack, one row per
 * source, one column per step.
 *
 * Reads only. It opens one connection, sums, prints and closes.
 *
 *   cd backend
 *   npx ts-node -r tsconfig-paths/register src/scripts/report-trial-counters.ts --days 7
 *
 * Reads `MONGODB_URI`, or `AUDIT_MONGODB_URI` to point it somewhere other than
 * the database your local .env names.
 */

interface Row {
  packId: string;
  version: number;
  source: string;
  event: string;
  count: number;
}

function daysFrom(argv: string[]): number {
  const at = argv.indexOf('--days');
  if (at === -1) return 7;
  const days = Number(argv[at + 1]);
  if (!Number.isInteger(days) || days < 1)
    throw new Error('--days takes a whole number from 1.');
  return days;
}

async function main(): Promise<void> {
  const days = daysFrom(process.argv);
  const uri = process.env.AUDIT_MONGODB_URI ?? process.env.MONGODB_URI;
  if (!uri) throw new Error('Set MONGODB_URI (or AUDIT_MONGODB_URI) first.');
  const since = riyadhDay(
    new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000),
  );

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const rows = await client
      .db()
      .collection<Row>('trial_counters')
      .find({ day: { $gte: since } } as object)
      .toArray();
    console.log(`Solo trial since ${since} (${days} days, Riyadh time)`);
    if (rows.length === 0) console.log('Nothing counted yet.');

    const packs = new Map<string, Map<string, Record<string, number>>>();
    for (const row of rows) {
      const name = `${row.packId} v${row.version}`;
      const table =
        packs.get(name) ?? new Map<string, Record<string, number>>();
      packs.set(name, table);
      for (const source of [row.source, 'all']) {
        const line =
          table.get(source) ??
          Object.fromEntries(TRIAL_EVENTS.map((event) => [event, 0]));
        line[row.event] = (line[row.event] ?? 0) + row.count;
        table.set(source, line);
      }
    }
    for (const [name, table] of packs) {
      console.log(`\n${name}`);
      console.table(Object.fromEntries(table));
    }
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
