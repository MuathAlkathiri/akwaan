import 'dotenv/config';
import { readFileSync } from 'fs';
import { MongoClient } from 'mongodb';
import { FIRST_NOTE_SONG_REGISTRY } from '../modules/content-engine/domain/first-note-songs.data';
import {
  planSongLibrary,
  readSongDecisions,
  songRecordOfPin,
  type SongDecision,
  type SongLibraryRecord,
} from '../modules/content-engine/domain/song-library';

/**
 * Puts found songs, and the owner's choices about them, into the song library
 * (`engine_song_library`). Says what it would write; `--apply` writes it.
 * A song already in the library is never proposed again, and a decision made
 * in Admin is never changed.
 *
 *   cd backend
 *   TARGET_MONGODB_URI="<database>" npx ts-node -r tsconfig-paths/register \
 *     src/scripts/apply-song-library.ts --proposals=proposals.json \
 *     [--choices=choices.txt] [--pins] [--apply]
 *
 * `proposals.json` comes from `ai/scripts/find_chart_songs.py`; `choices.txt`
 * is the text the review page copies; `--pins` adds the songs pinned in code,
 * approved. With no TARGET_MONGODB_URI a dry run plans against an empty library.
 */
const COLLECTION = 'engine_song_library';

async function main(): Promise<void> {
  const option = (name: string) =>
    process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1];
  const has = (name: string) => process.argv.includes(`--${name}`);
  const uri = process.env.TARGET_MONGODB_URI;
  const proposalsFile = option('proposals');
  const choicesFile = option('choices');
  if (
    (!proposalsFile && !choicesFile && !has('pins')) ||
    (has('apply') && !uri)
  ) {
    console.error(
      'Name --proposals=, --choices= or --pins. --apply also needs TARGET_MONGODB_URI.',
    );
    process.exitCode = 1;
    return;
  }
  const proposals: SongLibraryRecord[] = [
    ...(proposalsFile
      ? (JSON.parse(readFileSync(proposalsFile, 'utf8')) as SongLibraryRecord[])
      : []),
    ...(has('pins')
      ? Object.entries(FIRST_NOTE_SONG_REGISTRY).flatMap(([scopeKey, scope]) =>
          scope.songs.map((pin) => songRecordOfPin(scopeKey, pin)),
        )
      : []),
  ];
  const choices: Map<number, SongDecision> = choicesFile
    ? readSongDecisions(readFileSync(choicesFile, 'utf8'))
    : new Map();

  const client = uri ? new MongoClient(uri) : null;
  await client?.connect();
  try {
    const songs = client?.db().collection<SongLibraryRecord>(COLLECTION);
    const existing = songs
      ? await songs
          .find({}, { projection: { scopeKey: 1, trackId: 1, status: 1 } })
          .toArray()
      : [];
    const plan = planSongLibrary(existing, proposals, choices);
    const added = (status: string) =>
      plan.insert.filter((song) => song.status === status).length;
    console.log(
      `Database: ${client ? client.db().databaseName : 'none, planned against an empty library'}`,
    );
    console.log(
      `To add: ${plan.insert.length} (approved ${added('approved')}, rejected ${added('rejected')}, waiting ${added('proposed')}). To decide: ${plan.decide.length}. Already there: ${plan.known.length}.`,
    );
    if (plan.conflicts.length)
      console.log(
        `Decided the other way in Admin, left alone: ${plan.conflicts.join(', ')}`,
      );
    if (plan.unknown.length)
      console.log(`Chosen but not found anywhere: ${plan.unknown.join(', ')}`);
    if (plan.refused.length)
      console.log(`Refused:\n${plan.refused.join('\n')}`);
    if (!has('apply') || !songs) {
      console.log('Dry run: nothing was written. Add --apply to write.');
      return;
    }
    await songs.createIndex({ scopeKey: 1, trackId: 1 }, { unique: true });
    const now = new Date();
    const decided = (status: string) =>
      status === 'proposed'
        ? { decidedBy: null, decidedAt: null }
        : { decidedBy: 'apply-song-library', decidedAt: now };
    let written = 0;
    for (const song of plan.insert) {
      const { upsertedCount } = await songs.updateOne(
        { scopeKey: song.scopeKey, trackId: song.trackId },
        {
          $setOnInsert: {
            ...song,
            ...decided(song.status),
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
      written += upsertedCount;
    }
    let changed = 0;
    for (const { scopeKey, trackId, status } of plan.decide) {
      const { modifiedCount } = await songs.updateOne(
        { scopeKey, trackId, status: { $in: ['proposed', 'sourced'] } },
        { $set: { status, ...decided(status), updatedAt: now } },
      );
      changed += modifiedCount;
    }
    console.log(`Added: ${written}. Decided: ${changed}.`);
  } finally {
    await client?.close();
  }
}

void main();
