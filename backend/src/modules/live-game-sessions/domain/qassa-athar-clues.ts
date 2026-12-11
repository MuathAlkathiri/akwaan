import { LiveSessionDomainError } from './live-session.errors';

/**
 * «خمّن المخفي» — what a guess tells the room, and what it is worth.
 *
 * The challenge is a hidden animal and a table of guesses. Every guess becomes
 * one row, one cell per column, and each cell says whether the guessed animal
 * agrees with the hidden one there. Ordered columns also say *which way* the
 * hidden animal lies. That row is the entire game, so it is computed here,
 * once, by the server; no client is ever handed the hidden animal to compare
 * against.
 *
 * The columns are data, not code (Amendment 1, 2026-12-11): the dataset
 * declares them and nothing in this file names one. Adding a column is a
 * dataset edit and a new `version`.
 *
 * Everything in this file is pure and knows nothing about rounds, teams,
 * clocks or captains. The round state machine consumes it; the content review
 * consumes the same validator, so an animal the reviewer was told is playable
 * cannot be refused on game night.
 */

/** A round ends unanswered after this many guesses, timeouts included. */
export const QASSA_ATHAR_MAX_GUESSES = 8;
/** One challenge is this many hidden animals. */
export const QASSA_ATHAR_ROUND_COUNT = 3;
/** Fewer columns say too little; more do not fit a television or a phone. */
export const QASSA_ATHAR_MIN_COLUMNS = 3;
export const QASSA_ATHAR_MAX_COLUMNS = 7;

export interface QassaAtharVocabularyEntry {
  id: string;
  labelAr: string;
}

/**
 * `categorical` answers match or mismatch. `ordinal` and `numeric` are ordered,
 * so a miss also points: an ordinal value ranks by its place in the
 * vocabulary, a numeric value by the number itself.
 */
export type QassaAtharColumnKind = 'categorical' | 'ordinal' | 'numeric';
export type QassaAtharUnit = 'kg' | 'cm' | 'count';

const QASSA_ATHAR_UNITS: readonly QassaAtharUnit[] = ['kg', 'cm', 'count'];

export interface QassaAtharColumnDef {
  key: string;
  /** The table header. */
  labelAr: string;
  kind: QassaAtharColumnKind;
  /** Categorical and ordinal columns. An ordinal list is smallest first. */
  vocabulary?: QassaAtharVocabularyEntry[];
  /**
   * How a numeric value is written. `kg` scales to grams and tonnes, `cm` to
   * metres.
   */
  unit?: QassaAtharUnit;
}

/**
 * One animal. Exactly one value per column — an animal that cannot be given
 * one clear value somewhere is left out of the list, never special-cased.
 * It belongs to exactly one Scope, which decides when it can be hidden.
 */
export interface QassaAtharAnimal {
  id: string;
  nameAr: string;
  /** Other names a player may type for it. The table writes `nameAr`. */
  aliasesAr?: string[];
  scopeId: string;
  values: Record<string, string | number>;
}

export interface QassaAtharDataset {
  version: number;
  columns: QassaAtharColumnDef[];
  animals: QassaAtharAnimal[];
}

/**
 * `higher` and `lower` describe the **hidden** animal relative to the guess:
 * `higher` is the ↑ of the table («المخفي أكبر أو أكثر»). Neither is a match.
 */
export type QassaAtharVerdict = 'match' | 'mismatch' | 'higher' | 'lower';

export interface QassaAtharCell {
  /** The column's key in the dataset. */
  column: string;
  /** The guessed animal's own value — never the hidden animal's. */
  value: string | number;
  labelAr: string;
  verdict: QassaAtharVerdict;
}

/** What the clue summary needs to know about one answered guess. */
export interface QassaAtharAnsweredGuess {
  animalId: string;
  nameAr: string;
  cells: QassaAtharCell[];
}

/**
 * One line of «اللي عرفناه لين الحين».
 *
 * `confirmed` — a guess matched here, so the value is known.
 * `excluded`  — a categorical value the hidden animal is known not to have.
 * `above` / `below` — the tightest bound on an ordered column, with the guess
 * that set it, so the phone can say «أثقل من الحصان» rather than quote a number.
 */
