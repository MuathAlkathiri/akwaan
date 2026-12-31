import { idsFrom } from './gameplay-content-ids';
import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import { challengeCountVisibleFrom } from './challenge-count';
import { LiveSessionDomainError } from './live-session.errors';
import { EligibleParticipant } from './team-action-assignment';
import {
  captainOrRotatingPlayer,
  nextLastHolderId,
  TeamNavigator,
} from './team-navigator';
import { toSafeQuestionMedia } from './safe-question-media';
import {
  pickRoles,
  replacementHolder,
  replacementTraveller,
  TravelCallRoles,
} from './travel-call-roles';
import {
  characterPoints,
  isPosition,
  LatLng,
  travelCallKm,
  TravelCallTarget,
  travellerPoints,
} from '../../world-content/domain/travel-call-content.policy';
import { findForbidden } from '../../world-content/domain/travel-call-forbidden.policy';
import { TRAVEL_CALL_COUNTRIES } from '../../world-content/domain/travel-call-maps';
import { smugglesPlace } from '../../world-content/domain/travel-call-smuggled.policy';
import {
  TRAVEL_CALL_BRIEFING_SECONDS,
  TRAVEL_CALL_CLUE_COUNT,
  TRAVEL_CALL_CLUE_SECONDS,
  TRAVEL_CALL_DESCRIBE_REVEAL_SECONDS,
  TRAVEL_CALL_GATHER_CHECK_SECONDS,
  TRAVEL_CALL_GATHER_SECONDS,
  TRAVEL_CALL_MAX_MESSAGES,
  TRAVEL_CALL_MESSAGE_CHARACTERS,
  TRAVEL_CALL_READING_SECONDS,
  TRAVEL_CALL_REPEAT_SECONDS,
  TRAVEL_CALL_REVEAL_HOLD_SECONDS,
  TRAVEL_CALL_ROUND_COUNT,
  TRAVEL_CALL_ROUND_SECONDS,
  TRAVEL_CALL_SLUG,
  TRAVEL_CALL_TAKEOVER_SECONDS,
  TRAVEL_CALL_TURN_SECONDS,
} from '../../world-content/domain/world-content.constants';
import { ContentItemMedia } from '../../world-content/domain/world-content.types';

/**
 * «رسالة من المسافر» — the Countries Signature.
 *
 * Three rounds. In each, both teams look for the same hidden place on the same
 * region map, and one player per team moves that team's pin. The place is a
 * whole country, right anywhere inside its borders, or one landmark, and every
 * screen says which of the two is asked. In the traveller form one more player
 * per team sees the photo and describes it to their own team, and what pays is
 * distance. In the character form — either team has one player — the astronaut
 * «رائد» gives three clues, hard to easy, and what pays is locking a pin that is
 * near enough, or inside the country, early.
 *
 * One against one with no TV there is no teammate to write to, so in the first
 * and last rounds it is the players who describe, each on their own, and رائد
 * who pins (`describe`). A model reads for him outside this file: the round
 * waits in `reading`, a claim says the reading has been bought, and its pins
 * come back as a command only the server may send. When it does not come, the
 * same round turns into the character form for both.
 *
 * Two times, on purpose. `endsAt` is the clock players see and never moves
 * inside a round; `deadlineAt` is only the server's next wake-up — the next
 * clue, a look at who is here, a takeover, or the end — and is never projected.
 *
 * Every time is its own top-level state key. A challenge put aside on the board
 * moves those forward when it is picked up again, and nothing inside a JSON
 * string with them.
 *
 * Before the reveal no client receives the position, the name or the country,
 * and only the two travellers receive the photo and the forbidden words: not
 * another player, not the TV, not an event. Only the server measures.
 */

export const TRAVEL_CALL_MODE_KEY = TRAVEL_CALL_SLUG;
export const TRAVEL_CALL_REVEAL_PHASE = 'revealed';
export const TRAVEL_CALL_READING_PHASE = 'reading';
/** The server's own: this round's reading is being bought, once. */
export const TRAVEL_CALL_CLAIM_COMMAND = 'claim-travel-call-reading';
/** The server's own: where رائد pinned each description, or that he could not. */
export const TRAVEL_CALL_READ_COMMAND = 'finish-travel-call-reading';

const PHASES = [
  'preparing',
  'gathering',
  'briefing',
  'playing',
  'reading',
  'revealed',
  'completed',
] as const;
export type TravelCallPhase = (typeof PHASES)[number];
export type TravelCallForm = 'traveller' | 'character' | 'describe';

export interface TravelCallRuntimePlace extends TravelCallTarget {
  id: string;
  placeName: string;
  country: string;
  /** A country's photo shows one sight in it, named at the reveal. */
  sight?: string;
  media: unknown;
  forbidden: { label: string; forms: string[] }[];
  clues: [string, string, string];
}

export interface TravelCallTeamRound {
  teamId: string;
  travellerId: string | null;
  holderId: string;
  pin: LatLng | null;
  /** From a landmark's spot or a country's border. 0 is inside the country. */
  km: number | null;
  basePoints: number;
  penalty: number;
  points: number;
  lockedAtClue: 0 | 1 | 2 | null;
  messages: string[];
  lastBlocked: { text: string; word: string | null } | null;
}

export interface TravelCallRoundResult extends TravelCallTarget {
  roundIndex: number;
  form: TravelCallForm;
  /** It began as a describe round, and رائد could not read. */
  turned?: true;
  contentItemId: string;
  placeName: string;
  country: string;
  sight?: string;
  teams: TravelCallTeamRound[];
  resolvedAt: string;
}

export interface TravelCallChallengeResult {
  winnerTeamId: string | null;
  tie: boolean;
  totals: Record<string, number>;
}

const CLUE_MS = TRAVEL_CALL_CLUE_SECONDS * 1000;
const CHARACTER_ROUND_MS = TRAVEL_CALL_CLUE_COUNT * CLUE_MS;

const after = (now: Date, seconds: number): string =>
  new Date(now.getTime() + seconds * 1000).toISOString();

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_TRAVEL_CALL_STATE', message);
}

function refuse(code: string, message: string): never {
  throw new LiveSessionDomainError(code, message);
}

function parse<T>(value: unknown, label: string): T {
  if (typeof value !== 'string') return fail(`${label} is missing`);
  try {
    return JSON.parse(value) as T;
  } catch {
    return fail(`${label} is invalid`);
  }
}

const placesOf = (state: GameplayModeState) =>
  parse<TravelCallRuntimePlace[]>(state.placesJson, 'places');
const teamsOf = (state: GameplayModeState) =>
  parse<string[]>(state.teamIdsJson, 'teams');
const rosterOf = (state: GameplayModeState) =>
  parse<Record<string, string[]>>(state.rosterJson ?? '{}', 'roster');
const captainsOf = (state: GameplayModeState) =>
  parse<Record<string, string | undefined>>(
    state.captainsJson ?? '{}',
    'captains',
  );
