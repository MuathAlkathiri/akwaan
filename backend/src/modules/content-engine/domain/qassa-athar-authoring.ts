import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  formatQassaAtharNumber,
  QassaAtharAnimal,
} from '../../live-game-sessions/domain/qassa-athar-clues';
import { QASSA_ATHAR_COLUMNS } from '../../live-game-sessions/domain/qassa-athar-columns';
import {
  QASSA_ATHAR_PAYLOAD_VARIANT,
  QassaAtharAnimalPayload,
  qassaAtharConflicts,
  qassaAtharPayloadProblems,
} from '../../live-game-sessions/domain/qassa-athar-content';

/**
 * «خمّن المخفي» (`qassa-athar`) as a Content Engine family (D-138).
 *
 * The model proposes one animal per slot: its Arabic name, the other names a
 * player may type, one value per column of {@link QASSA_ATHAR_COLUMNS} and a
 * source for each value. The engine turns that into the item shape the game
 * reads (`qassa-athar-content.ts`), states one factual claim per value for the
 * fact check, and screens the record against the World's published animals and
 * the rest of the batch.
 *
 * The vocabularies are read from the columns constant, never retyped here: a
 * column change is a release, and the prompt and schema follow it.
 */

export const QASSA_ATHAR_FAMILY_KEY = 'qassa-athar-animals';

/** How many names one animal may answer to, its own name included. */
export const QASSA_ATHAR_MAX_NAMES = 8;

const columnLines = (): string[] =>
  QASSA_ATHAR_COLUMNS.map((column) =>
    column.kind === 'numeric'
      ? `- ${column.key} («${column.labelAr}»): one number${column.unit === 'kg' ? ' in kilograms' : column.unit === 'count' ? ', a whole count' : ''}.`
      : `- ${column.key} («${column.labelAr}»): exactly one of ${(
          column.vocabulary ?? []
        )
          .map((entry) => `"${entry.id}" (${entry.labelAr})`)
          .join(', ')}.`,
  );

/** The task section of the prompt. Rules mirror the mechanic's SKILL.md. */
export const QASSA_ATHAR_TASK_GUIDANCE = [
  '## خمّن المخفي TASK',
  'خمّن المخفي is a deduction table. A hidden animal is drawn; teams guess animals by name, and each guess fills one row showing, column by column, whether the guessed animal matches the hidden one (numbers also say higher or lower). Your job is the animal list, not a question.',
  "Each item is ONE real animal described by exactly one value per column. You write no question: the prompt is the animal's Arabic name.",
  'WELL-KNOWN ANIMALS ONLY: an animal a Saudi or Gulf family names on sight — zoo, documentaries, cartoons, the desert or the sea around them. No obscure species, no breeds, no subspecies a player could not name.',
  'NEW ANIMALS ONLY: never an animal listed under existing content, by its name or any of its names, in any Scope of this World.',
  "THE JOB'S SCOPE ONLY: the animal must belong to the Scope above. Put that Scope's key in scopeKey. An animal that belongs better to another Scope of the World is left out.",
  'EXACTLY ONE CLEAR VALUE PER COLUMN. If an animal cannot be given one clear value somewhere (it lives in two habitats equally, its diet is disputed, its class is not obvious), leave it out and choose another. Never special-case it.',
  'Columns (use the ids exactly):',
  ...columnLines(),
  'There is no continent or region column: never describe where in the world the animal lives except through habitat.',
  'WEIGHT: a typical adult, in kilograms, read from ONE named source and rounded (to a whole kilogram above 10 kg, to one decimal below; grams as a fraction, 0.03 for 30 g). Never a record or a maximum.',
  'LEGS: the count of legs the animal walks on as an adult (a bird 2, a snake or a fish 0, an insect 6, a spider 8).',
  'SOURCES: one https URL per column, a page that states that value for this animal (an encyclopedia, a zoo, a museum, a government wildlife page). The weight source must give the weight you wrote.',
  'NAMES: nameAr is the name the table writes, as Saudis say it in writing (with ال). aliasesAr are other names a correct player would type: a dialect name («ذيب»), a common short form, the English name. Never the name of a different animal, never a broader group («قط» for a lynx). Do not list variants that differ only in أ/إ/آ, ة/ه, ى/ي, diacritics or a leading ال — grading folds those.',
  'animalId: the English common name as a lowercase hyphenated slug ("red-fox", "arabian-oryx").',
  'Vary the batch: no two animals that would read the same in every column.',
].join('\n');

