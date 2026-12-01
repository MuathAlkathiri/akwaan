/**
 * What today's rules say about the content already in a database.
 *
 * Production carries questions written across the whole of development, many
 * of them experiments, and none of them screened by the rules the engine
 * enforces now: answer leakage, duplicates inside a Scope, the media
 * contract, a Closest answer the prompt subtracts for itself. The owner's
 * first instinct was to delete everything and start again (2026-12-01); this
 * exists so the decision is made against a list of names and reasons instead.
 *
 * READ-ONLY, AND ONLY READ-ONLY. It opens the database, reads, and writes a
 * report to a file. It has no --execute, archives nothing and deletes
 * nothing, because judging and acting in one command is how the wrong rows
 * get archived. Archiving is a separate step, driven by the finding codes
 * this report names.
 *
 *   AUDIT_MONGODB_URI='mongodb://…' \
 *   npx ts-node -r tsconfig-paths/register \
 *     src/scripts/audit-content-against-rules.ts \
 *     [--status=ready,draft] [--world=football] \
 *     [--report=../ai/workbench/artifacts/content-audit.json]
 *
 * What it does NOT decide: which findings are worth archiving for. Some rules
 * exist for a candidate being written, not for a question already published,
 * and only a person can say which. So every code is reported with its count
 * and its examples, and the owner chooses.
 */
import { writeFileSync } from 'fs';
import mongoose from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { DeterministicScreenService } from '../modules/content-engine/application/deterministic-screen.service';
import {
  AuditedQuestion,
  findDuplicates,
} from './content-audit/duplicate-questions';

/** As each schema declares it, never as Mongoose would pluralise it. */
const WORLDS = 'worlds';
const SCOPES = 'scopes';
const CHALLENGE_TYPES = 'challenge_types';
const CONTENT_ITEMS = 'content_items';

interface Row {
  _id: unknown;
  prompt?: { ar?: string };
  answerPayload?: Record<string, unknown>;
  mechanicPayload?: Record<string, unknown>;
  media?: Record<string, unknown>;
  status?: string;
  worldId?: unknown;
  scopeId?: unknown;
  compatibleChallengeTypeIds?: unknown[];
}

interface Judged {
  id: string;
  world: string;
  scope: string;
  mechanic: string;
  status: string;
  prompt: string;
  blocking: string[];
  warnings: string[];
}

/** The answer a player would give, whatever shape the mechanic stores it in. */
const answerTextOf = (payload: Record<string, unknown> | undefined): string => {
  if (!payload) return '';
  const accepted = payload.acceptedAnswers;
  if (Array.isArray(accepted) && accepted.length) return String(accepted[0]);
  const options = payload.options;
  if (Array.isArray(options)) {
    const right = (options as { id?: unknown; label?: { ar?: unknown } }[]).find(
      (option) => String(option?.id ?? '') === String(payload.correctOptionId ?? ''),
    );
    const label = right?.label?.ar;
    if (typeof label === 'string') return label;
  }
  if (typeof payload.correctValue === 'number') return String(payload.correctValue);
  return '';
};