const rolesOf = (state: GameplayModeState) =>
  parse<Record<string, TravelCallRoles>>(state.rolesJson ?? '{}', 'roles');
const pinsOf = (state: GameplayModeState) =>
  parse<Record<string, LatLng>>(state.pinsJson ?? '{}', 'pins');
/** Which clue was showing when each team locked. */
const locksOf = (state: GameplayModeState) =>
  parse<Record<string, 0 | 1 | 2>>(state.locksJson ?? '{}', 'locks');
/** Which player's photo has loaded, per team. */
const photoReadyOf = (state: GameplayModeState) =>
  parse<Record<string, string>>(state.photoReadyJson ?? '{}', 'photo ready');
/** Everyone who has had this round's photo, per team, so none gets the map. */
const seenOf = (state: GameplayModeState) =>
  parse<Record<string, string[]>>(state.seenJson ?? '{}', 'photo seen');
const resultsOf = (state: GameplayModeState) =>
  parse<TravelCallRoundResult[]>(state.resultsJson ?? '[]', 'results');

interface SentMessage {
  text: string;
  at: string;
  by: string;
}
interface BlockedMessage extends SentMessage {
  /**
   * The forbidden word it said, as the traveller reads it. Null when it gave
   * the place away another way, which only رائد is protected from: no cost.
   */
  word: string | null;
  /** How many had got through before it, so the next one that does clears it. */
  after: number;
}
const messagesOf = (state: GameplayModeState) =>
  parse<Record<string, SentMessage[]>>(state.messagesJson ?? '{}', 'messages');
const blockedOf = (state: GameplayModeState) =>
  parse<Record<string, BlockedMessage[]>>(
    state.blockedJson ?? '{}',
    'blocked messages',
  );
const costly = (stopped: readonly BlockedMessage[]): number =>
  stopped.filter((message) => message.word !== null).length;
/** The most a round can pay, so the most forbidden words can take from it. */
const MOST_POINTS = 3;

/** One against one with no TV: round 1 and 3 are the players' to describe. */
const describesIn = (state: GameplayModeState, roundIndex: number): boolean =>
  state.describes === true && roundIndex % 2 === 0;

const isLocked = (locks: Record<string, unknown>, teamId: string): boolean =>
  locks[teamId] !== undefined;

const filled = (value: unknown): boolean =>
  typeof value === 'string' && value.trim().length > 0;

/** A landmark needs its spot, and a country an outline: one its map draws. */
const canBeScored = (place: TravelCallRuntimePlace): boolean =>
  Boolean(TRAVEL_CALL_COUNTRIES[place.mapKey]?.includes(place.countryIso3)) &&
  (place.answer === 'country' ||
    (place.answer === 'landmark' && isPosition(place.lat, place.lng)));

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const places = placesOf(state);
  const teams = teamsOf(state);
  if (
    !Array.isArray(places) ||
    places.length !== TRAVEL_CALL_ROUND_COUNT ||
    new Set(places.map((place) => place?.id)).size !== places.length ||
    places.some(
      (place) =>
        !filled(place.id) ||
        !filled(place.placeName) ||
        !filled(place.country) ||
        !canBeScored(place) ||
        place.clues?.length !== TRAVEL_CALL_CLUE_COUNT ||
        !place.clues.every(filled),
    )
  ) {
    return fail('رسالة من المسافر needs three complete places');
  }
  if (!Array.isArray(teams) || new Set(teams).size !== 2) {
    return fail('رسالة من المسافر needs exactly two teams');
  }
  const roundIndex = Number(state.roundIndex);
  if (
    !PHASES.includes(state.phase as TravelCallPhase) ||
    !Number.isInteger(state.roundIndex) ||
    roundIndex < 0 ||
    roundIndex >= TRAVEL_CALL_ROUND_COUNT ||
    resultsOf(state).length > TRAVEL_CALL_ROUND_COUNT
  ) {
    return fail('رسالة من المسافر progress is incomplete');
  }
  return state;
}

function validateRound(state: GameplayModeState): GameplayModeState {
  if (
    !PHASES.includes(state.phase as TravelCallPhase) ||
    !Number.isInteger(state.roundIndex)
  ) {
    return fail('رسالة من المسافر round progress is incomplete');
  }
  return state;
}

const roundStateOf = (runtime: GameplayModeState): GameplayModeState => ({
  phase: runtime.phase,
  roundIndex: runtime.roundIndex,
});

/** Derived from the results, so the screen and the winner cannot disagree. */
export function travelCallTotals(
  state: GameplayModeState,
): Record<string, number> {
  const totals = Object.fromEntries(teamsOf(state).map((id) => [id, 0]));
  for (const result of resultsOf(state)) {
    for (const team of result.teams) {
      if (team.teamId in totals) totals[team.teamId] += team.points;
    }
  }
  return totals;
}

/** Higher total wins. Level is a real tie: there is no fourth place. */
export function travelCallChallengeResult(
  state: GameplayModeState,
): TravelCallChallengeResult {
  const totals = travelCallTotals(state);
  const [teamA, teamB] = teamsOf(state);
  const tie = totals[teamA] === totals[teamB];
  return {
    winnerTeamId: tie ? null : totals[teamA] > totals[teamB] ? teamA : teamB,
    tie,
    totals,
  };
}

/**
 * Who moves the room past a result from their phone: the teams take it in turn
 * by round, and within the team its captain, otherwise its players in turn.
 */
export function travelCallNavigator(input: {
  runtimeState: GameplayModeState;
  participants: readonly EligibleParticipant[];
  captains?: Readonly<Record<string, string | undefined>>;
}): TeamNavigator | undefined {
  const runtime = input.runtimeState;
  let teams: string[];
  try {
    teams = teamsOf(runtime);
  } catch {
    return undefined;
  }
  if (teams.length !== 2) return undefined;
  const teamId = teams[(Number(runtime.roundIndex) || 0) % teams.length];
  return captainOrRotatingPlayer({
    teamId,
    participants: input.participants,
    captainId: input.captains?.[teamId],
    lastHolderId:
      typeof runtime.navigatorLastId === 'string'
        ? runtime.navigatorLastId
        : undefined,
  });
}

/** A position, and the round it was meant for. Never a team: the server knows. */
function pinPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    Object.keys(payload).some(
      (key) => !['roundIndex', 'lat', 'lng'].includes(key),
    ) ||
    !Number.isInteger(payload.roundIndex) ||
    !isPosition(payload.lat, payload.lng)
  ) {
    return refuse(
      'INVALID_TRAVEL_CALL_POSITION',
      'Send the round and one position on the globe',
    );
  }
  return payload;
}

/** Only the round a phone means; who sent it is the server's to know. */
function roundPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    Object.keys(payload).some((key) => key !== 'roundIndex') ||
    !Number.isInteger(payload.roundIndex)
  ) {
    return refuse('INVALID_TRAVEL_CALL_COMMAND', 'Send the round only');
  }
  return payload;
}

