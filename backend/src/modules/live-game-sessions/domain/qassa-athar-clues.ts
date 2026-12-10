import { LiveSessionDomainError } from './live-session.errors';

/**
 * «قصّ الأثر» — what a guess tells the room, and what it is worth.
 *
 * The challenge is a hidden animal and a table of guesses. Every guess becomes
 * one row of five cells, one per fixed column, and each cell says whether the
 * guessed animal agrees with the hidden one there. The two ordered columns —
 * size and legs — also say *which way* the hidden animal lies. That row is the
 * entire game, so it is computed here, once, by the server; no client is ever
 * handed the hidden animal to compare against.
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

/** The five columns, in the order the table shows them. Never progressive. */
export const QASSA_ATHAR_COLUMNS = [
  'class',
  'diet',
  'habitat',
  'sizeBand',
  'legs',
] as const;
export type QassaAtharColumn = (typeof QASSA_ATHAR_COLUMNS)[number];

/** Columns whose values have an order, and so answer with an arrow. */
export const QASSA_ATHAR_ORDERED_COLUMNS: readonly QassaAtharColumn[] = [
  'sizeBand',
  'legs',
];

export interface QassaAtharVocabularyEntry {
  id: string;
  labelAr: string;
}

/**
 * One animal. Exactly one value per column — an animal that cannot be given
 * one clear value somewhere is left out of the list, never special-cased.
 */
export interface QassaAtharAnimal {
  id: string;
  nameAr: string;
  class: string;
  diet: string;
  habitat: string;
  sizeBand: string;
  legs: number;
}

/**
 * The authored list and the closed vocabularies it is written in.
 *
 * `sizeBands` is ordered smallest first; that order is what makes «أكبر» mean
 * something. The other three vocabularies are unordered sets.
 */
export interface QassaAtharDataset {
  version: number;
  classes: QassaAtharVocabularyEntry[];
  diets: QassaAtharVocabularyEntry[];
  habitats: QassaAtharVocabularyEntry[];
  sizeBands: QassaAtharVocabularyEntry[];
  animals: QassaAtharAnimal[];
}

/**
 * `higher` and `lower` describe the **hidden** animal relative to the guess:
 * `higher` is the ↑ of the table («المخفي أكبر أو أكثر»). Neither is a match.
 */
export type QassaAtharVerdict = 'match' | 'mismatch' | 'higher' | 'lower';

export interface QassaAtharCell {
  column: QassaAtharColumn;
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
 * that set it, so the phone can say «أكبر من الحصان» rather than name a band.
 */
export type QassaAtharClue =
  | {
      column: QassaAtharColumn;
      kind: 'confirmed' | 'excluded';
      value: string | number;
      labelAr: string;
    }
  | {
      column: QassaAtharColumn;
      kind: 'above' | 'below';
      value: string | number;
      labelAr: string;
      animalId: string;
      animalNameAr: string;
    };

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_QASSA_ATHAR_DATA', message);
}

function vocabularyOf(
  dataset: QassaAtharDataset,
  column: QassaAtharColumn,
): QassaAtharVocabularyEntry[] | undefined {
  if (column === 'class') return dataset.classes;
  if (column === 'diet') return dataset.diets;
  if (column === 'habitat') return dataset.habitats;
  if (column === 'sizeBand') return dataset.sizeBands;
  return undefined;
}

/** Where a value sits on its column's scale. Only asked of ordered columns. */
function rankOf(
  dataset: QassaAtharDataset,
  column: QassaAtharColumn,
  value: string | number,
): number {
  if (column === 'legs') return Number(value);
  const index = dataset.sizeBands.findIndex((band) => band.id === value);
  if (index < 0) return fail(`Unknown size band "${String(value)}"`);
  return index;
}

function labelOf(
  dataset: QassaAtharDataset,
  column: QassaAtharColumn,
  value: string | number,
): string {
  if (column === 'legs') return String(value);
  const entry = vocabularyOf(dataset, column)?.find(
    (candidate) => candidate.id === value,
  );
  if (!entry) return fail(`Unknown ${column} value "${String(value)}"`);
  return entry.labelAr;
}

export function findQassaAtharAnimal(
  dataset: QassaAtharDataset,
  animalId: string,
): QassaAtharAnimal | undefined {
  return dataset.animals.find((animal) => animal.id === animalId);
}