export type QassaAtharClue =
  | {
      column: string;
      kind: 'confirmed' | 'excluded';
      value: string | number;
      labelAr: string;
    }
  | {
      column: string;
      kind: 'above' | 'below';
      value: string | number;
      labelAr: string;
      animalId: string;
      animalNameAr: string;
    };

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_QASSA_ATHAR_DATA', message);
}

const isOrdered = (column: QassaAtharColumnDef) =>
  column.kind === 'ordinal' || column.kind === 'numeric';

/** Where a value sits on its column's scale. Only asked of ordered columns. */
function rankOf(column: QassaAtharColumnDef, value: string | number): number {
  if (column.kind === 'numeric') return Number(value);
  const index = (column.vocabulary ?? []).findIndex(
    (entry) => entry.id === value,
  );
  if (index < 0) return fail(`Unknown ${column.key} value "${String(value)}"`);
  return index;
}

/** A number without trailing zeros, to one decimal place at most. */
const plain = (value: number) => String(Math.round(value * 10) / 10);

/**
 * A numeric value as the table writes it. Weights scale with the animal, so a
 * bee is not «0.0001 كجم» and a whale is not «150000 كجم».
 */
export function formatQassaAtharNumber(
  value: number,
  unit?: QassaAtharUnit,
): string {
  if (unit === 'cm') {
    // Metres keep the centimetre: «2.85 م» and «2.9 م» are different animals.
    return value < 100
      ? `${plain(value)} سم`
      : `${String(Math.round(value) / 100)} م`;
  }
  if (unit !== 'kg') return plain(value);
  if (value < 1) return `${plain(value * 1000)} جرام`;
  // Tonnes keep two decimals: 1250 and 1300 kg are not both «1.3 طن».
  if (value >= 1000) return `${String(Math.round(value / 10) / 100)} طن`;
  return `${plain(value)} كجم`;
}

function labelOf(column: QassaAtharColumnDef, value: string | number): string {
  if (column.kind === 'numeric') {
    return formatQassaAtharNumber(Number(value), column.unit);
  }
  const entry = (column.vocabulary ?? []).find(
    (candidate) => candidate.id === value,
  );
  if (!entry) return fail(`Unknown ${column.key} value "${String(value)}"`);
  return entry.labelAr;
}

export function findQassaAtharAnimal(
  dataset: QassaAtharDataset,
  animalId: string,
): QassaAtharAnimal | undefined {
  return dataset.animals.find((animal) => animal.id === animalId);
}

/**
 * The cells one guess earns against the hidden animal, one per column.
 *
 * Categorical columns are equal or not. Ordered columns are equal, or point at
 * the hidden animal: a guess smaller than it answers `higher`. An arrow is a
 * miss that happens to carry a direction — it is never a match, and a number
 * matches only when it is exactly equal.
 */
export function computeQassaAtharFeedback(
  dataset: QassaAtharDataset,
  guessAnimalId: string,
  hiddenAnimalId: string,
): QassaAtharCell[] {
  const guess = findQassaAtharAnimal(dataset, guessAnimalId);
  const hidden = findQassaAtharAnimal(dataset, hiddenAnimalId);
  if (!guess) return fail(`Unknown animal "${guessAnimalId}"`);
  if (!hidden) return fail('The hidden animal is not in the list');
  return dataset.columns.map((column) => {
    const value = guess.values[column.key];
    const target = hidden.values[column.key];
    let verdict: QassaAtharVerdict;
    if (value === target) {
      verdict = 'match';
    } else if (isOrdered(column)) {
      verdict =
        rankOf(column, value) < rankOf(column, target) ? 'higher' : 'lower';
    } else {
      verdict = 'mismatch';
    }
    return {
      column: column.key,
      value,
      labelAr: labelOf(column, value),
      verdict,
    };
  });
}

/**
 * Everything the table has established so far, one column at a time.
 *
 * A matched column collapses to its one confirmed value and says nothing else:
 * once the class is known, the classes it is not are noise. An unmatched
 * categorical column lists each value ruled out, once. An unmatched ordered
 * column keeps only its tightest bound on each side — the largest guess the
 * hidden animal is above and the smallest it is below.
 *
 * Returned confirmed first, then excluded, then bounds, each in column order,
 * which is the order the phone draws its chips.
 */