/** A round, and its pins as JSON, or null for a reading that failed. */
function readingPayload(
  payload: GameplayCommandPayload,
): GameplayCommandPayload {
  if (
    !Number.isInteger(payload.roundIndex) ||
    (payload.pinsJson !== null && typeof payload.pinsJson !== 'string')
  ) {
    return refuse('INVALID_TRAVEL_CALL_COMMAND', 'Send the round and its pins');
  }
  return { roundIndex: payload.roundIndex, pinsJson: payload.pinsJson };
}

/** The words, tidied to one line. Too long or empty is refused, not punished. */
function messagePayload(
  payload: GameplayCommandPayload,
): GameplayCommandPayload {
  const text =
    typeof payload.text === 'string'
      ? payload.text.trim().replace(/\s+/gu, ' ')
      : '';
  if (
    Object.keys(payload).some((key) => !['roundIndex', 'text'].includes(key)) ||
    !Number.isInteger(payload.roundIndex) ||
    !text.replace(/[\p{Cf}\s]/gu, '') ||
    [...text].length > TRAVEL_CALL_MESSAGE_CHARACTERS
  ) {
    return refuse(
      'INVALID_TRAVEL_CALL_MESSAGE',
      `Send the round and 1 to ${TRAVEL_CALL_MESSAGE_CHARACTERS} characters`,
    );
  }
  return { roundIndex: payload.roundIndex, text };
}

function noPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (Object.keys(payload).length) {
    return refuse(
      'INVALID_TRAVEL_CALL_COMMAND',
      'This command does not accept a payload',
    );
  }
  return {};
}

/** Launch order first, then anyone who has joined since; nobody who has left. */
function currentRoster(
  runtime: GameplayModeState,
  participants: readonly EligibleParticipant[],
): Record<string, string[]> {
  const known = rosterOf(runtime);
  return Object.fromEntries(
    teamsOf(runtime).map((teamId) => {
      const members = participants
        .filter((participant) => participant.teamId === teamId)
        .map((participant) => participant.participantId);
      return [
        teamId,
        [
          ...new Set([
            ...(known[teamId] ?? []).filter((id) => members.includes(id)),
            ...members,
          ]),
        ],
      ];
    }),
  );
}

const connectedIds = (
  participants: readonly EligibleParticipant[],
): ReadonlySet<string> =>
  new Set(
    participants
      .filter((participant) => participant.connected)
      .map((participant) => participant.participantId),
  );

/** When each team's absent traveller is replaced, in the order of the teams. */
const TAKEOVER_KEYS = ['takeoverAt0', 'takeoverAt1'] as const;
const NO_TAKEOVERS = { takeoverAt0: null, takeoverAt1: null };

/** Who has travelled for a team in the rounds before this one, oldest first. */
const travelledBefore = (
  runtime: GameplayModeState,
  teamId: string,
): (string | null)[] =>
  resultsOf(runtime).map(
    (result) =>
      result.teams.find((team) => team.teamId === teamId)?.travellerId ?? null,
  );

/** The earliest thing a traveller round is waiting for. Never the clock itself. */
function withNextWake(runtime: GameplayModeState): GameplayModeState {
  const times = [
    runtime.phase === 'briefing' ? runtime.briefingUntil : runtime.endsAt,
    ...TAKEOVER_KEYS.map((key) => runtime[key]),
  ].filter((time): time is string => typeof time === 'string');
  return {
    ...runtime,
    deadlineAt: times.reduce((first, time) =>
      Date.parse(time) < Date.parse(first) ? time : first,
    ),
  };
}

/** Who would travel in this team's absent traveller's place, if it matters. */
function nextTraveller(
  runtime: GameplayModeState,
  teamId: string,
  participants: readonly EligibleParticipant[],
): string | null {
  const roles = rolesOf(runtime)[teamId];
  if (
    isLocked(locksOf(runtime), teamId) ||
    (messagesOf(runtime)[teamId] ?? []).length >= TRAVEL_CALL_MAX_MESSAGES
  ) {
    return null;
  }
  return replacementTraveller({
    roundIndex: Number(runtime.roundIndex),
    roster: currentRoster(runtime, participants)[teamId],
    connected: connectedIds(participants),
    holderId: roles.holderId,
    travelled: [...travelledBefore(runtime, teamId), roles.travellerId],
  });
}

/**
 * A player came or went, or the host named a captain.
 *
 * The map moves at once, because a pin nobody can move is a stopped game. The
 * photo waits 5 seconds: showing a second player the place cannot be undone,
 * and most drops are a phone changing networks.
 */
function handleRoster(
  state: GameplayModeState,
  input: {
    participants: readonly EligibleParticipant[];
    now: Date;
    captain?: { teamId: string; captainId: string | undefined };
  },
): GameplayModeState | null {
  const runtime = validateRuntime(state);
  const { participants, now, captain } = input;
  let next = runtime;

  if (captain && runtime.phase !== 'completed') {
    const captains = captainsOf(runtime);
    if (
      teamsOf(runtime).includes(captain.teamId) &&
      captains[captain.teamId] !== captain.captainId
    ) {
      // Read when the next round picks its roles; this one keeps its holder.
      captains[captain.teamId] = captain.captainId;
      next = { ...next, captainsJson: JSON.stringify(captains) };
    }
  }

  // A lone player has nobody to be replaced by; their Match pauses instead.
  if (
    runtime.form !== 'describe' &&
    (runtime.phase === 'briefing' || runtime.phase === 'playing')
  ) {
    const connected = connectedIds(participants);
    const roster = currentRoster(runtime, participants);
    teamsOf(runtime).forEach((teamId, index) => {
      if (isLocked(locksOf(next), teamId)) return;
      const roles = rolesOf(next);
      const { holderId, travellerId } = roles[teamId];
      if (!connected.has(holderId)) {
        const replacement = replacementHolder({
          roster: roster[teamId],
          connected,
          holderId,
          captainId: captainsOf(next)[teamId],
          seen: [travellerId, ...(seenOf(next)[teamId] ?? [])],
        });
        if (replacement) {
          roles[teamId] = { travellerId, holderId: replacement };
          next = { ...next, rolesJson: JSON.stringify(roles) };
        }
      }
      if (travellerId === null) return;
      const key = TAKEOVER_KEYS[index];
      if (connected.has(travellerId)) {
        if (next[key]) next = withNextWake({ ...next, [key]: null });
      } else if (!next[key] && nextTraveller(next, teamId, participants)) {
        next = withNextWake({
          ...next,
          [key]: after(now, TRAVEL_CALL_TAKEOVER_SECONDS),
        });
      }
    });
  }
  return next === runtime ? null : validateRuntime(next);
}

