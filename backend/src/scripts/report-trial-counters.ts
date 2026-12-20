import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { riyadhDay } from '../modules/trial-counter/trial-counter.domain';
import {
  trialSums,
  trialTotals,
} from '../modules/trial-counter/trial-counter.report';
import type { TrialSum } from '../modules/trial-counter/trial-counter.report';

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
    const sums = await client
      .db()
      .collection('trial_counters')
      .aggregate<Required<TrialSum>>(
        trialSums({ from: since }, ['packId', 'version', 'source']),
      )
      .toArray();
    console.log(`Solo trial since ${since} (${days} days, Riyadh time)`);
    if (sums.length === 0) console.log('Nothing counted yet.');

    const packs = new Map<string, Map<string, TrialSum[]>>();
    for (const sum of sums) {
      const name = `${sum.packId} v${sum.version}`;
      const table = packs.get(name) ?? new Map<string, TrialSum[]>();
      packs.set(name, table);
      for (const source of [sum.source, 'all'])
        table.set(source, [...(table.get(source) ?? []), sum]);
    }
    for (const [name, table] of packs) {
      console.log(`\n${name}`);
      console.table(
        Object.fromEntries(
          [...table].map(([source, lines]) => [source, trialTotals(lines)]),
        ),
      );
    }
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