const arg = (name: string, fallback = ''): string => {
  const hit = process.argv.find((value) => value.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

async function main(): Promise<void> {
  const uri = process.env.AUDIT_MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('AUDIT_MONGODB_URI is required (read-only credentials are enough)');
  }
  const statuses = arg('status', 'ready,draft')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const worldFilter = arg('world').trim();
  const reportPath = arg('report').trim();

  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  if (!db) throw new Error('no database handle');

  // Collection names come from each schema's own `@Schema({ collection })`,
  // not from Mongoose's pluralisation: `ContentItem` is stored in
  // `content_items`, and guessing `contentitems` read nothing at all and
  // reported an empty database as an empty library (owner, 2026-12-01).
  // Named, not slugged. Early Worlds and Scopes were created with generated
  // slugs — `world-1785784447249`, `scope-1785881026837` — which say nothing
  // about what is in them: one of those holds Overwatch, God of War and
  // Minecraft. A report the owner cannot read is a report that gets acted on
  // by guesswork (owner, 2026-12-01).
  const label = (row: { name?: unknown; slug?: unknown; _id: unknown }) => {
    const name = typeof row.name === 'string' ? row.name.trim() : '';
    const slug = typeof row.slug === 'string' ? row.slug.trim() : '';
    if (name && slug) return `${name} (${slug})`;
    return name || slug || String(row._id);
  };
  const worlds = new Map<string, string>();
  for (const world of await db.collection(WORLDS).find({}).toArray()) {
    worlds.set(String(world._id), label(world as never));
  }
  const scopes = new Map<string, string>();
  for (const scope of await db.collection(SCOPES).find({}).toArray()) {
    scopes.set(String(scope._id), label(scope as never));
  }
  const mechanics = new Map<string, string>();
  for (const type of await db.collection(CHALLENGE_TYPES).find({}).toArray()) {
    mechanics.set(String(type._id), label(type as never));
  }

  const query: Record<string, unknown> = { status: { $in: statuses } };
  const items = (await db
    .collection(CONTENT_ITEMS)
    .find(query)
    .toArray()) as unknown as Row[];

  const screen = new DeterministicScreenService(
    { get: () => undefined } as unknown as ConfigService,
  );

  if (!items.length) {
    // "Zero questions" and "I looked in the wrong place" are different facts,
    // and reporting the second as the first is how a library gets wiped.
    const present = (await db.listCollections().toArray()).map(
      (entry) => entry.name,
    );
    const byStatus = await db
      .collection(CONTENT_ITEMS)
      .aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }])
      .toArray();
    process.stdout.write(
      [
        '',
        `read NOTHING from "${db.databaseName}".${CONTENT_ITEMS}`,
        `  statuses present there: ${
          byStatus.length
            ? byStatus.map((row) => `${String(row._id)}=${row.n}`).join(', ')
            : '(the collection is empty or absent)'
        }`,
        `  asked for: ${statuses.join(', ')}`,
        `  collections in this database: ${present.join(', ') || '(none)'}`,
        '',
        'If the database name above is not the one you meant, the URI is',
        'pointing somewhere else — a connection string with no database path',
        'lands in "test".',
        '',
      ].join('\n'),
    );
    await mongoose.disconnect();
    return;
  }

  const judged: Judged[] = [];
  const forDuplicates: AuditedQuestion[] = [];
  const byCode = new Map<
    string,
    { severity: string; count: number; examples: string[] }
  >();

  for (const item of items) {
    const world = worlds.get(String(item.worldId)) ?? 'unknown-world';
    if (worldFilter && world !== worldFilter) continue;
    const scope = scopes.get(String(item.scopeId)) ?? 'unknown-scope';
    const mechanic =
      mechanics.get(String(item.compatibleChallengeTypeIds?.[0])) ??
      'unknown-mechanic';

    const draft: Record<string, unknown> = {
      prompt: item.prompt ?? {},
      answerPayload: item.answerPayload ?? {},
      ...(item.mechanicPayload ? { mechanicPayload: item.mechanicPayload } : {}),
      ...(item.media ? { media: item.media } : {}),
    };

    let findings: { code: string; severity: string }[] = [];
    try {
      findings = screen.screen(draft, null, {
        worldKey: world,
        scopeKey: scope,
        mechanicKey: mechanic,
      }).findings;
    } catch (error) {
      findings = [
        {
          code: `SCREEN_THREW:${error instanceof Error ? error.message.slice(0, 60) : 'unknown'}`,
          severity: 'blocking',
        },
      ];
    }

    const entry: Judged = {
      id: String(item._id),
      world,
      scope,
      mechanic,
      status: String(item.status ?? ''),
      prompt: (item.prompt?.ar ?? '').slice(0, 120),
      blocking: findings
        .filter((f) => f.severity === 'blocking')
        .map((f) => f.code),
      warnings: findings
        .filter((f) => f.severity !== 'blocking')
        .map((f) => f.code),
    };
    judged.push(entry);
    forDuplicates.push({
      id: entry.id,
      world,
      scope,
      mechanic,
      prompt: item.prompt?.ar ?? '',
      answer: answerTextOf(item.answerPayload),
      hasMedia: Boolean(
        (item.media as { assets?: unknown[] } | undefined)?.assets?.length,
      ),
    });

    for (const finding of findings) {
      const seen = byCode.get(finding.code) ?? {
        severity: finding.severity,
        count: 0,
        examples: [],
      };
      seen.count += 1;
      if (seen.examples.length < 3) seen.examples.push(entry.prompt);
      byCode.set(finding.code, seen);
    }
  }

  const clean = judged.filter(
    (entry) => !entry.blocking.length && !entry.warnings.length,
  );
  const warnedOnly = judged.filter(
    (entry) => !entry.blocking.length && entry.warnings.length,
  );
  const blocked = judged.filter((entry) => entry.blocking.length);

  const perScope = new Map<string, { total: number; blocked: number }>();
  for (const entry of judged) {
    const key = `${entry.world}/${entry.scope}`;
    const seen = perScope.get(key) ?? { total: 0, blocked: 0 };
    seen.total += 1;
    if (entry.blocking.length) seen.blocked += 1;
    perScope.set(key, seen);
  }

  const line = (text: string) => process.stdout.write(`${text}\n`);
  line('');
  line(`read ${judged.length} question(s) with status ${statuses.join('/')}`);
  line(`  clean (no finding at all):      ${clean.length}`);
  line(`  warnings only:                  ${warnedOnly.length}`);
  line(`  at least one blocking finding:  ${blocked.length}`);
  line('');
  line('by finding — the codes YOU choose from; this script archives nothing:');
  for (const [code, seen] of [...byCode.entries()].sort(
    (a, b) => b[1].count - a[1].count,
  )) {
    line(`  ${String(seen.count).padStart(4)}  [${seen.severity}] ${code}`);
    for (const example of seen.examples) line(`          e.g. ${example}`);
  }
  line('');
  line('by world — totals, for deciding what is an experiment:');
  const perWorld = new Map<string, number>();
  for (const entry of judged) {
    perWorld.set(entry.world, (perWorld.get(entry.world) ?? 0) + 1);
  }
  for (const [world, total] of [...perWorld.entries()].sort(
    (a, b) => b[1] - a[1],
  )) {
    line(`  ${String(total).padStart(4)}  ${world}`);
  }
  line('');
  line('by scope:');
  for (const [key, seen] of [...perScope.entries()].sort(
    (a, b) => b[1].blocked - a[1].blocked,
  )) {
    line(`  ${String(seen.blocked).padStart(4)} blocked of ${String(seen.total).padStart(4)}  ${key}`);
  }

  const duplicates = findDuplicates(forDuplicates);
  line('');
  if (!duplicates.length) {
    line('no question is held twice inside any one Scope');
  } else {
    const repeated = duplicates.reduce(
      (sum, group) => sum + group.ids.length - 1,
      0,
    );
    line(
      `${duplicates.length} duplicate group(s) — ${repeated} question(s) a Scope could drop:`,
    );
    for (const group of duplicates.slice(0, 20)) {
      line(
        `  ${String(group.ids.length).padStart(3)}×  [${group.kind}] ${group.world}/${group.scope}  ${group.prompts[0]?.slice(0, 80) ?? ''}`,
      );
    }
    if (duplicates.length > 20) {
      line(`  …and ${duplicates.length - 20} more (full list in the report)`);
    }
  }

  if (reportPath) {
    writeFileSync(
      reportPath,
      JSON.stringify(
        { readAt: new Date().toISOString(), statuses, judged, duplicates },
        null,
        2,
      ),
      'utf8',
    );
    line('');
    line(`full report written to ${reportPath}`);
  }

  await mongoose.disconnect();
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