/** Gives the photo to a teammate of every traveller whose 5 seconds are up. */
function takeOver(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  const participants = context.eligibleParticipants ?? [];
  const connected = connectedIds(participants);
  let next = runtime;
  teamsOf(runtime).forEach((teamId, index) => {
    const at = runtime[TAKEOVER_KEYS[index]];
    if (typeof at !== 'string' || Date.parse(at) > now.getTime()) return;
    next = { ...next, [TAKEOVER_KEYS[index]]: null };
    const roles = rolesOf(next);
    if (connected.has(String(roles[teamId].travellerId))) return;
    const travellerId = nextTraveller(next, teamId, participants);
    if (!travellerId) return;
    roles[teamId] = { ...roles[teamId], travellerId };
    const seen = seenOf(next);
    seen[teamId] = [...(seen[teamId] ?? []), travellerId];
    const ready = photoReadyOf(next);
    delete ready[teamId];
    next = {
      ...next,
      rolesJson: JSON.stringify(roles),
      seenJson: JSON.stringify(seen),
      photoReadyJson: JSON.stringify(ready),
    };
  });
  return step(withNextWake(next), 'travel-call-roles-checked', {
    roundIndex: Number(runtime.roundIndex),
  });
}

/** The committed step, with nothing in its event that a screen may not read. */
function step(
  state: GameplayModeState,
  eventType: string,
  eventPayload: GameplayModeState,
): GameplayCommandResult {
  const next = validateRuntime(state);
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType,
    eventPayload,
    effects: [],
  };
}

/**
 * Opens a round, or waits for it.
 *
 * Two players here in each team is a traveller round. A team that is short but
 * has a second player gets 15 seconds for them to be back; after that, or for a
 * team of one, رائد writes to both teams.
 */
function openRound(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  roundIndex: number,
  now: Date,
): GameplayCommandResult {
  const participants = context.eligibleParticipants ?? [];
  const connected = connectedIds(participants);
  const roster = currentRoster(runtime, participants);
  const teams = teamsOf(runtime);
  const here = (teamId: string) =>
    roster[teamId].filter((id) => connected.has(id)).length;
  const fresh: GameplayModeState = {
    ...runtime,
    roundIndex,
    rosterJson: JSON.stringify(roster),
    rolesJson: '{}',
    pinsJson: '{}',
    locksJson: '{}',
    photoReadyJson: '{}',
    messagesJson: '{}',
    blockedJson: '{}',
    seenJson: '{}',
    ...NO_TAKEOVERS,
    briefingUntil: null,
    clueIndex: 0,
    visibleFrom: null,
    gatherUntil: null,
    endsAt: null,
    readingClaimed: false,
    turned: false,
  };
  if (describesIn(runtime, roundIndex)) {
    return step(
      withNextWake({
        ...fresh,
        phase: 'briefing',
        form: 'describe',
        // Each player writes, and رائد holds both maps.
        rolesJson: JSON.stringify(
          Object.fromEntries(
            teams.map((teamId) => [
              teamId,
              { travellerId: roster[teamId][0] ?? null, holderId: '' },
            ]),
          ),
        ),
        briefingUntil: after(now, TRAVEL_CALL_BRIEFING_SECONDS),
      }),
      'travel-call-round-opened',
      { roundIndex, form: 'describe' },
    );
  }
  const rolesFor = (form: TravelCallForm) =>
    JSON.stringify(
      Object.fromEntries(
        teams.map((teamId) => [
          teamId,
          pickRoles({
            form,
            roundIndex,
            roster: roster[teamId],
            connected,
            captainId: captainsOf(runtime)[teamId],
            travelled: travelledBefore(runtime, teamId),
          }),
        ]),
      ),
    );

  if (teams.every((teamId) => here(teamId) >= 2)) {
    const rolesJson = rolesFor('traveller');
    const roles = rolesOf({ rolesJson });
    return step(
      withNextWake({
        ...fresh,
        phase: 'briefing',
        form: 'traveller',
        rolesJson,
        seenJson: JSON.stringify(
          Object.fromEntries(
            teams.map((teamId) => [teamId, [roles[teamId].travellerId]]),
          ),
        ),
        briefingUntil: after(now, TRAVEL_CALL_BRIEFING_SECONDS),
      }),
      'travel-call-round-opened',
      { roundIndex, form: 'traveller' },
    );
  }

  const gatherUntil =
    runtime.phase === 'gathering' && typeof runtime.gatherUntil === 'string'
      ? runtime.gatherUntil
      : after(now, TRAVEL_CALL_GATHER_SECONDS);
  if (
    teams.every((teamId) => roster[teamId].length >= 2) &&
    now.getTime() < Date.parse(gatherUntil)
  ) {
    const nextLook = after(now, TRAVEL_CALL_GATHER_CHECK_SECONDS);
    return step(
      {
        ...fresh,
        phase: 'gathering',
        gatherUntil,
        deadlineAt:
          Date.parse(nextLook) < Date.parse(gatherUntil)
            ? nextLook
            : gatherUntil,
      },
      'travel-call-gathering',
      { roundIndex },
    );
  }

  return step(
    {
      ...fresh,
      phase: 'playing',
      form: 'character',
      rolesJson: rolesFor('character'),
      endsAt: new Date(now.getTime() + CHARACTER_ROUND_MS).toISOString(),
      deadlineAt: new Date(now.getTime() + CLUE_MS).toISOString(),
    },
    'travel-call-round-opened',
    { roundIndex, form: 'character' },
  );
}

/** Starts both teams' 45 seconds. */
function startWriting(
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  const endsAt = after(now, TRAVEL_CALL_ROUND_SECONDS);
  return step(
    withNextWake({ ...runtime, phase: 'playing', briefingUntil: null, endsAt }),
    'travel-call-clock-started',
    { roundIndex: Number(runtime.roundIndex) },
  );
}

/** What each player wrote to رائد, for those who wrote anything. */
export function travelCallDescriptions(
  state: GameplayModeState,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(messagesOf(state))
      .filter(([, sent]) => sent.length > 0)
      .map(([teamId, sent]) => [
        teamId,
        // One line: the same words are the same however they were sent.
        sent.map((message) => message.text).join(' '),
      ]),
  );
}

/** Both have finished writing, or time is up. Nothing written, nothing read. */
function startReading(
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (!Object.keys(travelCallDescriptions(runtime)).length) {
    return resolve(runtime, now);
  }
  return step(
    {
      ...runtime,
      phase: TRAVEL_CALL_READING_PHASE,
      endsAt: null,
      deadlineAt: after(now, TRAVEL_CALL_READING_SECONDS),
    },
    'travel-call-reading-started',
    { roundIndex: Number(runtime.roundIndex) },
  );
}

/**
 * رائد could not read, so he describes instead: the same place, for both, with
 * nothing kept of what either wrote. Both have seen its photo, so neither gains,
 * and neither is told whose words were not read.
 */
