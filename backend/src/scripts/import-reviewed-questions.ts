import 'dotenv/config';
import { readFileSync } from 'fs';
import { MongoClient, ObjectId } from 'mongodb';
import { mentionsIsrael } from '../modules/world-content/domain/banned-mentions.policy';

/**
 * Puts reviewed questions into a Scope's content, from a CSV the owner has
 * read line by line.
 *
 * Why this exists at all: everything else in the engine reaches content the
 * same way — a model drafts a candidate, the screens run, a person approves,
 * the candidate is published. That path is right for material a model can be
 * trusted to produce. Football is not that material (owner: "كرة القدم ماابغى
 * اي شي يكون توليد"): a knockout bracket is a fact, and a model that half
 * remembers one writes a question that is confidently wrong.
 *
 * So these rows are collected from a source, cut by hand, and imported. The
 * engine's screens are skipped because they check a model's work, and there is
 * no model's work here; what replaces them is the `source` column on every row
 * and the owner's own reading.
 *
 *   npm run import:questions -- --file=world-cup-situations-kept.csv --scope=world-cup
 *   npm run import:questions -- --file=... --scope=world-cup --apply
 *
 * Without --apply it says what it would write and writes nothing.
 */

/**
 * Arabic family name in the CSV → the familyKey that Scope's catalog knows.
 *
 * Keyed by Scope, not globally: the same Arabic name is a different family in
 * different Scopes. «نتيجة الترجيح» is `shootout-score` in the World Cup and
 * `final-shootout` in the Champions League, and a global map would quietly
 * import one Scope's rows under the other's key.
 */
const FAMILY_KEYS: Record<string, Record<string, string>> = {
  'world-cup': {
    'الخصم في الدور': 'knockout-opponent',
    'من أقصى من': 'knockout-eliminator',
    'نتيجة مباراة': 'match-scoreline',
    'نتيجة الترجيح': 'shootout-score',
    'بطل المونديال': 'edition-winner',
    'المتأهل من المجموعة': 'group-qualifiers',
    'الناقص من الجدول': 'group-missing-side',
  },
  // Three of the Champions League's situation families already existed in its
  // catalog with nothing to fill them, so those rows map to the keys that are
  // there rather than adding a second family saying the same thing.
  // The Premier League's «كم هدف في موسم» already existed and already
  // accepted a slider, so the tally rows map to it.
  'premier-league': {
    'بطل الموسم': 'season-champion',
    'وصيف الموسم': 'season-runner-up',
    'هداف الموسم': 'season-top-scorer',
    'نادي الهداف': 'top-scorer-club',
    'أهداف الهداف': 'season-goals-choice',
  },
  'la-liga': {
    'بطل الموسم': 'season-champion',
    'هداف الموسم': 'season-top-scorer',
    'نادي الهداف': 'top-scorer-club',
    'أهداف الهداف': 'season-goals-choice',
  },
  'serie-a': {
    'بطل الموسم': 'season-champion',
    'هداف الموسم': 'season-top-scorer',
    'نادي الهداف': 'top-scorer-club',
    'أهداف الهداف': 'season-goals-choice',
  },
  'saudi-league': {
    'بطل الموسم': 'season-champion',
    'وصيف الموسم': 'season-runner-up',
    'هداف الموسم': 'season-top-scorer',
    'نادي الهداف': 'top-scorer-club',
    'أهداف الهداف': 'season-goals-choice',
  },
  'saudi-national-team': {
    'الخصم في النهائي': 'opponent-recall',
    'نتيجة النهائي': 'match-scoreline',
    'نتيجة مباراة': 'match-scoreline',
  },
  'football-legends': {
    'صاحب الكرة الذهبية': 'ballon-dor',
    'نادي صاحب الكرة الذهبية': 'ballon-dor-club',
  },
  'uefa-super-cup': {
    'بطل السوبر': 'winner-by-edition',
    'الخصم في النهائي': 'final-opponent',
    'نتيجة النهائي': 'final-scoreline',
    'نتيجة الترجيح': 'final-shootout',
  },
  'champions-league': {
    'بطل النسخة': 'winner-by-edition',
    'ملعب النهائي': 'final-venue',
    'الخصم في النهائي': 'final-opponent',
    'نتيجة النهائي': 'final-scoreline',
    'نتيجة الترجيح': 'final-shootout',
  },
};

