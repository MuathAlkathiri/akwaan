import {
  formatQassaAtharNumber,
  QassaAtharAnimal,
  QassaAtharDataset,
  QassaAtharDatasetProblem,
} from './qassa-athar-clues';
import {
  QASSA_ATHAR_COLUMNS,
  QASSA_ATHAR_COLUMNS_VERSION,
} from './qassa-athar-columns';

/**
 * «خمّن المخفي» animals as content (D-138, Muath, 2026-12-12).
 *
 * One published Content Item is one animal:
 * - `prompt` is the Arabic name the table writes;
 * - `answerPayload.acceptedAnswers` holds that name and every other name a
 *   player may type;
 * - `mechanicPayload` is a {@link QassaAtharAnimalPayload}: a stable id and one
 *   value per column of {@link QASSA_ATHAR_COLUMNS}, with the source of each.
 *
 * Everything here is pure. The Admin readiness check, the publish gate and the
 * launcher all read the same functions, so an animal review accepted cannot be
 * refused on game night for a reason review was never shown.
 */

export const QASSA_ATHAR_PAYLOAD_VARIANT = 'qassa-athar-animal';

const ANIMAL_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export interface QassaAtharAnimalPayload {
  variant: typeof QASSA_ATHAR_PAYLOAD_VARIANT;
  /** Stable across edits: guesses, secrets and the explainer name it. */
  animalId: string;
  /** One value per column key. */
  values: Record<string, string | number>;
  /** Where each value came from, keyed by column. Advisory for review. */
  sources?: Record<string, string>;
}

/** What the game needs from one published item. */
export interface QassaAtharContentRecord {
  contentItemId: string;
  nameAr: string;
  /** The item's accepted answers; the name itself may be among them. */
  acceptedAnswers: readonly string[];
  /** The slug of the item's Scope. */
  scopeSlug: string;
  mechanicPayload: unknown;
}

export interface QassaAtharExcludedRecord {
  contentItemId: string;
  nameAr: string;
  reason: string;
}

export interface QassaAtharContentDataset {
  dataset: QassaAtharDataset;
  /** Each played animal's Content Item, for exposure and the Match record. */
  contentItemIdByAnimalId: Record<string, string>;
  /** Published items the game leaves out, with the reason. */
  excluded: QassaAtharExcludedRecord[];
}

/**
 * Every reason a payload cannot describe an animal, or an empty array.
 *
 * Structure only: one value per column, of the column's type, from its closed
 * list. Whether a value is *true* is the fact check's and the reviewer's job.
 */
export function qassaAtharPayloadProblems(
  raw: unknown,
): QassaAtharDatasetProblem[] {
  const payload = (raw ?? {}) as Partial<QassaAtharAnimalPayload>;
  const problems: QassaAtharDatasetProblem[] = [];
  if (payload.variant !== QASSA_ATHAR_PAYLOAD_VARIANT) {
    problems.push({
      path: 'mechanicPayload.variant',
      message: 'خمّن المخفي needs its animal payload',
    });
  }
  if (
    typeof payload.animalId !== 'string' ||
    !ANIMAL_ID.test(payload.animalId)
  ) {
    problems.push({
      path: 'mechanicPayload.animalId',
      message: 'The animal needs a stable lowercase id, e.g. "red-fox"',
    });
  }
  const values =
    payload.values && typeof payload.values === 'object' ? payload.values : {};
  for (const column of QASSA_ATHAR_COLUMNS) {
    const value = (values as Record<string, unknown>)[column.key];
    const valid =
      column.kind === 'numeric'
        ? typeof value === 'number' && Number.isFinite(value) && value >= 0
        : typeof value === 'string' &&
          (column.vocabulary ?? []).some((entry) => entry.id === value);
    if (!valid) {
      problems.push({
        path: `mechanicPayload.values.${column.key}`,
        message:
          column.kind === 'numeric'
            ? `${column.labelAr} needs one number, zero or more`
            : `${column.labelAr} needs one value from its closed list`,
      });
    }
  }
  const known = new Set(QASSA_ATHAR_COLUMNS.map((column) => column.key));
  for (const key of Object.keys(values)) {
    if (!known.has(key)) {
      problems.push({
        path: `mechanicPayload.values.${key}`,
        message: `"${key}" is not a column of the table`,
      });
    }
  }
  return problems;
}

const clean = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

/** The record as the game's animal, assuming its payload passed. */
function toAnimal(record: QassaAtharContentRecord): QassaAtharAnimal {
  const payload = record.mechanicPayload as QassaAtharAnimalPayload;
  const nameAr = clean(record.nameAr);
  const aliases = [
    ...new Set(record.acceptedAnswers.map(clean).filter(Boolean)),
  ].filter((alias) => alias !== nameAr);
  return {
    id: payload.animalId,
    nameAr,
    ...(aliases.length ? { aliasesAr: aliases } : {}),
    scopeId: clean(record.scopeSlug),
    values: Object.fromEntries(
      QASSA_ATHAR_COLUMNS.map((column) => [
        column.key,
        payload.values[column.key],
      ]),
    ),
  };
}