export function summarizeQassaAtharClues(
  dataset: QassaAtharDataset,
  guesses: readonly QassaAtharAnsweredGuess[],
): QassaAtharClue[] {
  const confirmed: QassaAtharClue[] = [];
  const excluded: QassaAtharClue[] = [];
  const bounds: QassaAtharClue[] = [];
  for (const column of dataset.columns) {
    const seen = guesses
      .map((guess) => ({
        guess,
        cell: guess.cells.find((candidate) => candidate.column === column.key),
      }))
      .filter(
        (
          entry,
        ): entry is { guess: QassaAtharAnsweredGuess; cell: QassaAtharCell } =>
          entry.cell !== undefined,
      );
    const match = seen.find((entry) => entry.cell.verdict === 'match');
    if (match) {
      confirmed.push({
        column: column.key,
        kind: 'confirmed',
        value: match.cell.value,
        labelAr: match.cell.labelAr,
      });
      continue;
    }
    if (!isOrdered(column)) {
      const values = new Set<string | number>();
      for (const { cell } of seen) {
        if (cell.verdict !== 'mismatch' || values.has(cell.value)) continue;
        values.add(cell.value);
        excluded.push({
          column: column.key,
          kind: 'excluded',
          value: cell.value,
          labelAr: cell.labelAr,
        });
      }
      continue;
    }
    const rank = (entry: { cell: QassaAtharCell }) =>
      rankOf(column, entry.cell.value);
    // Strictly tighter only, so two guesses with the same value keep the
    // first: the chip a team has been reading does not change name under it.
    const above = seen
      .filter((entry) => entry.cell.verdict === 'higher')
      .reduce<(typeof seen)[number] | undefined>(
        (best, entry) => (!best || rank(entry) > rank(best) ? entry : best),
        undefined,
      );
    const below = seen
      .filter((entry) => entry.cell.verdict === 'lower')
      .reduce<(typeof seen)[number] | undefined>(
        (best, entry) => (!best || rank(entry) < rank(best) ? entry : best),
        undefined,
      );
    for (const [kind, entry] of [
      ['above', above],
      ['below', below],
    ] as const) {
      if (!entry) continue;
      bounds.push({
        column: column.key,
        kind,
        value: entry.cell.value,
        labelAr: entry.cell.labelAr,
        animalId: entry.guess.animalId,
        animalNameAr: entry.guess.nameAr,
      });
    }
  }
  return [...confirmed, ...excluded, ...bounds];
}

/**
 * What finding the animal on this guess is worth: 1–3 pays 3, 4–6 pays 2,
 * 7–8 pays 1. The number counts every guess slot of the round, both teams'
 * and any that ran out of time.
 */
export function qassaAtharPointsForGuess(guessNumber: number): number {
  if (
    !Number.isInteger(guessNumber) ||
    guessNumber < 1 ||
    guessNumber > QASSA_ATHAR_MAX_GUESSES
  ) {
    return fail(`Guess number ${guessNumber} is outside the round`);
  }
  if (guessNumber <= 3) return 3;
  if (guessNumber <= 6) return 2;
  return 1;
}

export interface QassaAtharDatasetProblem {
  path: string;
  message: string;
}

function vocabularyProblems(
  path: string,
  entries: QassaAtharVocabularyEntry[] | undefined,
  minimum: number,
): QassaAtharDatasetProblem[] {
  if (!Array.isArray(entries) || entries.length < minimum) {
    return [{ path, message: `${path} needs at least ${minimum} values` }];
  }
  const problems: QassaAtharDatasetProblem[] = [];
  const ids = new Set<string>();
  const labels = new Set<string>();
  entries.forEach((entry, index) => {
    const id = typeof entry?.id === 'string' ? entry.id.trim() : '';
    const label =
      typeof entry?.labelAr === 'string' ? entry.labelAr.trim() : '';
    if (!id || !label) {
      problems.push({
        path: `${path}[${index}]`,
        message: 'A vocabulary value needs an id and an Arabic label',
      });
      return;
    }
    if (ids.has(id) || labels.has(label)) {
      problems.push({
        path: `${path}[${index}]`,
        message: `"${id}" repeats an id or a label in ${path}`,
      });
    }
    ids.add(id);
    labels.add(label);
  });
  return problems;
}