export interface ReviewedRow {
  family: string;
  mechanic: string;
  edition: string;
  question_ar: string;
  answer_ar: string;
  opt2: string;
  opt3: string;
  opt4: string;
  source: string;
  note: string;
  match_key: string;
  /** Optional: which of the family's templates this row is written in. */
  variant?: string;
}

/** A small reader rather than a dependency: the file is ours and plain. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const body = text.replace(/^﻿/, '');
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (quoted) {
      if (ch === '"' && body[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [header, ...rest] = rows.filter((r) => r.some((c) => c.trim()));
  return rest.map((cells) =>
    Object.fromEntries(header.map((name, i) => [name.trim(), (cells[i] ?? '').trim()])),
  );
}

const optionId = (index: number): string => `o${index + 1}`;

/**
 * The four options in the order the CSV holds them, with the right answer
 * placed by the row's own hash rather than always first — a correct answer
 * that is always option one is a question anyone can pass without knowing it.
 */
export function buildOptions(row: ReviewedRow): {
  options: { id: string; label: { ar: string } }[];
  correctOptionId: string;
} {
  const wrong = [row.opt2, row.opt3, row.opt4].filter((o) => o);
  const all = [row.answer_ar, ...wrong];
  let hash = 0;
  for (const ch of row.question_ar) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const at = hash % all.length;
  const ordered = [...wrong];
  ordered.splice(at, 0, row.answer_ar);
  return {
    options: ordered.map((label, i) => ({ id: optionId(i), label: { ar: label } })),
    correctOptionId: optionId(at),
  };
}

/**
 * The badge on the challenge screen names the Scope, so a question no longer
 * has to name its competition — and padding it in to explain the Scope is
 * noise the player reads twenty times a session (owner, 2026-11-29). The
 * competition stays only where it is the subject of the question («مين هداف
 * الدوري الإيطالي موسم كذا؟»), not where it is a modifier wedged in beside
 * one («مع أي نادٍ كان فيالي هداف الدوري الإيطالي موسم كذا؟»).
 *
 * What the badge cannot give is *which* instance. It says «الدوري الإيطالي»;
 * it cannot say 1993-94. So the rule that remains is the one the badge does
 * not cover: a question must pin its season, year or edition, or it is
 * unanswerable however clearly the Scope is shown.
 */
const PINS_ITS_MOMENT = /[0-9٠-٩]{4}/;

/** A row answered on a slider rather than with four options. */
export const isSlider = (row: ReviewedRow): boolean =>
  row.mechanic.trim() === 'مين أقرب';

