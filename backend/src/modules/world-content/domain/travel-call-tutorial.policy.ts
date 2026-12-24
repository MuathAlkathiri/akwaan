import { normalizeArabicText } from '../../../common/utils/arabic-text-similarity.util';
import {
  ISRAEL_MENTION_CODE,
  ISRAEL_MENTION_REASON,
  mentionsIsrael,
} from './banned-mentions.policy';
import {
  distanceKm,
  isPosition,
  LatLng,
  travellerPoints,
} from './travel-call-content.policy';
import { findForbidden, ForbiddenWord } from './travel-call-forbidden.policy';
import { TRAVEL_CALL_MAP_KEYS, TravelCallMapKey } from './travel-call-maps';
import {
  TRAVEL_CALL_MAX_FORBIDDEN,
  TRAVEL_CALL_MAX_MESSAGES,
  TRAVEL_CALL_MESSAGE_CHARACTERS,
  TRAVEL_CALL_MIN_FORBIDDEN,
} from './world-content.constants';
import {
  StoredTravelCallTutorialScenario,
  WorldContentIssue,
} from './world-content.types';

/**
 * The «رسالة من المسافر» explainer: one traveller round. One team is told where
 * its traveller is and pins it close; the other has a message stopped for a
 * forbidden word and pays a point.
 *
 * Only the place, the messages and the pins are authored. Distances, points and
 * the word that stopped a message come from the functions a real round uses, so
 * the lesson cannot teach a score the game would not give.
 */
export type TravelCallTutorialScenarioInput = Omit<
  StoredTravelCallTutorialScenario,
  'outcome'
>;
type Traveller = TravelCallTutorialScenarioInput['travellers'][number];
export type TravelCallTutorialOutcome =
  StoredTravelCallTutorialScenario['outcome'];

/** Two photos this near each other are of the same place. */
const SAME_PLACE_KM = 1;

export function deriveTravelCallTutorialOutcome(
  input: TravelCallTutorialScenarioInput,
): TravelCallTutorialOutcome {
  // The lesson's place is a landmark: how close is what it teaches.
  const asked = {
    mapKey: input.place.mapKey as TravelCallMapKey,
    answer: 'landmark',
  } as const;
  const teams = input.travellers.map((traveller) => {
    const km = distanceKm(input.place, traveller.pin);
    const basePoints = travellerPoints(asked, km);
    const blockedWord = traveller.blocked
      ? findForbidden(traveller.blocked, input.place.forbidden)
      : null;
    const penalty = Math.min(blockedWord === null ? 0 : 1, basePoints);
    return {
      team: traveller.team,
      km,
      basePoints,
      penalty,
      points: basePoints - penalty,
      blockedWord,
    };
  });
  const [first, second] = teams;
  return {
    teams,
    winnerTeam:
      first.points === second.points
        ? null
        : (first.points > second.points ? first : second).team,
    reason: 'travel-call.closest-pin',
  };
}

const filled = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;
const listOf = <T>(value: T[] | undefined): T[] =>
  Array.isArray(value) ? value : [];
const isPhoto = (value: unknown): boolean =>
  typeof value === 'string' &&
  /^(https?:\/\/|\/tutorial-media\/)\S+$/i.test(value.trim());