const fingerprint = (animal: QassaAtharAnimal) =>
  QASSA_ATHAR_COLUMNS.map((column) =>
    JSON.stringify(animal.values[column.key]),
  ).join('|');

/**
 * Why `candidate` cannot be played beside `others`, or an empty array.
 *
 * The rules that need the whole World to judge: one id and one name per
 * animal, no name a player types that is also another animal's, no twin that
 * reads the same in every column (a full row of ✓ must mean "found it",
 * D-136), and no two numbers the table would print alike.
 */
export function qassaAtharConflicts(
  candidate: QassaAtharAnimal,
  others: readonly QassaAtharAnimal[],
): string[] {
  const reasons: string[] = [];
  const names = (animal: QassaAtharAnimal) => [
    animal.nameAr,
    ...(animal.aliasesAr ?? []),
  ];
  for (const other of others) {
    if (other.id === candidate.id) {
      reasons.push(`«${other.nameAr}» already uses the id "${candidate.id}"`);
      continue;
    }
    const shared = names(candidate).find((name) => names(other).includes(name));
    if (shared) {
      reasons.push(`The name «${shared}» is also «${other.nameAr}»`);
    }
    if (fingerprint(other) === fingerprint(candidate)) {
      reasons.push(
        `Reads the same as «${other.nameAr}» in every column: use finer values or leave one out`,
      );
    }
    for (const column of QASSA_ATHAR_COLUMNS) {
      if (column.kind !== 'numeric') continue;
      const a = Number(candidate.values[column.key]);
      const b = Number(other.values[column.key]);
      if (
        a !== b &&
        formatQassaAtharNumber(a, column.unit) ===
          formatQassaAtharNumber(b, column.unit)
      ) {
        reasons.push(
          `${column.labelAr} differs from «${other.nameAr}» but both print «${formatQassaAtharNumber(a, column.unit)}»`,
        );
      }
    }
  }
  return reasons;
}

/**
 * The playable list from a World's published items.
 *
 * Never throws and never refuses the whole list for one bad item: an item
 * whose payload is broken, or that clashes with an animal kept before it, is
 * left out and named in `excluded`. Twins are left out **both**, since neither
 * can be played while the other is guessable. Records are kept in the order
 * given, so pass them in a stable order (oldest first).
 *
 * The caller still runs `validateQassaAtharDataset` on the result: a list that
 * is now too short is not playable.
 */
export function buildQassaAtharDataset(
  records: readonly QassaAtharContentRecord[],
): QassaAtharContentDataset {
  const excluded: QassaAtharExcludedRecord[] = [];
  const kept: Array<{
    record: QassaAtharContentRecord;
    animal: QassaAtharAnimal;
  }> = [];
  for (const record of records) {
    const leaveOut = (reason: string) =>
      excluded.push({
        contentItemId: record.contentItemId,
        nameAr: clean(record.nameAr),
        reason,
      });
    const problems = qassaAtharPayloadProblems(record.mechanicPayload);
    if (problems.length) {
      leaveOut(problems.map((problem) => problem.message).join('; '));
      continue;
    }
    if (!clean(record.nameAr) || !clean(record.scopeSlug)) {
      leaveOut('The animal needs an Arabic name and a Scope');
      continue;
    }
    const animal = toAnimal(record);
    // Twins are judged after every record is in; here only what keeping the
    // first resolves: a repeated id, a shared name, a number printed alike.
    const clash = qassaAtharConflicts(
      animal,
      kept.map((entry) => entry.animal),
    ).filter((reason) => !reason.startsWith('Reads the same'));
    if (clash.length) {
      leaveOut(clash.join('; '));
      continue;
    }
    kept.push({ record, animal });
  }

  const groups = new Map<string, typeof kept>();
  for (const entry of kept) {
    const key = fingerprint(entry.animal);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  const twins = new Set<string>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const entry of group) {
      twins.add(entry.record.contentItemId);
      excluded.push({
        contentItemId: entry.record.contentItemId,
        nameAr: entry.animal.nameAr,
        reason: `Reads the same in every column as ${group
          .filter((other) => other !== entry)
          .map((other) => `«${other.animal.nameAr}»`)
          .join(' و')}`,
      });
    }
  }
  const played = kept.filter((entry) => !twins.has(entry.record.contentItemId));
  return {
    dataset: {
      version: QASSA_ATHAR_COLUMNS_VERSION,
      columns: QASSA_ATHAR_COLUMNS.map((column) => ({ ...column })),
      animals: played.map((entry) => entry.animal),
    },
    contentItemIdByAnimalId: Object.fromEntries(
      played.map((entry) => [entry.animal.id, entry.record.contentItemId]),
    ),
    excluded,
  };
}

/** The runtime's frozen copy of the list, as stored in runtime state. */
export function serializeQassaAtharDataset(dataset: QassaAtharDataset): string {
  return JSON.stringify(dataset);
}

export function parseQassaAtharDataset(
  value: unknown,
): QassaAtharDataset | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const parsed = JSON.parse(value) as QassaAtharDataset;
    return Array.isArray(parsed?.columns) && Array.isArray(parsed?.animals)
      ? parsed
      : undefined;
  } catch {
    return undefined;
  }
}
