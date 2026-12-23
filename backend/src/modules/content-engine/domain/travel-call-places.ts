import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import {
  isPosition,
  validateTravelCallPayload,
} from '../../world-content/domain/travel-call-content.policy';
import {
  findForbidden,
  type ForbiddenWord,
} from '../../world-content/domain/travel-call-forbidden.policy';
import type { TravelCallMapKey } from '../../world-content/domain/travel-call-maps';
import {
  TRAVEL_CALL_CLUE_COUNT,
  TRAVEL_CALL_MAX_FORBIDDEN,
} from '../../world-content/domain/world-content.constants';
import type { TravelCallPayload } from '../../world-content/domain/world-content.types';

/**
 * «رسالة من المسافر» places, drawn from the Scope's checked list
 * (`content-sources/world/<scope>/places.json`).
 *
 * The list owns the name, the country, the position and its source. A model
 * writes only the clues and the forbidden words, from the place's Wikipedia
 * article, and gives for each clue the article's own words behind it.
 */

export const TRAVEL_CALL_PROMPT_AR = 'وين هذا المكان؟';

/** A clue is one text message. */
export const TRAVEL_CALL_CLUE_MAX_CHARS = 90;
const QUOTE_MIN_CHARS = 12;

/** The how-to-play example (owner). */
const RESERVED_PLACES = ['برج إيفل', 'Eiffel Tower'].map(normalizeAnswer);

export interface TravelCallPlaceRecord {
  key: string;
  nameAr: string;
  nameEn: string;
  /** What gives the place away on its own: «خليفة» of «برج خليفة، دبي». */
  telling: string[];
  /** Its city or area, when that is not the place itself. */
  city?: { label: string; forms: string[] };
  countryAr: string;
  countryIso3: string;
  lat: number;
  lng: number;
  positionSource: string;
  /** The Wikipedia page the clues are written from. */
  article: string;
}

export interface TravelCallArticle {
  url: string;
  text: string;
}

export interface TravelCallProblem {
  code: string;
  detail: string;
}

export interface AssembledTravelCallPlace {
  payload: TravelCallPayload;
  /** The article's words behind each clue, in clue order. */
  quotes: string[];
}

export const travelCallPlacesPath = (scopeKey: string): string =>
  `content-sources/world/${scopeKey}/places.json`;

export const placeEntityId = (key: string): string => `travel-call:${key}`;

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';
const listOf = (value: unknown): unknown[] =>
  Array.isArray(value) ? (value as unknown[]) : [];
const recordOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/** The records of a list that can become a question. */
export function readPlaceRecords(raw: unknown): TravelCallPlaceRecord[] {
  return listOf(recordOf(raw).places)
    .map((entry) => entry as TravelCallPlaceRecord)
    .filter(
      (place) =>
        [
          place?.key,
          place?.nameAr,
          place?.nameEn,
          place?.countryAr,
          place?.countryIso3,
        ].every(text) &&
        listOf(place.telling).some(text) &&
        /^https:\/\//.test(text(place.positionSource)) &&
        /^https:\/\/(ar|en)\.wikipedia\.org\/wiki\/\S+$/.test(
          text(place.article),
        ) &&
        isPosition(place.lat, place.lng) &&
        ![place.nameAr, place.nameEn].some((name) =>
          RESERVED_PLACES.includes(normalizeAnswer(name)),
        ) &&
        ![place.nameAr, place.nameEn, place.countryAr].some(mentionsIsrael),
    );
}

/** The unused places, in an order the seed fixes. */
export function placeDrawOrder(
  records: readonly TravelCallPlaceRecord[],
  seed: string,
  usedEntityIds: readonly string[] = [],
): TravelCallPlaceRecord[] {
  const used = new Set(usedEntityIds);
  const rank = (place: TravelCallPlaceRecord) =>
    createHash('sha256').update(`${seed}:${place.key}`).digest('hex');
  return records
    .filter((place) => !used.has(placeEntityId(place.key)))
    .sort((a, b) => rank(a).localeCompare(rank(b)));
}