const sourceProperties = (): Record<string, unknown> =>
  Object.fromEntries(
    QASSA_ATHAR_COLUMNS.map((column) => [
      column.key,
      {
        type: 'string',
        description: `An https URL that states this animal's ${column.key}.`,
      },
    ]),
  );

const valueProperties = (): Record<string, unknown> =>
  Object.fromEntries(
    QASSA_ATHAR_COLUMNS.map((column) => [
      column.key,
      column.kind === 'numeric'
        ? {
            type: column.unit === 'count' ? 'integer' : 'number',
            description: `«${column.labelAr}»${column.unit === 'kg' ? ': a typical adult in kilograms, rounded' : ''}.`,
          }
        : {
            type: 'string',
            enum: (column.vocabulary ?? []).map((entry) => entry.id),
            description: `«${column.labelAr}»: ${(column.vocabulary ?? [])
              .map((entry) => `${entry.id} = ${entry.labelAr}`)
              .join(', ')}.`,
          },
    ]),
  );

export const QASSA_ATHAR_CANDIDATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'concept',
          'nameAr',
          'nameEn',
          'animalId',
          'scopeKey',
          'aliasesAr',
          'values',
          'sources',
        ],
        properties: {
          concept: {
            type: 'string',
            description:
              'Why a Saudi or Gulf player knows this animal by name, and why each of its values is clear.',
          },
          nameAr: {
            type: 'string',
            description: 'The Arabic name the table writes, with ال.',
          },
          nameEn: {
            type: 'string',
            description: 'The English common name.',
          },
          animalId: {
            type: 'string',
            description:
              'The English common name as a lowercase hyphenated slug.',
          },
          scopeKey: {
            type: 'string',
            description: "The job's Scope key, which this animal belongs to.",
          },
          aliasesAr: {
            type: 'array',
            maxItems: QASSA_ATHAR_MAX_NAMES - 1,
            items: { type: 'string' },
            description:
              'Other names a correct player would type. May be empty.',
          },
          values: {
            type: 'object',
            additionalProperties: false,
            required: QASSA_ATHAR_COLUMNS.map((column) => column.key),
            properties: valueProperties(),
          },
          sources: {
            type: 'object',
            additionalProperties: false,
            required: QASSA_ATHAR_COLUMNS.map((column) => column.key),
            properties: sourceProperties(),
          },
        },
      },
    },
  },
};

/** What the model wrote, before the engine shapes it. */
export interface QassaAtharProposal {
  concept?: string;
  nameAr: string;
  nameEn?: string;
  animalId: string;
  scopeKey?: string;
  aliasesAr: string[];
  values: Record<string, unknown>;
  sources: Record<string, unknown>;
}

const str = (raw: unknown): string =>
  typeof raw === 'string' ? raw.trim() : '';

/** Reads one model item; never throws, the screen judges what is missing. */
export function readQassaAtharProposal(item: unknown): QassaAtharProposal {
  const value = (item ?? {}) as Record<string, unknown>;
  const values =
    value.values && typeof value.values === 'object'
      ? (value.values as Record<string, unknown>)
      : {};
  const sources =
    value.sources && typeof value.sources === 'object'
      ? (value.sources as Record<string, unknown>)
      : {};
  return {
    ...(str(value.concept) ? { concept: str(value.concept) } : {}),
    nameAr: str(value.nameAr),
    ...(str(value.nameEn) ? { nameEn: str(value.nameEn) } : {}),
    animalId: str(value.animalId).toLowerCase(),
    ...(str(value.scopeKey) ? { scopeKey: str(value.scopeKey) } : {}),
    aliasesAr: Array.isArray(value.aliasesAr)
      ? value.aliasesAr.map(str).filter(Boolean)
      : [],
    values,
    sources,
  };
}

