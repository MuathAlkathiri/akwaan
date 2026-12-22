import {
  ISRAEL_MENTION_CODE,
  ISRAEL_MENTION_REASON,
  mentionsIsrael,
  playerVisibleTextsOf,
} from './banned-mentions.policy';
import {
  TRAVEL_CALL_DISTANCES_KM,
  TRAVEL_CALL_MAP_KEYS,
  TravelCallMapKey,
} from './travel-call-maps';
import { findForbidden } from './travel-call-forbidden.policy';
import {
  ContentMediaType,
  TRAVEL_CALL_CLUE_COUNT,
  TRAVEL_CALL_MAX_FORBIDDEN,
  TRAVEL_CALL_MIN_FORBIDDEN,
} from './world-content.constants';
import {
  ContentItemMedia,
  TravelCallPayload,
  WorldContentIssue,
} from './world-content.types';

/**
 * The one contract for a place in «رسالة من المسافر», shared by Admin authoring
 * and the launcher, so a place the Admin accepted cannot fail at launch.
 * Distance and points live here too, and only here: no phone ever measures.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Great-circle distance (haversine), so the 180° line is not a wall. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const h =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) *
      Math.cos(radians(b.lat)) *
      Math.sin(radians(b.lng - a.lng) / 2) ** 2;
  // Rounding can push opposite points a hair past 1, which asin cannot take.
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Traveller form: the closer the pin, the more it pays. */
export function travellerPoints(
  mapKey: TravelCallMapKey,
  km: number,
): 0 | 1 | 2 | 3 {
  const [near, middle, far] = TRAVEL_CALL_DISTANCES_KM[mapKey];
  if (km <= near) return 3;
  if (km <= middle) return 2;
  return km <= far ? 1 : 0;
}

/** Character form: near enough is enough; what pays is locking early. */
export function characterPoints(
  mapKey: TravelCallMapKey,
  km: number,
  clueIndex: 0 | 1 | 2,
): 0 | 1 | 2 | 3 {
  if (km > TRAVEL_CALL_DISTANCES_KM[mapKey][1]) return 0;
  return (3 - clueIndex) as 1 | 2 | 3;
}

/** A real position on the globe. Sea, faint land and map edges all count. */
export function isPosition(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

const issue = (code: string, message: string): WorldContentIssue => ({
  code,
  message,
});

const filled = (value: unknown): boolean =>
  typeof value === 'string' && value.trim().length > 0;
const arabic = (value: unknown): boolean =>
  filled((value as { ar?: unknown } | null | undefined)?.ar);
const isUrl = (value: unknown): boolean =>
  typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim());
const listOf = (value: unknown): unknown[] =>
  Array.isArray(value) ? (value as unknown[]) : [];

export function validateTravelCallPayload(
  payload: Partial<TravelCallPayload> | undefined,
  media: ContentItemMedia | undefined,
): WorldContentIssue[] {
  if (payload?.variant !== 'travel-call')
    return [
      issue(
        'TRAVEL_CALL_PAYLOAD_REQUIRED',
        'رسالة من المسافر requires a travel-call mechanicPayload',
      ),
    ];

  const problems: WorldContentIssue[] = [];
  const check = (ok: boolean, code: string, message: string): void => {
    if (!ok) problems.push(issue(code, message));
  };

  check(
    media?.type === ContentMediaType.IMAGE && filled(media.assets?.[0]?.url),
    'TRAVEL_CALL_IMAGE_REQUIRED',
    'A place needs one photo',
  );
  check(
    (TRAVEL_CALL_MAP_KEYS as readonly unknown[]).includes(payload.mapKey),
    'TRAVEL_CALL_MAP_INVALID',
    `mapKey must be one of ${TRAVEL_CALL_MAP_KEYS.join(', ')}`,
  );
  check(
    arabic(payload.placeName),
    'TRAVEL_CALL_PLACE_NAME_REQUIRED',
    'A place needs an Arabic name',
  );
  check(
    arabic(payload.country),
    'TRAVEL_CALL_COUNTRY_REQUIRED',
    'A place needs its country in Arabic',
  );
  check(
    isPosition(payload.lat, payload.lng),
    'TRAVEL_CALL_POSITION_INVALID',
    'lat must be within ±90 and lng within ±180',
  );
  check(
    isUrl(payload.positionSource),
    'TRAVEL_CALL_POSITION_SOURCE_REQUIRED',
    'The position needs the address of the page it was read from',
  );

  const forbidden = listOf(payload.forbidden) as Partial<
    TravelCallPayload['forbidden'][number]
  >[];
  if (
    forbidden.length < TRAVEL_CALL_MIN_FORBIDDEN ||
    forbidden.length > TRAVEL_CALL_MAX_FORBIDDEN
  )
    problems.push(
      issue(
        'TRAVEL_CALL_FORBIDDEN_COUNT_INVALID',
        `A place needs ${TRAVEL_CALL_MIN_FORBIDDEN} to ${TRAVEL_CALL_MAX_FORBIDDEN} forbidden words`,
      ),
    );
  else
    check(
      forbidden.every((word) => {
        const forms = listOf(word?.forms);
        return filled(word?.label) && forms.length > 0 && forms.every(filled);
      }),
      'TRAVEL_CALL_FORBIDDEN_WORD_INVALID',
      'Every forbidden word needs a label and at least one spelling',
    );

  const clues = listOf(payload.clues);
  if (clues.length !== TRAVEL_CALL_CLUE_COUNT)
    problems.push(
      issue(
        'TRAVEL_CALL_CLUE_COUNT_INVALID',
        `A place needs exactly ${TRAVEL_CALL_CLUE_COUNT} clues, hard to easy`,
      ),
    );
  else
    check(
      clues.every(arabic),
      'TRAVEL_CALL_CLUE_REQUIRED',
      'Every clue needs Arabic text',
    );

  // رائد lives by the traveller's rule: no clue says the place or its words.
  const spoken = (value: unknown): string[] =>
    Object.values((value ?? {}) as Record<string, unknown>).filter(
      (text): text is string => filled(text),
    );
  const unsayable = [
    ...forbidden.map((word) => ({
      label: String(word?.label ?? ''),
      forms: listOf(word?.forms).filter((form) => filled(form)) as string[],
    })),
    { label: 'the place', forms: spoken(payload.placeName) },
  ];
  check(
    !clues.flatMap(spoken).some((clue) => findForbidden(clue, unsayable)),
    'TRAVEL_CALL_CLUE_SAYS_FORBIDDEN',
    'A clue may not say the place or one of its forbidden words',
  );

  const clueSources = listOf(payload.clueSources);
  check(
    clueSources.length > 0 && clueSources.every(isUrl),
    'TRAVEL_CALL_CLUE_SOURCE_REQUIRED',
    'The clues need at least one source address',
  );

  check(
    !playerVisibleTextsOf({ mechanicPayload: payload, media }).some(
      mentionsIsrael,
    ),
    ISRAEL_MENTION_CODE,
    ISRAEL_MENTION_REASON,
  );
  return problems;
}