const uniqueWords = (words: unknown[]): string[] => {
  const seen = new Set<string>();
  return words.map(text).filter((word) => {
    const key = normalizeAnswer(word);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/** The list's facts and the model's words, as the game stores them. */
export function assembleTravelCallPlace(
  record: TravelCallPlaceRecord,
  scopeKey: string,
  raw: unknown,
): AssembledTravelCallPlace {
  const reply = recordOf(raw);
  const word = (value: unknown) => {
    const entry = recordOf(value);
    const label = text(entry.label);
    return { label, forms: uniqueWords([label, ...listOf(entry.forms)]) };
  };
  // The list's city, not the model's: a thin reply must not leave it sayable.
  const writtenCity = word(reply.city);
  const city = record.city
    ? {
        label: record.city.label,
        forms: uniqueWords([
          record.city.label,
          ...record.city.forms,
          ...(normalizeAnswer(writtenCity.label) ===
          normalizeAnswer(record.city.label)
            ? writtenCity.forms
            : []),
        ]),
      }
    : writtenCity;
  // The place, its city and its country come first, so the cap never drops them.
  const forbidden = [
    {
      label: record.nameAr,
      forms: uniqueWords([
        record.nameAr,
        record.nameEn,
        ...record.telling,
        ...listOf(reply.placeForms),
      ]),
    },
    city,
    {
      label: record.countryAr,
      forms: uniqueWords([record.countryAr, ...listOf(reply.countryForms)]),
    },
    ...listOf(reply.giveaways).map(word),
  ]
    .reduce<ForbiddenWord[]>((words, next) => {
      const key = normalizeAnswer(next.label);
      const same = words.find((word) => normalizeAnswer(word.label) === key);
      // Singapore is its own country: one word, with the spellings of both.
      if (same) same.forms = uniqueWords([...same.forms, ...next.forms]);
      else if (key) words.push(next);
      return words;
    }, [])
    .slice(0, TRAVEL_CALL_MAX_FORBIDDEN);
  const clues = listOf(reply.clues).map(recordOf);
  return {
    payload: {
      variant: 'travel-call',
      mapKey: scopeKey as TravelCallMapKey,
      placeName: { ar: record.nameAr, en: record.nameEn },
      country: { ar: record.countryAr },
      lat: record.lat,
      lng: record.lng,
      positionSource: record.positionSource,
      forbidden,
      clues: clues.map((clue) => ({
        ar: text(clue.text),
      })) as TravelCallPayload['clues'],
      clueSources: [record.article],
    },
    quotes: clues.map((clue) => text(clue.quote)),
  };
}

const plain = (value: string): string =>
  value
    .normalize('NFKC')
    .replace(/[‘’‚`]/g, "'")
    .replace(/[“”„«»]/g, '"')
    .replace(/[‐-―]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** The check of the clues never answered: the service's failure, not the place's. */
export const TRAVEL_CALL_UNCHECKED = 'TRAVEL_CALL_SOURCE_CHECK_FAILED';

/** The game's own contract, but for the photo, which is found later. */
export const travelCallContractProblems = (
  payload: Partial<TravelCallPayload> | undefined,
): TravelCallProblem[] =>
  validateTravelCallPayload(payload, undefined)
    .filter((issue) => issue.code !== 'TRAVEL_CALL_IMAGE_REQUIRED')
    .map((issue) => ({ code: issue.code, detail: issue.message }));

/** What stops a written place, before anyone pays to check its facts. */
export function travelCallPlaceProblems(
  input: AssembledTravelCallPlace & {
    record: TravelCallPlaceRecord;
    article: TravelCallArticle;
  },
): TravelCallProblem[] {
  const { payload, quotes, record, article } = input;
  const problems = travelCallContractProblems(payload).map((problem) =>
    problem.code === 'TRAVEL_CALL_CLUE_SAYS_FORBIDDEN'
      ? {
          ...problem,
          // The writer gets one more try, so it is told which word to drop.
          detail:
            payload.clues
              .flatMap(({ ar }, index) => {
                const said = findForbidden(ar, payload.forbidden);
                return said ? [`clue ${index + 1} says «${said}»`] : [];
              })
              .join('; ') || problem.detail,
        }
      : problem,
  );

  const country = payload.forbidden.find(
    (word) => word.label === record.countryAr,
  );
  if (payload.forbidden.length && !country?.forms.some((f) => /[a-z]/i.test(f)))
    problems.push({
      code: 'TRAVEL_CALL_ENGLISH_SPELLING_MISSING',
      detail: `countryForms needs the English name of ${record.countryAr}`,
    });

  if (payload.clues.length !== TRAVEL_CALL_CLUE_COUNT) return problems;
  const source = plain(article.text);
  const seen = new Set<string>();
  payload.clues.forEach((clue, index) => {
    const name = `clue ${index + 1}`;
    if (clue.ar.length > TRAVEL_CALL_CLUE_MAX_CHARS)
      problems.push({
        code: 'TRAVEL_CALL_CLUE_TOO_LONG',
        detail: `${name} is over ${TRAVEL_CALL_CLUE_MAX_CHARS} characters`,
      });
    const key = normalizeAnswer(clue.ar);
    if (key && seen.has(key))
      problems.push({
        code: 'TRAVEL_CALL_CLUE_REPEATED',
        detail: `${name} repeats an earlier clue`,
      });
    seen.add(key);
    const quote = plain(quotes[index] ?? '');
    if (quote.length < QUOTE_MIN_CHARS || !source.includes(quote))
      problems.push({
        code: 'TRAVEL_CALL_CLUE_QUOTE_MISSING',
        detail: `the quote of ${name} is not in the article, word for word`,
      });
  });
  return problems;
}

/**
 * What the photo must not say in writing: every spelling of every forbidden
 * word, which includes the place's own name. Empty for any other draft.
 */
export function travelCallAnswers(draft: unknown): string[] {
  const { answerPayload, mechanicPayload } = (draft ?? {}) as {
    answerPayload?: { mode?: unknown };
    mechanicPayload?: Partial<TravelCallPayload>;
  };
  if (answerPayload?.mode !== 'travel_call') return [];
  return [
    ...new Set(
      (mechanicPayload?.forbidden ?? []).flatMap((word) => word.forms),
    ),
  ];
}