export function validateTravelCallTutorialScenario(
  input: TravelCallTutorialScenarioInput,
): WorldContentIssue[] {
  const issues: WorldContentIssue[] = [];
  const check = (ok: boolean, code: string, message: string): void => {
    if (!ok) issues.push({ code, message });
  };
  const place = (input.place ?? {}) as Partial<
    TravelCallTutorialScenarioInput['place']
  >;
  const travellers = listOf(input.travellers) as Partial<Traveller>[];
  const words = listOf(place.forbidden) as Partial<ForbiddenWord>[];

  check(
    input.version === 1,
    'TUTORIAL_VERSION_UNSUPPORTED',
    'نسخة شرح رسالة من المسافر غير مدعومة.',
  );
  check(
    (TRAVEL_CALL_MAP_KEYS as readonly unknown[]).includes(place.mapKey) &&
      filled(place.name) &&
      filled(place.country) &&
      isPosition(place.lat, place.lng),
    'TUTORIAL_TRAVEL_CALL_PLACE_INVALID',
    'المكان يحتاج خريطة معروفة واسمًا ودولة وموقعًا صحيحًا.',
  );
  check(
    isPhoto(place.photoUrl),
    'TUTORIAL_TRAVEL_CALL_PHOTO_INVALID',
    'رابط صورة المكان غير صحيح.',
  );
  const wordsReady =
    words.length >= TRAVEL_CALL_MIN_FORBIDDEN &&
    words.length <= TRAVEL_CALL_MAX_FORBIDDEN &&
    words.every((word) => {
      const forms = listOf(word?.forms);
      return filled(word?.label) && forms.length > 0 && forms.every(filled);
    });
  check(
    wordsReady,
    'TUTORIAL_TRAVEL_CALL_FORBIDDEN_INVALID',
    `المكان يحتاج من ${TRAVEL_CALL_MIN_FORBIDDEN} إلى ${TRAVEL_CALL_MAX_FORBIDDEN} كلمات ممنوعة، ولكل كلمة كتابة وحدة على الأقل.`,
  );

  const teamsReady =
    travellers.length === 2 &&
    travellers[0]?.team === 'team-a' &&
    travellers[1]?.team === 'team-b';
  check(
    teamsReady,
    'TUTORIAL_TRAVEL_CALL_TEAMS_INVALID',
    'الشرح يحتاج مسافرًا لكل فريق، ويبدأ بالفريق الأول.',
  );
  const forbidden = wordsReady ? (words as ForbiddenWord[]) : [];
  const fits = (text: unknown): text is string =>
    filled(text) && [...text.trim()].length <= TRAVEL_CALL_MESSAGE_CHARACTERS;
  check(
    travellers.every((traveller) => {
      const messages = listOf(traveller?.messages);
      return (
        messages.length > 0 &&
        messages.length <= TRAVEL_CALL_MAX_MESSAGES &&
        messages.every(
          (text) => fits(text) && findForbidden(text, forbidden) === null,
        )
      );
    }),
    'TUTORIAL_TRAVEL_CALL_MESSAGES_INVALID',
    `كل مسافر يكتب من رسالة إلى ${TRAVEL_CALL_MAX_MESSAGES}، وكل رسالة ${TRAVEL_CALL_MESSAGE_CHARACTERS} حرفًا بالكثير وبدون كلمة ممنوعة.`,
  );
  const [first, second] = travellers;
  check(
    !filled(first?.blocked) &&
      fits(second?.blocked) &&
      findForbidden(second.blocked, forbidden) !== null,
    'TUTORIAL_TRAVEL_CALL_BLOCKED_REQUIRED',
    'الفريق الثاني فقط تنحجب له رسالة، ولازم تكون فيها كلمة ممنوعة.',
  );
  check(
    travellers.every((traveller) =>
      isPosition(traveller?.pin?.lat, traveller?.pin?.lng),
    ),
    'TUTORIAL_TRAVEL_CALL_PIN_INVALID',
    'مكان الدبوس غير صحيح.',
  );
  check(
    ![
      place.name,
      place.country,
      input.caption,
      ...words.map((word) => word?.label),
      ...travellers.flatMap((traveller) => [
        ...listOf(traveller?.messages),
        traveller?.blocked,
      ]),
    ].some((text) => typeof text === 'string' && mentionsIsrael(text)),
    ISRAEL_MENTION_CODE,
    ISRAEL_MENTION_REASON,
  );
  if (issues.length) return issues;

  const outcome = deriveTravelCallTutorialOutcome(input);
  check(
    outcome.teams[1].penalty > 0,
    'TUTORIAL_TRAVEL_CALL_PENALTY_HIDDEN',
    'دبوس الفريق الثاني بعيد وما كسب نقطة، فالخصم ما راح يبان. قرّبه.',
  );
  check(
    outcome.winnerTeam !== null,
    'TUTORIAL_TRAVEL_CALL_WINNER_REQUIRED',
    'الشرح ينتهي بفريق نقاطه أكثر. غيّر مكان الدبابيس.',
  );
  return issues;
}

/** What is stored: the authored fields alone, trimmed, and the derived score. */
export function composeTravelCallTutorial(
  input: TravelCallTutorialScenarioInput,
): StoredTravelCallTutorialScenario {
  const { place } = input;
  const clean: TravelCallTutorialScenarioInput = {
    kind: 'travel-call',
    version: 1,
    place: {
      mapKey: place.mapKey,
      name: place.name.trim(),
      country: place.country.trim(),
      lat: place.lat,
      lng: place.lng,
      photoUrl: place.photoUrl.trim(),
      forbidden: place.forbidden.map((word) => ({
        label: word.label.trim(),
        forms: word.forms.map((form) => form.trim()),
      })),
    },
    travellers: input.travellers.map((traveller) => ({
      team: traveller.team,
      messages: traveller.messages.map((text) => text.trim()),
      ...(traveller.blocked?.trim()
        ? { blocked: traveller.blocked.trim() }
        : {}),
      pin: { lat: traveller.pin.lat, lng: traveller.pin.lng },
    })),
    ...(input.caption?.trim() ? { caption: input.caption.trim() } : {}),
  };
  return { ...clean, outcome: deriveTravelCallTutorialOutcome(clean) };
}

export interface PlayablePlace extends Partial<LatLng> {
  contentItemId: string;
  /** What it is called and, for a whole country, the sight in its photo. */
  names: string[];
}

/**
 * The explainer shows everyone its place, so that place may not also be asked
 * in a Match: neither under the same name nor at the same spot.
 */
export function findTravelCallTutorialOverlap(
  input: Pick<TravelCallTutorialScenarioInput, 'place'>,
  places: readonly PlayablePlace[],
): { contentItemId: string; similarity: number }[] {
  const name = normalizeArabicText(input.place.name);
  return places
    .filter(
      (place) =>
        place.names.some((own) => normalizeArabicText(own) === name) ||
        (isPosition(place.lat, place.lng) &&
          distanceKm(place as LatLng, input.place) <= SAME_PLACE_KM),
    )
    .map((place) => ({ contentItemId: place.contentItemId, similarity: 1 }));
}