function columnProblems(
  columns: QassaAtharColumnDef[] | undefined,
): QassaAtharDatasetProblem[] {
  if (
    !Array.isArray(columns) ||
    columns.length < QASSA_ATHAR_MIN_COLUMNS ||
    columns.length > QASSA_ATHAR_MAX_COLUMNS
  ) {
    return [
      {
        path: 'columns',
        message: `The table needs ${QASSA_ATHAR_MIN_COLUMNS} to ${QASSA_ATHAR_MAX_COLUMNS} columns`,
      },
    ];
  }
  const problems: QassaAtharDatasetProblem[] = [];
  const keys = new Set<string>();
  const labels = new Set<string>();
  columns.forEach((column, index) => {
    const path = `columns[${index}]`;
    const key = typeof column?.key === 'string' ? column.key.trim() : '';
    const label =
      typeof column?.labelAr === 'string' ? column.labelAr.trim() : '';
    if (!key || !label) {
      problems.push({
        path,
        message: 'A column needs a key and an Arabic label',
      });
      return;
    }
    if (keys.has(key) || labels.has(label)) {
      problems.push({
        path,
        message: `"${key}" repeats a column key or label`,
      });
    }
    keys.add(key);
    labels.add(label);
    if (column.kind === 'categorical') {
      problems.push(
        ...vocabularyProblems(`${path}.vocabulary`, column.vocabulary, 1),
      );
    } else if (column.kind === 'ordinal') {
      // One value has no «أكبر» and no «أصغر»: the column would say nothing.
      problems.push(
        ...vocabularyProblems(`${path}.vocabulary`, column.vocabulary, 2),
      );
    } else if (column.kind === 'numeric') {
      if (
        column.unit !== undefined &&
        !QASSA_ATHAR_UNITS.includes(column.unit)
      ) {
        problems.push({
          path: `${path}.unit`,
          message: `"${key}" has an unknown unit`,
        });
      }
    } else {
      problems.push({
        path: `${path}.kind`,
        message: `"${key}" must be categorical, ordinal or numeric`,
      });
    }
  });
  return problems;
}

const fingerprint = (dataset: QassaAtharDataset, animal: QassaAtharAnimal) =>
  dataset.columns
    .map((column) => JSON.stringify(animal.values[column.key]))
    .join('|');

/**
 * Animals that share a value in every column with another animal.
 *
 * Guessing one while the other is hidden would earn a full row of ✓ and still
 * not be the answer, so the validator refuses such a list.
 */
