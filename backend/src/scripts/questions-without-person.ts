import { createConnection } from 'mongoose';
import {
  SongSingers,
  type LibrarySinger,
} from '../modules/content-engine/domain/song-singers';
import { namePeopleBy } from '../modules/match/persistence/draw-people.reader';
import { drawPeopleOf } from '../modules/world-content/domain/draw-people';
import { songTagsOf } from '../modules/world-content/domain/draw-tags';

interface Row {
  _id: unknown;
  scopeId: unknown;
  prompt?: { ar?: string };
  media?: { type?: string };
  mechanicPayload?: Record<string, unknown>;
  metadata?: { entityId?: string; familyKey?: string };
}

/** See `ai/scripts/list_questions_without_person.ts`. */
export async function listQuestionsWithoutPerson(
  uri: string | undefined,
): Promise<void> {
  if (!uri) throw new Error('QUESTIONS_MONGODB_URI is not set');
  const connection = await createConnection(uri, {
    readPreference: 'secondaryPreferred',
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();
  try {
    const db = connection.db!;
    const slugs = new Map(
      (
        await db
          .collection('scopes')
          .find({}, { projection: { slug: 1 } })
          .toArray()
      ).map((scope) => [String(scope._id), String(scope.slug)]),
    );
    const library = (await db
      .collection('engine_song_library')
      .find(
        {},
        {
          projection: { trackId: 1, artistId: 1, singerAr: 1, singerLatin: 1 },
        },
      )
      .toArray()) as unknown as LibrarySinger[];
    const name = namePeopleBy(new SongSingers(library));
    const counts: Record<string, { all: number; unknown: number }> = {};
    const items = db.collection('content_items').find(
      { status: 'ready' },
      {
        projection: {
          scopeId: 1,
          prompt: 1,
          metadata: 1,
          'media.type': 1,
          'mechanicPayload.drawTags': 1,
          'mechanicPayload.drawArtists': 1,
        },
      },
    );
    for await (const document of items) {
      const item = document as unknown as Row;
      const scope = slugs.get(String(item.scopeId)) ?? String(item.scopeId);
      const songs = songTagsOf(item);
      const heard =
        songs.length > 0 && /^(audio|video)$/.test(item.media?.type ?? '');
      if (!heard && scope !== 'fifa') continue;
      const references = drawPeopleOf(item);
      // Each song on its own: three known singers do not excuse a fourth.
      const unknown = references.length
        ? references.filter((reference) => !name([reference]).length)
        : ['nobody'];
      const count = (counts[scope] ??= { all: 0, unknown: 0 });
      count.all += 1;
      if (!unknown.length) continue;
      count.unknown += 1;
      console.log(
        JSON.stringify({
          id: String(item._id),
          scope,
          family: item.metadata?.familyKey ?? null,
          entityId: item.metadata?.entityId ?? null,
          unknown,
          prompt: item.prompt?.ar ?? null,
        }),
      );
    }
    console.error(JSON.stringify(counts, null, 2));
  } finally {
    await connection.close();
  }
}
