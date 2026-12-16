import 'dotenv/config';
import mongoose from 'mongoose';
import type { Db } from 'mongodb';
import { storedEntryKeys } from '../modules/content-engine/application/media-library.service';

const APPLY = process.argv.includes('--apply');
const MONGO_URI =
  process.env.MONGODB_URI ?? 'mongodb://localhost:27017/lammah-quiz';

export const MEDIA_LIBRARY_COLLECTION = 'engine_media_library';

/**
 * Re-keys the media library under the current `libraryKey` rule.
 *
 * A row's `keys` are computed once, at upload, and the library's lookup
 * (`find`) and duplicate refusal (`refuseClash`) read those stored keys, not
 * the names. When the rule changes — 2026-12-13: digits and the numerals
 * i/v/x are kept, Arabic-Indic digits read as ASCII — rows written under the
 * old rule keep answering to the old keys until they are recomputed.
 *
 * Idempotent: a row whose keys already match is left alone, so a second run
 * changes nothing. Dry run by default; `--apply` writes.
 */
export interface MediaLibraryRekeyReport {
  mode: 'DRY RUN' | 'APPLIED';
  targetDatabase: string;
  scanned: number;
  unchanged: number;
  changed: Array<{
    id: string;
    kind: string;
    name: string;
    nameAr: string | null;
    before: string[];
    after: string[];
  }>;
  updated: number;
  /**
   * Keys two rows of one kind would share after the re-key. `find` would then
   * pick between them by rank alone, so each needs a person to look.
   */
  sharedKeys: Array<{ kind: string; key: string; names: string[] }>;
}

interface LibraryRow {
  _id: unknown;
  kind: string;
  name: string;
  nameAr?: string | null;
  aliases?: string[] | null;
  keys?: string[] | null;
  vehicle?: Parameters<typeof storedEntryKeys>[0]['vehicle'];
  approval?: Parameters<typeof storedEntryKeys>[0]['approval'];
}

function databaseLabel(uri: string): string {
  try {
    const parsed = new URL(uri);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  } catch {
    return '<unparseable MONGODB_URI>';
  }
}

const sameKeys = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length &&
  [...a].sort().join('\n') === [...b].sort().join('\n');

export class MediaLibraryRekey {
  constructor(
    private readonly db: Db,
    private readonly apply: boolean,
    private readonly targetDatabase: string,
  ) {}

  async run(): Promise<MediaLibraryRekeyReport> {
    const collection = this.db.collection<LibraryRow>(MEDIA_LIBRARY_COLLECTION);
    const rows = await collection
      .find(
        {},
        {
          projection: {
            kind: 1,
            name: 1,
            nameAr: 1,
            aliases: 1,
            keys: 1,
            vehicle: 1,
            approval: 1,
          },
        },
      )
      .toArray();

    const changed: MediaLibraryRekeyReport['changed'] = [];
    const owners = new Map<string, Set<string>>();
    let updated = 0;
    for (const row of rows) {
      const before = row.keys ?? [];
      const after = storedEntryKeys(row);
      for (const key of after) {
        const slot = `${row.kind}\u0000${key}`;
        owners.set(slot, (owners.get(slot) ?? new Set()).add(row.name));
      }
      if (after.length === 0 || sameKeys(before, after)) continue;
      changed.push({
        id: String(row._id),
        kind: row.kind,
        name: row.name,
        nameAr: row.nameAr ?? null,
        before,
        after,
      });
      if (this.apply) {
        const result = await collection.updateOne(
          { _id: row._id },
          { $set: { keys: after } },
        );
        updated += result.modifiedCount;
      }
    }

    const sharedKeys = [...owners]
      .filter(([, names]) => names.size > 1)
      .map(([slot, names]) => {
        const [kind, key] = slot.split('\u0000');
        return { kind, key, names: [...names].sort() };
      });

    return {
      mode: this.apply ? 'APPLIED' : 'DRY RUN',
      targetDatabase: this.targetDatabase,
      scanned: rows.length,
      unchanged: rows.length - changed.length,
      changed,
      updated,
      sharedKeys,
    };
  }
}

async function main(): Promise<void> {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB connection is not ready');

  const report = await new MediaLibraryRekey(
    db,
    APPLY,
    databaseLabel(MONGO_URI),
  ).run();
  console.log(JSON.stringify(report, null, 2));
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(async (error) => {
    console.error('Media library re-key failed:', error);
    await mongoose.disconnect();
    process.exit(1);
  });
}