function turnRound(
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  const roles = rolesOf(runtime);
  const startsAt = now.getTime() + TRAVEL_CALL_TURN_SECONDS * 1000;
  return step(
    {
      ...runtime,
      phase: 'playing',
      form: 'character',
      turned: true,
      rolesJson: JSON.stringify(
        Object.fromEntries(
          teamsOf(runtime).map((teamId) => [
            teamId,
            { travellerId: null, holderId: roles[teamId]?.travellerId ?? '' },
          ]),
        ),
      ),
      pinsJson: '{}',
      locksJson: '{}',
      messagesJson: '{}',
      blockedJson: '{}',
      clueIndex: 0,
      endsAt: new Date(startsAt + CHARACTER_ROUND_MS).toISOString(),
      deadlineAt: new Date(startsAt + CLUE_MS).toISOString(),
    },
    'travel-call-round-turned',
    { roundIndex: Number(runtime.roundIndex) },
  );
}

/** A server's word on the reading: for this round, and while it is awaited. */
function awaitedReading(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
): void {
  if (context.serverOwnedCommand !== true) {
    refuse('TRAVEL_CALL_FORBIDDEN', 'Only the server reads for رائد');
  }
  if (
    payload.roundIndex !== Number(runtime.roundIndex) ||
    runtime.phase !== TRAVEL_CALL_READING_PHASE
  ) {
    refuse('TRAVEL_CALL_STALE_ROUND', 'Nothing is being read any more');
  }
}

/** Committed before a model is asked, so no reload or restart asks again. */
function handleClaim(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
): GameplayCommandResult {
  awaitedReading(context, runtime, payload);
  if (runtime.readingClaimed === true) {
    return refuse(
      'TRAVEL_CALL_READING_CLAIMED',
      'This round has already been given out to read',
    );
  }
  return step(
    { ...runtime, readingClaimed: true },
    'travel-call-reading-claimed',
    { roundIndex: Number(runtime.roundIndex) },
  );
}

function handleRead(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
): GameplayCommandResult {
  awaitedReading(context, runtime, payload);
  // null: at least one description was not read, so neither is scored.
  if (payload.pinsJson === null) return turnRound(runtime, now);
  const read = parse<Record<string, LatLng | null>>(payload.pinsJson, 'pins');
  const pins: Record<string, LatLng> = {};
  for (const teamId of Object.keys(travelCallDescriptions(runtime))) {
    const pin = read[teamId];
    // A pin of null is an answer: he read it, and it says no place.
    if (pin === undefined) return turnRound(runtime, now);
    if (pin === null) continue;
    if (!isPosition(pin.lat, pin.lng)) return turnRound(runtime, now);
    pins[teamId] = { lat: pin.lat, lng: pin.lng };
  }
  return resolve({ ...runtime, pinsJson: JSON.stringify(pins) }, now);
}

/** «خلصت»: this player has written enough. The second one ends the writing. */
function handleFinish(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  if (payload.roundIndex !== roundIndex || runtime.form !== 'describe') {
    return refuse('TRAVEL_CALL_STALE_ROUND', 'That was for another round');
  }
  const teamId = travellerTeam(context, runtime);
  const locks = locksOf(runtime);
  // Pressed twice, or pressed as time ran out: it is what they wanted.
  if (runtime.phase !== 'playing' || isLocked(locks, teamId)) {
    if (runtime.phase === 'briefing') {
      return refuse('MODE_COMMAND_UNAVAILABLE', 'The clock has not started');
    }
    return step(runtime, 'travel-call-description-finished', {
      teamId,
      roundIndex,
    });
  }
  if (!messagesOf(runtime)[teamId]?.length) {
    return refuse('TRAVEL_CALL_NOTHING_WRITTEN', 'Write to رائد first');
  }
  return finishWriting(runtime, teamId, now);
}

function finishWriting(
  runtime: GameplayModeState,
  teamId: string,
  now: Date,
): GameplayCommandResult {
  const locks = { ...locksOf(runtime), [teamId]: 0 };
  const next = { ...runtime, locksJson: JSON.stringify(locks) };
  return teamsOf(runtime).every((id) => isLocked(locks, id))
    ? startReading(next, now)
    : step(next, 'travel-call-description-finished', {
        teamId,
        roundIndex: Number(runtime.roundIndex),
      });
}

/** Grades both teams on the same instant and shows the place. */
function resolve(runtime: GameplayModeState, now: Date): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  const place = placesOf(runtime)[roundIndex];
  const roles = rolesOf(runtime);
  const pins = pinsOf(runtime);
  const locks = locksOf(runtime);
  const messages = messagesOf(runtime);
  const blocked = blockedOf(runtime);
  const travelling = runtime.form !== 'character';
  const teams = teamsOf(runtime).map((teamId): TravelCallTeamRound => {
    const pin = pins[teamId] ?? null;
    const km = pin ? travelCallKm(place, pin) : null;
    // A pin nobody locked stood until the end, so it earned the last clue.
    // With a traveller there are no clues, and only the distance pays.
    const lockedAtClue = pin && !travelling ? (locks[teamId] ?? 2) : null;
    const basePoints =
      km === null
        ? 0
        : lockedAtClue === null
          ? travellerPoints(place, km)
          : characterPoints(place, km, lockedAtClue);
    const stopped = blocked[teamId] ?? [];
    const penalty = Math.min(costly(stopped), basePoints);
    // Only what cost a point is shown to the other side.
    const last = stopped.filter((message) => message.word !== null).at(-1);
    return {
      teamId,
      travellerId: roles[teamId]?.travellerId ?? null,
      holderId: roles[teamId]?.holderId ?? '',
      pin,
      km,
      basePoints,
      penalty,
      points: basePoints - penalty,
      lockedAtClue,
      messages: (messages[teamId] ?? []).map((message) => message.text),
      lastBlocked: last ? { text: last.text, word: last.word } : null,
    };
  });
  const result: TravelCallRoundResult = {
    roundIndex,
    form: runtime.form as TravelCallForm,
    ...(runtime.turned === true ? { turned: true as const } : {}),
    contentItemId: place.id,
    mapKey: place.mapKey,
    answer: place.answer,
    placeName: place.placeName,
    country: place.country,
    countryIso3: place.countryIso3,
    ...(place.answer === 'country'
      ? { sight: place.sight }
      : { lat: place.lat, lng: place.lng }),
    teams,
    resolvedAt: now.toISOString(),
  };
  const next = validateRuntime({
    ...runtime,
    phase: 'revealed',
    ...NO_TAKEOVERS,
    endsAt: null,
    // Two descriptions are more to read than two pins.
    deadlineAt: after(
      now,
      runtime.form === 'describe'
        ? TRAVEL_CALL_DESCRIBE_REVEAL_SECONDS
        : TRAVEL_CALL_REVEAL_HOLD_SECONDS,
    ),
    resultsJson: JSON.stringify([...resultsOf(runtime), result]),
  });
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType: 'travel-call-round-resolved',
    eventPayload: { roundIndex },
    effects: [],
  };
}

