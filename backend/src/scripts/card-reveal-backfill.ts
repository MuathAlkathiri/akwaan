/**
 * Lists the «كم كان تقييمه؟» questions written before the whole card was stored
 * (`card-rating`, published or waiting in review), each with the address its
 * `revealMedia` should get. Read only: it writes nothing, and no flag would.
 *
 * The database comes only from QUESTIONS_MONGODB_URI, which is never printed.
 * Run from `backend/`:
 *
 *   QUESTIONS_MONGODB_URI=... npx ts-node --transpile-only \
 *     src/scripts/card-reveal-backfill.ts
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { createConnection } from 'mongoose';

const PREFIX = 'family-bank:card-rating:';
const DATA = resolve(
  __dirname,
  '../../../content-sources/video-games/fifa/old-cards.json',
);

interface Question {
  metadata?: { entityId?: string };
  media?: { assets?: { url?: string }[] };
  revealMedia?: { assets?: unknown[] };
}
type Pictures = { full?: string; ratingErased?: string } | null;

/** What the question's reveal should be, or why it is left as it is. */
export function wholeCardFor(
  question: Question,
  pictures: ReadonlyMap<string, Pictures>,
): { url: string } | { skip: string } {
  const entityId = question.metadata?.entityId ?? '';
  const stored = pictures.get(entityId.slice(PREFIX.length));
  if (!entityId.startsWith(PREFIX) || !stored)
    return { skip: 'not a known card' };
  if (question.revealMedia?.assets?.length)
    return { skip: 'has a reveal already' };
  if (!stored.full) return { skip: 'its whole card is not stored' };
  if (question.media?.assets?.[0]?.url !== stored.ratingErased)
    return { skip: 'shows another picture' };
  return { url: stored.full };
}

export async function listCardReveals(
  uri: string | undefined,
  say: (line: string) => void = console.log,
): Promise<void> {
  if (!uri) throw new Error('QUESTIONS_MONGODB_URI is not set');
  const { rows } = JSON.parse(readFileSync(DATA, 'utf8')) as {
    rows: { key: string; pictures: Pictures }[];
  };
  const pictures = new Map(rows.map((row) => [row.key, row.pictures]));
  const connection = await createConnection(uri, {
    readPreference: 'secondaryPreferred',
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();
  try {
    const db = connection.db!;
    const ours = { $regex: `^${PREFIX}` };
    const published = await db
      .collection('content_items')
      .find({ 'metadata.entityId': ours })
      .toArray();
    const waiting = await db
      .collection('engine_candidates')
      .find({
        'draft.metadata.entityId': ours,
        reviewStatus: { $ne: 'rejected' },
      })
      .toArray();
    for (const row of published)
      say(
        JSON.stringify({
          in: 'content_items',
          id: String(row._id),
          status: String(row.status),
          ...wholeCardFor(row as Question, pictures),
        }),
      );
    for (const row of waiting)
      say(
        JSON.stringify({
          in: 'engine_candidates',
          id: String(row.candidateId),
          status: String(row.reviewStatus),
          ...wholeCardFor(row.draft as Question, pictures),
        }),
      );
  } finally {
    await connection.close();
  }
}

if (require.main === module)
  listCardReveals(process.env.QUESTIONS_MONGODB_URI).catch((error: unknown) => {
    const text = error instanceof Error ? error.message : String(error);
    console.error(text.replace(/mongodb(\+srv)?:\/\/\S+/g, '<uri>'));
    process.exitCode = 1;
  });
