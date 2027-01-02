import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { findForbidden } from '../../world-content/domain/travel-call-forbidden.policy';
import {
  BOMB_SLUG,
  LAQATHA_SLUG,
  LAQATHA_VALUES,
} from '../../world-content/domain/world-content.constants';
import type { LaqathaPayload } from '../../world-content/domain/world-content.types';

/**
 * «القطها» films, drawn from the Scope's checked list
 * (`content-sources/movies/<scope>/films.json`).
 *
 * The list owns the film, its accepted answers and its scenes, each with the
 * page and the words that prove it. A model only says a scene in a few words
 * of Saudi Arabic (owner, 2027-01-02: five clues, each a scene, hard to easy).
 */

/** What the live questions say, word for word. */
export const LAQATHA_PROMPT_AR = 'خمّن الفيلم من الأدلة الخمسة';

export const LAQATHA_CLUE_COUNT = LAQATHA_VALUES.length;
export const LAQATHA_CLUE_MAX_WORDS = 8;

export interface LaqathaScene {
  /** The clue it may become: 1 hardest, 5 easiest. */
  level: number;
  /** What is seen, in plain English. */
  fact: string;
  source: string;
  /** The page's own words. */
  quote: string;
}

export interface LaqathaFilmRecord {
  key: string;
  titleEn: string;
  titleAr: string;
  /** Its Wikipedia page. */
  article: string;
  accepted: string[];
  /** Only a part people call by its number. */
  series?: { names: string[]; part: number };
  /** Words that are the title said another way. */
  giveaways: string[];
  /** Director and actors: never in a clue. */
  people: string[];
  scenes: LaqathaScene[];
}

export interface LaqathaProblem {
  code: string;
  detail: string;
}

export const laqathaFilmsPath = (scopeKey: string): string =>
  `content-sources/movies/${scopeKey}/films.json`;

export const filmEntityId = (key: string): string => `laqatha:${key}`;

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';
const listOf = (value: unknown): unknown[] =>
  Array.isArray(value) ? (value as unknown[]) : [];
const recordOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/** The films of a list that can become a question. */
export function readFilmRecords(raw: unknown): LaqathaFilmRecord[] {
  return listOf(recordOf(raw).films)
    .map((entry) => entry as LaqathaFilmRecord)
    .filter(
      (film) =>
        [film?.key, film?.titleEn, film?.titleAr, film?.article].every(text) &&
        [film.accepted, film.giveaways, film.people].every(Array.isArray) &&
        listOf(film.scenes).every(
          (scene) =>
            [
              recordOf(scene).fact,
              recordOf(scene).quote,
              recordOf(scene).source,
            ].every(text) &&
            /^https:\/\/\S+$/.test(text(recordOf(scene).source)),
        ) &&
        LAQATHA_VALUES.every((_, index) =>
          film.scenes.some((scene) => scene.level === index + 1),
        ) &&
        !mentionsIsrael(JSON.stringify(film)),
    );
}

const PART_WORDS: Record<number, { en: string; ar: string }> = {
  1: { en: 'one', ar: 'الأول' },
  2: { en: 'two', ar: 'الثاني' },
  3: { en: 'three', ar: 'الثالث' },
  4: { en: 'four', ar: 'الرابع' },
  5: { en: 'five', ar: 'الخامس' },
  6: { en: 'six', ar: 'السادس' },
  7: { en: 'seven', ar: 'السابع' },
  8: { en: 'eight', ar: 'الثامن' },
  9: { en: 'nine', ar: 'التاسع' },
};
const ARABIC = /\p{Script=Arabic}/u;

/**
 * Everything that is right, the title shown at the reveal first.
 *
 * A part is right by its own name or by the series with its number, typed or
 * said. The series alone is right only where it is the film's own title:
 * «Toy Story» is the first film, and «Harry Potter» is none of the eight.
 */
export function laqathaAcceptedAnswers(film: LaqathaFilmRecord): string[] {
  const { series } = film;
  const word = series && PART_WORDS[series.part];
  const numbered = word
    ? series.names.flatMap((name) =>
        ARABIC.test(name)
          ? [
              `${name} ${series.part}`,
              `${name} الجزء ${series.part}`,
              `${name} الجزء ${word.ar}`,
              `${name} ${word.ar}`,
            ]
          : [
              `${name} ${series.part}`,
              `${name} part ${series.part}`,
              `${name} ${word.en}`,
              `${name} part ${word.en}`,
            ],
      )
    : [];
  const bare = new Set((series?.names ?? []).map(normalizeAnswer));
  const ownTitle = bare.has(normalizeAnswer(film.titleEn));
  const seen = new Set<string>();
  return [film.titleEn, film.titleAr, ...film.accepted, ...numbered].filter(
    (answer) => {
      const key = normalizeAnswer(text(answer));
      if (!key || seen.has(key) || (bare.has(key) && !ownTitle)) return false;
      seen.add(key);
      return true;
    },
  );
}