/** The team whose map this player holds, proven from the server's own roles. */
function holderTeam(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
): string {
  const sender = context.submitterParticipantId;
  const roles = rolesOf(runtime);
  return (
    (sender
      ? teamsOf(runtime).find((teamId) => roles[teamId]?.holderId === sender)
      : undefined) ??
    refuse(
      'TRAVEL_CALL_NOT_MAP_HOLDER',
      'Only the player who holds the map may move the pin',
    )
  );
}

/** The team this player is travelling for, from the server's own roles. */
function travellerTeam(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
): string {
  const sender = context.submitterParticipantId;
  const roles = rolesOf(runtime);
  return (
    (sender
      ? teamsOf(runtime).find((teamId) => roles[teamId]?.travellerId === sender)
      : undefined) ??
    refuse(
      'TRAVEL_CALL_NOT_TRAVELLER',
      'Only the team’s traveller may send this',
    )
  );
}

/** A traveller's photo is on their screen; with both in, the clock starts. */
function handlePhotoReady(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  if (payload.roundIndex !== roundIndex) {
    return refuse(
      'TRAVEL_CALL_STALE_ROUND',
      'That photo belonged to another round',
    );
  }
  const teamId = travellerTeam(context, runtime);
  const roles = rolesOf(runtime);
  const ready = {
    ...photoReadyOf(runtime),
    [teamId]: String(roles[teamId].travellerId),
  };
  const next = { ...runtime, photoReadyJson: JSON.stringify(ready) };
  // The clock started without this photo: it is welcome, and changes nothing.
  if (
    runtime.phase === 'briefing' &&
    teamsOf(runtime).every((id) => ready[id] === roles[id]?.travellerId)
  ) {
    return startWriting(next, now);
  }
  return step(next, 'travel-call-photo-ready', { teamId, roundIndex });
}

/**
 * One message from a traveller to their own team.
 *
 * A message sent again because its answer was lost is recognised before
 * anything else can refuse it, so it is never an error and never a second
 * penalty. A blocked message and one that got through leave the same event: only
 * the player who wrote it learns that it was stopped.
 */
function handleMessage(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  const stale = (): never =>
    refuse('TRAVEL_CALL_STALE_ROUND', 'That message was for another round');
  if (
    payload.roundIndex !== roundIndex ||
    runtime.phase === TRAVEL_CALL_READING_PHASE ||
    runtime.phase === TRAVEL_CALL_REVEAL_PHASE ||
    runtime.phase === 'completed'
  ) {
    return stale();
  }
  if (runtime.phase !== 'playing') {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'The clock has not started');
  }
  const teamId = travellerTeam(context, runtime);
  const text = String(payload.text);
  const messages = messagesOf(runtime);
  const blocked = blockedOf(runtime);
  const sent = messages[teamId] ?? [];
  const stopped = blocked[teamId] ?? [];
  const done = (change: GameplayModeState) =>
    step({ ...runtime, ...change }, 'travel-call-message-sent', {
      teamId,
      roundIndex,
    });

  const since = now.getTime() - TRAVEL_CALL_REPEAT_SECONDS * 1000;
  if (
    [...sent, ...stopped].some(
      (message) => message.text === text && Date.parse(message.at) > since,
    )
  ) {
    return done({});
  }
  if (now.getTime() >= Date.parse(String(runtime.endsAt))) return stale();
  if (isLocked(locksOf(runtime), teamId)) {
    return refuse(
      'TRAVEL_CALL_ALREADY_LOCKED',
      'This team has already locked its pin',
    );
  }
  if (sent.length >= TRAVEL_CALL_MAX_MESSAGES) {
    return refuse(
      'TRAVEL_CALL_NO_MESSAGES_LEFT',
      `A traveller writes ${TRAVEL_CALL_MAX_MESSAGES} messages a round`,
    );
  }
  const message: SentMessage = {
    text,
    at: now.toISOString(),
    by: String(context.submitterParticipantId),
  };
  const place = placesOf(runtime)[roundIndex];
  const word = findForbidden(text, place.forbidden);
  const describing = runtime.form === 'describe';
  if (
    word !== null ||
    (describing &&
      smugglesPlace(
        text,
        sent.map((earlier) => earlier.text),
        place,
      ))
  ) {
    blocked[teamId] = [...stopped, { ...message, word, after: sent.length }];
    return done({ blockedJson: JSON.stringify(blocked) });
  }
  messages[teamId] = [...sent, message];
  const messagesJson = JSON.stringify(messages);
  return describing && messages[teamId].length === TRAVEL_CALL_MAX_MESSAGES
    ? finishWriting({ ...runtime, messagesJson }, teamId, now)
    : done({ messagesJson });
}

/**
 * The clue that is out by the clock. The stored one is behind it while the
 * server's wake-up is late, and a lock is paid by when it landed.
 */
function clueDueAt(runtime: GameplayModeState, now: Date): 0 | 1 | 2 {
  if (runtime.form !== 'character') return 0;
  const startedAt = Date.parse(String(runtime.endsAt)) - CHARACTER_ROUND_MS;
  const due = Math.floor((now.getTime() - startedAt) / CLUE_MS);
  return Math.min(TRAVEL_CALL_CLUE_COUNT - 1, Math.max(0, due)) as 0 | 1 | 2;
}

function handlePin(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  locking: boolean,
  now: Date,
): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  // A finger lifted just as time ran out is late, like one for another round.
  if (
    payload.roundIndex !== roundIndex ||
    runtime.phase === TRAVEL_CALL_REVEAL_PHASE ||
    runtime.phase === 'completed'
  ) {
    return refuse(
      'TRAVEL_CALL_STALE_ROUND',
      'That pin was meant for another round',
    );
  }
  if (runtime.phase !== 'playing' || runtime.form === 'describe') {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'The map is not open');
  }
  // The clock decides, even when the server's own wake-up is a moment late.
  if (now.getTime() >= Date.parse(String(runtime.endsAt))) {
    return refuse('TRAVEL_CALL_STALE_ROUND', 'Time was up for that pin');
  }
  const teamId = holderTeam(context, runtime);
  const locks = locksOf(runtime);
  if (isLocked(locks, teamId)) {
    return refuse(
      'TRAVEL_CALL_ALREADY_LOCKED',
      'This team has already locked its pin',
    );
  }
  const pins = {
    ...pinsOf(runtime),
    [teamId]: { lat: Number(payload.lat), lng: Number(payload.lng) },
  };
  if (locking) locks[teamId] = clueDueAt(runtime, now);
  const next = validateRuntime({
    ...runtime,
    pinsJson: JSON.stringify(pins),
    locksJson: JSON.stringify(locks),
  });
  if (locking && teamsOf(runtime).every((id) => isLocked(locks, id))) {
    return resolve(next, now);
  }
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType: locking ? 'travel-call-pin-locked' : 'travel-call-pin-placed',
    // Who acted, never where: this reaches both teams.
    eventPayload: { teamId, roundIndex },
    effects: [],
  };
}