/** The name first, then every other name once, as grading folds them. */
export function qassaAtharAcceptedAnswers(
  nameAr: string,
  aliases: readonly string[],
): string[] {
  const seen = new Set<string>();
  const accepted: string[] = [];
  for (const name of [nameAr, ...aliases]) {
    const key = normalizeAnswer(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    accepted.push(name.trim());
  }
  return accepted.slice(0, QASSA_ATHAR_MAX_NAMES);
}

/** The payload as stored: known columns only, numbers as numbers. */
export function qassaAtharPayloadOf(
  proposal: QassaAtharProposal,
): QassaAtharAnimalPayload {
  const values: Record<string, string | number> = {};
  const sources: Record<string, string> = {};
  for (const column of QASSA_ATHAR_COLUMNS) {
    const raw = proposal.values[column.key];
    if (column.kind === 'numeric') {
      const number = typeof raw === 'number' ? raw : Number(str(raw));
      if (str(raw) !== '' || typeof raw === 'number')
        values[column.key] = number;
    } else if (str(raw)) {
      values[column.key] = str(raw);
    }
    const source = str(proposal.sources[column.key]);
    if (source) sources[column.key] = source;
  }
  return {
    variant: QASSA_ATHAR_PAYLOAD_VARIANT,
    animalId: proposal.animalId,
    values,
    sources,
  };
}

const labelOf = (key: string, value: unknown): string => {
  const column = QASSA_ATHAR_COLUMNS.find((entry) => entry.key === key);
  if (!column) return String(value);
  if (column.kind === 'numeric')
    return formatQassaAtharNumber(Number(value), column.unit);
  return (
    (column.vocabulary ?? []).find((entry) => entry.id === value)?.labelAr ??
    String(value)
  );
};

/**
 * One checkable claim per column value, written by the engine from the
 * values, so every value is fact-checked and none is skipped because the
 * model forgot to state it. The English name rides along to help retrieval.
 */
export function qassaAtharFactualClaims(
  proposal: Pick<QassaAtharProposal, 'nameAr' | 'nameEn'>,
  payload: QassaAtharAnimalPayload,
): string[] {
  const name = proposal.nameEn
    ? `${proposal.nameAr} (${proposal.nameEn})`
    : proposal.nameAr;
  return QASSA_ATHAR_COLUMNS.filter(
    (column) => payload.values[column.key] !== undefined,
  ).map((column) => {
    const value = payload.values[column.key];
    const label = labelOf(column.key, value);
    switch (column.key) {
      case 'class':
        // Not «من ال…»: a player-facing label may be a phrase («بدون عظم»,
        // «عناكب وعقارب») that takes no article.
        return `تصنيف ${name}: ${label} (${String(value)})`;
      case 'diet':
        return `${name} حيوان ${label} (${String(value)})`;
      case 'habitat':
        return `البيئة الرئيسية التي يعيش فيها ${name}: ${label} (${String(value)})`;
      case 'weightKg':
        return `وزن ${name} البالغ النموذجي حوالي ${label}`;
      case 'legs':
        return Number(value) === 0
          ? `${name} ليس له أرجل`
          : `عدد أرجل ${name} البالغ ${String(value)}`;
      default:
        return `${column.labelAr} ${name}: ${label}`;
    }
  });
}

/** One published, stored or batch animal the candidate is judged beside. */
export interface QassaAtharNeighbour {
  animal: QassaAtharAnimal;
  /** Where it came from, for the finding a reviewer reads. */
  origin: 'published' | 'library' | 'batch';
  /** Stored and not approved: told to the reviewer, and blocks nothing. */
  undecided?: boolean;
}

/**
 * A stored item or candidate draft as an animal, or null when its payload is
 * not one (left to its own checks, never compared against).
 */
export function qassaAtharAnimalOfDraft(
  draft: Record<string, unknown> | null | undefined,
  scopeSlug: string,
): QassaAtharAnimal | null {
  const payload = draft?.mechanicPayload as QassaAtharAnimalPayload | undefined;
  if (!payload || qassaAtharPayloadProblems(payload).length) return null;
  const nameAr = str((draft?.prompt as { ar?: unknown } | undefined)?.ar);
  if (!nameAr) return null;
  const accepted = (draft?.answerPayload as { acceptedAnswers?: unknown })
    ?.acceptedAnswers;
  const aliases = (Array.isArray(accepted) ? accepted : [])
    .map(str)
    .filter((name) => name && name !== nameAr);
  return {
    id: payload.animalId,
    nameAr,
    ...(aliases.length ? { aliasesAr: [...new Set(aliases)] } : {}),
    scopeId: scopeSlug,
    values: { ...payload.values },
  };
}

export interface QassaAtharScreenProblem {
  code: string;
  message: string;
  /** Against a stored animal nobody approved. */
  undecided?: boolean;
}

const ORIGIN_AR: Record<QassaAtharNeighbour['origin'], string> = {
  published: 'منشور في العالم',
  library: 'في مكتبة السكوب',
  batch: 'في نفس الدفعة',
};

/**
 * Every reason a proposed animal cannot become an item, or an empty array.
 * All of them block, except one against an `undecided` neighbour: the review
 * queue is for judging true animals, not for repairing records.
 */
export function qassaAtharScreenProblems(input: {
  draft: Record<string, unknown>;
  /** The Scope the model said the animal belongs to. */
  proposedScopeKey?: string;
  jobScopeKey?: string;
  neighbours: readonly QassaAtharNeighbour[];
}): QassaAtharScreenProblem[] {
  const problems: QassaAtharScreenProblem[] = [];
  const draft = input.draft;
  const nameAr = str((draft.prompt as { ar?: unknown } | undefined)?.ar);
  const answer = draft.answerPayload as
    { mode?: unknown; acceptedAnswers?: unknown } | undefined;
  const accepted = Array.isArray(answer?.acceptedAnswers)
    ? answer.acceptedAnswers.map(str).filter(Boolean)
    : [];
  if (!nameAr)
    problems.push({
      code: 'QASSA_ATHAR_NAME_REQUIRED',
      message: 'The animal needs its Arabic name',
    });
  if (
    answer?.mode !== 'match' ||
    !accepted.length ||
    (nameAr &&
      !accepted.some(
        (name) => normalizeAnswer(name) === normalizeAnswer(nameAr),
      ))
  )
    problems.push({
      code: 'QASSA_ATHAR_ACCEPTED_ANSWERS_INVALID',
      message: 'The accepted answers must hold the animal’s name',
    });
  for (const problem of qassaAtharPayloadProblems(draft.mechanicPayload))
    problems.push({
      code: 'QASSA_ATHAR_PAYLOAD_INVALID',
      message: `${problem.path}: ${problem.message}`,
    });
  const payload = draft.mechanicPayload as
    Partial<QassaAtharAnimalPayload> | undefined;
  for (const column of QASSA_ATHAR_COLUMNS) {
    const source = str(payload?.sources?.[column.key]);
    let valid = false;
    try {
      valid = new URL(source).protocol === 'https:';
    } catch {
      valid = false;
    }
    if (!valid)
      problems.push({
        code: 'QASSA_ATHAR_SOURCE_MISSING',
        message: `«${column.labelAr}» needs the https source it was read from`,
      });
  }
  const normalizedProposedScope = input.proposedScopeKey
    ?.trim()
    .replace(/^animals[./]/i, '')
    .toLowerCase();
  if (
    input.jobScopeKey &&
    normalizedProposedScope &&
    normalizedProposedScope !== input.jobScopeKey.trim().toLowerCase()
  )
    problems.push({
      code: 'QASSA_ATHAR_SCOPE_MISMATCH',
      message: `The model placed this animal in «${input.proposedScopeKey}», not in the job's Scope «${input.jobScopeKey}»`,
    });

  const animal = qassaAtharAnimalOfDraft(draft, input.jobScopeKey ?? '');
  if (!animal) return problems;

  const names = (entry: QassaAtharAnimal) =>
    new Set(
      [entry.nameAr, ...(entry.aliasesAr ?? [])]
        .map(normalizeAnswer)
        .filter(Boolean),
    );
  const own = names(animal);
  const reasons = new Set<string>();
  for (const neighbour of input.neighbours) {
    const standing = neighbour.undecided ? { undecided: true } : {};
    const shared = [...names(neighbour.animal)].find((name) => own.has(name));
    if (shared) {
      problems.push({
        code:
          neighbour.origin === 'batch'
            ? 'QASSA_ATHAR_DUPLICATE_IN_BATCH'
            : 'QASSA_ATHAR_ALREADY_IN_WORLD',
        message: `«${animal.nameAr}» answers to a name of «${neighbour.animal.nameAr}» (${ORIGIN_AR[neighbour.origin]})`,
        ...standing,
      });
    }
    for (const reason of qassaAtharConflicts(animal, [neighbour.animal])) {
      // A shared name is reported above, folded the way grading folds it.
      if (reason.startsWith('The name')) continue;
      const key = `${neighbour.origin}:${Boolean(neighbour.undecided)}:${reason}`;
      if (reasons.has(key)) continue;
      reasons.add(key);
      problems.push({
        code: reason.startsWith('Reads the same')
          ? 'QASSA_ATHAR_TWIN'
          : 'QASSA_ATHAR_CONFLICT',
        message: `${reason} (${ORIGIN_AR[neighbour.origin]})`,
        ...standing,
      });
    }
  }
  return problems;
}