/** Whether a name someone gave is this film. */
export function isFilm(film: LaqathaFilmRecord, name: unknown): boolean {
  // «The Dark Knight (2008)»: a year in brackets is not part of a title.
  const key = normalizeAnswer(text(name).replace(/\(\D*\d{4}\D*\)/gu, ' '));
  return (
    key !== '' &&
    laqathaAcceptedAnswers(film).some(
      (answer) => normalizeAnswer(answer) === key,
    )
  );
}

interface FilmHistoryRecord {
  draft: Record<string, unknown>;
  mechanicKeys?: readonly string[];
  engineDropped?: boolean;
  serviceDropped?: boolean;
  ownerRejected?: boolean;
}

/**
 * Which films a new batch may not draw, and which it draws last.
 *
 * A film is spent once it has a «القطها» question, or once the Scope's Bomb
 * asks its name: both are read from one match pool. It is known by its id and
 * by any accepted answer, which is all a hand-written question has. One that
 * the engine or the owner refused was refused for its clues: it comes back
 * after the fresh ones. A failed service never tried it at all.
 */
export function filmHistory(
  films: readonly LaqathaFilmRecord[],
  records: readonly FilmHistoryRecord[],
): { used: string[]; tried: string[] } {
  const namesOf = films.map((film) => ({
    id: filmEntityId(film.key),
    names: laqathaAcceptedAnswers(film).map(normalizeAnswer),
  }));
  const isFor = (record: FilmHistoryRecord, slug: string) =>
    record.mechanicKeys?.includes(slug) ?? false;
  const refused = (record: FilmHistoryRecord) =>
    Boolean(record.engineDropped || record.ownerRejected);
  const idsIn = (rows: readonly FilmHistoryRecord[]) => {
    const ids = new Set<unknown>();
    const answers = new Set<string>();
    for (const { draft } of rows) {
      ids.add(recordOf(draft?.metadata).entityId);
      for (const answer of listOf(
        recordOf(draft?.answerPayload).acceptedAnswers,
      ))
        answers.add(normalizeAnswer(text(answer)));
    }
    return namesOf
      .filter(
        ({ id, names }) => ids.has(id) || names.some((n) => answers.has(n)),
      )
      .map(({ id }) => id);
  };
  const used = idsIn(
    records.filter(
      (record) =>
        !refused(record) &&
        // A record whose challenge cannot be read counts, to be safe.
        (!record.mechanicKeys?.length ||
          isFor(record, LAQATHA_SLUG) ||
          isFor(record, BOMB_SLUG)),
    ),
  );
  return {
    used,
    tried: idsIn(
      records.filter(
        (record) =>
          refused(record) &&
          !record.serviceDropped &&
          isFor(record, LAQATHA_SLUG),
      ),
    ).filter((id) => !used.includes(id)),
  };
}

/** The unused films, in an order the seed fixes; the ones tried before last. */
export function filmDrawOrder(
  films: readonly LaqathaFilmRecord[],
  seed: string,
  usedEntityIds: readonly string[] = [],
  triedEntityIds: readonly string[] = [],
): LaqathaFilmRecord[] {
  const used = new Set(usedEntityIds);
  const tried = new Set(triedEntityIds);
  const wasTried = (film: LaqathaFilmRecord) =>
    Number(tried.has(filmEntityId(film.key)));
  const rank = (film: LaqathaFilmRecord) =>
    createHash('sha256').update(`${seed}:${film.key}`).digest('hex');
  return films
    .filter((film) => !used.has(filmEntityId(film.key)))
    .sort(
      (a, b) => wasTried(a) - wasTried(b) || rank(a).localeCompare(rank(b)),
    );
}

/** The names its clues may not say: a series shares them, as «باتمان» is. */
const seriesNames = (film: LaqathaFilmRecord): string[] =>
  film.giveaways.map(normalizeAnswer).filter(Boolean);

/**
 * The first `count` films, each from the series the batch holds least of.
 * A second film of a series is drawn only when no other series is left.
 */
export function spreadSeries(
  ordered: readonly LaqathaFilmRecord[],
  count: number,
  held: readonly LaqathaFilmRecord[] = [],
): LaqathaFilmRecord[] {
  const open = [...ordered];
  const batch = held.map(seriesNames);
  const picked: LaqathaFilmRecord[] = [];
  while (picked.length < count && open.length) {
    const alike = open.map((film) => {
      const names = new Set(seriesNames(film));
      return batch.filter((other) => other.some((name) => names.has(name)))
        .length;
    });
    const [film] = open.splice(alike.indexOf(Math.min(...alike)), 1);
    picked.push(film);
    batch.push(seriesNames(film));
  }
  return picked;
}

export interface WrittenClue {
  text: string;
  /** The listed scene it says, or null when the reply names none. */
  scene: LaqathaScene | null;
}

/** The reply's clues beside the scenes they were written from. */
export function readClues(
  film: LaqathaFilmRecord,
  raw: unknown,
): WrittenClue[] {
  return listOf(recordOf(raw).clues).map((entry) => {
    const { scene, text: words } = recordOf(entry);
    return {
      text: text(words).replace(/\s+/gu, ' '),
      scene:
        typeof scene === 'number' ? (film.scenes[scene - 1] ?? null) : null,
    };
  });
}

