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
import { countryWordsOf, placeKindOf, wordFamilyOf } from './travel-call-words';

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
  /** What sort of thing it is, when its name does not start with it. */
  kind?: string;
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

/**
 * Which places a new batch may not draw, and which it draws last.
 *
 * Only what the owner was shown is spent. A place the engine refused over its
 * clues or its photo is still a good place, and the list is short: it comes
 * back once the fresh ones are used. One that a failed service dropped was
 * never tried at all.
 */
export function placeHistory(
  records: ReadonlyArray<{
    draft: Record<string, unknown>;
    engineDropped?: boolean;
    serviceDropped?: boolean;
  }>,
): { used: string[]; tried: string[] } {
  const idsOf = (rows: typeof records) => [
    ...new Set(
      rows
        .map((row) => text(recordOf(row.draft?.metadata).entityId))
        .filter(Boolean),
    ),
  ];
  const used = idsOf(records.filter((row) => !row.engineDropped));
  return {
    used,
    tried: idsOf(
      records.filter((row) => row.engineDropped && !row.serviceDropped),
    ).filter((id) => !used.includes(id)),
  };
}

/** The unused places, in an order the seed fixes; the ones tried before last. */
export function placeDrawOrder(
  records: readonly TravelCallPlaceRecord[],
  seed: string,
  usedEntityIds: readonly string[] = [],
  triedEntityIds: readonly string[] = [],
): TravelCallPlaceRecord[] {
  const used = new Set(usedEntityIds);
  const tried = new Set(triedEntityIds);
  const wasTried = (place: TravelCallPlaceRecord) =>
    Number(tried.has(placeEntityId(place.key)));
  const rank = (place: TravelCallPlaceRecord) =>
    createHash('sha256').update(`${seed}:${place.key}`).digest('hex');
  return records
    .filter((place) => !used.has(placeEntityId(place.key)))
    .sort(
      (a, b) => wasTried(a) - wasTried(b) || rank(a).localeCompare(rank(b)),
    );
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

/**
 * What is forbidden before the model writes anything: the place, its city, its
 * country and its people, and what sort of thing it is.
 */
export function fixedForbiddenOf(
  record: TravelCallPlaceRecord,
): ForbiddenWord[] {
  const kind = placeKindOf(record);
  return [
    {
      label: record.nameAr,
      forms: uniqueWords([record.nameAr, record.nameEn, ...record.telling]),
    },
    ...(record.city
      ? [
          {
            label: record.city.label,
            forms: uniqueWords([record.city.label, ...record.city.forms]),
          },
        ]
      : []),
    {
      label: record.countryAr,
      forms: uniqueWords([
        record.countryAr,
        ...countryWordsOf(record.countryIso3),
      ]),
    },
    ...(kind ? [kind] : []),
  ].reduce<ForbiddenWord[]>((words, next) => addTo(words, next), []);
}

/** A word that is there already gives its spellings and takes no slot. */
function addTo(words: ForbiddenWord[], next: ForbiddenWord): ForbiddenWord[] {
  const key = normalizeAnswer(next.label);
  if (!key) return words;
  // Singapore is its own country: one word, with the spellings of both.
  const same = words.find((word) => normalizeAnswer(word.label) === key);
  if (same) same.forms = uniqueWords([...same.forms, ...next.forms]);
  else words.push(next);
  return words;
}

/**
 * A giveaway of the model's. «أبراج» is «برج»: a word we know every spelling
 * of gets them all, and what is forbidden already takes no second slot.
 */
function addGiveaway(words: ForbiddenWord[], next: ForbiddenWord): void {
  const parts = next.label.split(/\s+/u);
  const families = parts.flatMap((part) => wordFamilyOf(part) ?? []);
  // «برج الساعة» where «ساعة» is forbidden: «برج» is what is left to add.
  const fresh = families.filter(
    ({ label }) => !words.some((word) => word.label === label),
  );
  const covered =
    parts.length === 1 && !families.length
      ? findForbidden(next.label, words)
      : null;
  addTo(words, {
    label: covered ?? (fresh[0] ?? families[0])?.label ?? next.label,
    forms: uniqueWords([...fresh.flatMap(({ forms }) => forms), ...next.forms]),
  });
}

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
  // The fixed words come first, so the cap never drops them.
  const forbidden = fixedForbiddenOf(record);
  const spell = (label: string, forms: unknown[]) => {
    const own = forbidden.find((entry) => entry.label === label);
    if (own) own.forms = uniqueWords([...own.forms, ...forms]);
  };
  spell(record.nameAr, listOf(reply.placeForms));
  spell(record.countryAr, listOf(reply.countryForms));
  // The list's city, not the model's: a thin reply must not leave it sayable.
  const city = word(reply.city);
  if (!record.city)
    // «مدينة الكويت» is «الكويت» again.
    addTo(forbidden, {
      ...city,
      label: findForbidden(city.label, forbidden) ?? city.label,
    });
  else if (normalizeAnswer(city.label) === normalizeAnswer(record.city.label))
    spell(record.city.label, city.forms);
  for (const giveaway of listOf(reply.giveaways))
    addGiveaway(forbidden, word(giveaway));
  forbidden.splice(TRAVEL_CALL_MAX_FORBIDDEN);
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
 * What the photo must not say in writing: every spelling of the forbidden
 * words, which include the place's own name, but for the sort of thing it is
 * («فندق»): a HOTEL sign names no place. Empty for any other draft.
 */
export function travelCallAnswers(draft: unknown): string[] {
  const { answerPayload, mechanicPayload } = (draft ?? {}) as {
    answerPayload?: { mode?: unknown };
    mechanicPayload?: Partial<TravelCallPayload>;
  };
  if (answerPayload?.mode !== 'travel_call') return [];
  return [
    ...new Set(
      (mechanicPayload?.forbidden ?? [])
        .filter((word) => !wordFamilyOf(word.label))
        .flatMap((word) => word.forms),
    ),
  ];
}