/**
 * The five cells one guess earns against the hidden animal.
 *
 * Categorical columns are equal or not. Ordered columns are equal, or point at
 * the hidden animal: a guess smaller than it answers `higher`. An arrow is a
 * miss that happens to carry a direction — it is never a match.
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
  return QASSA_ATHAR_COLUMNS.map((column) => {
    const value = guess[column];
    const target = hidden[column];
    let verdict: QassaAtharVerdict;
    if (value === target) {
      verdict = 'match';
    } else if (QASSA_ATHAR_ORDERED_COLUMNS.includes(column)) {
      verdict =
        rankOf(dataset, column, value) < rankOf(dataset, column, target)
          ? 'higher'
          : 'lower';
    } else {
      verdict = 'mismatch';
    }
    return { column, value, labelAr: labelOf(dataset, column, value), verdict };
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
  for (const column of QASSA_ATHAR_COLUMNS) {
    const seen = guesses
      .map((guess) => ({
        guess,
        cell: guess.cells.find((candidate) => candidate.column === column),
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
        column,
        kind: 'confirmed',
        value: match.cell.value,
        labelAr: match.cell.labelAr,
      });
      continue;
    }
    if (!QASSA_ATHAR_ORDERED_COLUMNS.includes(column)) {
      const values = new Set<string | number>();
      for (const { cell } of seen) {
        if (cell.verdict !== 'mismatch' || values.has(cell.value)) continue;
        values.add(cell.value);
        excluded.push({
          column,
          kind: 'excluded',
          value: cell.value,
          labelAr: cell.labelAr,
        });
      }
      continue;
    }
    const rank = (entry: { cell: QassaAtharCell }) =>
      rankOf(dataset, column, entry.cell.value);
    // Strictly tighter only, so two guesses in the same band keep the first:
    // the chip a team has been reading does not change name under it.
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
        column,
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

/**
 * Every reason this list cannot be played, or an empty array.
 *
 * The rule it enforces is the content rule: each animal has exactly one value
 * per column, drawn from a closed vocabulary. It cannot know whether a value is
 * *true* — that is the reviewer's job — only that it is present, single and
 * spelled the way the vocabulary spells it.
 */
export function validateQassaAtharDataset(
  dataset: QassaAtharDataset,
): QassaAtharDatasetProblem[] {
  const problems: QassaAtharDatasetProblem[] = [
    ...vocabularyProblems('classes', dataset?.classes, 1),
    ...vocabularyProblems('diets', dataset?.diets, 1),
    ...vocabularyProblems('habitats', dataset?.habitats, 1),
    // One band has no «أكبر» and no «أصغر», so the column would say nothing.
    ...vocabularyProblems('sizeBands', dataset?.sizeBands, 2),
  ];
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

  const idsOf = (entries: QassaAtharVocabularyEntry[]) =>
    new Set(entries.map((entry) => entry.id.trim()));
  const allowed = {
    class: idsOf(dataset.classes),
    diet: idsOf(dataset.diets),
    habitat: idsOf(dataset.habitats),
    sizeBand: idsOf(dataset.sizeBands),
  };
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
    for (const column of ['class', 'diet', 'habitat', 'sizeBand'] as const) {
      const value = animal[column];
      if (typeof value !== 'string' || !allowed[column].has(value)) {
        problems.push({
          path: `${path}.${column}`,
          message: `«${name}» needs one ${column} value from the closed list`,
        });
      }
    }
    if (!Number.isInteger(animal.legs) || animal.legs < 0) {
      problems.push({
        path: `${path}.legs`,
        message: `«${name}» needs a whole number of legs`,
      });
    }
  });
  return problems;
}

/**
 * Animals that share all five values with another animal.
 *
 * Not an error — a lion and a cheetah may honestly agree in every column — but
 * a reviewer should see it: guessing one while the other is hidden earns a row
 * of five ✓ that still is not the answer.
 */
export function qassaAtharLookalikes(dataset: QassaAtharDataset): string[][] {
  const groups = new Map<string, string[]>();
  for (const animal of dataset.animals) {
    const key = QASSA_ATHAR_COLUMNS.map((column) => animal[column]).join('|');
    groups.set(key, [...(groups.get(key) ?? []), animal.id]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}