export const laqathaPayload = (
  clues: readonly Pick<WrittenClue, 'text'>[],
): LaqathaPayload => ({
  variant: 'laqatha',
  clues: clues.map((clue, index) => ({
    order: index + 1,
    value: LAQATHA_VALUES[index],
    text: { ar: clue.text },
  })) as LaqathaPayload['clues'],
});

/** The shape the game plays: five texts in order, worth 5 down to 1. */
export const laqathaPayloadProblems = (raw: unknown): LaqathaProblem[] => {
  const clues = listOf(recordOf(raw).clues).map(recordOf);
  return clues.length === LAQATHA_CLUE_COUNT &&
    clues.every(
      (clue, index) =>
        clue.order === index + 1 &&
        clue.value === LAQATHA_VALUES[index] &&
        text(recordOf(clue.text).ar) !== '',
    )
    ? []
    : [
        {
          code: 'LAQATHA_STRUCTURE_INVALID',
          detail: 'five clues in order, valued 5 to 1, each with its text',
        },
      ];
};

const wordCount = (value: string): number =>
  value.split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

const YEAR = /(?<!\d)(?:19|20)\d{2}(?!\d)/u;
/** Facts about the film, not in it. */
const ABOUT_THE_FILM =
  /أوسكار|اوسكار|شباك التذاكر|إيرادات|ايرادات|ميزانية|oscar|box office/iu;
const westernDigits = (value: string): string =>
  value.replace(/[٠-٩]/gu, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

/** What the title, or a name of it, would be caught by inside a clue. */
const titleWordsOf = (film: LaqathaFilmRecord) =>
  [
    ...laqathaAcceptedAnswers(film),
    ...film.giveaways,
    ...(film.series?.names ?? []),
  ].map((label) => ({ label, forms: [] }));

/**
 * The five texts on their own: the rules a clue keeps whoever wrote it, read
 * again after the owner edits one.
 */
export function laqathaTextProblems(
  film: LaqathaFilmRecord,
  clues: readonly string[],
): LaqathaProblem[] {
  const problems: LaqathaProblem[] = [];
  const add = (code: string, detail: string) => problems.push({ code, detail });
  if (clues.length !== LAQATHA_CLUE_COUNT || clues.some((clue) => !clue)) {
    add(
      'LAQATHA_CLUES_INCOMPLETE',
      `exactly ${LAQATHA_CLUE_COUNT} clues with text, got ${clues.filter(Boolean).length}`,
    );
    return problems;
  }
  const people = film.people.map((label) => ({ label, forms: [] }));
  const title = titleWordsOf(film);
  const seen = new Set<string>();
  clues.forEach((clue, index) => {
    const name = `clue ${index + 1}`;
    const count = wordCount(clue);
    if (count > LAQATHA_CLUE_MAX_WORDS)
      add(
        'LAQATHA_CLUE_TOO_LONG',
        `${name} has ${count} words, at most ${LAQATHA_CLUE_MAX_WORDS}`,
      );
    if (!ARABIC.test(clue))
      add('LAQATHA_CLUE_NOT_ARABIC', `${name} has no Arabic`);
    const leak = findForbidden(clue, title);
    if (leak)
      add('LAQATHA_CLUE_SAYS_TITLE', `${name} says «${leak}» of the title`);
    const person = findForbidden(clue, people);
    if (person) add('LAQATHA_CLUE_NAMES_PERSON', `${name} names «${person}»`);
    if (YEAR.test(westernDigits(clue)) || ABOUT_THE_FILM.test(clue))
      add(
        'LAQATHA_CLUE_ABOUT_THE_FILM',
        `${name} gives a year, an award or money: say a scene`,
      );
    if (mentionsIsrael(clue))
      add('LAQATHA_CLUE_BANNED_MENTION', `${name} mentions Israel`);
    const key = normalizeAnswer(clue);
    if (seen.has(key)) add('LAQATHA_CLUE_REPEATED', `${name} is said twice`);
    seen.add(key);
  });
  return problems;
}

/** What stops a written film, before anyone pays to check it. */
export function laqathaClueProblems(
  film: LaqathaFilmRecord,
  clues: readonly WrittenClue[],
): LaqathaProblem[] {
  const problems = laqathaTextProblems(
    film,
    clues.map((clue) => clue.text),
  );
  const used = new Set<LaqathaScene>();
  clues.slice(0, LAQATHA_CLUE_COUNT).forEach(({ scene }, index) => {
    if (!scene || scene.level !== index + 1)
      problems.push({
        code: 'LAQATHA_CLUE_WRONG_SCENE',
        detail: `clue ${index + 1} must say a listed scene of level ${index + 1}`,
      });
    else if (used.has(scene))
      problems.push({
        code: 'LAQATHA_CLUE_REPEATED',
        detail: `clue ${index + 1} says a scene already used`,
      });
    if (scene) used.add(scene);
  });
  return problems;
}

/** A check never answered: the service's failure, not the film's. */
export const LAQATHA_UNCHECKED = 'LAQATHA_CHECK_FAILED';