/** The server's wake-up: who is here, a late photo, a takeover, a clue, the end. */
function handleExpiry(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (
    !['gathering', 'briefing', 'playing', 'reading'].includes(
      String(runtime.phase),
    )
  ) {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'Nothing is running');
  }
  if (now.getTime() < Date.parse(String(runtime.deadlineAt))) {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'Its time has not come yet');
  }
  const roundIndex = Number(runtime.roundIndex);
  if (runtime.phase === 'gathering') {
    return openRound(context, runtime, roundIndex, now);
  }
  if (runtime.phase === TRAVEL_CALL_READING_PHASE) {
    return turnRound(runtime, now);
  }
  // Time up comes first. A takeover due at the same moment is still written
  // down, and wakes the server again at once.
  if (runtime.phase === 'briefing') {
    return now.getTime() >= Date.parse(String(runtime.briefingUntil))
      ? startWriting(runtime, now)
      : takeOver(context, runtime, now);
  }
  const endsAt = Date.parse(String(runtime.endsAt));
  if (now.getTime() >= endsAt) {
    return runtime.form === 'describe'
      ? startReading(runtime, now)
      : resolve(runtime, now);
  }
  if (runtime.form === 'traveller') return takeOver(context, runtime, now);
  // Counted from the round's own start, so one late wake-up delays one clue
  // and not the ones after it.
  const startedAt = endsAt - CHARACTER_ROUND_MS;
  const clueIndex = Math.floor((now.getTime() - startedAt) / CLUE_MS);
  const next = validateRuntime({
    ...runtime,
    clueIndex,
    deadlineAt: new Date(startedAt + (clueIndex + 1) * CLUE_MS).toISOString(),
  });
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType: 'travel-call-clue-shown',
    eventPayload: { roundIndex, clueIndex },
    effects: [],
  };
}

function handleAdvance(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (runtime.phase !== TRAVEL_CALL_REVEAL_PHASE) {
    return refuse(
      'MODE_COMMAND_UNAVAILABLE',
      'Show this round’s result before moving on',
    );
  }
  const roundIndex = Number(runtime.roundIndex);
  if (roundIndex === TRAVEL_CALL_ROUND_COUNT - 1) {
    const completed = validateRuntime({
      ...runtime,
      phase: 'completed',
      deadlineAt: null,
      resultJson: JSON.stringify(travelCallChallengeResult(runtime)),
    });
    return {
      runtimeState: completed,
      roundState: roundStateOf(completed),
      eventType: 'travel-call-challenge-completed',
      eventPayload: { roundCount: TRAVEL_CALL_ROUND_COUNT },
      effects: [
        { type: 'emit-runtime-event', eventType: 'travel-call-completed' },
      ],
    };
  }
  // Whoever moved the room on, this turn is used: next time the same team
  // navigates it is the next player's, unless its captain is here.
  const lastNavigator = nextLastHolderId(
    travelCallNavigator({
      runtimeState: runtime,
      participants: context.eligibleParticipants ?? [],
      captains: captainsOf(runtime),
    }),
    typeof runtime.navigatorLastId === 'string'
      ? runtime.navigatorLastId
      : undefined,
  );
  return openRound(
    context,
    {
      ...runtime,
      ...(lastNavigator ? { navigatorLastId: lastNavigator } : {}),
    },
    roundIndex + 1,
    now,
  );
}

function handle(
  context: GameplayPluginContext,
  command: {
    type: string;
    payload: GameplayCommandPayload;
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
  },
): GameplayCommandResult {
  const runtime = validateRuntime(command.runtimeState);
  validateRound(command.roundState);
  const now = context.now ?? fail('Server command time is missing');
  switch (command.type) {
    case 'ready-travel-call-photo':
      return handlePhotoReady(context, runtime, command.payload, now);
    case 'send-travel-call-message':
      return handleMessage(context, runtime, command.payload, now);
    case 'finish-travel-call-description':
      return handleFinish(context, runtime, command.payload, now);
    case TRAVEL_CALL_CLAIM_COMMAND:
      return handleClaim(context, runtime, command.payload);
    case TRAVEL_CALL_READ_COMMAND:
      return handleRead(context, runtime, command.payload, now);
    case 'place-travel-call-pin':
      return handlePin(context, runtime, command.payload, false, now);
    case 'lock-travel-call-pin':
      return handlePin(context, runtime, command.payload, true, now);
    case 'expire-travel-call':
      return handleExpiry(context, runtime, now);
    case 'advance-travel-call':
      return handleAdvance(context, runtime, now);
    default:
      return refuse(
        'MODE_COMMAND_UNAVAILABLE',
        'رسالة من المسافر does not answer to this command',
      );
  }
}

/**
 * What one screen may know right now.
 *
 * Built field by field rather than by removing secrets from the state, so a
 * field added later is hidden until somebody decides it is not.
 */