export function rowProblems(row: ReviewedRow, scopeKey: string): string[] {
  const problems: string[] = [];
  if (!PINS_ITS_MOMENT.test(row.question_ar)) {
    problems.push('السؤال ما يحدد موسمه ولا سنته، والبادج ما يعطي النسخة');
  }
  const known = FAMILY_KEYS[scopeKey];
  if (!known) problems.push(`سكوب بلا خريطة عوائل: ${scopeKey}`);
  else if (!known[row.family]) {
    problems.push(`عائلة غير معروفة في ${scopeKey}: ${row.family}`);
  }
  if (!row.question_ar) problems.push('سؤال فارغ');
  if (!row.answer_ar) problems.push('جواب فارغ');
  const wrong = [row.opt2, row.opt3, row.opt4].filter((o) => o);
  if (isSlider(row)) {
    // The answer is the number itself; options would be meaningless.
    if (!/^[0-9]+$/.test(row.answer_ar)) problems.push('جواب الشريط ليس رقمًا');
    if (wrong.length) problems.push('سؤال الشريط ما له خيارات');
  } else {
    if (wrong.length < 3) problems.push('أقل من ثلاثة خيارات خاطئة');
    if (wrong.includes(row.answer_ar)) problems.push('الجواب مكرر في الخيارات');
    if (new Set(wrong).size !== wrong.length) problems.push('خياران متطابقان');
  }
  if (!row.source) problems.push('بلا مصدر');
  // This import writes to the collection directly, past both gates that
  // refuse the mention, so it is refused here.
  const texts = [row.question_ar, row.answer_ar, ...wrong, row.edition];
  if (texts.some((text) => mentionsIsrael(text ?? ''))) {
    problems.push('فيه ذكر إسرائيل، وهذا ممنوع في كل العوالم');
  }
  return problems;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const arg = (name: string): string | undefined =>
    args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
  const apply = args.includes('--apply');
  const file = arg('file');
  const scopeKey = arg('scope');
  if (!file || !scopeKey) {
    throw new Error('need --file=<csv> and --scope=<scopeKey>');
  }

  const rows = parseCsv(readFileSync(file, 'utf8')) as unknown as ReviewedRow[];
  const bad = rows.flatMap((row, i) =>
    rowProblems(row, scopeKey).map((problem) => `سطر ${i + 2}: ${problem}`),
  );
  if (bad.length) {
    console.error(`${bad.length} سطرًا فيه مشكلة:`);
    for (const line of bad.slice(0, 20)) console.error('  ' + line);
    throw new Error('لم يُستورد شيء: صحّح الملف أولًا');
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db();
    const scope = await db.collection('scopes').findOne({ key: scopeKey });
    if (!scope) throw new Error(`no Scope with key ${scopeKey}`);

    // Only the families the catalog already knows may be imported: a row
    // naming a family the Scope does not carry would be invisible to the
    // planner and to every coverage report.
    const items = rows.map((row) => {
      const answerPayload = isSlider(row)
        ? { mode: 'closest', correctValue: Number(row.answer_ar) }
        : (() => {
            const { options, correctOptionId } = buildOptions(row);
            return { mode: 'multiple_choice', options, correctOptionId };
          })();
      return {
        scopeId: scope._id as ObjectId,
        worldId: scope.worldId as ObjectId,
        prompt: { ar: row.question_ar },
        answerPayload,
        compatibleChallengeTypeIds: [],
        isReusableAcrossSessions: false,
        status: 'DRAFT',
        metadata: {
          source: row.source,
          familyKey: FAMILY_KEYS[scopeKey][row.family],
          subject: row.edition,
          notes: [row.note, `match_key=${row.match_key}`].filter(Boolean).join(' · '),
          tags: [
            'imported',
            'reviewed-by-owner',
            ...(row.variant ? [`variant:${row.variant}`] : []),
          ],
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    const existing = await db
      .collection('content_items')
      .find({ scopeId: scope._id }, { projection: { prompt: 1 } })
      .toArray();
    const seen = new Set(existing.map((item) => (item.prompt as { ar?: string })?.ar));
    const fresh = items.filter((item) => !seen.has(item.prompt.ar));

    console.log(`${rows.length} سطرًا مقروءًا، ${fresh.length} جديدًا، ${items.length - fresh.length} موجودًا مسبقًا`);
    const byFamily = new Map<string, number>();
    for (const item of fresh) {
      const key = item.metadata.familyKey;
      byFamily.set(key, (byFamily.get(key) ?? 0) + 1);
    }
    for (const [key, count] of byFamily) console.log(`  ${key}: ${count}`);

    if (!apply) {
      console.log('\nلم يُكتب شي. أضف --apply للتنفيذ.');
      return;
    }
    if (fresh.length) await db.collection('content_items').insertMany(fresh);
    console.log(`\nكُتب ${fresh.length} عنصرًا بحالة DRAFT.`);
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error((error as Error).message);
    process.exit(1);
  });
}