export function qassaAtharLookalikes(dataset: QassaAtharDataset): string[][] {
  const groups = new Map<string, string[]>();
  for (const animal of dataset.animals) {
    const key = fingerprint(dataset, animal);
    groups.set(key, [...(groups.get(key) ?? []), animal.id]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

/**
 * Pairs a table can tell apart only by a hair: every categorical and ordinal
 * column agrees and every number is within `tolerance` of the other.
 *
 * Advisory, for the reviewer. The arrows do separate them, so it is not an
 * error — but in practice a team cannot.
 */
export function qassaAtharNearLookalikes(
  dataset: QassaAtharDataset,
  tolerance = 0.05,
): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  const close = (left: QassaAtharAnimal, right: QassaAtharAnimal) =>
    dataset.columns.every((column) => {
      const a = left.values[column.key];
      const b = right.values[column.key];
      if (column.kind !== 'numeric') return a === b;
      const larger = Math.max(Math.abs(Number(a)), Math.abs(Number(b)));
      if (larger === 0) return true;
      return Math.abs(Number(a) - Number(b)) / larger <= tolerance;
    });
  dataset.animals.forEach((left, index) => {
    for (const right of dataset.animals.slice(index + 1)) {
      if (
        fingerprint(dataset, left) !== fingerprint(dataset, right) &&
        close(left, right)
      ) {
        pairs.push([left.id, right.id]);
      }
    }
  });
  return pairs;
}

/**
 * Every reason this list cannot be played, or an empty array.
 *
 * The rule it enforces is the content rule: each animal has exactly one value
 * per column, of that column's type, and no two animals read the same across
 * the whole table. It cannot know whether a value is *true* — that is the
 * reviewer's job — only that it is present, single and well-formed.
 *
 * Pass `scopeIds` to also require every animal's Scope to be a known one.
 */
export function validateQassaAtharDataset(
  dataset: QassaAtharDataset,
  options: { scopeIds?: readonly string[] } = {},
): QassaAtharDatasetProblem[] {
  const problems = columnProblems(dataset?.columns);
  const animals = Array.isArray(dataset?.animals) ? dataset.animals : [];
  // A round can ask for eight different guesses and a challenge hides three
  // animals; a list shorter than either cannot be played to the end.
  const minimum = Math.max(QASSA_ATHAR_MAX_GUESSES, QASSA_ATHAR_ROUND_COUNT);
  if (animals.length < minimum) {
    problems.push({
      path: 'animals',
      message: `The list needs at least ${minimum} animals`,
    });
  }
  if (problems.length) return problems;

  const scopes = options.scopeIds ? new Set(options.scopeIds) : undefined;
  const ids = new Set<string>();
  const names = new Set<string>();
  animals.forEach((animal, index) => {
    const path = `animals[${index}]`;
    const id = typeof animal?.id === 'string' ? animal.id.trim() : '';
    const name = typeof animal?.nameAr === 'string' ? animal.nameAr.trim() : '';
    if (!id || !name) {
      problems.push({
        path,
        message: 'An animal needs an id and an Arabic name',
      });
      return;
    }
    if (ids.has(id))
      problems.push({ path, message: `"${id}" is listed twice` });
    // Two entries a player cannot tell apart in the search list are one entry.
    if (names.has(name)) {
      problems.push({ path, message: `The name «${name}» is listed twice` });
    }
    ids.add(id);
    names.add(name);
    // A second name that is also another animal's would send the wrong guess.
    const aliases: unknown[] = Array.isArray(animal.aliasesAr)
      ? animal.aliasesAr
      : animal.aliasesAr === undefined
        ? []
        : [null];
    for (const raw of aliases) {
      const alias = typeof raw === 'string' ? raw.trim() : '';
      if (!alias) {
        problems.push({
          path: `${path}.aliasesAr`,
          message: `«${name}» has an empty alternative name`,
        });
      } else if (names.has(alias)) {
        problems.push({
          path: `${path}.aliasesAr`,
          message: `The name «${alias}» is listed twice`,
        });
      }
      names.add(alias);
    }
    const scopeId =
      typeof animal.scopeId === 'string' ? animal.scopeId.trim() : '';
    if (!scopeId || (scopes && !scopes.has(scopeId))) {
      problems.push({
        path: `${path}.scopeId`,
        message: `«${name}» needs exactly one known Scope`,
      });
    }
    const values =
      animal.values && typeof animal.values === 'object' ? animal.values : {};
    for (const column of dataset.columns) {
      const value = values[column.key];
      const valid =
        column.kind === 'numeric'
          ? typeof value === 'number' && Number.isFinite(value) && value >= 0
          : typeof value === 'string' &&
            (column.vocabulary ?? []).some((entry) => entry.id === value);
      if (!valid) {
        problems.push({
          path: `${path}.values.${column.key}`,
          message:
            column.kind === 'numeric'
              ? `«${name}» needs a number, zero or more, for ${column.key}`
              : `«${name}» needs one ${column.key} value from the closed list`,
        });
      }
    }
  });
  if (problems.length) return problems;

  const nameOf = (id: string) =>
    animals.find((animal) => animal.id === id)?.nameAr ?? id;
  // The table rounds what it writes. Two weights that print the same but are
  // not the same would show «5.4 طن ↑» against an answer of «5.4 طن».
  for (const column of dataset.columns) {
    if (column.kind !== 'numeric') continue;
    const printed = new Map<string, QassaAtharAnimal>();
    for (const animal of animals) {
      const value = Number(animal.values[column.key]);
      const label = formatQassaAtharNumber(value, column.unit);
      const other = printed.get(label);
      if (other && Number(other.values[column.key]) !== value) {
        problems.push({
          path: `animals.${column.key}`,
          message: `«${other.nameAr}» و«${animal.nameAr}» differ in ${column.key} but both print «${label}»`,
        });
      } else if (!other) {
        printed.set(label, animal);
      }
    }
  }
  for (const group of qassaAtharLookalikes(dataset)) {
    problems.push({
      path: 'animals',
      message: `${group
        .map((id) => `«${nameOf(id)}»`)
        .join(
          ' و',
        )} share a value in every column: add a column, use finer values, or leave one out`,
    });
  }
  return problems;
}
