import 'dotenv/config';
import { readFileSync } from 'fs';
import { MongoClient } from 'mongodb';
import {
  guessKey,
  validateEraserPayload,
} from '../modules/world-content/domain/eraser-content.policy';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  ERASER_SLUG,
} from '../modules/world-content/domain/world-content.constants';
import { EraserPayload } from '../modules/world-content/domain/world-content.types';

/**
 * Puts a Scope's reviewed words for «رسمسح» into its content, from the word
 * list its catalog keeps (`content-sources/<world>/<scope>/drawing-words.json`).
 *
 *   npm run import:drawing-words -- --file=<drawing-words.json>
 *   npm run import:drawing-words -- --file=<drawing-words.json> --apply
 *
 * Without --apply it says what it would write and writes nothing; without a
 * MONGODB_URI it checks the file alone. What it writes is DRAFT, so the Admin's
 * own check stands between every word and a player.
 */

/** Seen in the Admin. A player never sees it, so it need not differ. */
const PROMPT = 'ارسموا الكلمة';

export interface DrawingWordItem {
  prompt: { ar: string };
  answerPayload: { mode: ChallengeAnswerMode.ERASER };
  mechanicPayload: EraserPayload;
  isReusableAcrossSessions: false;
  isFallback: false;
  status: ContentItemStatus.DRAFT;
  metadata: {
    source: string;
    subject: string;
    notes: string;
    tags: string[];
  };
}

export function readDrawingWords(input: unknown): {
  world: string;
  scope: string;
  items: DrawingWordItem[];
  problems: string[];
} {
  const file = (input ?? {}) as {
    scope?: string;
    challenge?: string;
    words?: (Partial<Omit<EraserPayload, 'variant'>> & { family?: string })[];
  };
  const problems: string[] = [];
  const [world = '', scope = ''] = String(file.scope ?? '').split('.');
  if (!world || !scope) problems.push('الملف ما يحدد العالم والسكوب');
  if (file.challenge !== 'رسمسح') problems.push('الملف ليس لتحدي رسمسح');
  if (!Array.isArray(file.words) || !file.words.length)
    problems.push('الملف بلا كلمات');
  /** Every spelling so far → its word. */
  const known = new Map<string, string>();
  const items: DrawingWordItem[] = [];
  for (const entry of Array.isArray(file.words) ? file.words : []) {
    const mechanicPayload = {
      variant: 'eraser',
      word: entry.word,
      accepted: entry.accepted,
      difficulty: entry.difficulty,
    } as EraserPayload;
    const issues = validateEraserPayload(mechanicPayload, { ar: PROMPT });
    problems.push(
      ...issues.map(({ message }) => `«${entry.word}»: ${message}`),
    );
    if (issues.length) continue;
    const keys = [entry.word!, ...entry.accepted!].map(guessKey);
    const clash = keys.map((key) => known.get(key)).find(Boolean);
    if (clash) {
      problems.push(`«${entry.word}»: جواب واحد يصلح لها ولـ«${clash}»`);
      continue;
    }
    for (const key of keys) known.set(key, entry.word!);
    items.push({
      prompt: { ar: PROMPT },
      answerPayload: { mode: ChallengeAnswerMode.ERASER },
      mechanicPayload,
      isReusableAcrossSessions: false,
      isFallback: false,
      status: ContentItemStatus.DRAFT,
      metadata: {
        source: `${world}.${scope}/drawing-words`,
        subject: entry.word!,
        notes: entry.family ?? '',
        tags: ['imported', 'drawing-word'],
      },
    });
  }
  return { world, scope, items, problems };
}

/** Without the words the World already has, in whatever spelling. */
export function newWords(
  items: DrawingWordItem[],
  existing: string[],
): DrawingWordItem[] {
  const have = new Set(existing.map(guessKey));
  return items.filter(
    ({ mechanicPayload }) => !have.has(guessKey(mechanicPayload.word)),
  );
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const path = args
    .find((arg) => arg.startsWith('--file='))
    ?.slice('--file='.length);
  const apply = args.includes('--apply');
  if (!path) throw new Error('need --file=<drawing-words.json>');
  const { world, scope, items, problems } = readDrawingWords(
    JSON.parse(readFileSync(path, 'utf8')),
  );
  for (const problem of problems) console.error(`  ${problem}`);
  if (problems.length) throw new Error('لم يُستورد شيء: صحّح الملف أولًا');
  const count = (difficulty: string) =>
    items.filter((item) => item.mechanicPayload.difficulty === difficulty)
      .length;
  console.log(
    `${world}.${scope}: ${items.length} كلمة سليمة (سهل ${count('easy')}، وسط ${count('medium')}، صعب ${count('hard')})`,
  );
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    if (apply) throw new Error('MONGODB_URI is not set');
    console.log('فُحص الملف فقط: ما فيه اتصال بقاعدة بيانات.');
    return;
  }
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db();
    const [mechanic, worldDoc] = await Promise.all([
      db.collection('challenge_types').findOne({ slug: ERASER_SLUG }),
      db.collection('worlds').findOne({ slug: world }),
    ]);
    const scopeDoc =
      worldDoc &&
      (await db
        .collection('scopes')
        .findOne({ worldId: worldDoc._id, slug: scope }));
    if (!mechanic || !scopeDoc)
      throw new Error(
        `ناقص في القاعدة: ${!mechanic ? 'تحدي رسمسح' : `السكوب ${world}.${scope}`}`,
      );
    const existing = await db
      .collection('content_items')
      .find(
        { worldId: worldDoc._id, 'mechanicPayload.variant': 'eraser' },
        { projection: { 'mechanicPayload.word': 1 } },
      )
      .toArray();
    const fresh = newWords(
      items,
      existing.map((item) =>
        String((item.mechanicPayload as EraserPayload).word),
      ),
    );
    console.log(
      `${fresh.length} جديدة، ${items.length - fresh.length} موجودة من قبل`,
    );
    if (!apply) {
      console.log('لم يُكتب شي. أضف --apply للتنفيذ.');
      return;
    }
    const now = new Date();
    if (fresh.length)
      await db.collection('content_items').insertMany(
        fresh.map((item) => ({
          ...item,
          worldId: worldDoc._id,
          scopeId: scopeDoc._id,
          compatibleChallengeTypeIds: [mechanic._id],
          createdAt: now,
          updatedAt: now,
        })),
      );
    console.log(`كُتبت ${fresh.length} كلمة بحالة DRAFT.`);
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