function publicState(
  state: GameplayModeState,
  actor?: InteractionActorProjection,
): GameplayModeState {
  const valid = validateRuntime(state);
  const teams = teamsOf(valid);
  const place = placesOf(valid)[Number(valid.roundIndex)];
  const roles = rolesOf(valid);
  const locks = locksOf(valid);
  const results = resultsOf(valid);
  // رائد's clues are the character form's alone: with a traveller, they stay in.
  const clued =
    valid.form === 'character' &&
    valid.phase !== 'preparing' &&
    valid.phase !== 'gathering';
  const revealed =
    valid.phase === TRAVEL_CALL_REVEAL_PHASE || valid.phase === 'completed';
  const latest = revealed ? results[results.length - 1] : undefined;
  // The room's screen is nobody's phone, even when its host also plays.
  const ownTeam =
    actor?.teamId && !actor.controller && teams.includes(actor.teamId)
      ? actor.teamId
      : undefined;
  const isMe = (id: string | null | undefined) =>
    Boolean(ownTeam && actor?.participantId && id === actor.participantId);
  const isTraveller = isMe(ownTeam && roles[ownTeam]?.travellerId);
  // A traveller who was replaced has still seen the photo.
  const hasSeenPhoto =
    !isTraveller &&
    !revealed &&
    (seenOf(valid)[String(ownTeam)] ?? []).some((id) => isMe(id));
  const messages = messagesOf(valid);
  const sent = (teamId: string) => messages[teamId] ?? [];
  /**
   * The message that was stopped, for the player who wrote it and nobody else,
   * until one gets through.
   */
  const myBlocked = (teamId: string) => {
    const stopped = blockedOf(valid)[teamId] ?? [];
    const last = stopped[stopped.length - 1];
    if (!last || !isMe(last.by) || last.after !== sent(teamId).length)
      return null;
    return {
      text: last.text,
      word: last.word,
      costsPoint: last.word !== null && costly(stopped) <= MOST_POINTS,
    };
  };
  const media = () =>
    toSafeQuestionMedia(place.media as ContentItemMedia | null | undefined);
  return {
    phase: valid.phase,
    // Before the first round opens, the form it will open in.
    form:
      valid.form ??
      (describesIn(valid, Number(valid.roundIndex)) ? 'describe' : 'character'),
    ...(valid.describes === true
      ? { describes: true, turned: valid.turned === true }
      : {}),
    roundIndex: valid.roundIndex,
    roundCount: TRAVEL_CALL_ROUND_COUNT,
    mapKey: place.mapKey,
    // A country or a landmark: all a screen is told of the place itself.
    answer: place.answer,
    teamIdsJson: JSON.stringify(teams),
    visibleFrom: valid.visibleFrom ?? null,
    endsAt: valid.endsAt ?? null,
    clueIndex: valid.clueIndex ?? 0,
    clueCount: TRAVEL_CALL_CLUE_COUNT,
    cluesJson: JSON.stringify(
      clued ? place.clues.slice(0, Number(valid.clueIndex ?? 0) + 1) : [],
    ),
    rolesJson: JSON.stringify(roles),
    // That a team has locked is pressure. Where, or at which clue, is not said.
    teamStatusJson: JSON.stringify(
      Object.fromEntries(
        teams.map((teamId) => [teamId, { locked: isLocked(locks, teamId) }]),
      ),
    ),
    totalsJson: JSON.stringify(travelCallTotals(valid)),
    resultsJson: JSON.stringify(results),
    ...(latest
      ? {
          revealJson: JSON.stringify({
            ...latest,
            media: media(),
          }),
        }
      : {}),
    ...(valid.phase === 'completed' && valid.resultJson
      ? { resultJson: valid.resultJson }
      : {}),
    // How many each traveller has sent is for the room's screen; what, for nobody.
    ...(actor?.controller || actor?.screen
      ? {
          messageCountsJson: JSON.stringify(
            Object.fromEntries(teams.map((id) => [id, sent(id).length])),
          ),
        }
      : {}),
    ...(actor
      ? {
          messagesJson: JSON.stringify(
            ownTeam ? sent(ownTeam).map((message) => message.text) : [],
          ),
          actorTeamId: ownTeam ?? null,
          isMapHolder: isMe(ownTeam && roles[ownTeam]?.holderId),
          isTraveller,
          hasSeenPhoto,
          // Nobody who saw the photo sees the pin, or they would steer it by
          // words.
          ownPinJson: JSON.stringify(
            ownTeam && !isTraveller && !hasSeenPhoto
              ? (pinsOf(valid)[ownTeam] ?? null)
              : null,
          ),
          ...(isTraveller &&
          (valid.phase === 'briefing' || valid.phase === 'playing')
            ? {
                travellerJson: JSON.stringify({
                  media: media(),
                  // What players read. The spellings the check knows stay here.
                  forbidden: place.forbidden.map((word) => word.label),
                  messagesLeft: Math.max(
                    0,
                    TRAVEL_CALL_MAX_MESSAGES - sent(String(ownTeam)).length,
                  ),
                  blocked: myBlocked(String(ownTeam)),
                }),
              }
            : {}),
        }
      : {}),
  };
}

export const TRAVEL_CALL_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: TRAVEL_CALL_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: idsFrom('placesJson'),
  currentContentItemId: (runtimeState) =>
    idsFrom('placesJson')(runtimeState)[Number(runtimeState.roundIndex)],
  deadline: {
    source: 'runtime-state',
    commandType: 'expire-travel-call',
    activePhases: ['gathering', 'briefing', 'playing', 'reading'],
    commandTypeByPhase: { [TRAVEL_CALL_REVEAL_PHASE]: 'advance-travel-call' },
    requiresPresentationActivation: true,
  },
  /** The map is on the room's screen; an idle phone must not hold the round. */
  requiredPresentationSurfaces: () => [{ capability: 'shared' }],
  /**
   * Opens the one-time count and nothing else. The round opens from the count's
   * end, because that wake-up is told who is connected and this one is not.
   */
  activatePresentation: (state, now) => {
    const valid = validateRuntime(state);
    if (valid.phase !== 'preparing') return valid;
    const visibleFrom = challengeCountVisibleFrom(now).toISOString();
    return {
      ...valid,
      phase: 'gathering',
      visibleFrom,
      deadlineAt: visibleFrom,
    };
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState: (context) =>
    validateRound(roundStateOf(validateRuntime(context.runtimeState ?? {}))),
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  command(type) {
    switch (type) {
      case 'ready-travel-call-photo':
        return {
          type,
          // The reducer proves they are their team's traveller.
          authorization: 'connected-player',
          allowedRoundStatuses: ['active'],
          validatePayload: roundPayload,
        };
      case 'finish-travel-call-description':
        return {
          type,
          authorization: 'connected-player',
          allowedRoundStatuses: ['active'],
          validatePayload: roundPayload,
        };
      case TRAVEL_CALL_CLAIM_COMMAND:
        return {
          type,
          authorization: 'internal',
          allowedRoundStatuses: ['active'],
          validatePayload: roundPayload,
        };
      case TRAVEL_CALL_READ_COMMAND:
        return {
          type,
          authorization: 'internal',
          allowedRoundStatuses: ['active'],
          validatePayload: readingPayload,
        };
      case 'send-travel-call-message':
        return {
          type,
          authorization: 'connected-player',
          allowedRoundStatuses: ['active'],
          validatePayload: messagePayload,
        };
      case 'place-travel-call-pin':
      case 'lock-travel-call-pin':
        return {
          type,
          // Any connected player may send it; the reducer proves they hold
          // their team's map before anything moves.
          authorization: 'connected-player',
          allowedRoundStatuses: ['active'],
          validatePayload: pinPayload,
        };
      case 'advance-travel-call':
        return {
          type,
          authorization: 'controller-or-navigator',
          allowedRoundStatuses: ['active'],
          validatePayload: noPayload,
        };
      case 'expire-travel-call':
        return {
          type,
          // The scheduler runs as the session's controller. The reducer still
          // proves the time has come, so a host cannot hurry a round.
          authorization: 'controller',
          allowedRoundStatuses: ['active'],
          validatePayload: noPayload,
        };
      default:
        return undefined;
    }
  },
  handleCommand: handle,
  onRosterChanged: handleRoster,
  /** A place still behind the count has been drawn but not shown. */
  presentedContentItemIds({ runtimeState }) {
    const index = Number(runtimeState.roundIndex);
    if (!Number.isInteger(index) || index < 0) return [];
    const waiting = ['preparing', 'gathering'].includes(
      String(runtimeState.phase),
    );
    return idsFrom('placesJson')(runtimeState).slice(
      0,
      waiting ? index : index + 1,
    );
  },
  projectRuntimeState: (state) => publicState(state),
  projectRuntimeStateForActor: (state, actor) => publicState(state, actor),
  projectRoundState: validateRound,
};
